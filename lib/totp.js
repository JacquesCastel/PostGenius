import crypto from "node:crypto";

// Double authentification par code à usage temporaire (TOTP, RFC 6238 : HMAC-SHA1, pas de 30 s, 6 chiffres), compatible avec les applications
// d'authentification usuelles. Fonctions pures, testées dans scripts/two-factor.test.mjs avec les vecteurs de la RFC.

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export const STEP_SECONDS = 30;
export const DIGITS = 6;

export function base32Encode(buf) {
  let bits = 0, value = 0, out = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}

export function base32Decode(str) {
  const clean = String(str ?? "").toUpperCase().replace(/[\s=-]/g, "");
  let bits = 0, value = 0;
  const out = [];
  for (const ch of clean) {
    const i = B32.indexOf(ch);
    if (i < 0) return null;
    value = (value << 5) | i;
    bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(out);
}

export const generateSecret = () => base32Encode(crypto.randomBytes(20)); // 160 bits

export function hotp(secretB32, counter, digits = DIGITS) {
  const key = base32Decode(secretB32);
  if (!key || !key.length) throw new Error("secret invalide");
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const h = crypto.createHmac("sha1", key).update(msg).digest();
  const o = h[h.length - 1] & 15;
  const bin = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(bin % 10 ** digits).padStart(digits, "0");
}

export const stepAt = (nowMs = Date.now()) => Math.floor(nowMs / 1000 / STEP_SECONDS);
export const totpAt = (secretB32, nowMs = Date.now(), digits = DIGITS) => hotp(secretB32, stepAt(nowMs), digits);

// Un code saisi : espaces et tirets ignorés, 6 chiffres exactement
export function cleanCode(input) {
  const c = String(input ?? "").replace(/[\s-]/g, "");
  return /^\d{6}$/.test(c) ? c : null;
}

// Vérifie un code avec une tolérance d'un pas avant et après (horloge du téléphone). `lastStep` : dernier pas déjà accepté pour ce compte ;
// un code d'un pas inférieur ou égal est refusé (un même code ne sert qu'une fois). Renvoie { ok, step }.
export function verifyTotp(secretB32, input, { nowMs = Date.now(), lastStep = null, window = 1 } = {}) {
  const code = cleanCode(input);
  if (!code) return { ok: false };
  const now = stepAt(nowMs);
  for (let s = now - window; s <= now + window; s++) {
    if (lastStep != null && s <= lastStep) continue;
    const expected = hotp(secretB32, s);
    if (crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(code))) return { ok: true, step: s };
  }
  return { ok: false };
}

export function otpauthUri({ secret, account, issuer = "Vercéa" }) {
  const label = encodeURIComponent(`${issuer}:${account}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=${DIGITS}&period=${STEP_SECONDS}`;
}

// --- Codes de secours : 8 codes à usage unique, de la forme xxxxx-xxxxx (alphabet sans caractères ambigus). Seule l'empreinte est conservée.
const RC_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
export const RECOVERY_COUNT = 8;

export function generateRecoveryCodes(n = RECOVERY_COUNT) {
  return Array.from({ length: n }, () => {
    const pick = () => Array.from(crypto.randomBytes(5), (b) => RC_ALPHABET[b % RC_ALPHABET.length]).join("");
    return `${pick()}-${pick()}`;
  });
}
export const normalizeRecoveryCode = (input) => String(input ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
export const hashRecoveryCode = (input) => crypto.createHash("sha256").update(`vercea-recovery:${normalizeRecoveryCode(input)}`).digest("hex");
export const isRecoveryShape = (input) => /^[a-z0-9]{10}$/.test(normalizeRecoveryCode(input)) && !/^\d{6}$/.test(String(input ?? "").replace(/[\s-]/g, ""));

// Consomme un code de secours : renvoie la nouvelle liste d'empreintes sans celui-ci, ou null s'il n'existe pas
export function consumeRecoveryCode(hashes, input) {
  const list = Array.isArray(hashes) ? hashes : [];
  const h = hashRecoveryCode(input);
  const idx = list.findIndex((x) => x.length === h.length && crypto.timingSafeEqual(Buffer.from(x), Buffer.from(h)));
  if (idx < 0) return null;
  return list.filter((_, i) => i !== idx);
}
