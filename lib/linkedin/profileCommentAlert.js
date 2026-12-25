import { prisma } from "../db";
import { sendOnce } from "../lifecycleEmails";
import { profileCommentsMail } from "../teamEmails";
import { notifyOwn } from "../ownNotify";
import { sendPushToUser } from "../push";

// Alerte « nouveaux commentaires » du profil personnel, pour les comptes hors agence. Elle s'appuie sur le relevé quotidien des statistiques
// (un seul passage par compte et par jour : aucun appel LinkedIn de plus) : si le total de commentaires a augmenté depuis le relevé précédent,
// la personne est prévenue par la boîte de réception, une notification et un e-mail. Un message par jour au plus (clé du jour).
// LinkedIn ne transmet pas le texte ni l'auteur : on ne donne que le nombre. Ne lève jamais.
export async function alertProfileComments(userId, { day, comments }) {
  try {
    if (!Number.isFinite(comments)) return { skipped: "no-total" };
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true, agencyId: true, emailOptOut: true, disabled: true } });
    if (!user || user.disabled || user.agencyId) return { skipped: "not-eligible" };
    const prev = await prisma.statSnapshot.findFirst({ where: { userId, detailed: true, day: { lt: day }, comments: { not: null } }, orderBy: { day: "desc" }, select: { comments: true } });
    if (!prev) return { skipped: "first-snapshot" }; // premier relevé : rien à comparer, on ne notifie pas l'historique
    const added = comments - prev.comments;
    if (added <= 0) return { skipped: "no-new" };
    const word = `${added} nouveau${added > 1 ? "x" : ""} commentaire${added > 1 ? "s" : ""}`;
    await notifyOwn(userId, { kind: "profile_comment", title: `${word} sur vos posts LinkedIn`, body: "Ouvrez LinkedIn pour les lire et y répondre.", view: "stats" });
    await sendPushToUser(userId, { title: `${word} sur vos posts LinkedIn`, body: "Ouvrez LinkedIn pour les lire et y répondre.", url: "/app?view=stats", tag: "profile-comments" }).catch(() => {});
    if (!user.emailOptOut) await sendOnce(user, `profile_comments:${day}`, profileCommentsMail({ user, added, total: comments }));
    return { added };
  } catch (e) {
    console.warn("[profile-comments]", e.message);
    return { error: e.message };
  }
}
