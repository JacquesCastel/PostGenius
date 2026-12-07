import fs from "fs/promises";
import path from "path";
import { Prisma } from "@prisma/client";
import { prisma } from "./db";

// Export et suppression de compte en libre-service (RGPD art. 15/17/20). Génériques : le périmètre vient du schéma Prisma (tout modèle
// portant un champ `userId`), donc un futur modèle de données personnelles est couvert sans retoucher ce fichier.

const SECRET_FIELD = /password|token|secret|hash|apikey|authorization|^iv$|cipher/i; // jamais exportés : secrets et jetons
const MAX_ROWS = 20000;

const models = () => Prisma.dmmf.datamodel.models;
const delegate = (m) => m.name.charAt(0).toLowerCase() + m.name.slice(1);
const hasUserId = (m) => m.fields.some((f) => f.name === "userId" && f.kind === "scalar");

export function stripSecrets(row) {
  const out = {};
  for (const [k, v] of Object.entries(row ?? {})) if (!SECRET_FIELD.test(k)) out[k] = v;
  return out;
}

export const jsonSafe = (_k, v) => (typeof v === "bigint" ? v.toString() : v);

// Données d'un compte : fiche utilisateur + toutes les tables rattachées par `userId`. Aucun secret (mot de passe haché, jetons, clés).
export async function collectAccountData(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return null;
  const tables = {};
  const omitted = [];
  for (const m of models()) {
    if (m.name === "User" || !hasUserId(m)) continue;
    const rows = await prisma[delegate(m)].findMany({ where: { userId }, take: MAX_ROWS + 1 });
    if (rows.length > MAX_ROWS) omitted.push(m.name);
    if (rows.length) tables[m.name] = rows.slice(0, MAX_ROWS).map(stripSecrets);
  }
  return { user: stripSecrets(user), tables, omitted };
}

export async function buildExport(userId) {
  const data = await collectAccountData(userId);
  if (!data) return null;
  return {
    meta: {
      service: "Vercéa",
      exportedAt: new Date().toISOString(),
      format: "JSON — une table par clé de `tables`",
      note: "Les mots de passe, jetons de connexion (LinkedIn, Meta) et clés d'accès ne sont jamais inclus. Les fichiers (images, médias) sont référencés par leur adresse.",
      truncatedTables: data.omitted,
    },
    user: data.user,
    tables: data.tables,
  };
}

// Fichiers du compte : toute adresse /api/images/... présente dans ses données, plus les fichiers de ses transcriptions de médias.
const IMAGE_ROOT = process.env.IMAGE_DIR || path.join(process.cwd(), "data", "images");
const DATA_ROOT = process.env.IMAGE_DIR ? path.dirname(process.env.IMAGE_DIR) : path.join(process.cwd(), "data");
const KINDS = { media: path.join(DATA_ROOT, "media"), logos: path.join(DATA_ROOT, "logos"), backgrounds: path.join(DATA_ROOT, "backgrounds") };
const SAFE_FILE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9]{2,5}$/;

export function fileRefs(data) {
  const text = JSON.stringify(data ?? {}, jsonSafe);
  const found = new Map();
  for (const m of text.matchAll(/\/api\/images\/(?:(media|logos|backgrounds)\/)?([A-Za-z0-9_-]+\.[A-Za-z0-9]{2,5})/g)) {
    const dir = m[1] ? KINDS[m[1]] : IMAGE_ROOT;
    if (SAFE_FILE.test(m[2])) found.set(path.join(dir, m[2]), true);
  }
  return [...found.keys()];
}

// Fichiers qu'on a le droit d'effacer : ceux de la médiathèque du compte (enregistrements de propriété) et ceux que ses données référencent,
// MAIS seulement si aucun AUTRE compte ne les référence. Un champ d'adresse d'image est librement saisissable (brouillon) : sans ce contrôle,
// référencer l'image d'autrui puis supprimer son compte l'effacerait. Limite connue : un fichier d'autrui qu'AUCUNE donnée d'autrui ne référence
// (orphelin) ne peut pas être distingué ; les champs JSON ne sont pas parcourus.
export async function exclusiveFiles(userId, data) {
  const owned = await prisma.mediaAsset.findMany({ where: { userId }, select: { fileName: true } }).catch(() => []);
  const candidates = new Map(fileRefs(data).map((p) => [path.basename(p), p]));
  for (const a of owned) if (SAFE_FILE.test(a.fileName)) candidates.set(a.fileName, path.join(KINDS.media, a.fileName));
  const strFields = models().filter(hasUserId).map((m) => ({ m, fields: m.fields.filter((f) => f.kind === "scalar" && f.type === "String").map((f) => f.name) })).filter((x) => x.fields.length);
  const keep = [];
  for (const [base, full] of [...candidates].slice(0, 500)) {
    let shared = false;
    for (const { m, fields } of strFields) {
      const hit = await prisma[delegate(m)].findFirst({ where: { userId: { not: userId }, OR: fields.map((f) => ({ [f]: { contains: base } })) }, select: { userId: true } }).catch(() => null);
      if (hit) { shared = true; break; }
    }
    if (!shared) keep.push(full);
  }
  return keep;
}

export async function deleteFiles(paths) {
  let n = 0;
  for (const p of paths) { try { await fs.unlink(p); n++; } catch {} }
  return n;
}
