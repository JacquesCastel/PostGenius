import { prisma } from "./db";

// Boîte de réception d'une personne hors agence (voir UserNotification). Jamais bloquant : un échec ne casse pas l'action qui l'a déclenchée.
export const OWN_NOTIFICATION_DAYS = 60;

export async function notifyOwn(userId, { kind, title, body = null, view = null, postUrl = null, commentUrn = null }) {
  try {
    await prisma.userNotification.create({ data: { userId, kind, title, body, view, postUrl, commentUrn } });
    // Ménage au passage : les plus anciennes disparaissent après 60 jours
    await prisma.userNotification.deleteMany({ where: { userId, createdAt: { lt: new Date(Date.now() - OWN_NOTIFICATION_DAYS * 86400000) } } });
    return true;
  } catch (e) {
    console.error("[boîte de réception] échec :", e.message);
    return false;
  }
}
