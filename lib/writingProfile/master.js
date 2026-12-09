// Profil maître d'une agence : validation, dérivation pour un client, application des verrous, plan de propagation. PUR (aucune lecture de base).
// Stockage : Agency.writingMaster = { version, profile, locks, updatedAt }. Les notes libres (freeNotes) et le vocabulaire ne s'héritent jamais :
// elles appartiennent à chaque client (User.styleNotes) et ne sont ni copiées ni effacées par le maître.
import { validateWritingProfile, isValidPath, LOCK_STATES } from "./schema.js";
import { deriveFromMaster, resolveEffective, propagate, lockedChanges } from "./inheritance.js";

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const clone = (v) => JSON.parse(JSON.stringify(v));
const withoutNotes = (p) => { const { freeNotes: _f, vocabulary: _v, ...rest } = p; return rest; };

// { profile, locks } saisis par le propriétaire → { ok, master: { profile, locks }, errors }
export function normalizeMaster(raw) {
  if (!isObj(raw)) return { ok: false, master: null, errors: ["le profil maître doit être un objet"] };
  const errors = [];
  const { inheritance: _i, ...input } = isObj(raw.profile) ? raw.profile : {};
  const v = validateWritingProfile({ ...input, freeNotes: "", vocabulary: [] });
  if (!v.ok) errors.push(...v.errors);
  const locks = {};
  if (raw.locks !== undefined && !isObj(raw.locks)) errors.push("locks : objet attendu");
  else for (const [path, state] of Object.entries(raw.locks ?? {})) {
    if (!isValidPath(path)) errors.push(`locks.${path} : chemin de champ inconnu`);
    else if (!LOCK_STATES.includes(state)) errors.push(`locks.${path} : état parmi ${LOCK_STATES.join(", ")}`);
    else if (state !== "free") locks[path] = state;
  }
  if (errors.length) return { ok: false, master: null, errors };
  return { ok: true, master: { profile: withoutNotes(v.profile), locks }, errors: [] };
}

// Enregistrement stocké → objet attendu par inheritance.js
export const asMaster = (agencyId, stored) => ({ id: agencyId, version: stored?.version ?? 0, profile: stored?.profile ?? {}, locks: stored?.locks ?? {} });

// Profil d'un nouveau client (ou d'un client rattaché) : copie du maître + lien de traçabilité, sans les notes libres.
export const deriveClientProfile = (master) => withoutNotes(deriveFromMaster(master));

// Modification d'un client lié par lui-même (ou par l'agence connectée dans son espace) : le lien vient TOUJOURS du profil enregistré
// (jamais du corps de la requête), les champs verrouillés sont refusés, les écarts sont recalculés.
// → { ok:true, profile } | { ok:false, locked:[chemins] }
export function enforceOnClient(master, current, candidate) {
  const merged = { ...candidate, inheritance: current.inheritance };
  const v = validateWritingProfile(merged);
  if (!v.ok) return { ok: false, locked: [], errors: v.errors };
  const locked = lockedChanges(master.locks, current, v.profile);
  if (locked.length) return { ok: false, locked };
  return { ok: true, profile: withoutNotes(resolveEffective(master, v.profile)) };
}

// Retrait du profil d'un client lié : refusé tant que l'agence impose au moins un champ.
export const canUnlink = (master) => !Object.values(master.locks ?? {}).includes("locked");

// Plan de propagation d'une nouvelle version du maître vers les clients liés, et d'adoption pour les clients non liés.
// clients : [{ id, name, writingProfile | null }] ; adoptIds : clients non liés à rattacher (leurs réglages actuels sont remplacés).
// → [{ id, name, kind: "update"|"adopt", applied[], kept[], profile }] (jamais d'écriture ici)
export function planPropagation(master, clients, adoptIds = []) {
  const adopt = new Set(adoptIds);
  const plan = [];
  for (const c of clients) {
    const linked = c.writingProfile?.inheritance?.templateId === master.id;
    if (linked) {
      const r = propagate(master, c.writingProfile);
      plan.push({ id: c.id, name: c.name, kind: "update", applied: r.applied, kept: r.kept, changed: r.applied.length > 0 || r.profile.inheritance.templateVersion !== c.writingProfile.inheritance.templateVersion, profile: withoutNotes(r.profile) });
    } else if (adopt.has(c.id)) {
      plan.push({ id: c.id, name: c.name, kind: "adopt", applied: Object.keys(master.locks ?? {}), kept: [], changed: true, profile: deriveClientProfile(master) });
    }
  }
  return plan;
}

export const linkedTo = (agencyId, writingProfile) => writingProfile?.inheritance?.templateId === agencyId;
export const cloneMaster = clone;
