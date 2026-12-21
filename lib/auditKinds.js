// Journal d'audit d'une organisation : types d'événements et mise en forme. Fonctions pures, testées dans scripts/audit.test.mjs.

// Chaque type a un libellé lisible.
export const AUDIT_KINDS = {
  login: "Connexion",
  member_added: "Membre ajouté",
  member_removed: "Membre retiré",
  invite_sent: "Invitation envoyée",
  invite_resent: "Invitation renvoyée",
  invite_revoked: "Invitation révoquée",
  role_changed: "Rôle modifié",
  post_validated: "Post validé",
  post_urgent_validated: "Validation d'urgence, sans le circuit",
  post_changes_requested: "Modification demandée sur un post",
  review_rule_changed: "Règle de validation modifiée",
  review_workflow_changed: "Circuit de validation modifié",
  post_external_validated: "Étape validée par une personne extérieure",
  post_external_changes: "Modification demandée par une personne extérieure",
  external_reviewer_added: "Personne extérieure ajoutée",
  external_reviewer_revoked: "Lien d'une personne extérieure révoqué",
  external_reviewer_renewed: "Lien d'une personne extérieure renouvelé",
  knowledge_audience_changed: "Droit d'usage d'une source modifié",
  coach_share_changed: "Partage des conseils du coach modifié",
  ai_keys_policy_changed: "Règle des clés d'accès IA modifiée",
  org_settings_changed: "Paramètres de l'organisation modifiés",
  two_factor_enabled: "Double authentification activée",
  two_factor_disabled: "Double authentification désactivée",
  two_factor_reset: "Double authentification réinitialisée par un administrateur",
  two_factor_reminder_sent: "Relance de double authentification envoyée",
  two_factor_rule_changed: "Obligation de double authentification modifiée",
  post_created: "Post créé",
  post_edited: "Texte du post modifié",
  review_requested: "Validation demandée",
  post_scheduled: "Post programmé",
  post_published: "Post publié",
  post_deleted: "Post supprimé",
  linkedin_connected: "Compte LinkedIn connecté",
  linkedin_disconnected: "Compte LinkedIn déconnecté",
  data_exported: "Export des données du compte",
  plan_granted_by_admin: "Offre attribuée par l'administration Vercéa",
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

// ---- Filtres de lecture et export CSV (tranche 4) ----

const DAY = /^\d{4}-\d{2}-\d{2}$/;
// Filtres reçus dans l'URL, nettoyés : type connu, auteur (adresse), post (identifiant), période en jours « AAAA-MM-JJ » (fin incluse).
export function parseAuditFilters(sp) {
  const get = (k) => { const v = sp?.get ? sp.get(k) : sp?.[k]; return v == null || v === "" ? null : String(v).trim(); };
  const kind = get("kind");
  const actor = get("actor");
  const target = get("target");
  const from = get("from");
  const to = get("to");
  const f = {};
  if (kind && isAuditKind(kind)) f.kind = kind;
  if (actor) f.actor = actor.toLowerCase().slice(0, 200);
  if (target) f.target = target.slice(0, 200);
  if (from && DAY.test(from) && !Number.isNaN(Date.parse(from))) f.from = new Date(`${from}T00:00:00.000Z`);
  if (to && DAY.test(to) && !Number.isNaN(Date.parse(to))) f.to = new Date(Date.parse(`${to}T00:00:00.000Z`) + 86400000); // exclusif : tout le dernier jour est inclus
  return f;
}

// Critère Prisma correspondant (le post cherché est la cible de l'événement)
export function auditWhere(agencyId, f = {}, before) {
  const created = {};
  if (f.from) created.gte = f.from;
  if (f.to) created.lt = f.to;
  if (before) { const b = new Date(before); if (!Number.isNaN(b.getTime())) created.lt = created.lt && created.lt < b ? created.lt : b; }
  return {
    agencyId,
    ...(f.kind ? { kind: f.kind } : {}),
    ...(f.actor ? { actorEmail: { contains: f.actor, mode: "insensitive" } } : {}),
    ...(f.target ? { targetId: f.target } : {}),
    ...(Object.keys(created).length ? { createdAt: created } : {}),
  };
}

// Cellule CSV sûre : guillemets doublés, et une valeur qui commencerait par = + - @ (ou tabulation) est neutralisée pour qu'un tableur
// ne l'exécute pas comme une formule (une adresse saisie par un tiers peut arriver dans le journal).
export function csvCell(v) {
  let t = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
  const guarded = /^[=+\-@\t\r]/.test(t);
  if (guarded) t = "'" + t;
  return guarded || /[",;\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

export function auditCsv(events) {
  const head = ["Date (UTC)", "Événement", "Code", "Auteur", "Objet", "Identifiant de l'objet", "Détail"];
  const lines = [head.map(csvCell).join(";")];
  for (const e of events) {
    lines.push([new Date(e.at).toISOString(), e.label, e.kind, e.actor ?? "", e.target?.type ?? "", e.target?.id ?? "", e.meta ?? ""].map(csvCell).join(";"));
  }
  return "\uFEFF" + lines.join("\r\n") + "\r\n"; // BOM : Excel lit bien l'UTF-8
}

// ---- Vue « par personne » (lot 2, tranche 7) ----

// Colonnes des compteurs : un type d'événement du journal par colonne
export const PEOPLE_COLUMNS = [
  { key: "created", kind: "post_created", label: "Posts créés" },
  { key: "edited", kind: "post_edited", label: "Textes modifiés" },
  { key: "validated", kind: "post_validated", label: "Validations" },
  { key: "scheduled", kind: "post_scheduled", label: "Programmés" },
  { key: "published", kind: "post_published", label: "Publiés" },
  { key: "logins", kind: "login", label: "Connexions" },
];
export const AUTOMATIC = "automatique";

// Lignes du tableau à partir du regroupement de la base ([{ actorEmail, kind, count, last }]) : une ligne par personne, une ligne
// « automatique » pour les actions sans auteur (planificateur, campagnes…), triées de la plus active à la moins active.
export function peopleRows(groups) {
  const byActor = new Map();
  for (const g of groups ?? []) {
    const key = g.actorEmail ?? AUTOMATIC;
    const row = byActor.get(key) ?? { actor: g.actorEmail ?? null, label: key, total: 0, last: null, ...Object.fromEntries(PEOPLE_COLUMNS.map((c) => [c.key, 0])) };
    const col = PEOPLE_COLUMNS.find((c) => c.kind === g.kind);
    if (col) row[col.key] += Number(g.count) || 0;
    row.total += Number(g.count) || 0; // tous les événements, y compris ceux sans colonne dédiée
    if (g.last && (!row.last || new Date(g.last) > new Date(row.last))) row.last = g.last;
    byActor.set(key, row);
  }
  return [...byActor.values()].sort((a, b) => (a.actor === null) - (b.actor === null) || b.total - a.total || a.label.localeCompare(b.label));
}

export function peopleCsv(rows) {
  const head = ["Personne", ...PEOPLE_COLUMNS.map((c) => c.label), "Total des événements", "Dernière activité (UTC)"];
  const lines = [head.map(csvCell).join(";")];
  for (const r of rows) lines.push([r.label, ...PEOPLE_COLUMNS.map((c) => r[c.key]), r.total, r.last ? new Date(r.last).toISOString() : ""].map(csvCell).join(";"));
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}
