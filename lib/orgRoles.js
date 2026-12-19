// Rôles d'un utilisateur dans une organisation (agence aujourd'hui, offre Entreprise demain) et droits qui en découlent.
// UNE seule table : ni les routes ni les écrans ne doivent coder un rôle en dur. Fonctions pures, testées dans scripts/org-roles.test.mjs.
//
//   owner     propriétaire (souscripteur) : tout, facturation comprise ; au moins un par organisation
//   admin     administrateur : équipe et journal d'audit, sans la facturation
//   editor    éditeur : rédige, programme, publie (l'ancien « member » est un éditeur)
//   validator validateur : relit et valide ; ne modifie rien d'autre (la validation arrive dans la tranche suivante)
//   reader    lecteur : consulte posts et résultats, ne modifie rien

export const ROLES = {
  owner: "Propriétaire",
  admin: "Administrateur",
  editor: "Éditeur",
  validator: "Validateur",
  reader: "Lecteur",
};

// Rôles que le propriétaire peut attribuer, et ceux qu'un administrateur peut attribuer (jamais « administrateur » ni « propriétaire »)
export const ASSIGNABLE_BY_OWNER = ["admin", "editor", "validator", "reader"];
export const ASSIGNABLE_BY_ADMIN = ["editor", "validator", "reader"];

const PERMISSIONS = {
  "members.manage": ["owner", "admin"], // inviter, retirer, changer un rôle
  "audit.read": ["owner", "admin"],
  "dashboard.read": ["owner", "admin"], // tableau de bord de l'organisation (résultats par page et par voix)
  "billing.manage": ["owner"],
  "security.manage": ["owner", "admin"], // imposer la double authentification, la réinitialiser pour un membre
  "review.configure": ["owner", "admin"], // activer la règle « aucun post sans validation »
  "review.bypass": ["owner", "admin"], // valider en urgence, sans passer par le circuit (inscrit dans le journal d'audit)
  "posts.review": ["owner", "admin", "validator"], // valider ou demander une modification (quand la règle est active)
  "posts.write": ["owner", "admin", "editor"], // rédiger, modifier, programmer, publier, supprimer
  "posts.read": ["owner", "admin", "editor", "validator", "reader"],
};

// Ancien vocabulaire : « member » = éditeur. Un rôle inconnu n'a AUCUN droit (jamais d'accès par défaut).
export function normalizeRole(role) {
  if (role === "member") return "editor";
  return Object.prototype.hasOwnProperty.call(ROLES, role) ? role : null;
}

export const roleLabel = (role) => ROLES[normalizeRole(role)] ?? "Rôle inconnu";

export function can(role, permission) {
  const r = normalizeRole(role);
  return Boolean(r && PERMISSIONS[permission]?.includes(r));
}

// Rôle limité à la lecture : le middleware refuse alors toute modification (sauf déconnexion et ouverture d'un client)
export const isReadOnlyRole = (role) => Boolean(normalizeRole(role)) && !can(role, "posts.write");

// Qui peut attribuer quel rôle à quelqu'un d'autre ? Le propriétaire n'est jamais modifiable ici.
export function canAssign(actorRole, targetCurrentRole, newRole) {
  const actor = normalizeRole(actorRole);
  const target = normalizeRole(targetCurrentRole);
  if (!actor || !target || target === "owner") return false;
  if (actor === "owner") return ASSIGNABLE_BY_OWNER.includes(newRole) && target !== "owner";
  if (actor === "admin") return target !== "admin" && ASSIGNABLE_BY_ADMIN.includes(newRole);
  return false;
}

// Qui peut retirer quelqu'un ? Le propriétaire retire tout sauf lui-même ; un administrateur ne retire que les rôles inférieurs.
export function canRemove(actorRole, targetRole) {
  const actor = normalizeRole(actorRole);
  const target = normalizeRole(targetRole);
  if (!actor || !target || target === "owner") return false;
  if (actor === "owner") return true;
  if (actor === "admin") return target !== "admin";
  return false;
}
