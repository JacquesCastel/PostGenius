// Pages ajoutées par la refonte du site commercial. Fermées (404) tant que leur interrupteur, SITE_V2 ou SITE_PREVIEW n'est pas posé.
import { ouvert } from "./sitePreview.js";
export const consultantsOuvert = (env = process.env) => ouvert(env, "SITE_CONSULTANTS");
export const demosOuvert = (env = process.env) => ouvert(env, "SITE_DEMOS");
export const entreprisesOuvert = (env = process.env) => ouvert(env, "SITE_ENTREPRISES");
