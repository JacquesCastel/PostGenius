// Notation des leads par règles fixes, SANS intelligence artificielle : aucune donnée d'une personne tierce ne quitte le serveur de Vercéa.
// Le commentaire et le poste sont comparés aux critères de l'utilisateur (sa cible et son « bon lead ») par simple recherche de mots.

const STOP = new Set(("dans avec pour sans sous chez entre vers leur leurs nous vous elle elles ils des les une aux par sur qui que quoi dont mais donc plus tout tous toute toutes tres tres " +
  "etre avoir fait faire sont cette cet ces son ses mes tes notre votre vos nos veulent veut peut peuvent bon lead leads client clients cible personne personnes professionnel professionnels " +
  "entreprise entreprises france francais francaise ayant avoir comme aussi alors ainsi cela celui celle ceux the and for with").split(/\s+/));

export const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

// Mots utiles d'un critère : minuscules, sans accent, sans mots vides, 4 lettres au moins, sans pluriel simple
export function keywords(text) {
  const out = new Set();
  for (const w of norm(text).split(/[^a-z0-9]+/)) {
    if (w.length < 4 || STOP.has(w)) continue;
    out.add(w.length > 5 && w.endsWith("s") ? w.slice(0, -1) : w);
  }
  return [...out];
}

const hits = (haystack, words) => words.filter((w) => haystack.includes(w));

// Signaux forts dans un commentaire : besoin, question sur l'offre, demande de contact
const SIGNALS = [
  [/\b(devis|tarif|prix|combien|budget|abonnement)\b/, "demande un prix ou un devis"],
  [/\b(contactez|contacter|contact|rappel|appel|rendez-?vous|rdv|echanger|discuter|message prive|mp)\b/, "souhaite être contactée"],
  [/\b(besoin|cherche|recherche|cherchons|recherchons|souhaite|aimerais|voudrais|interesse|interessee|interessant)\b/, "exprime un besoin ou un intérêt"],
  [/\b(comment|pouvez-?vous|peut-?on|proposez-?vous|existe-?t-?il)\b|\?/, "pose une question"],
];

export function commentSignal(text) {
  const t = norm(text);
  for (const [re, label] of SIGNALS) if (re.test(t)) return label;
  return null;
}

// Renvoie { level, reason } : toujours une explication appuyée sur ce qu'on sait réellement de la personne.
export function scoreByRules(lead, criteria) {
  const words = keywords(criteria);
  const profile = norm([lead.headline, lead.company].filter(Boolean).join(" "));
  const known = Boolean(profile);
  const matched = hits(profile, words);
  const signal = commentSignal(lead.commentText);
  let points = 0;
  if (matched.length >= 2) points += 3;
  else if (matched.length === 1) points += 2;
  if (signal) points += 2;
  else if (lead.commentText && norm(lead.commentText).length > 80) points += 1; // un vrai commentaire développé, pas un simple « bravo »
  const level = points >= 5 ? "excellent" : points >= 3 ? "bon" : points >= 1 ? "moyen" : "faible";
  const parts = [];
  if (matched.length) parts.push(`son poste ou son entreprise correspond à vos critères (${matched.slice(0, 3).join(", ")})`);
  else if (known) parts.push("son poste ou son entreprise ne correspond pas clairement à vos critères");
  else parts.push("son poste et son entreprise ne sont pas connus");
  if (signal) parts.push(`dans son commentaire, elle ${signal}`);
  const reason = parts.join(" ; ");
  return { level, reason: reason.charAt(0).toUpperCase() + reason.slice(1) + "." };
}

// Premier message d'approche écrit à partir d'un modèle fixe : l'utilisateur le relit, l'adapte et l'envoie lui-même.
export function approachByRules({ lead, sender, firstName }) {
  const signal = commentSignal(lead.commentText);
  const excerpt = lead.commentText ? lead.commentText.replace(/\s+/g, " ").trim().slice(0, 140) : "";
  const who = [sender?.companyName, sender?.headline].filter(Boolean)[0];
  const lines = [
    `Bonjour${firstName ? " " + firstName : ""},`,
    excerpt ? `Merci pour votre commentaire sur mon post : « ${excerpt}${lead.commentText.length > 140 ? "…" : ""} ».` : "Merci d'avoir réagi à mon post.",
    signal ? `Il me semble que votre sujet rejoint ce que je fais${who ? " chez " + who : ""}. Seriez-vous disponible pour en discuter quelques minutes ?` : `Si le sujet vous intéresse, je serais ravi d'en discuter avec vous${who ? " (" + who + ")" : ""}.`,
    "Bien cordialement",
  ];
  return {
    signal: signal ? `Dans son commentaire, elle ${signal}.` : excerpt ? "Son commentaire est une marque d'intérêt, sans demande précise." : "Aucun commentaire à reprendre.",
    probleme: lead.headline ? `Poste indiqué : ${lead.headline}. À vous de relier votre offre à ses enjeux.` : "Poste inconnu : complétez la fiche si vous le connaissez.",
    message: lines.join("\n\n"),
  };
}
