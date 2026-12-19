import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { oauthTarget, oauthTargetMatches, clearOauthTarget, READ_ONLY_MESSAGE } from "@/lib/oauthTarget";
import { encryptToken } from "@/lib/crypto";
import { capOrgPagesFor } from "@/lib/orgPages";
import { PAGES_CONTACT_MESSAGE } from "@/lib/orgPagesCore";

// Callback OAuth pages entreprise — app dédiée 786qkg73bkqdvj.
// Stocke le token + tente de résoudre l'org URN immédiatement.

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");
  const errorDescription = searchParams.get("error_description") || "";
  const appUrl = process.env.APP_URL || "http://localhost:3000";

  // Compte visé : le client géré en mode agence (jamais l'agence), refusé en vue support
  const target = await oauthTarget(req);
  if (target.error === "read_only") return NextResponse.redirect(`${appUrl}/app?linkedin=org_error&msg=${encodeURIComponent(READ_ONLY_MESSAGE)}`);
  if (target.error) return NextResponse.redirect(`${appUrl}/app?linkedin=not_logged_in`);
  const userId = target.userId;

  if (error || !code) {
    console.error("LinkedIn org OAuth refusé:", error, errorDescription);
    const msg = encodeURIComponent(errorDescription || error || "Autorisation refusée");
    return NextResponse.redirect(`${appUrl}/app?linkedin=org_refused&msg=${msg}`);
  }

  const savedState = req.cookies.get("li_org_oauth_state")?.value;
  if (!savedState || savedState !== state) {
    return NextResponse.redirect(`${appUrl}/app?linkedin=state_mismatch`);
  }
  if (!oauthTargetMatches(req, userId)) return NextResponse.redirect(`${appUrl}/app?linkedin=target_mismatch`);

  // Mode « profil par l'application des pages » (voir auth-member) : on enregistre le jeton de membre, sans toucher à la page entreprise
  const memberMode = req.cookies.get("li_org_member")?.value === "1";
  const clientId = process.env.LINKEDIN_ORG_CLIENT_ID || process.env.LINKEDIN_CLIENT_ID;
  const clientSecret = process.env.LINKEDIN_ORG_CLIENT_SECRET || process.env.LINKEDIN_CLIENT_SECRET;
  const redirectUri = process.env.LINKEDIN_ORG_REDIRECT_URI || `${appUrl}/api/linkedin/callback-org`;

  try {
    const tokenRes = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "authorization_code", code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri }),
    });
    if (!tokenRes.ok) {
      const txt = await tokenRes.text();
      console.error("LinkedIn org token exchange:", tokenRes.status, txt);
      throw new Error("Échange de token échoué: " + txt);
    }
    const { access_token, expires_in } = await tokenRes.json();

    if (memberMode) {
      // Identité du membre pour CETTE application (identifiant propre à l'application)
      const meRes = await fetch("https://api.linkedin.com/v2/me", { headers: { Authorization: `Bearer ${access_token}` } });
      const meTxt = await meRes.text();
      if (!meRes.ok) {
        console.error("LinkedIn profil (app des pages) :", meRes.status, meTxt.slice(0, 300));
        throw new Error(`Profil non lu par LinkedIn (code ${meRes.status}) : la permission r_basicprofile manque peut-être à l'application des pages.`);
      }
      const me = JSON.parse(meTxt);
      const sub = String(me.id ?? "");
      if (!/^[A-Za-z0-9_-]+$/.test(sub)) throw new Error("Identifiant de membre introuvable dans la réponse de LinkedIn.");
      const memberData = {
        memberToken: encryptToken(access_token),
        memberSub: sub,
        memberName: [me.localizedFirstName, me.localizedLastName].filter(Boolean).join(" ") || null,
        memberExpiresAt: new Date(Date.now() + (expires_in ?? 5184000) * 1000),
      };
      await prisma.linkedInAccount.upsert({ where: { userId }, update: memberData, create: { userId, ...memberData } });
      const resM = NextResponse.redirect(`${appUrl}/app?linkedin=member_connected`);
      resM.cookies.delete("li_org_oauth_state");
      resM.cookies.delete("li_org_member");
      clearOauthTarget(resM);
      return resM;
    }

    const liHeaders = {
      Authorization: `Bearer ${access_token}`,
      "LinkedIn-Version": process.env.LINKEDIN_VERSION || "202604",
      "X-Restli-Protocol-Version": "2.0.0",
    };

    // Résolution de toutes les pages admin au moment de la connexion
    let orgAccounts = [];
    try {
      const aclRes = await fetch(
        "https://api.linkedin.com/rest/organizationAcls?q=roleAssignee&role=ADMINISTRATOR&state=APPROVED",
        { headers: liHeaders }
      );
      if (aclRes.ok) {
        const acls = await aclRes.json();
        const urns = (acls.elements ?? []).map((e) => e.organization).filter(Boolean);
        orgAccounts = await Promise.all(
          urns.map(async (urn) => {
            const id = urn.split(":").pop();
            try {
              const orgRes = await fetch(`https://api.linkedin.com/rest/organizations/${id}`, { headers: liHeaders });
              const name = orgRes.ok ? ((await orgRes.json()).localizedName ?? `Page ${id}`) : `Page ${id}`;
              return { urn, name };
            } catch {
              return { urn, name: `Page ${id}` };
            }
          })
        );
      } else {
        console.warn("organizationAcls:", aclRes.status, await aclRes.text());
      }
    } catch (e) {
      console.warn("Org URNs non résolus:", e.message);
    }

    // Plafond de pages LinkedIn de l'offre (Entreprise) : les pages déjà connectées restent, les nouvelles au-delà du plafond sont refusées
    const capped = await capOrgPagesFor(userId, orgAccounts);
    orgAccounts = capped.kept;
    const firstOrg = orgAccounts[0] ?? null;
    const data = {
      orgToken: encryptToken(access_token),
      orgExpiresAt: new Date(Date.now() + (expires_in ?? 5184000) * 1000),
      ...(firstOrg ? { orgUrn: firstOrg.urn, orgName: firstOrg.name } : {}),
      ...(orgAccounts.length > 0 ? { orgAccounts: JSON.stringify(orgAccounts) } : {}),
    };
    await prisma.linkedInAccount.upsert({
      where: { userId },
      update: data,
      create: { userId, ...data },
    });

    const res = NextResponse.redirect(capped.refused.length
      ? `${appUrl}/app?linkedin=org_limit&msg=${encodeURIComponent(`${capped.refused.length} page${capped.refused.length > 1 ? "s" : ""} non ajoutée${capped.refused.length > 1 ? "s" : ""}. ${PAGES_CONTACT_MESSAGE}`)}`
      : `${appUrl}/app?linkedin=org_connected`);
    res.cookies.delete("li_org_oauth_state");
    clearOauthTarget(res);
    return res;
  } catch (e) {
    console.error("Erreur callback org:", e.message);
    const msg = encodeURIComponent(e.message.slice(0, 200));
    return NextResponse.redirect(`${appUrl}/app?linkedin=${req.cookies.get("li_org_member")?.value === "1" ? "member_error" : "org_error"}&msg=${msg}`);
  }
}
