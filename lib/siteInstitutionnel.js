// Pages institutionnelles du nouveau site : /a-propos et /legal. Elles engagent l'éditeur (identité, responsabilité) :
// elles ne s'ouvrent que si l'interrupteur est posé ET si plus aucun champ à compléter ne reste (sinon 404, même interrupteur posé).
import { ouvert } from "./sitePreview.js";
export const MARQUEUR_A_COMPLETER = /\[\s*À COMPLÉTER|À compléter/i;

export const aProposOuvert = (env = process.env, manquants = []) => ouvert(env, "SITE_APROPOS") && manquants.length === 0;
export const legalOuvert = (env = process.env, textes = []) => ouvert(env, "SITE_LEGAL") && !textes.some((t) => MARQUEUR_A_COMPLETER.test(String(t ?? "")));
export const textesALegalCompleter = (textes = []) => textes.filter((t) => MARQUEUR_A_COMPLETER.test(String(t ?? ""))).length;
