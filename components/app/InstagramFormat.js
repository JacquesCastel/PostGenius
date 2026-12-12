"use client";
import { useState } from "react";
import SlidesPicker from "./SlidesPicker";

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

export default function InstagramFormat({ format, setFormat, video, setVideo, slides = [], setSlides = null, formats = null, showToast }) {
  const [pct, setPct] = useState(null);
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
      {format === "carousel" && setSlides && <SlidesPicker slides={slides} setSlides={setSlides} min={IG_CAROUSEL_MIN} max={IG_CAROUSEL_MAX} showToast={showToast} testId="ig-carousel" />}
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
