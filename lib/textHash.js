import crypto from "node:crypto";

// Empreinte du texte d'un post : une validation ne vaut que pour le texte exact sur lequel elle a été donnée.
export const textHash = (text) => crypto.createHash("sha256").update(String(text ?? "").trim()).digest("hex").slice(0, 32);
