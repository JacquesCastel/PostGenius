import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { isLanguage } from "@/lib/languages";
import { RISK_FEATURES, featureEnabled } from "@/lib/compliance";
import { reconcileRemarks } from "@/lib/remarkRules";
import { publicStyleNotes, withFreeNotes, withWritingProfile, asMaster, enforceOnClient, canUnlink, linkedTo } from "@/lib/writingProfile/index.js";

const STRING_FIELDS = [
  "name",
  "headline",
  "expertise",
  "themes",
  "tone",
  "styleNotes",
  "website",
  "companyName",
  "brandVoice",
  "editorialLine",
  "businessDescription",
  "targetAudience",
  "market",
  "commGoals",
  "publishDays",
  "publishTime",
  "editorialNote",
  "leadIcp",
];
const INT_FIELDS = { defaultMaxChars: [300, 3000], postsPerWeek: [1, 7], autoPublishThreshold: [50, 100] };
const BOOL_FIELDS = ["requireValidation", "autoGenerate"];

const SELECT = Object.fromEntries(
  [...STRING_FIELDS, ...Object.keys(INT_FIELDS), ...BOOL_FIELDS, "postLanguage", "onboardedAt", "email", "styleImportedAt", "writingProfile"].map(
    (k) => [k, true]
  )
);

export async function GET(req) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });

  const profile = await prisma.user.findUnique({ where: { id: userId }, select: SELECT });
  // Disponibilité réelle des fonctions soumises à la passerelle de conformité : même décision que le middleware (featureEnabled), jamais un second réglage.
  const features = Object.fromEntries(Object.keys(RISK_FEATURES).map((id) => [id, featureEnabled(id)]));
  // L'interface ne voit que les notes libres ; le bloc compilé reste interne (moteur de génération).
  if (profile) profile.styleNotes = publicStyleNotes(profile.styleNotes, profile.writingProfile) || null;
  return NextResponse.json({ profile, features });
}

export async function PUT(req) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });

  const body = await req.json();
  const data = {};

  for (const key of STRING_FIELDS) {
    if (key in body) {
      const v = body[key]?.toString().trim() || null;
      // Réinjectée à chaque génération de recommandations (voir buildPrompt
      // dans lib/editorial/recommendations.js) : on borne sa taille.
      data[key] = key === "editorialNote" && v ? v.slice(0, 500) : key === "leadIcp" && v ? v.slice(0, 800) : v;
    }
  }
  for (const [key, [min, max]] of Object.entries(INT_FIELDS)) {
    if (key in body) {
      data[key] = body[key] ? Math.min(max, Math.max(min, Number(body[key]) || min)) : null;
    }
  }
  for (const key of BOOL_FIELDS) {
    if (key in body) data[key] = Boolean(body[key]);
  }
  if ("postLanguage" in body) {
    if (!isLanguage(body.postLanguage)) return NextResponse.json({ error: "Langue non prise en charge." }, { status: 400 });
    data.postLanguage = body.postLanguage;
  }
  // Fin de l'onboarding (wizard de première connexion)
  if (body.onboarded === true) data.onboardedAt = new Date();

  // Client d'agence : pas de publication autonome, quoi qu'envoie l'écran
  if ("autoPublishThreshold" in data && data.autoPublishThreshold != null) {
    const u = await prisma.user.findUnique({ where: { id: userId }, select: { agencyId: true } });
    if (u?.agencyId) data.autoPublishThreshold = null;
  }

  // Notes libres et profil de rédaction : jamais écrits à la main dans styleNotes, toujours via le helper (le bloc compilé est préservé).
  if ("styleNotes" in data || "writingProfile" in body) {
    const current = await prisma.user.findUnique({ where: { id: userId }, select: { styleNotes: true, writingProfile: true, agencyId: true } });
    try {
      let next = current;
      let upd = {};
      // Client d'agence lié au profil maître : les champs imposés par l'agence ne se modifient pas ici, et le lien vient du profil
      // enregistré (jamais du corps de la requête, qui pourrait le retirer pour échapper aux verrous).
      if ("writingProfile" in body && current?.agencyId && linkedTo(current.agencyId, current.writingProfile)) {
        const ag = await prisma.agency.findUnique({ where: { id: current.agencyId }, select: { writingMaster: true } });
        if (ag?.writingMaster) {
          const master = asMaster(current.agencyId, ag.writingMaster);
          if (body.writingProfile === null) {
            if (!canUnlink(master)) return NextResponse.json({ error: "Votre agence impose certains réglages de rédaction : ils ne peuvent pas être retirés.", code: "locked_by_agency" }, { status: 400 });
          } else {
            const r = enforceOnClient(master, current.writingProfile, body.writingProfile);
            if (!r.ok) return NextResponse.json({ error: r.locked?.length ? `Réglages imposés par votre agence, non modifiables : ${r.locked.join(", ")}.` : `Profil de rédaction invalide : ${(r.errors ?? []).join(" ; ")}`, code: "locked_by_agency", locked: r.locked }, { status: 400 });
            body.writingProfile = r.profile;
          }
        }
      }
      if ("writingProfile" in body) { upd = withWritingProfile(next, body.writingProfile); next = { ...next, ...upd }; }
      if ("styleNotes" in data) { upd = { ...upd, ...withFreeNotes(next, data.styleNotes) }; }
      Object.assign(data, upd);
    } catch (e) {
      return NextResponse.json({ error: `Profil de rédaction invalide : ${e.message}`, code: "invalid_writing_profile" }, { status: 400 });
    }
  }

  const profile = await prisma.user.update({ where: { id: userId }, data, select: SELECT });
  // Les remarques qui contredisent un réglage structuré sont suspendues ; celles dont le conflit a disparu sont restaurées.
  let remarkChanges = null;
  if ("writingProfile" in body) {
    try { const r = await reconcileRemarks(userId, { profile: profile.writingProfile ?? null }); remarkChanges = { suspended: r.suspended, restored: r.restored }; } catch (e) { console.error("Réconciliation des remarques:", e); }
  }
  return NextResponse.json({ profile: { ...profile, styleNotes: publicStyleNotes(profile.styleNotes, profile.writingProfile) || null }, ...(remarkChanges ? { remarkChanges } : {}) });
}
