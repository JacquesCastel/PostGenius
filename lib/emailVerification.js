import { prisma } from "./db";
import { sendMail } from "./mailer";
import { verifyEmailMail } from "./authEmails";
import { newVerificationToken, EMAIL_VERIFY_TTL_MS } from "./accountSecurity";

// Crée un lien de confirmation (les précédents sont invalidés) et l'envoie. Ne lève jamais : un échec d'envoi est journalisé.
export async function sendVerificationEmail(user) {
  const { token, tokenHash } = newVerificationToken();
  await prisma.emailVerificationToken.deleteMany({ where: { userId: user.id, usedAt: null } });
  await prisma.emailVerificationToken.create({ data: { userId: user.id, tokenHash, expiresAt: new Date(Date.now() + EMAIL_VERIFY_TTL_MS) } });
  const link = `${process.env.APP_URL || "http://localhost:3000"}/verify-email?token=${token}`;
  let sent = false;
  try {
    sent = await sendMail({ kind: "verification-email", to: user.email, ...verifyEmailMail(link) });
  } catch (e) {
    console.error("[mail] confirmation d'adresse :", e.message);
  }
  if (!sent) console.log(`\nSMTP non configuré — lien de confirmation d'adresse : ${link}\n`);
  return sent;
}
