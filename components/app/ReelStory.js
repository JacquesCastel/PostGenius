"use client";
import { useRef, useState } from "react";
import { uploadImageFile } from "./uploadImage";
import InstagramFormat, { igChannelKey, igMediaOk } from "./InstagramFormat";

// Écran dédié aux réels et aux stories Instagram : format, média vertical (vidéo ou image), légende, puis enregistrement ou choix du moment.
async function readJson(res) { try { return await res.json(); } catch { return {}; } }

export default function ReelStory({ instagram, showToast, onBack, onNext, onCreated }) {
  const [format, setFormat] = useState("reel");
  const [video, setVideo] = useState(null);
  const [image, setImage] = useState(null);
  const [text, setText] = useState("");
  const [brief, setBrief] = useState(""); // description du réel, point de départ de la légende proposée par l'IA
  const [writing, setWriting] = useState(false);
  const [prevText, setPrevText] = useState(null); // légende avant la proposition, pour revenir en arrière
  const proposeCaption = async () => {
    if (brief.trim().length < 10) { showToast?.("Décrivez votre réel en une ou deux phrases."); return; }
    setWriting(true);
    try {
      const res = await fetch("/api/networks/adapt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ network: "instagram", format: "reel", brief: brief.trim() }) });
      const d = await readJson(res);
      if (!res.ok || !d.text) throw new Error(d.error || "Erreur");
      setPrevText(text); setText(d.text);
    } catch (e) { showToast?.(e.message); } finally { setWriting(false); }
  };
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);
  const ready = igMediaOk(format, image?.url, video);
  const captionOk = format === "story" || text.trim().length >= 3;
  const importImage = async (f) => {
    if (!f) return;
    setBusy(true);
    try { setImage({ url: await uploadImageFile(f) }); } catch (e) { showToast?.(e.message); } finally { setBusy(false); }
  };
  const save = async (mode) => {
    if (!ready) { showToast?.(format === "reel" ? "Un réel exige une vidéo : importez-la." : "Une story exige une image ou une vidéo."); return; }
    if (!captionOk) { showToast?.("Écrivez la légende du réel."); return; }
    setSaving(true);
    try {
      const body = { items: [{ channels: [{ channel: igChannelKey(format), text: text.trim(), ...(video?.url ? { videoUrl: video.url } : {}), ...(format === "story" && !video?.url && image?.url ? { imageUrl: image.url } : {}) }], imageUrl: format === "story" && !video?.url ? image?.url ?? null : null, asDraft: mode === "draft", scheduledAt: mode === "now" ? new Date(Date.now() + 90 * 1000).toISOString() : null }] };
      const res = await fetch("/api/drafts/direct", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await readJson(res);
      if (!res.ok) throw new Error(d.error || "Erreur");
      showToast?.(mode === "draft" ? "Brouillon enregistré ✓" : "Publication dans la minute ✓");
      onCreated?.(d.created ?? []);
    } catch (e) { showToast?.(e.message); } finally { setSaving(false); }
  };
  const btn = "px-4 py-2 rounded-full text-sm font-semibold disabled:opacity-50";
  return (
    <div className="max-w-5xl mx-auto px-6 py-6 space-y-5" data-testid="reel-story-screen">
      <div>
        <button type="button" onClick={onBack} className="text-sm font-semibold text-[#9E3157] hover:underline">← Retour à l&apos;idée</button>
        <p className="text-xs font-semibold uppercase tracking-wide text-[#dd2a7b] mt-3">Écrire · Instagram{instagram?.igUsername ? ` · @${instagram.igUsername}` : ""}</p>
        <h1 className="font-display text-4xl mt-1">Un <em className="text-[#C2456F]">réel</em> ou une <em className="text-[#C2456F]">story</em></h1>
      </div>
      <div className="grid md:grid-cols-[minmax(0,1fr)_260px] gap-5 items-start">
        <section className="app-card p-5 space-y-4">
          <InstagramFormat format={format} setFormat={setFormat} video={video} setVideo={setVideo} formats={["post", "story", "reel"]} showToast={showToast} />
          {format === "story" && !video?.url && (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} data-testid="reel-image-import" className="px-3 py-1.5 rounded-full border border-gray-200 text-[12.5px] text-gray-600 hover:border-[#C2456F]">{busy ? "…" : image?.url ? "Changer l'image" : "Importer une image"}</button>
              {image?.url && <button type="button" onClick={() => setImage(null)} className="text-xs text-[#9E3157] hover:underline">Retirer l&apos;image</button>}
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { importImage(e.target.files?.[0]); e.target.value = ""; }} />
            </div>
          )}
          {format === "reel" && (
            <div data-testid="reel-brief">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-600 mb-1">De quoi parle ce réel ?</p>
              <div className="flex flex-wrap gap-2">
                <input value={brief} onChange={(e) => setBrief(e.target.value)} maxLength={1500} placeholder="Ex. : trois erreurs à éviter avant un salon professionnel" data-testid="reel-brief-input" className="flex-1 min-w-[12rem] border border-gray-200 rounded-lg px-3 py-2 text-sm" />
                <button type="button" onClick={proposeCaption} disabled={writing} data-testid="reel-propose" className="px-4 py-2 rounded-full border border-[#C2456F] text-[#9E3157] text-sm font-semibold disabled:opacity-50">{writing ? "Écriture…" : "Proposer une légende"}</button>
              </div>
              <p className="text-xs text-gray-500 mt-1">L&apos;IA écrit la légende d&apos;après votre description : elle ne voit pas la vidéo. Relisez-la avant de publier.{prevText !== null && <> <button type="button" onClick={() => { setText(prevText); setPrevText(null); }} className="text-[#9E3157] hover:underline" data-testid="reel-undo">Revenir à ma légende</button></>}</p>
            </div>
          )}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-600 mb-1">{format === "story" ? "Texte (facultatif, non affiché sur la story)" : "Légende du réel"}</p>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={7} maxLength={2200} data-testid="reel-caption" placeholder={format === "story" ? "Note pour vous : la story est publiée sans légende." : "Accroche en première ligne, puis l'essentiel en quelques phrases, et 3 à 5 hashtags."} className="w-full border border-gray-200 rounded-lg p-3 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#C2456F]" />
            <p className="text-xs text-gray-500 mt-1">{text.length} / 2 200</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button type="button" onClick={() => save("draft")} disabled={saving} data-testid="reel-save-draft" className={`${btn} border border-gray-200 text-gray-700 hover:border-[#C2456F]`}>Enregistrer en brouillon</button>
            <button type="button" onClick={() => save("now")} disabled={saving} data-testid="reel-save-now" className={`${btn} border border-gray-200 text-gray-700 hover:border-[#C2456F]`}>Publier dans la minute</button>
            <span className="flex-1" />
            <button type="button" onClick={() => { if (!ready) { showToast?.(format === "reel" ? "Un réel exige une vidéo : importez-la." : "Une story exige une image ou une vidéo."); return; } if (!captionOk) { showToast?.("Écrivez la légende du réel."); return; } onNext?.({ picked: ["instagram"], texts: { instagram: text.trim() }, image: format === "story" && !video?.url ? image : null, crops: {}, igFormat: format, igVideo: video, extras: {} }); }} data-testid="reel-next" className={`${btn} bg-[#C2456F] hover:bg-[#9E3157] text-white`}>Choisir le moment →</button>
          </div>
        </section>
        <aside className="app-card p-3" aria-label="Aperçu vertical">
          <div className="aspect-[9/16] w-full rounded-xl bg-black overflow-hidden flex items-center justify-center" data-testid="reel-preview">
            {video?.url ? <video src={video.url} controls preload="metadata" className="w-full h-full object-cover" /> : image?.url && format === "story" ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={image.url} alt="Story" className="w-full h-full object-cover" /> : <p className="text-xs text-gray-400 px-4 text-center">{format === "reel" ? "Importez la vidéo du réel (vertical 9:16)" : "Importez une image ou une vidéo verticale"}</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
