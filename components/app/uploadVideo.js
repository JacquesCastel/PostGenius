// Envoie une vidéo par morceaux (/api/videos) et renvoie { url, name }. Lève une Error lisible. `onProgress(pct)` est facultatif.
async function readJson(res) { try { return await res.json(); } catch { return {}; } }
export async function uploadVideoFile(file, onProgress) {
  if (file.size > 200 * 1024 * 1024) throw new Error("Vidéo trop lourde (200 Mo maximum).");
  if (!/\.(mp4|mov|m4v)$/i.test(file.name) && !file.type.startsWith("video/")) throw new Error("Format non pris en charge. Utilisez un fichier MP4.");
  onProgress?.(0);
  const init = await readJson(await fetch("/api/videos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ size: file.size }) }));
  if (!init.uploadId) throw new Error(init.error || "Envoi impossible.");
  const total = Math.ceil(file.size / init.chunkSize);
  for (let i = 0; i < total; i++) {
    const res = await fetch(`/api/videos/${init.uploadId}?index=${i}`, { method: "PUT", body: file.slice(i * init.chunkSize, (i + 1) * init.chunkSize) });
    if (!res.ok) throw new Error((await readJson(res)).error || "Échec de l'envoi.");
    onProgress?.(Math.round(((i + 1) / total) * 100));
  }
  const done = await readJson(await fetch(`/api/videos/${init.uploadId}/complete`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ size: file.size }) }));
  if (!done.url) throw new Error(done.error || "Vidéo non validée.");
  return { url: done.url, name: file.name };
}
