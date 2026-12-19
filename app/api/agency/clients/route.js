import { NextResponse } from "next/server";
import { reconcileRemarks } from "@/lib/remarkRules";
import { asMaster, deriveClientProfile, withWritingProfile } from "@/lib/writingProfile/index.js";
import { prisma } from "@/lib/db";
import { requireAgency, clientScope, agencyLimits } from "@/lib/agency";
import { pagesUsage } from "@/lib/orgPages";
import { notifySeatsLimit, CONTACT_EMAIL } from "@/lib/agencyTeam";
import { notifyAgency, clientLabel } from "@/lib/agencyNotify";
import { assignedMail } from "@/lib/teamEmails";
import bcrypt from "bcryptjs";


// GET /api/agency/clients — liste les clients de l'agence
export async function GET(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    const clients = await prisma.user.findMany({
      where: clientScope(auth),
      select: {
        id: true,
        name: true,
        email: true,
        companyName: true,
        headline: true,
        createdAt: true,
        linkedin: { select: { personName: true, orgName: true } },
      },
      orderBy: { createdAt: "asc" },
    });
    const pages = await pagesUsage(auth.agencyId).catch(() => null);
    return NextResponse.json({ clients, ...(pages ? { pages } : {}) });
  } catch (e) {
    console.error("GET /api/agency/clients:", e.message);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// POST /api/agency/clients — crée un compte client
export async function POST(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (auth.role !== "owner") return NextResponse.json({ error: "Seul le propriétaire de l'agence peut créer un client." }, { status: 403 });
  // Plafond de l'offre : au-delà, sur contact (les clients existants ne sont jamais touchés) ; l'équipe est prévenue une fois
  const limits = await agencyLimits(auth.agencyId);
  if ((await prisma.user.count({ where: { agencyId: auth.agencyId } })) >= limits.clients) {
    await notifySeatsLimit({ agencyId: auth.agencyId, ownerId: auth.userId, kind: "clients", limit: limits.clients });
    return NextResponse.json({ error: `Votre agence gère déjà ${limits.clients} clients, le maximum de l'offre. Au-delà, écrivez-nous à ${CONTACT_EMAIL}.`, code: "clients_limit" }, { status: 403 });
  }

  try {
    const {
      name, email, companyName, website,
      headline, businessDescription, targetAudience,
      tone, themes, styleNotes,
      guided, memberIds, copyFrom,
    } = await req.json();
    // Un client est une entreprise : son nom sert aussi de nom du compte, tant qu'aucune personne n'est ajoutée
    const clientName = (companyName?.trim() || name?.trim() || "");
    if (!clientName) return NextResponse.json({ error: "Le nom de l'entreprise est requis." }, { status: 400 });

    // Partir d'une page existante de la même organisation : on reprend l'activité, la cible, le ton, les thèmes et la langue.
    // Rien d'autre (ni connexions, ni sources, ni posts) ; les champs donnés explicitement à la création priment.
    let base = {};
    if (copyFrom) {
      const src = await prisma.user.findFirst({
        where: { id: String(copyFrom), agencyId: auth.agencyId },
        select: { headline: true, businessDescription: true, targetAudience: true, tone: true, themes: true, postLanguage: true },
      });
      if (!src) return NextResponse.json({ error: "Page à copier introuvable." }, { status: 404 });
      base = src;
    }

    // Email : soit fourni, soit généré (le client ne se connecte jamais)
    const clientEmail = email?.trim() ||
      `client-${Date.now()}-${Math.random().toString(36).slice(2)}@managed.postgenius.internal`;

    // Mot de passe aléatoire inutilisable (le client ne se connecte pas)
    const password = await bcrypt.hash(Math.random().toString(36) + Math.random().toString(36), 10);

    const client = await prisma.user.create({
      data: {
        name: clientName,
        email: clientEmail,
        password,
        companyName:         companyName?.trim()         || null,
        website:             website?.trim()              || null,
        headline:            headline?.trim()             || base.headline || null,
        businessDescription: businessDescription?.trim()  || base.businessDescription || null,
        targetAudience:      targetAudience?.trim()       || base.targetAudience || null,
        tone:                tone?.trim()                 || base.tone || "Professionnel",
        themes:              themes?.trim()               || base.themes || null,
        styleNotes:          styleNotes?.trim()           || null, // notes libres ; le profil de rédaction se pose ensuite via /api/profile
        ...(base.postLanguage ? { postLanguage: base.postLanguage } : {}),
        plan: limits.planId, // les comptes gérés suivent l'offre de l'organisation (leurs quotas par client en dépendent)
        agencyId: auth.agencyId,
        // Création guidée : le profil est complété ensuite avec le parcours d'onboarding, dans l'espace du client
        // (compagnon, import de posts, premier post). Sans `guided`, le profil est considéré comme rempli.
        onboardedAt: guided === true ? null : new Date(),
      },
      select: { id: true, name: true, email: true, companyName: true, headline: true, createdAt: true },
    });

    // Profil de rédaction maître de l'agence : copié dans le nouvel espace (puis lien de traçabilité). Jamais bloquant pour la création.
    try {
      const ag = await prisma.agency.findUnique({ where: { id: auth.agencyId }, select: { writingMaster: true } });
      if (ag?.writingMaster) {
        const wp = deriveClientProfile(asMaster(auth.agencyId, ag.writingMaster));
        const upd = withWritingProfile({ styleNotes: styleNotes?.trim() || null }, wp);
        await prisma.user.update({ where: { id: client.id }, data: upd });
        await reconcileRemarks(client.id, { profile: upd.writingProfile });
      }
    } catch (e) { console.error("Profil de rédaction maître non copié:", e); }

    // Le collaborateur qui crée un client y est affecté (utile quand l'agence cloisonne ses clients)
    if (auth.role !== "owner") await prisma.clientAccess.create({ data: { agencyId: auth.agencyId, clientId: client.id, memberId: auth.userId } });

    // Équipiers choisis à la création (propriétaire) : le client leur est affecté et ils en sont prévenus
    if (auth.role === "owner" && Array.isArray(memberIds) && memberIds.length) {
      const valid = await prisma.agencyMember.findMany({ where: { agencyId: auth.agencyId, userId: { in: memberIds.map(String) }, role: { not: "owner" } }, select: { userId: true } });
      if (valid.length) {
        await prisma.clientAccess.createMany({ data: valid.map((m) => ({ agencyId: auth.agencyId, clientId: client.id, memberId: m.userId })), skipDuplicates: true });
        await notifyAgency({ agencyId: auth.agencyId, clientId: client.id, userIds: valid.map((m) => m.userId), kind: "assigned", view: "clients", title: `Le client ${clientLabel(client)} vous est affecté`, body: "Il apparaît maintenant dans « Mes clients ».", email: assignedMail(clientLabel(client)) });
      }
    }

    return NextResponse.json({ client }, { status: 201 });
  } catch (e) {
    console.error("POST /api/agency/clients:", e.message);
    if (e.code === "P2002") {
      return NextResponse.json({ error: "Un compte avec cet e-mail existe déjà." }, { status: 409 });
    }
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
