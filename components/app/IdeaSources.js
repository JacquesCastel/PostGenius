"use client";
import { useEffect, useRef, useState } from "react";
import VoiceRecorder from "@/components/VoiceRecorder";

// Première étape de « Écrire un post » : d'où vient l'idée ? Un onglet par origine, sur le même écran :
// texte libre, lien, document, dictée, vidéo ou audio. Chaque origine donne un sujet (modifiable) et, sauf le texte libre,
// une matière lue (source) dont s'appuie la rédaction.
const TABS = [["free", "Texte libre"], ["link", "Lien"], ["file", "Document"], ["voice", "Dictée"], ["media", "Vidéo ou audio"], ["reel", "Réel / Story"]];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api(path, init) {
  const res = await fetch(path, init);
  let d = {};
  try { d = await res.json(); } catch {}
  if (!res.ok) throw Object.assign(new Error(d.error || "Une erreur est survenue."), { data: d, status: res.status });
  return d;
}

export default function IdeaSources({ idea, setIdea, source, setSource, language = "", showToast, onOpenReel = null }) {
  const [tab, setTab] = useState("free");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState(null);
  const [voice, setVoice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [media, setMedia] = useState(null);
  const [info, setInfo] = useState(null);
  const [phase, setPhase] = useState("idle"); // idle | uploading | processing
  const [pct, setPct] = useState(0);
  const jobRef = useRef(null);
  const stop = useRef(false);
  useEffect(() => () => { stop.current = true; }, []);
  useEffect(() => {
    if (tab !== "media" || info) return;
    fetch("/api/repurpose/media").then((r) => r.json()).then((d) => { if (d?.maxMb) setInfo(d); }).catch(() => {});
  }, [tab, info]);

  const take = (s, fallbackTitle) => {
    setSource(s);
    if (!idea.trim() && (s.title || fallbackTitle)) setIdea(String(s.title || fallbackTitle).slice(0, 300));
  };
  const read = async (body, init) => {
    setBusy(true); setError(null);
    try { take(await api("/api/generate/source", body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : init)); setUrl(""); setFile(null); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const readFile = () => { const fd = new FormData(); fd.append("file", file); return read(null, { method: "POST", body: fd }); };

  const useVoice = () => {
    const t = voice.trim();
    if (t.length >= 200) take({ kind: "text", title: "Dictée vocale", origin: "dictée vocale", text: t.slice(0, 12000) }, "Dictée vocale");
    else setIdea(((idea.trim() ? idea.trim() + "\n" : "") + t).slice(0, 1500));
    setVoice("");
  };

  const dropJob = () => { const id = jobRef.current; jobRef.current = null; if (id) fetch(`/api/repurpose/media/${id}`, { method: "DELETE" }).catch(() => {}); };
  const sendMedia = async () => {
    setBusy(true); setError(null); stop.current = false;
    try {
      if (info && media.size > info.maxMb * 1048576) throw new Error(`Fichier trop volumineux : ${info.maxMb} Mo au maximum.`);
      const job = await api("/api/repurpose/media", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: media.name, size: media.size, language: info?.language || "fr" }) });
      jobRef.current = job.job.id;
      const chunk = job.chunkBytes || 8 * 1048576;
      setPhase("uploading"); setPct(0);
      let offset = 0;
      while (offset < media.size) {
        if (stop.current) return;
        const end = Math.min(offset + chunk, media.size);
        let sent = false;
        for (let a = 0; a < 3 && !sent; a++) {
          try { await api(`/api/repurpose/media/${job.job.id}/chunk?offset=${offset}`, { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: media.slice(offset, end) }); sent = true; }
          catch (e) { if (e.status === 409 && typeof e.data?.receivedBytes === "number") { offset = e.data.receivedBytes; sent = null; break; } if (a === 2 || (e.status && e.status < 500)) throw e; await sleep(1500); }
        }
        if (sent === null) continue;
        offset = end; setPct(Math.round((offset / media.size) * 100));
      }
      await api(`/api/repurpose/media/${job.job.id}/start`, { method: "POST" });
      setPhase("processing"); setPct(1);
      for (;;) {
        await sleep(2500);
        if (stop.current) return;
        const j = await api(`/api/repurpose/media/${job.job.id}`);
        setPct(j.progress || 0);
        if (j.status === "error") throw new Error(j.error || "Le traitement a échoué.");
        if (j.status === "done") {
          const text = String(j.transcript || "").trim();
          if (text.length < 20) throw new Error("Aucune parole détectée dans ce fichier.");
          take({ kind: "text", title: media.name.replace(/\.[a-z0-9]{2,5}$/i, ""), origin: "transcription", text: text.slice(0, 12000) });
          break;
        }
      }
    } catch (e) { setError(e.message); } finally { dropJob(); setPhase("idle"); setBusy(false); setMedia(null); }
  };

  const btn = "shrink-0 bg-[#C2456F] hover:bg-[#9E3157] disabled:bg-gray-300 text-white text-sm font-semibold px-4 py-2 rounded-xl";
  return (
    <div data-testid="idea-sources">
      <div className="flex flex-nowrap overflow-x-auto gap-1 border-b border-gray-200 mb-4" role="tablist" aria-label="Origine de l'idée">
        {TABS.filter(([k]) => k !== "reel" || onOpenReel).map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => { if (k === "reel") { onOpenReel?.(); return; } setTab(k); setError(null); }} data-testid={`idea-tab-${k}`} className={`px-4 py-2 text-sm whitespace-nowrap shrink-0 border-b-2 -mb-px ${tab === k ? "border-[#C2456F] text-[#9E3157] font-semibold" : "border-transparent text-gray-500 hover:text-gray-800"}`}>{l}</button>
        ))}
      </div>
      {tab === "link" && (
        <div className="space-y-2 mb-4">
          <div className="flex gap-2">
            <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => e.key === "Enter" && url.trim() && read({ url: url.trim() })} placeholder="https://… (adresse d'un article)" data-testid="idea-url" className="flex-1 min-w-0 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#C2456F]" />
            <button type="button" onClick={() => read({ url: url.trim() })} disabled={busy || !url.trim()} data-testid="idea-read-link" className={btn}>{busy ? "Lecture…" : "Lire l'article"}</button>
          </div>
          <p className="text-xs text-gray-500">Le copilote lit la page et écrit à partir de son contenu, avec votre point de vue. Rien n&apos;est enregistré.</p>
        </div>
      )}
      {tab === "file" && (
        <div className="space-y-2 mb-4">
          <div className="flex gap-2 items-center flex-wrap">
            <input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => setFile(e.target.files?.[0] ?? null)} data-testid="idea-file" className="text-sm flex-1 min-w-0" />
            <button type="button" onClick={readFile} disabled={busy || !file} data-testid="idea-read-file" className={btn}>{busy ? "Lecture…" : "Lire le document"}</button>
          </div>
          <p className="text-xs text-gray-500">PDF ou Word (.docx), 8 Mo au plus. Le fichier n&apos;est pas conservé.</p>
        </div>
      )}
      {tab === "voice" && (
        <div className="space-y-3 mb-4" data-testid="idea-voice">
          {voice === "" ? (
            <VoiceRecorder language={language} onText={(t) => setVoice(t)} />
          ) : (
            <>
              <textarea value={voice} onChange={(e) => setVoice(e.target.value)} rows={6} maxLength={12000} className="w-full border border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#C2456F]" data-testid="idea-voice-text" />
              <p className="text-xs text-gray-500">{voice.trim().length} caractères{voice.trim().length < 200 ? " : en dessous de 200, la dictée est ajoutée à votre sujet." : " : la dictée sert de matière au post."}</p>
              <div className="flex gap-3 items-center flex-wrap">
                <button type="button" onClick={useVoice} disabled={!voice.trim()} data-testid="idea-voice-use" className={btn}>Utiliser cette dictée</button>
                <button type="button" onClick={() => setVoice("")} className="text-sm text-gray-500 underline">Réenregistrer</button>
              </div>
            </>
          )}
        </div>
      )}
      {tab === "media" && (
        <div className="space-y-2 mb-4" data-testid="idea-media">
          <div className="flex gap-2 items-center flex-wrap">
            <input type="file" accept="video/*,audio/*,.mp4,.mov,.mp3,.m4a,.wav,.webm" disabled={busy} onChange={(e) => setMedia(e.target.files?.[0] ?? null)} data-testid="idea-media-file" className="text-sm flex-1 min-w-0" />
            <button type="button" onClick={sendMedia} disabled={busy || !media} data-testid="idea-read-media" className={btn}>{phase === "uploading" ? `Envoi ${pct} %` : phase === "processing" ? `Transcription ${pct} %` : "Transcrire"}</button>
          </div>
          <p className="text-xs text-gray-500">{info ? `Jusqu'à ${info.maxMb} Mo.` : "Vidéo ou audio."} Le texte parlé sert de matière au post ; le fichier est supprimé après transcription.</p>
        </div>
      )}
      {error && <p className="text-sm text-red-700 mb-3" data-testid="idea-error">{error}</p>}
      {source && (
        <p className="flex items-center gap-2 flex-wrap text-sm bg-emerald-50 text-emerald-800 rounded-xl px-3 py-2 mb-3" data-testid="idea-source-chip">
          <span>✓ Matière lue : <b>{source.title || source.origin}</b>{source.origin && source.title ? ` (${source.origin})` : ""}</span>
          <button type="button" onClick={() => setSource(null)} className="ml-auto underline text-emerald-900">Retirer</button>
        </p>
      )}
    </div>
  );
}
