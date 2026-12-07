// Planificateur local : vérifie chaque minute les posts programmés à publier.
// Fonctionne en dev (npm run dev) et sur un serveur Node persistant (npm start).
// Sur Vercel (serverless), c'est Vercel Cron qui appelle /api/cron/publish-due
// (voir vercel.json) — ce fichier est alors sans effet durable, sans danger.

export async function register() {
  // Configuration à vérifier en production : sans elle, des fonctions échouent silencieusement côté utilisateur
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "production") {
    if (!process.env.CRON_SECRET) console.warn("[config] CRON_SECRET absent : la route /api/cron/publish-due refuse tous les appels externes en production (le planificateur interne n'est pas concerné).");
    if (!process.env.SMTP_HOST) console.warn("[config] SMTP_HOST absent : aucun e-mail ne partira (invitations d'équipe, liens de validation client, notifications, mot de passe oublié).");
    if (!process.env.APP_URL || /localhost|127\.0\.0\.1/.test(process.env.APP_URL)) console.warn("[config] APP_URL absent ou local : les liens envoyés (validation client, rapports, invitations) pointeront vers une mauvaise adresse.");
  }
  // Coupe-circuit de l'IA (interrupteur du tableau de bord technique) : un seul point pour tous les appels Anthropic / OpenAI
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { installAiGuard } = await import("./lib/aiGuard");
    installAiGuard();
  }
  // Registre de consommation IA : conservation limitée à 400 jours (lib/aiLedger.js)
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { purgeAiCalls } = await import("./lib/aiLedger");
    const run = () => purgeAiCalls().catch((e) => console.error("[ai-ledger] purge", e));
    setTimeout(run, 120_000);
    setInterval(run, 24 * 3600_000);
  }
  // Plafonds de dépense à vérifier en production
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "production") {
    if (!process.env.AGENCY_AI_MONTHLY_BUDGET_EUR) console.warn("[config] AGENCY_AI_MONTHLY_BUDGET_EUR absent : aucun plafond de dépense IA par agence (à activer avant l'ouverture commerciale). Le plafond global quotidien reste actif (AI_DAILY_BUDGET_EUR, 20 € par défaut).");
  }
  // Transcriptions de vidéos : effacées au plus tard après 24 h, même si personne n'envoie rien dans l'intervalle
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { purgeMediaJobs } = await import("./lib/mediaJobs");
    const run = () => purgeMediaJobs().catch((e) => console.error("[media] nettoyage", e));
    setTimeout(run, 60_000);
    setInterval(run, 30 * 60_000);
  }
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.DISABLE_LOCAL_SCHEDULER !== "1") {
    const { runDuePublications } = await import("./lib/scheduler");
    setInterval(() => {
      runDuePublications().catch((e) => console.error("[scheduler]", e));
    }, 60_000);
    console.log("[scheduler] Planificateur local démarré (vérification chaque minute)");
  }
}
