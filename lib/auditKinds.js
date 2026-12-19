// Journal d'audit d'une organisation : types d'événements et mise en forme. Fonctions pures, testées dans scripts/audit.test.mjs.

// Chaque type a un libellé lisible. Les types « role_changed » et ceux des posts sont réservés pour les tranches suivantes.
export const AUDIT_KINDS = {
  login: "Connexion",
  member_added: "Membre ajouté",
  member_removed: "Membre retiré",
  invite_sent: "Invitation envoyée",
  invite_resent: "Invitation renvoyée",
  invite_revoked: "Invitation révoquée",
  role_changed: "Rôle modifié",
  post_validated: "Post validé",
  post_changes_requested: "Modification demandée sur un post",
  review_rule_changed: "Règle de validation modifiée",
  review_workflow_changed: "Circuit de validation modifié",
  two_factor_enabled: "Double authentification activée",
  two_factor_disabled: "Double authentification désactivée",
  two_factor_reset: "Double authentification réinitialisée par un administrateur",
  two_factor_rule_changed: "Obligation de double authentification modifiée",
};

// Durée minimale de conservation promise à l'organisation : aucune purge automatique n'est faite avant ce délai (en fait, aucune du tout pour l'instant).
export const AUDIT_RETENTION_MONTHS = 12;

export const isAuditKind = (k) => Object.prototype.hasOwnProperty.call(AUDIT_KINDS, k);
export const auditLabel = (k) => AUDIT_KINDS[k] ?? String(k);

const MAX_META_CHARS = 2000;

// Données prêtes à écrire : type connu obligatoire, textes bornés, détail limité en taille (un journal ne doit jamais gêner l'action).
export function auditRecord({ agencyId, actorId, actorEmail, kind, targetType, targetId, meta } = {}) {
  if (!agencyId || !isAuditKind(kind)) return null;
  const cut = (v, n = 200) => (v == null ? null : String(v).slice(0, n));
  let m = null;
  if (meta && typeof meta === "object") {
    const txt = JSON.stringify(meta);
    m = txt.length <= MAX_META_CHARS ? meta : { tronque: true };
  }
  return { agencyId: String(agencyId), actorId: cut(actorId), actorEmail: cut(actorEmail)?.toLowerCase() ?? null, kind, targetType: cut(targetType, 40), targetId: cut(targetId), meta: m };
}

// Ligne affichable (liste de l'écran « Journal d'audit », export plus tard)
export function auditView(row) {
  return { id: row.id, at: row.createdAt, kind: row.kind, label: auditLabel(row.kind), actor: row.actorEmail ?? null, target: row.targetType ? { type: row.targetType, id: row.targetId ?? null } : null, meta: row.meta ?? null };
}
