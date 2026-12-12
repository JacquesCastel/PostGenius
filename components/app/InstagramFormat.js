"use client";
import { useState } from "react";

// Format d'un post Instagram : Post (image), Story (image ou vidéo 9:16) ou Réel (vidéo 9:16). Story et réel sont publiés comme posts « Instagram seulement ».
async function readJson(res) { try { return await res.json(); } catch { return {}; } }
export const IG_FORMATS = [
  { id: "post", label: "Post", hint: "Image + légende" },
  { id: "carousel", label: "Carrousel", hint: "2 à 10 images + légende" },
  { id: "story", label: "Story", hint: "Image ou vidéo 9:16, sans légende" },
  { id: "reel", label: "Réel", hint: "Vidéo 9:16, 3 à 90 s" },
];
// Clé de canal envoyée au serveur
export const IG_CAROUSEL_MIN = 2;
export const IG_CAROUSEL_MAX = 10;
export const igChannelKey = (format) => (format === "story" ? "instagram_story" : format === "reel" ? "instagram_reel" : format === "carousel" ? "instagram_carousel" : "instagram");
// Un format est-il prêt à partir ? (image du post ou vidéo selon le format)
export const igMediaOk = (format, hasImage, video, slides = []) => (format === "carousel" ? (slides?.length ?? 0) >= IG_CAROUSEL_MIN : format === "reel" ? Boolean(video?.url) : format === "story" ? Boolean(hasImage || video?.url) : Boolean(hasImage));

// Photo mise au format 4:5 (1080 × 1350, remplie et centrée), exportée en PNG pour l'envoi
async function photoToPortraitPng(file) {
  const src = await createImageBitmap(file);
  const w = 1080, h = 1350, canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h);
  const k = Math.max(w / src.width, h / src.height);
  ctx.drawImage(src, (w - src.width * k) / 2, (h - src.height * k) / 2, src.width * k, src.height * k);
  return canvas.toDataURL("image/png");
}

