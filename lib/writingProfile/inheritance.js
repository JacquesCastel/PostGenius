// Héritage entre le profil maître d'une agence et le profil d'un espace client. PUR.
// Modèle : copie à la création, puis lien de traçabilité. Trois états par champ : locked (imposé par l'agence), suggested (modifiable, écart signalé),
// free (aucune attente). Un chemin désigne une section (« hashtags ») ou un champ (« hashtags.max »). Un verrou sur une section couvre ses champs.
import { validateWritingProfile, isValidPath } from "./schema.js";

const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const split = (path) => path.split(".");
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const getPath = (obj, path) => split(path).reduce((o, k) => (o == null ? undefined : o[k]), obj);
function setPath(obj, path, value) {
  const keys = split(path);
  let o = obj;
  for (const k of keys.slice(0, -1)) { if (o[k] == null || typeof o[k] !== "object") o[k] = {}; o = o[k]; }
  const last = keys[keys.length - 1];
  if (value === undefined) delete o[last]; else o[last] = clone(value);
}

// L'état d'un chemin : le verrou le plus précis, sinon celui de la section, sinon « free ».
export function lockState(locks, path) {
  if (locks?.[path]) return locks[path];
  const head = split(path)[0];
  return locks?.[head] ?? "free";
}
export const canEdit = (locks, path) => lockState(locks, path) !== "locked";

// Profil d'un nouvel espace client : copie du maître, avec le lien de traçabilité. Les verrous voyagent avec la copie.
export function deriveFromMaster(master) {
  const v = validateWritingProfile(master.profile);
  if (!v.ok) throw new Error(`profil maître invalide : ${v.errors.join(" ; ")}`);
  const profile = clone(v.profile);
  profile.inheritance = { templateId: master.id ?? null, templateVersion: master.version ?? 0, locks: clone(master.locks ?? {}), overrides: [] };
  return profile;
}

// Profil effectif d'un client : ses valeurs, sauf pour les champs verrouillés qui reprennent toujours celles du maître
// (une copie ancienne ou modifiée à la main ne peut pas contourner un verrou).
export function resolveEffective(master, client) {
  const m = validateWritingProfile(master.profile);
  if (!m.ok) throw new Error(`profil maître invalide : ${m.errors.join(" ; ")}`);
  const out = clone(client);
  for (const [path, state] of Object.entries(master.locks ?? {})) if (state === "locked" && isValidPath(path)) setPath(out, path, getPath(m.profile, path));
  out.inheritance = { templateId: master.id ?? null, templateVersion: master.version ?? 0, locks: clone(master.locks ?? {}), overrides: overridesOf(master, out) };
  return out;
}

// Champs où le client s'écarte du maître (hors champs verrouillés, qui ne peuvent pas s'écarter).
export function overridesOf(master, client) {
  const m = validateWritingProfile(master.profile).profile;
  const paths = Object.keys(master.locks ?? {}).filter((p) => master.locks[p] !== "locked" && isValidPath(p));
  return paths.filter((p) => !same(getPath(m, p), getPath(client, p)));
}

// Mise à jour du maître vers un client : les champs verrouillés suivent toujours ; les autres ne changent que si le client n'a pas surchargé.
// Renvoie { profile, applied[], kept[] } : applied = chemins modifiés, kept = chemins gardés car surchargés par le client.
export function propagate(newMaster, client) {
  const m = validateWritingProfile(newMaster.profile);
  if (!m.ok) throw new Error(`profil maître invalide : ${m.errors.join(" ; ")}`);
  const out = clone(client);
  const previousOverrides = new Set(client.inheritance?.overrides ?? []);
  const applied = [], kept = [];
  for (const [path, state] of Object.entries(newMaster.locks ?? {})) {
    if (!isValidPath(path)) continue;
    const next = getPath(m.profile, path);
    if (same(getPath(out, path), next)) continue;
    if (state === "locked" || (state === "suggested" && !previousOverrides.has(path))) { setPath(out, path, next); applied.push(path); }
    else kept.push(path);
  }
  out.inheritance = { templateId: newMaster.id ?? null, templateVersion: newMaster.version ?? 0, locks: clone(newMaster.locks ?? {}), overrides: overridesOf(newMaster, out) };
  return { profile: out, applied, kept };
}

// Contrôle d'une modification demandée sur un client : la liste des chemins refusés parce que verrouillés.
export function lockedChanges(locks, before, after) {
  return Object.keys(locks ?? {}).filter((p) => isValidPath(p) && locks[p] === "locked" && !same(getPath(before, p), getPath(after, p)));
}
