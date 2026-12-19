import { prisma } from "./db";
import { notifyAgency, clientLabel } from "./agencyNotify";
import { reviewRuleOfAgency } from "./internalReview";
import { notifyExternalStep } from "./externalReview";
import { ruleForAccount } from "./reviewCircuitsCore";
import { evaluate, reminderDue, canApproveStep, isExternalStep } from "./reviewWorkflowCore";

// Relances du circuit de validation : un post « à valider » qui attend trop longtemps sur une étape relance ses validateurs, puis alerte
// les administrateurs. L'attente est comptée depuis le premier passage du planificateur sur l'étape (les posts arrivent « à valider » par
// de nombreuses voies, aucune ne date l'entrée). Une relance et une alerte par étape et par post, jamais plus. Au plus toutes les 15 minutes.
let lastRun = 0;
export async function runReviewReminders() {
  if (Date.now() - lastRun < 15 * 60 * 1000) return { skipped: true };
  lastRun = Date.now();
  const now = new Date();
  const agencies = await prisma.agency.findMany({ where: { requireInternalReview: true, OR: [{ reviewWorkflow: { not: null } }, { reviewCircuits: { not: null } }] }, select: { id: true, name: true } });
  let sent = 0;
  for (const { id: agencyId, name: agencyName } of agencies) {
    const rule = await reviewRuleOfAgency(agencyId);
    const members = await prisma.agencyMember.findMany({ where: { agencyId }, select: { userId: true, role: true } });
    const drafts = await prisma.draft.findMany({
      where: { status: "à valider", user: { agencyId } },
      select: { id: true, text: true, mentions: true, reviewFlow: true, user: { select: { id: true, name: true, companyName: true } } },
      take: 200,
    });
    for (const d of drafts) {
      const own = ruleForAccount(rule, d.user.id);
      if (!own.required || !own.workflow) continue;
      const ev = evaluate(own.workflow, d);
      if (!ev.current) continue;
      const step = ev.current.step;
      let flow = d.reviewFlow ?? {};
      // Première fois qu'on voit ce post sur cette étape : on démarre le décompte
      if (!flow.waitingSince || flow.step !== step.id) {
        flow = { ...flow, step: step.id, waitingSince: now.toISOString(), reminded: null, escalated: null };
        await prisma.draft.update({ where: { id: d.id }, data: { reviewFlow: flow } });
        // Étape confiée à une personne extérieure : elle reçoit son lien dès que le post arrive sur l'étape
        if (isExternalStep(step)) await notifyExternalStep(agencyId, step.externalId, agencyName);
        continue;
      }
      const due = reminderDue(step, flow, now);
      if (!due) continue;
      const reviewers = members.filter((m) => canApproveStep({ ...step, userIds: step.userIds }, { userId: m.userId, role: m.role }, [])).map((m) => m.userId);
      const admins = members.filter((m) => m.role === "owner" || m.role === "admin").map((m) => m.userId);
      const label = clientLabel(d.user);
      if (due === "remind" && isExternalStep(step)) {
        // Rappel à la personne extérieure elle-même (elle n'a pas de cloche)
        if (await notifyExternalStep(agencyId, step.externalId, agencyName)) sent += 1;
        flow = { ...flow, reminded: now.toISOString() };
      } else if (due === "remind") {
        sent += await notifyAgency({ agencyId, clientId: d.user.id, kind: "review_reminder", view: "queue", userIds: reviewers, title: `Rappel : un post attend votre validation (${label})`, body: `Étape « ${step.name} ».` });
        flow = { ...flow, reminded: now.toISOString() };
      } else {
        sent += await notifyAgency({ agencyId, clientId: d.user.id, kind: "review_escalation", view: "queue", userIds: admins, title: `Post en attente depuis longtemps (${label})`, body: `Étape « ${step.name} » toujours sans validation.` });
        flow = { ...flow, escalated: now.toISOString(), reminded: flow.reminded ?? now.toISOString() };
      }
      await prisma.draft.update({ where: { id: d.id }, data: { reviewFlow: flow } });
    }
  }
  return { sent };
}
