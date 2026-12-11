// Lecture d'un classeur .xlsx (première feuille) sans dépendance : une archive zip de fichiers XML.
// `inflate(bytes)` décompresse un flux « deflate brut » : DecompressionStream dans le navigateur, zlib dans les tests.
// Résultat : tableau de lignes de textes, comme parseCsv. Les dates et heures Excel (nombres de série) sont converties
// en 15/12/2026 et 08:30 d'après l'en-tête de leur colonne.

const dec = new TextDecoder("utf-8");

function unzip(bytes, inflate) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { end = i; break; }
  }
  if (end < 0) throw new Error("Ce fichier n'est pas un classeur .xlsx valide.");
  const count = dv.getUint16(end + 10, true);
  let p = dv.getUint32(end + 16, true);
  const entries = {};
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true);
    const csize = dv.getUint32(p + 20, true);
    const nameLen = dv.getUint16(p + 28, true), extraLen = dv.getUint16(p + 30, true), comLen = dv.getUint16(p + 32, true);
    const off = dv.getUint32(p + 42, true);
    const name = dec.decode(bytes.subarray(p + 46, p + 46 + nameLen));
    entries[name] = { method, csize, off };
    p += 46 + nameLen + extraLen + comLen;
  }
  return async (name) => {
    const e = entries[name];
    if (!e) return null;
    const lh = e.off;
    const start = lh + 30 + dv.getUint16(lh + 26, true) + dv.getUint16(lh + 28, true);
    const data = bytes.subarray(start, start + e.csize);
    if (e.method === 0) return dec.decode(data);
    if (e.method === 8) return dec.decode(await inflate(data));
    throw new Error("Compression du classeur non prise en charge.");
  };
}

const unxml = (s) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const textOf = (xml) => [...xml.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) => unxml(m[1])).join("");
const colIndex = (ref) => { let n = 0; for (const c of ref.replace(/[0-9]/g, "")) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };
const norm = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
const pad = (n) => String(n).padStart(2, "0");

export function excelDate(serial) {
  const d = new Date(Math.round((serial - 25569) * 86400) * 1000);
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}
export function excelTime(fraction) {
  const mins = Math.round((fraction % 1) * 1440);
  return `${pad(Math.floor(mins / 60) % 24)}:${pad(mins % 60)}`;
}

export async function readXlsx(buffer, inflate) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const read = unzip(bytes, inflate);
  const wb = (await read("xl/workbook.xml")) ?? "";
  const rels = (await read("xl/_rels/workbook.xml.rels")) ?? "";
  const rid = wb.match(/<sheet\b[^>]*r:id="([^"]+)"/)?.[1];
  let target = rid ? rels.match(new RegExp(`<Relationship\\b[^>]*Id="${rid}"[^>]*>`))?.[0].match(/Target="([^"]+)"/)?.[1] : null;
  target = target ? (target.startsWith("/") ? target.slice(1) : `xl/${target}`) : "xl/worksheets/sheet1.xml";
  const sheet = await read(target);
  if (!sheet) throw new Error("Aucune feuille trouvée dans ce classeur.");
  const sst = await read("xl/sharedStrings.xml");
  const shared = sst ? [...sst.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1])) : [];
  const rows = [];
  for (const rm of sheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const row = [];
    for (const cm of rm[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = cm[1], inner = cm[2] ?? "";
      const ref = attrs.match(/\br="([A-Z]+\d+)"/)?.[1];
      const type = attrs.match(/\bt="([^"]+)"/)?.[1];
      const v = inner.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      let val = "";
      if (type === "s") val = shared[+v] ?? "";
      else if (type === "inlineStr") val = textOf(inner);
      else if (v != null) val = unxml(v);
      if (ref) row[colIndex(ref)] = { val, num: !type || type === "n" };
    }
    rows.push(row);
  }
  const header = (rows[0] ?? []).map((c) => norm(c?.val));
  const out = rows.slice(1).map((r) => header.map((h, i) => {
    const c = r[i];
    if (!c) return "";
    const n = Number(c.val);
    if (c.num && c.val !== "" && Number.isFinite(n)) {
      if (h === "date") return excelDate(n);
      if (h === "heure" && n < 1) return excelTime(n);
    }
    return String(c.val);
  }));
  return [(rows[0] ?? []).map((c) => String(c?.val ?? "")), ...out].filter((r) => r.some((c) => c.trim() !== ""));
}

// Navigateur : décompression d'un flux « deflate brut ».
export async function inflateInBrowser(data) {
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
