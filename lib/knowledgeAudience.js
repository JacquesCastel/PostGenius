import { prisma } from "./db";
import { getSessionData } from "./sessionToken";

// Droits d'usage des sources de connaissance dans une organisation (offre Entreprise).
// Trois niveaux : « all » (tout le monde, défaut), « authors » (auteurs, administrateurs, propriétaire), « admins » (administrateurs et propriétaire).
// `audiences` = liste des niveaux qu'une personne a le droit d'utiliser ; nul = aucune restriction (compte hors organisation : comportement historique).

export const AUDIENCES = { all: "Toute l'équipe", authors: "Auteurs et administrateurs", admins: "Administrateurs seulement" };
export const AUDIENCE_KEYS = Object.keys(AUDIENCES);
export const isAudience = (a) => Object.prototype.hasOwnProperty.call(AUDIENCES, a);

// Niveaux utilisables selon le rôle dans l'organisation. Éditeur (ou ancien « member ») = auteur ; validateur et lecteur ne rédigent pas.
export function audiencesForRole(role) {
  if (role === "owner" || role === "admin") return ["all", "authors", "admins"];
  if (role === "editor" || role === "member") return ["all", "authors"];
  return ["all"];
}
export const canManageAudience = (role) => role === "owner" || role === "admin";

// Rédaction automatique, sans personne derrière (campagnes, propositions d'éléments de langage) : seules les sources ouvertes à toute l'équipe servent.
export const AUTOMATIC_AUDIENCES = ["all"];

// Niveaux utilisables par la personne connectée sur le compte courant (page, voix ou compte). Nul = pas de restriction.
export async function audiencesForRequest(req) {
  try {
    const data = await getSessionData(req);
    if (!data?.userId) return null;
    const m = await prisma.agencyMember.findUnique({ where: { userId: data.userId }, select: { role: true } });
    return m ? audiencesForRole(m.role) : null;
  } catch {
    return AUTOMATIC_AUDIENCES; // en cas de doute, le niveau le plus prudent
  }
}

// Personne connectée et son rôle dans l'organisation : { userId, role } ; role nul hors organisation. Nul si personne n'est connecté.
export async function actorForRequest(req) {
  try {
    const data = await getSessionData(req);
    if (!data?.userId) return null;
    const m = await prisma.agencyMember.findUnique({ where: { userId: data.userId }, select: { role: true } });
    return { userId: data.userId, role: m?.role ?? null };
  } catch {
    return null;
  }
}

// Même chose pour une personne connue (route d'organisation) : { role } → niveaux, ou nul hors organisation
export const audiencesOf = (member) => (member ? audiencesForRole(member.role) : null);
