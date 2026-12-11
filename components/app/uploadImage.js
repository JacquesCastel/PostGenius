import { canvasToSafePng } from "@/components/ImageEditor";

// Enregistre une image choisie par l'utilisateur (converti en PNG côté navigateur) et renvoie son adresse. Lève une Error lisible.
export async function uploadImageFile(file) {
  const dataUrl = await new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(file); });
  const img = await new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = dataUrl; });
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  canvas.getContext("2d").drawImage(img, 0, 0);
  const res = await fetch("/api/image/upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: canvasToSafePng(canvas) }) });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error || "Erreur d'import");
  return d.url;
}
