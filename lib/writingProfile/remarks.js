// Plan de réconciliation des remarques avec le profil de rédaction. PUR (aucune lecture de base) : lib/remarkRules.js l'applique.
// Règle : le réglage structuré l'emporte. Une remarque en conflit ou redondante est suspendue (retirée du prompt, conservée, restaurable) ;
// une remarque suspendue dont le conflit a disparu est restaurée tant que la limite de remarques actives n'est pas atteinte.
import { classifyRemark, restorable } from "./conflicts.js";

// remarks : [{ id, text, createdAt }] actives ; suspended : [{ id, text, originalCreatedAt }] ; max : limite de remarques actives.
// → { toSuspend: [{ id, text, createdAt, decision, path, reason }], toRestore: [suspendedId], migratable: [{ id, text, path, setting, patch, note? }] }
export function planReconcile({ remarks = [], suspended = [], profile = null, max = 10 }) {
  const toSuspend = [], migratable = [];
  for (const r of remarks) {
    const c = classifyRemark(r.text, profile);
    if (c.decision === "conflict" || c.decision === "redundant") toSuspend.push({ id: r.id, text: r.text, createdAt: r.createdAt, decision: c.decision, path: c.path, reason: c.reason });
    else if (c.decision === "migrate") migratable.push({ id: r.id, text: r.text, path: c.path, setting: c.setting, patch: c.patch, ...(c.note ? { note: c.note } : {}) });
  }
  let active = remarks.length - toSuspend.length;
  const toRestore = [];
  const free = restorable(suspended, profile).sort((a, b) => new Date(a.originalCreatedAt) - new Date(b.originalCreatedAt));
  for (const s of free) { if (active >= max) break; toRestore.push(s.id); active++; }
  return { toSuspend, toRestore, migratable };
}
