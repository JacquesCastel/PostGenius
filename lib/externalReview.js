import { prisma } from "./db";
import { sendMail } from "./mailer";
import { buildEmail } from "./emailLayout";
import { reviewRuleOfAgency } from "./internalReview";
import { ruleForAccount } from "./reviewCircuitsCore";
import { isExternalToken, linkState, stepFor, expiryFrom } from "./externalReviewCore";

const base = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const externalUrl = (token) => `${base()}/relecture/${token}`;

// Personne extérieure derrière un lien : nulle si le lien est inconnu, révoqué ou expiré (le motif est renvoyé pour le message affiché)
export async function findExternalReviewer(token) {
  if (!isExternalToken(token)) return { state: "unknown", reviewer: null };
  const reviewer = await prisma.externalReviewer.findUnique({ where: { token }, include: { agency: { select: { id: true, name: true } } } });
  const state = linkState(reviewer);
  return { state, reviewer: state === "active" ? reviewer : null };
}

// Posts « à valider » dont l'étape en cours est confiée à cette personne, avec l'étape
export async function postsForReviewer(reviewer) {
  const rule = await reviewRuleOfAgency(reviewer.agencyId);
  const drafts = await prisma.draft.findMany({
    where: { status: "à valider", user: { agencyId: reviewer.agencyId } },
    select: { id: true, userId: true, text: true, mentions: true, imageUrl: true, target: true, scheduledAt: true, reviewFlow: true, user: { select: { id: true, name: true, companyName: true } } },
    orderBy: [{ scheduledAt: "asc" }, { createdAt: "asc" }],
    take: 300,
  });
  const out = [];
  for (const d of drafts) {
    const r = ruleForAccount(rule, d.userId);
    if (!r.required) continue;
    const hit = stepFor(r.workflow, d, reviewer.id);
    if (hit) out.push({ draft: d, step: hit.step, ev: hit.ev, workflow: r.workflow });
  }
  return out;
}

export function reviewerMail({ reviewer, agencyName, count }) {
  const from = agencyName || "Une organisation";
  return buildEmail({
    subject: `${from} — un post LinkedIn attend votre relecture`,
    eyebrow: from,
    title: count > 1 ? `${count} posts attendent votre relecture` : "Un post attend votre relecture",
    preheader: `${from} vous demande de relire un post LinkedIn avant publication.`,
    paragraphs: [
      `Bonjour ${esc(reviewer.name)},`,
      `<strong>${esc(from)}</strong> vous demande de relire un post LinkedIn avant sa publication : vous pouvez le valider, ou demander une modification en précisant laquelle. Aucun compte à créer.`,
      `Ce lien est personnel et valable ${Math.round((new Date(reviewer.expiresAt ?? Date.now()) - Date.now()) / 86400000) || 30} jours. Ne le transmettez pas : il ne donne accès qu'aux posts qui vous sont confiés.`,
    ],
    cta: { label: "Relire le post", url: externalUrl(reviewer.token) },
  });
}

export async function sendReviewerMail({ reviewer, agencyName, count = 1 }) {
  try {
    return await sendMail({ kind: "relecture-externe", to: reviewer.email, ...reviewerMail({ reviewer, agencyName, count }) });
  } catch (e) {
    console.error("[relecture-externe] envoi e-mail échoué :", e.message);
    return false;
  }
}

// Prévient la personne extérieure qu'un post vient d'arriver sur son étape (appelé par le planificateur, à la première vue du post sur cette étape)
export async function notifyExternalStep(agencyId, externalId, agencyName) {
  const reviewer = await prisma.externalReviewer.findFirst({ where: { id: externalId, agencyId } });
  if (!reviewer || linkState(reviewer) !== "active") return false;
  return sendReviewerMail({ reviewer, agencyName, count: 1 });
}

export { expiryFrom };