export default function InstagramFormat({ format, setFormat, video, setVideo, slides = [], setSlides = null, formats = null, showToast }) {
  const [pct, setPct] = useState(null);
  const [slidePct, setSlidePct] = useState(null);
  const addPhotos = async (list) => {
    const files = [...(list ?? [])].filter((f) => f.type.startsWith("image/")).slice(0, IG_CAROUSEL_MAX - slides.length);
    if (!files.length || slidePct != null || !setSlides) { if (list?.length && !files.length) showToast?.(`Photos acceptées : images, ${IG_CAROUSEL_MAX} au plus.`); return; }
    const next = [...slides];
    for (let i = 0; i < files.length; i++) {
      setSlidePct(Math.round((i / files.length) * 100));
      try {
        const res = await fetch("/api/image/upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: await photoToPortraitPng(files[i]) }) });
        const d = await readJson(res);
        if (!res.ok || !d.url) throw new Error(d.error || "Envoi impossible.");
        next.push(d.url); setSlides([...next]);
      } catch (e) { showToast?.(`${files[i].name} : ${e.message}`); break; }
    }
    setSlidePct(null);
  };
  const moveSlide = (i, dir) => { const j = i + dir; if (j < 0 || j >= slides.length) return; const n = [...slides]; [n[i], n[j]] = [n[j], n[i]]; setSlides(n); };
  const upload = async (file) => {
    if (!file || pct != null) return;
    if (file.size > 200 * 1024 * 1024) { showToast?.("Vidéo trop lourde (200 Mo maximum)."); return; }
    if (!/\.(mp4|mov|m4v)$/i.test(file.name) && !file.type.startsWith("video/")) { showToast?.("Format non pris en charge. Utilisez un fichier MP4."); return; }
    setPct(0);
    try {
      const init = await readJson(await fetch("/api/videos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ size: file.size }) }));
      if (!init.uploadId) throw new Error(init.error || "Envoi impossible.");
      const total = Math.ceil(file.size / init.chunkSize);
      for (let i = 0; i < total; i++) {
        const res = await fetch(`/api/videos/${init.uploadId}?index=${i}`, { method: "PUT", body: file.slice(i * init.chunkSize, (i + 1) * init.chunkSize) });
        if (!res.ok) throw new Error((await readJson(res)).error || "Échec de l'envoi.");
        setPct(Math.round(((i + 1) / total) * 100));
      }
      const done = await readJson(await fetch(`/api/videos/${init.uploadId}/complete`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ size: file.size }) }));
      if (!done.url) throw new Error(done.error || "Vidéo non validée.");
      setVideo({ url: done.url, name: file.name });
      showToast?.("Vidéo ajoutée ✓");
    } catch (e) { showToast?.(e.message); } finally { setPct(null); }
  };
  return (
    <div className="space-y-2" data-testid="ig-format">
      <div className="flex flex-wrap items-center gap-1.5">
        {IG_FORMATS.filter((f) => !formats || formats.includes(f.id)).map((f) => (
          <button key={f.id} type="button" onClick={() => setFormat(f.id)} title={f.hint} data-testid={`ig-format-${f.id}`} aria-pressed={format === f.id}
            className={`px-3 py-1.5 rounded-full border text-[12.5px] ${format === f.id ? "border-[#C2456F] bg-[#F6E3E0] text-[#9E3157] font-semibold" : "border-gray-200 text-gray-600 hover:border-[#C2456F]"}`}>{f.label}</button>
        ))}
        <span className="text-xs text-gray-500">{IG_FORMATS.find((f) => f.id === format)?.hint}</span>
      </div>
      {format === "carousel" && setSlides && (
        <div className="space-y-2" data-testid="ig-carousel">
          <div className="flex flex-wrap gap-2">
            {slides.map((u, i) => (
              <div key={u} className="relative w-20" data-testid="ig-slide">
                <img src={u} alt={`Page ${i + 1}`} className="w-20 h-[100px] object-cover rounded-lg border border-gray-200" />
                <span className="absolute top-1 left-1 text-[10px] font-bold bg-white/90 rounded px-1">{i + 1}</span>
                <div className="flex justify-between mt-1 text-[11px]">
                  <button type="button" onClick={() => moveSlide(i, -1)} disabled={i === 0} aria-label="Avancer" className="px-1.5 rounded border border-gray-200 disabled:opacity-30">←</button>
                  <button type="button" onClick={() => setSlides(slides.filter((_, k) => k !== i))} aria-label="Retirer" className="px-1.5 rounded border border-gray-200 text-[#9E3157]">×</button>
                  <button type="button" onClick={() => moveSlide(i, 1)} disabled={i === slides.length - 1} aria-label="Reculer" className="px-1.5 rounded border border-gray-200 disabled:opacity-30">→</button>
                </div>
              </div>
            ))}
          </div>
          {slides.length < IG_CAROUSEL_MAX && (
            <label className="inline-block px-3 py-1.5 rounded-full border border-gray-200 text-[12.5px] text-gray-600 hover:border-[#C2456F] cursor-pointer">
              {slidePct != null ? `Envoi… ${slidePct} %` : slides.length ? "Ajouter des photos" : "Choisir les photos du carrousel"}
              <input type="file" accept="image/*" multiple className="hidden" data-testid="ig-slides-file" onChange={(e) => { addPhotos(e.target.files); e.target.value = ""; }} />
            </label>
          )}
          <p className="text-xs text-gray-500">{slides.length} / {IG_CAROUSEL_MAX} images · au moins {IG_CAROUSEL_MIN} · mises au format 4:5.</p>
        </div>
      )}
      {(format === "story" || format === "reel") && (
        <div className="flex flex-wrap items-center gap-2">
          {video?.url ? (
            <>
              <span className="text-xs text-emerald-700" data-testid="ig-video-ok">Vidéo : {video.name || "importée"}</span>
              <button type="button" onClick={() => setVideo(null)} className="text-xs text-[#9E3157] hover:underline">Retirer la vidéo</button>
            </>
          ) : (
            <label className="px-3 py-1.5 rounded-full border border-gray-200 text-[12.5px] text-gray-600 hover:border-[#C2456F] cursor-pointer">
              {pct != null ? `Envoi… ${pct} %` : format === "reel" ? "Importer la vidéo du réel (obligatoire)" : "Importer une vidéo (ou utilisez l'image)"}
              <input type="file" accept="video/mp4,video/quicktime,.mp4,.mov,.m4v" className="hidden" data-testid="ig-video-file" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
          )}
          <span className="text-xs text-gray-500">Format vertical 9:16 conseillé, MP4.</span>
        </div>
      )}
    </div>
  );
}
