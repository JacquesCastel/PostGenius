"use client";
import { useRef, useState } from "react";
import { parseYouTubeId, youtubeEmbedUrl, youtubeWatchUrl } from "@/lib/youtube";
import { uploadImageFile } from "./uploadImage";

// « Image et médias » de la relecture LinkedIn : photo (partagée avec Instagram) ou vidéo ou lien YouTube, ou carrousel de ses propres photos.
// Une vidéo (importée ou YouTube) remplace l'image à la publication LinkedIn ; un post n'a qu'une seule vidéo.
async function readJson(res) { try { return await res.json(); } catch { return {}; } }
const card = "bg-white rounded-2xl border border-gray-100 shadow-sm p-5";
const ghost = "border border-gray-200 hover:border-[#C2456F] text-gray-600 text-xs px-3 py-1.5 rounded-lg disabled:opacity-50";

export default function LinkedinMedia({ image, setImage, extras, setExtras, text, showToast, renderCarousel }) {
  const [mode, setMode] = useState(extras.documentSlides?.length ? "carousel" : "photo");
  const [busy, setBusy] = useState(false);
  const [upload, setUpload] = useState(null); // { name, pct }
  const [yt, setYt] = useState("");
  const imgRef = useRef(null);
  const video = extras.videoUrl ? { url: extras.videoUrl, name: extras.videoName || "Vidéo", size: extras.videoSize } : null;
  const ytId = extras.youtubeUrl ? parseYouTubeId(extras.youtubeUrl) : null;

  const importImage = async (f) => {
    if (!f) return;
    setBusy(true);
    try { setImage({ url: await uploadImageFile(f) }); } catch (e) { showToast?.(e.message); } finally { setBusy(false); }
  };
  const generate = async () => {
    if (!text.trim()) { showToast?.("Écrivez d'abord le texte : l'image l'illustre."); return; }
    setBusy(true);
    try {
      const res = await fetch("/api/image/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, prompt: "", useBrandKit: true }) });
      const d = await readJson(res);
      if (!res.ok) throw new Error(d.error || "Erreur");
      setImage({ url: d.url });
    } catch (e) { showToast?.(e.message); } finally { setBusy(false); }
  };
  const uploadVideo = async (file) => {
    if (!file || upload) return;
    if (ytId) { showToast?.("Retirez d'abord le lien YouTube : un post n'a qu'une seule vidéo."); return; }
    if (file.size > 200 * 1024 * 1024) { showToast?.("Vidéo trop lourde (200 Mo maximum)."); return; }
    if (!/\.(mp4|mov|m4v)$/i.test(file.name) && !file.type.startsWith("video/")) { showToast?.("Format non pris en charge. Utilisez un fichier MP4."); return; }
    setUpload({ name: file.name, pct: 0 });
    try {
      const init = await readJson(await fetch("/api/videos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ size: file.size }) }));
      if (!init.uploadId) throw new Error(init.error || "Envoi impossible.");
      const total = Math.ceil(file.size / init.chunkSize);
      for (let i = 0; i < total; i++) {
        const res = await fetch(`/api/videos/${init.uploadId}?index=${i}`, { method: "PUT", body: file.slice(i * init.chunkSize, (i + 1) * init.chunkSize) });
        if (!res.ok) throw new Error((await readJson(res)).error || "Échec de l'envoi.");
        setUpload({ name: file.name, pct: Math.round(((i + 1) / total) * 100) });
      }
      const done = await readJson(await fetch(`/api/videos/${init.uploadId}/complete`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ size: file.size }) }));
      if (!done.url) throw new Error(done.error || "Vidéo non validée.");
      setExtras({ videoUrl: done.url, videoName: file.name, videoSize: file.size });
      showToast?.("Vidéo ajoutée ✓");
    } catch (e) { showToast?.(e.message); } finally { setUpload(null); }
  };
  const addYoutube = () => {
    const id = parseYouTubeId(yt);
    if (!id) { showToast?.("Lien YouTube invalide."); return; }
    setExtras({ youtubeUrl: youtubeWatchUrl(id) });
    setYt("");
  };

  return (
    <div className="space-y-3" data-testid="result-media">
      <div className={card}>
        <p className="text-sm font-semibold">Image et médias <span className="text-xs text-gray-400 font-normal">(optionnels : publiés avec le post)</span></p>
        <div className="flex gap-1 text-sm mt-3" role="tablist" data-testid="media-mode">
          {[["photo", "Photo ou vidéo"], ["carousel", "Carrousel de photos"]].map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={mode === k} onClick={() => setMode(k)} data-testid={`media-mode-${k}`} className={`px-3.5 py-1.5 rounded-lg border ${mode === k ? "border-[#C2456F] bg-[#fff1f1] text-[#9E3157] font-semibold" : "border-gray-200 text-gray-500 hover:border-gray-300"}`}>{l}</button>
          ))}
        </div>
      </div>
      {mode === "carousel" ? (
        <div className={card} data-testid="result-photo-carousel">{renderCarousel?.()}</div>
      ) : (
        <>
          <div className={card} data-testid="media-image">
            <p className="text-sm font-semibold mb-3">Image du post <span className="text-xs text-gray-400 font-normal">(la même pour Instagram)</span></p>
            {image?.url ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.url} alt="Image du post" className="rounded-xl w-full mb-2" />
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={generate} disabled={busy} className={ghost}>{busy ? "…" : "Régénérer"}</button>
                  <button type="button" onClick={() => imgRef.current?.click()} disabled={busy} className={ghost}>Remplacer</button>
                  <button type="button" onClick={() => setImage(null)} className={`${ghost} hover:!border-red-400 hover:text-red-600`}>Retirer</button>
                </div>
              </>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={generate} disabled={busy} data-testid="media-generate" className="bg-gray-900 hover:bg-gray-700 disabled:bg-gray-300 text-white text-xs px-3 py-2 rounded-lg">{busy ? "…" : "Générer l'image"}</button>
                <button type="button" onClick={() => imgRef.current?.click()} disabled={busy} data-testid="media-import" className={ghost}>Importer une image</button>
              </div>
            )}
            <input ref={imgRef} type="file" accept="image/*" className="hidden" onChange={(e) => { importImage(e.target.files?.[0]); e.target.value = ""; }} />
          </div>
          <div className={card} data-testid="media-video">
            <p className="text-sm font-semibold mb-3">Vidéo du post <span className="text-xs text-gray-400 font-normal">(optionnelle : MP4, 200 Mo max)</span></p>
            {video ? (
              <>
                <video src={video.url} controls preload="metadata" className="rounded-xl w-full max-h-72 bg-black mb-2" />
                <p className="text-xs text-gray-400 mb-3">{video.name}{video.size ? ` · ${(video.size / 1048576).toFixed(1)} Mo` : ""}{image?.url ? " · la vidéo remplace l'image sur LinkedIn" : ""}</p>
                <button type="button" onClick={() => setExtras({ videoUrl: null, videoName: null, videoSize: null })} className={`${ghost} hover:!border-red-400 hover:text-red-600`}>Retirer la vidéo</button>
              </>
            ) : upload ? (
              <div>
                <p className="text-xs text-gray-500 mb-1.5 truncate">Envoi de {upload.name}… {upload.pct} %</p>
                <div className="h-2 rounded-full bg-gray-100 overflow-hidden"><div className="h-full bg-[#C2456F] transition-all" style={{ width: `${upload.pct}%` }} /></div>
              </div>
            ) : (
              <label className="flex items-center justify-center gap-2 border-2 border-dashed border-gray-200 hover:border-[#C2456F] rounded-xl py-5 text-xs text-gray-500 cursor-pointer">
                Importer une vidéo
                <input type="file" accept="video/mp4,video/quicktime,.mp4,.mov,.m4v" className="hidden" data-testid="media-video-file" onChange={(e) => { uploadVideo(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
            )}
          </div>
          <div className={card} data-testid="media-youtube">
            <p className="text-sm font-semibold mb-3">Lien YouTube <span className="text-xs text-gray-400 font-normal">(optionnel : carte cliquable sur LinkedIn)</span></p>
            {ytId ? (
              <>
                <div className="aspect-video w-full overflow-hidden rounded-xl bg-black mb-2">
                  <iframe src={youtubeEmbedUrl(ytId)} title="Aperçu YouTube" className="h-full w-full" loading="lazy" allow="encrypted-media; picture-in-picture" allowFullScreen />
                </div>
                <p className="text-xs text-gray-400 mb-3 break-all">{extras.youtubeUrl} · sur LinkedIn : carte avec miniature et titre, remplace l&apos;image</p>
                <button type="button" onClick={() => setExtras({ youtubeUrl: null })} className={`${ghost} hover:!border-red-400 hover:text-red-600`}>Retirer le lien</button>
              </>
            ) : video ? (
              <p className="text-xs text-gray-400">Retirez la vidéo importée pour utiliser un lien YouTube : un post n&apos;a qu&apos;une seule vidéo.</p>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); addYoutube(); }} className="flex flex-wrap gap-2">
                <input type="url" value={yt} onChange={(e) => setYt(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" data-testid="media-youtube-input" className="flex-1 min-w-[10rem] border border-gray-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#C2456F]" />
                <button type="submit" disabled={!yt.trim()} className="bg-[#C2456F] hover:bg-[#9E3157] disabled:bg-gray-300 text-white text-xs font-semibold px-4 py-2 rounded-lg">Ajouter</button>
              </form>
            )}
          </div>
        </>
      )}
    </div>
  );
}
