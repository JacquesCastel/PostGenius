// Anciennes adresses d'articles (slug) renvoyées vers l'adresse actuelle, pour que les liens déjà partagés (LinkedIn, e-mails, Google) restent valables.
// À compléter chaque fois qu'un slug est modifié dans l'administration : ancien slug → slug actuel (sans « /blog/»).
export const ANCIENS_SLUGS = {
  "nouveau-pilotez-linkeepost-depuis-claude-chatgpt-codex-ou-cursor": "nouveau-pilotez-vercea-depuis-claude-chatgpt-codex-ou-cursor",
  "c-est-quoi-linkeepost-l-outil-qui-pilote-votre-presence-linkedin": "c-est-quoi-vercea-l-outil-qui-pilote-votre-presence-linkedin",
};

export const slugActuel = (slug) => (Object.prototype.hasOwnProperty.call(ANCIENS_SLUGS, slug) ? ANCIENS_SLUGS[slug] : null);
