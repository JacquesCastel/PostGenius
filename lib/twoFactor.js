import { prisma } from "./db";
import { decryptToken } from "./crypto";
import { verifyTotp, cleanCode, consumeRecoveryCode, isRecoveryShape } from "./totp";

// Second facteur d'un compte : vérifie un code de l'application ou un code de secours et en garde la trace (anti-rejeu, usage unique).
// Renvoie { ok, via: "totp" | "recovery", recoveryLeft? }. Ne lève jamais pour un code faux.
export async function checkSecondFactor(user, input) {
  if (!user?.totpSecret || !user.totpEnabledAt) return { ok: false };
  const secret = decryptToken(user.totpSecret);
  if (!secret) return { ok: false }; // clé de chiffrement changée : le compte doit être réinitialisé par un administrateur
  if (cleanCode(input)) {
    const v = verifyTotp(secret, input, { lastStep: user.totpLastStep });
    if (!v.ok) return { ok: false };
    // Mise à jour conditionnelle : deux requêtes simultanées avec le même code ne passent pas toutes les deux
    const upd = await prisma.user.updateMany({ where: { id: user.id, OR: [{ totpLastStep: null }, { totpLastStep: { lt: v.step } }] }, data: { totpLastStep: v.step } });
    return upd.count === 1 ? { ok: true, via: "totp" } : { ok: false };
  }
  if (isRecoveryShape(input)) {
    const left = consumeRecoveryCode(user.totpRecovery, input);
    if (!left) return { ok: false };
    const upd = await prisma.user.updateMany({ where: { id: user.id, totpRecovery: { equals: user.totpRecovery } }, data: { totpRecovery: left } });
    return upd.count === 1 ? { ok: true, via: "recovery", recoveryLeft: left.length } : { ok: false };
  }
  return { ok: false };
}

