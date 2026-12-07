import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { decryptToken } from "@/lib/crypto";
import { fetchOrgShareStats } from "@/lib/linkedin/orgShareStats";

// Statistiques des posts d'une page entreprise.
// API : organizationalEntityShareStatistics (Community Management API)
// - sans paramètre shares : statistiques agrégées de la page (12 mois glissants)
// - avec shares=List(urn) : statistiques par post
// Le profil personnel n'est pas couvert : LinkedIn réserve la
// "Member Post Analytics API" à ses partenaires approuvés.

const BASE = "https://api.linkedin.com/rest/organizationalEntityShareStatistics";

const RECONNECT_MESSAGE = "La connexion à la page LinkedIn a expiré ou a été retirée. Reconnectez la page (Connexions) avec un compte administrateur de cette page.";

function liHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    "LinkedIn-Version": process.env.LINKEDIN_VERSION || "202604",
    "X-Restli-Protocol-Version": "2.0.0",
  };
}

export async function GET(req) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const org = searchParams.get("org");
  if (!/^urn:li:organization:\d+$/.test(org ?? "")) {
    return NextResponse.json({ error: "Paramètre org invalide." }, { status: 400 });
  }

  const acc = await prisma.linkedInAccount.findUnique({ where: { userId } });
  const orgToken = decryptToken(acc?.orgToken);
  if (!orgToken) {
    return NextResponse.json({ error: "Page entreprise non connectée." }, { status: 401 });
  }
  // Jeton déjà expiré : inutile d'appeler LinkedIn, on demande de reconnecter la page
  if (acc?.orgExpiresAt && acc.orgExpiresAt < new Date()) {
    return NextResponse.json({ error: RECONNECT_MESSAGE, code: "org_token_expired" }, { status: 401 });
  }

  try {
    // 1) Statistiques agrégées de la page
    const aggRes = await fetch(
      `${BASE}?q=organizationalEntity&organizationalEntity=${encodeURIComponent(org)}`,
      { headers: liHeaders(orgToken) }
    );
    if (aggRes.status === 401) {
      // Jeton révoqué (accès retiré, administrateur de la page changé, jeton remplacé) ou expiré : on le marque expiré, comme le fait la
      // liste des pages. L'application demande alors de reconnecter la page, au lieu de rappeler LinkedIn à chaque chargement d'écran.
      await prisma.linkedInAccount.update({ where: { userId }, data: { orgExpiresAt: new Date(Date.now() - 1000) } }).catch(() => {});
      console.warn(`[linkedin] statistiques : jeton de la page révoqué ou expiré pour le compte ${userId} : reconnexion demandée`);
      return NextResponse.json({ error: RECONNECT_MESSAGE, code: "org_token_expired" }, { status: 401 });
    }
    if (!aggRes.ok) {
      const err = await aggRes.text();
      console.error("Stats agrégées:", aggRes.status, err);
      return NextResponse.json(
        { error: `LinkedIn a refusé la demande de statistiques (${aggRes.status}).` },
        { status: 502 }
      );
    }
    const aggData = await aggRes.json();
    const aggregate = aggData.elements?.[0]?.totalShareStatistics ?? null;

    // 2) Statistiques par post (posts publiés via l'app sur cette page)
    const published = await prisma.draft.findMany({
      where: { userId, status: "publié", target: org, postId: { not: null } },
      orderBy: { publishedAt: "desc" },
      take: 50,
    });

    // 2bis) Posts programmés sur cette page (campagnes ou programmation manuelle)
    const scheduled = await prisma.draft.findMany({
      where: { userId, status: "programmé", target: org },
      orderBy: { scheduledAt: "asc" },
      take: 50,
    });

    const shareUrns = published.map((d) => d.postId).filter((id) => /^urn:li:(share|ugcPost):/.test(id));
    const statsByUrn = await fetchOrgShareStats(orgToken, org, shareUrns);

    // Programmés d'abord (le prochain en tête), puis publiés (le plus récent en tête)
    const posts = [
      ...scheduled.map((d) => ({
        id: d.id,
        theme: d.theme,
        text: d.text.slice(0, 120),
        postId: null,
        status: "programmé",
        scheduledAt: d.scheduledAt,
        publishedAt: null,
        stats: null,
      })),
      ...published.map((d) => ({
        id: d.id,
        theme: d.theme,
        text: d.text.slice(0, 120),
        postId: d.postId,
        status: "publié",
        scheduledAt: null,
        publishedAt: d.publishedAt,
        stats: statsByUrn[d.postId] ?? null,
      })),
    ];

    // 3) Vues de la page entreprise
    let pageStats = null;
    try {
      const pageRes = await fetch(
        `https://api.linkedin.com/rest/organizationPageStatistics?q=organization&organization=${encodeURIComponent(org)}`,
        { headers: liHeaders(orgToken) }
      );
      if (pageRes.ok) {
        const pageData = await pageRes.json();
        const views = pageData.elements?.[0]?.totalPageStatistics?.views;
        if (views) {
          pageStats = {
            totalPageViews: views.allPageViews ?? views.totalPageViews ?? null,
            uniquePageViews: views.uniquePageViews ?? null,
            mobilePageViews: views.allMobilePageViews ?? views.mobilePageViews ?? null,
            desktopPageViews: views.allDesktopPageViews ?? views.desktopPageViews ?? null,
          };
        }
      } else {
        console.warn("organizationPageStatistics:", pageRes.status, await pageRes.text());
      }
    } catch (e) {
      console.warn("Vues de page non disponibles:", e.message);
    }

    return NextResponse.json({ aggregate, posts, pageStats });
  } catch (e) {
    console.error("Erreur stats:", e);
    return NextResponse.json({ error: "Échec de la récupération des statistiques." }, { status: 500 });
  }
}
