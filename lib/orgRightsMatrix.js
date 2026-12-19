// Tableau « Droit × rôle » de l'écran Organisation > Types d'utilisateurs. Généré depuis la table de droits (lib/orgRoles.js) :
// aucun droit n'est recodé ici, l'écran ne peut donc pas diverger de ce que les routes appliquent. Module pur, testé avec node seul.
import { can, ROLES } from "./orgRoles.js";

export const MATRIX_ROLES = ["owner", "admin", "editor", "validator", "reader"];

// [libellé, droits requis (un seul suffit à compter la ligne comme « Oui »)]
export const MATRIX_ROWS = [
  ["Gérer les membres et les rôles", ["members.manage"]],
  ["Sécurité de l'organisation", ["security.manage"]],
  ["Journal d'audit et résultats de l'organisation", ["audit.read", "dashboard.read"]],
  ["Facturation et abonnement", ["billing.manage"]],
  ["Régler le circuit de validation", ["review.configure"]],
  ["Valider en urgence, sans le circuit", ["review.bypass"]],
  ["Rédiger, programmer et publier un post", ["posts.write"]],
  ["Valider ou demander une modification", ["posts.review"]],
  ["Voir les posts", ["posts.read"]],
];

export function rightsMatrix() {
  return {
    roles: MATRIX_ROLES.map((r) => ({ id: r, label: ROLES[r] })),
    rows: MATRIX_ROWS.map(([label, perms]) => ({ label, cells: MATRIX_ROLES.map((r) => perms.every((p) => can(r, p))) })),
  };
}
