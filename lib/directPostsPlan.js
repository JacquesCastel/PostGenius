import { cleanImageRef } from "./imageRef.js";
import { NETWORKS } from "./networks.js";
import { sanitizeMentions } from "./mentions.js";
import { cleanPoll, cleanSlides } from "./postExtras.js";
import { normalizeMood } from "./moods.js";
import { parseYouTubeId, youtubeWatchUrl } from "./youtube.js";

// Programmation directe : des posts déjà rédigés, sans passer par la génération. Un « élément » = une idée publiée sur un ou plusieurs canaux,
// chacun avec son texte. Fonctions de validation et de plan sans accès base (testables), puis création.
export const LINKEDIN_MAX = 3000;
export const MAX_ITEMS = 60;
const ORG = /^urn:li:organization:\d+$/;

// Canal : "linkedin_person", "linkedin_org:urn:li:organization:123" ou "instagram" (Facebook s'ajoutera ici).
export function parseChannel(c) {
  const s = String(c ?? "");
  if (s === "linkedin_person") return { kind: "linkedin", target: "person" };
  if (s.startsWith("linkedin_org:") && ORG.test(s.slice(13))) return { kind: "linkedin", target: s.slice(13) };
  if (s === "instagram") return { kind: "network", network: "instagram" };
  return null;
}

// Valide un élément et renvoie { item } ou { error }. `now` est injectable pour les tests.
// Compléments d'un post LinkedIn écrit avec l'IA (écran « Écrire ») : version d'origine, sujet, humeur, mentions, sondage, premier commentaire.
export function cleanExtras(c, text) {
  const mentions = sanitizeMentions(c?.mentions).filter((m) => text.includes(`@${m.name}`));
  const poll = cleanPoll(c?.poll);
  const slides = cleanSlides(c?.documentSlides);
  const firstComment = typeof c?.firstComment === "string" ? c.firstComment.trim().slice(0, 1250) : "";
  return {
    generatedText: typeof c?.generatedText === "string" && c.generatedText.trim() ? c.generatedText.slice(0, 3000) : null,
    theme: typeof c?.theme === "string" ? c.theme.trim().slice(0, 1500) : "",
    mood: normalizeMood(c?.mood),
    mentions: mentions.length ? JSON.stringify(mentions) : null,
    poll: poll ? JSON.stringify(poll) : null,
    firstComment: firstComment || null,
    documentSlides: slides.length ? JSON.stringify(slides) : null,
    videoUrl: typeof c?.videoUrl === "string" && c.videoUrl.trim() ? c.videoUrl.trim() : null, // validée au moment de l'enregistrement (propriétaire)
    youtubeUrl: parseYouTubeId(c?.youtubeUrl) ? youtubeWatchUrl(parseYouTubeId(c.youtubeUrl)) : null,
  };
}

export function cleanDirectItem(raw, { now = new Date() } = {}) {
  const chans = Array.isArray(raw?.channels) ? raw.channels : [];
  if (!chans.length) return { error: "Choisissez au moins un canal." };
  const seen = new Set();
  const channels = [];
  for (const c of chans) {
    const p = parseChannel(c?.channel);
    if (!p) return { error: "Canal inconnu." };
    const key = c.channel;
    if (seen.has(key)) return { error: "Un canal est choisi deux fois." };
    seen.add(key);
    const text = String(c?.text ?? "").replace(/\r\n/g, "\n").trim();
    const max = p.kind === "linkedin" ? LINKEDIN_MAX : NETWORKS[p.network].maxChars;
    const label = p.kind === "linkedin" ? "LinkedIn" : NETWORKS[p.network].label;
    if (text.length < 3) return { error: `Le texte ${label} est vide.` };
    if (text.length > max) return { error: `Le texte ${label} dépasse ${max} caractères.` };
    // Heure propre au canal (facultative) : sinon celle du post
    let at = null;
    if (c?.scheduledAt) {
      at = new Date(c.scheduledAt);
      if (isNaN(at)) return { error: `Date ${label} invalide.` };
      if (at <= now && raw?.asDraft !== true) return { error: `La date ${label} doit être dans le futur.` };
    }
    // Cadrage propre au canal (facultatif) : une image recadrée enregistrée par l'application, sinon l'image commune
    const own = c?.imageUrl ? cleanImageRef(c.imageUrl) : null;
    if (own === false) return { error: `Image ${label} invalide : recadrez-la depuis l'écran.` };
    channels.push({ ...p, channel: key, text, scheduledAt: at, imageUrl: own || null, ...(p.kind === "linkedin" ? { extras: cleanExtras(c, text) } : {}) });
  }
  const imageUrl = cleanImageRef(raw?.imageUrl);
  if (imageUrl === false) return { error: "Image invalide : importez-la depuis l'écran." };
  if (channels.some((c) => c.network === "instagram" && !(c.imageUrl || imageUrl))) return { error: "Instagram exige une image." };
  const asDraft = raw?.asDraft === true;
  let scheduledAt = null;
  if (!asDraft) {
    const d = new Date(raw?.scheduledAt);
    if (isNaN(d)) return { error: "Date de programmation invalide." };
    if (d <= now) return { error: "La date de programmation doit être dans le futur." };
    scheduledAt = d;
  }
  return { item: { channels, imageUrl: imageUrl ?? null, scheduledAt, asDraft, validate: raw?.validate === true } };
}

// Plan de création d'un élément : un brouillon par canal LinkedIn ; un réseau (Instagram) part avec le premier post LinkedIn,
// ou devient un post « Instagram seulement » s'il n'y a pas de LinkedIn. Fonction pure.
export function planDirectItem(item) {
  const li = item.channels.filter((c) => c.kind === "linkedin");
  const nets = item.channels.filter((c) => c.kind === "network");
  const status = item.asDraft ? "brouillon" : item.validate ? "à valider" : "programmé";
  const when = (c) => (item.asDraft ? null : c.scheduledAt ?? item.scheduledAt);
  const drafts = li.map((c) => ({ target: c.target, text: c.text, scheduledAt: when(c), networks: [], extras: c.extras ?? null, imageUrl: c.imageUrl ?? item.imageUrl }));
  for (const n of nets) {
    const at = when(n);
    // Instagram part avec le premier post LinkedIn quand l'heure est la même ; sinon (heure propre, ou pas de LinkedIn) c'est un post « Instagram seulement »
    // Même heure ET même image : le réseau part avec le post LinkedIn. Image recadrée à part : post « Instagram seulement » avec son image.
    const img = n.imageUrl ?? item.imageUrl;
    if (drafts.length && (at?.getTime() ?? null) === (drafts[0].scheduledAt?.getTime() ?? null) && img === drafts[0].imageUrl) drafts[0].networks.push({ network: n.network, text: n.text });
    else drafts.push({ target: n.network, text: n.text, scheduledAt: at, networks: [], imageUrl: img });
  }
  return drafts.map((d) => ({ ...d, status, imageUrl: d.imageUrl ?? item.imageUrl }));
}
