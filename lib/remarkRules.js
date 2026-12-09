import { prisma } from "./db";
import { MAX_REMARKS } from "./remarks";
import { planReconcile } from "./writingProfile/remarks.js";
import { classifyRemark, applyPatch } from "./writingProfile/conflicts.js";
import { withWritingProfile, asMaster, enforceOnClient, linkedTo } from "./writingProfile/index.js";

// Réconcilie les remarques d'un utilisateur avec son profil de rédaction : suspend celles qui contredisent un réglage structuré,
// restaure celles dont le conflit a disparu. À appeler après tout changement du profil de rédaction et après chaque ajout de remarque.
// Idempotent ; ne touche jamais lib/remarks.js ni le moteur (le moteur ne lit que PostRemark, la suspension en retire les lignes).
// → { suspended: [{ id (nouvelle ligne), text, reason, path }], restored: [texte], migratable: [...] }
export async function reconcileRemarks(userId, { profile } = {}) {
  const wp = profile !== undefined ? profile : (await prisma.user.findUnique({ where: { id: userId }, select: { writingProfile: true } }))?.writingProfile ?? null;
  const [remarks, suspended] = await Promise.all([
    prisma.postRemark.findMany({ where: { userId }, orderBy: { createdAt: "asc" }, select: { id: true, text: true, createdAt: true } }),
    prisma.postRemarkSuspended.findMany({ where: { userId }, select: { id: true, text: true, originalCreatedAt: true } }),
  ]);
  const plan = planReconcile({ remarks, suspended, profile: wp, max: MAX_REMARKS });
  if (plan.toSuspend.length || plan.toRestore.length) {
    const byId = new Map(suspended.map((s) => [s.id, s]));
    const known = new Set(suspended.map((s) => s.text.toLowerCase()));
    await prisma.$transaction([
      ...plan.toSuspend.flatMap((r) => [
        // Même texte déjà suspendu : on ne crée pas de doublon, la remarque active est simplement retirée.
        ...(known.has(r.text.toLowerCase()) ? [] : [prisma.postRemarkSuspended.create({ data: { userId, text: r.text, decision: r.decision, path: r.path, reason: r.reason, originalCreatedAt: r.createdAt } })]),
        prisma.postRemark.delete({ where: { id: r.id } }),
      ]),
      ...plan.toRestore.flatMap((id) => [
        prisma.postRemark.create({ data: { userId, text: byId.get(id).text, createdAt: byId.get(id).originalCreatedAt } }),
        prisma.postRemarkSuspended.delete({ where: { id } }),
      ]),
    ]);
  }
  const nowSuspended = plan.toSuspend.map((r) => ({ text: r.text, reason: r.reason, path: r.path, decision: r.decision }));
  const restored = plan.toRestore.map((id) => suspended.find((s) => s.id === id).text);
  return { suspended: nowSuspended, restored, migratable: plan.migratable };
}

// Remarques suspendues, pour l'affichage (badge « Remplacée par votre réglage … »).
export async function listSuspended(userId) {
  return prisma.postRemarkSuspended.findMany({ where: { userId }, orderBy: { suspendedAt: "asc" }, select: { id: true, text: true, decision: true, path: true, reason: true } });
}

// État en lecture seule (aucune écriture) : remarques suspendues et remarques migrables vers un réglage.
export async function remarkStatus(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { writingProfile: true } });
  const remarks = await prisma.postRemark.findMany({ where: { userId }, orderBy: { createdAt: "asc" }, select: { id: true, text: true, createdAt: true } });
  const { migratable } = planReconcile({ remarks, suspended: [], profile: user?.writingProfile ?? null, max: MAX_REMARKS });
  return { suspended: await listSuspended(userId), migratable };
}

// Déplace une remarque vers le réglage qu'elle exprime (ex : un hashtag vers Niveau 3 · Charte), puis la supprime de la liste.
// Mêmes garde-fous qu'un enregistrement de profil : un champ imposé par l'agence ne se modifie pas.
export async function migrateRemark(userId, remarkId) {
  const remark = await prisma.postRemark.findFirst({ where: { id: remarkId, userId }, select: { id: true, text: true } });
  if (!remark) return { error: "Remarque introuvable.", status: 404 };
  const cur = await prisma.user.findUnique({ where: { id: userId }, select: { styleNotes: true, writingProfile: true, agencyId: true } });
  if (!cur?.writingProfile) return { error: "Aucun réglage avancé enregistré : enregistrez d'abord vos réglages de rédaction.", status: 409, code: "no_profile" };
  const c = classifyRemark(remark.text, cur.writingProfile);
  if (c.decision !== "migrate") return { error: "Cette remarque ne correspond plus à un réglage à créer.", status: 409, code: "not_migratable" };
  let candidate = applyPatch(cur.writingProfile, c.patch);
  delete candidate.freeNotes;
  if (cur.agencyId && linkedTo(cur.agencyId, cur.writingProfile)) {
    const ag = await prisma.agency.findUnique({ where: { id: cur.agencyId }, select: { writingMaster: true } });
    if (ag?.writingMaster) {
      const r = enforceOnClient(asMaster(cur.agencyId, ag.writingMaster), cur.writingProfile, candidate);
      if (!r.ok) return { error: r.locked?.length ? `Réglage imposé par votre agence : ${r.locked.join(", ")}.` : "Réglage invalide.", status: 400, code: "locked_by_agency" };
      candidate = r.profile;
    }
  }
  let upd;
  try { upd = withWritingProfile(cur, candidate); } catch (e) { return { error: `Profil de rédaction invalide : ${e.message}`, status: 400 }; }
  await prisma.$transaction([prisma.user.update({ where: { id: userId }, data: upd }), prisma.postRemark.delete({ where: { id: remark.id } })]);
  const rec = await reconcileRemarks(userId, { profile: upd.writingProfile });
  return { ok: true, setting: c.setting, remarkChanges: { suspended: rec.suspended, restored: rec.restored } };
}
