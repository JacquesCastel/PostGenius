"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { MOOD_CHOICES, NEWS_STARTERS } from "@/lib/moods";
import { POST_ANGLES } from "@/lib/postAngles";
import { channelList } from "./DirectSchedule";
import ChannelPreview from "./ChannelPreview";
import IdeaSources from "./IdeaSources";
import ReelStory from "./ReelStory";
import { pollProblem } from "@/lib/postExtras";
import { uploadImageFile } from "./uploadImage";
import ChannelImage from "./ChannelImage";
import InstagramFormat, { igChannelKey, igMediaOk } from "./InstagramFormat";

// Écrire avec l'IA, une version par canal : l'idée, l'humeur et les canaux à gauche ; au centre un onglet par canal, chaque version écrite dans la forme
// de son réseau (LinkedIn : voix « je » ou « nous » ; Instagram : image et légende courte) ; à droite l'aperçu. Puis la relecture (outils de l'ancien écran de
// résultat, fournis par la page), puis le moment.
const LIMITS = { linkedin: 3000, instagram: 2200 };
async function readJson(res) {
  try { return await res.json(); } catch { return {}; }
}

export default function WriteChannels({ profile, linkedin, orgs, instagram, clientSpace = false, showToast, onCreated, onNext, onGoSchedule, renderReview }) {
  const channels = useMemo(() => channelList({ linkedin, orgs, instagram, clientSpace }), [linkedin, orgs, instagram, clientSpace]);
  const [stage, setStage] = useState("idea"); // "idea" : De quoi voulez-vous parler ? ; "write" : canaux, versions, aperçu ; "review" : relecture
  const [threads, setThreads] = useState({}); // conversation « Réécrire », par canal
  const [editing, setEditing] = useState(false);
  const [angle, setAngle] = useState(null);
  const [source, setSource] = useState(null); // matière lue (lien, document, dictée, vidéo) : { title, origin, text }
  const [idea, setIdea] = useState("");
  const [mood, setMood] = useState(null);
  const [picked, setPicked] = useState(() => channels.map((c) => c.key).slice(0, 1));
  const [texts, setTexts] = useState({});
  const [active, setActive] = useState(null);
  const [image, setImage] = useState(null);
  const [crops, setCrops] = useState({}); // cadrage propre à un canal : { [canal]: url } ; l'image commune reste intacte
  const [igFormat, setIgFormat] = useState("post"); // post | story | réel (Instagram)
  const [igVideo, setIgVideo] = useState(null); // vidéo d'une story ou d'un réel : { url, name }
  const [igSlides, setIgSlides] = useState([]); // images d'un carrousel Instagram (2 à 10)
  const igReady = () => igMediaOk(igFormat, effImage("instagram"), igVideo, igSlides);
  const effImage = (k) => crops[k] || image?.url || null;
  useEffect(() => { setCrops({}); }, [image?.url]); // une nouvelle image commune annule les cadrages
  const [whys, setWhys] = useState({}); // « Pourquoi ce post ? » renvoyé par l'écriture, par canal
  const [origin, setOrigin] = useState({}); // version d'origine de l'IA, par canal
  const [extras, setExtras] = useState({}); // mentions, sondage et premier commentaire, par canal LinkedIn
  const taRef = useRef(null);
  const [writing, setWriting] = useState(false);
  const [busyKey, setBusyKey] = useState(null);
  const [imgBusy, setImgBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);

  const shown = picked.filter((k) => channels.some((c) => c.key === k));
  const hasText = shown.some((k) => (texts[k] ?? "").trim());
  const current = shown.includes(active) ? active : shown[0] ?? null;
  const cur = channels.find((c) => c.key === current);
  const firstLi = shown.find((k) => k !== "instagram");
  const expertise = profile?.expertise || profile?.headline || profile?.companyName || "Communication professionnelle";
  const toggle = (k) => setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));
  const ideaOk = idea.trim().length >= 5 || Boolean(source);
  const step = stage === "review" ? 4 : hasText ? 3 : stage === "write" ? 2 : 1; // 1 · l'idée tant qu'elle n'est pas posée, 2 · les canaux ensuite, 3 · l'écriture une fois les versions écrites

  const voiceFor = (k) => (k.startsWith("linkedin_org:") ? { kind: "org", pageName: channels.find((c) => c.key === k)?.label.replace("LinkedIn · page ", "") ?? "" } : { kind: "person" });
  const generate = async (k) => {
    const res = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "simple", theme: idea.trim(), expertise, tone: "Professionnel", maxChars: 1300, mood: mood ?? undefined, publishAs: voiceFor(k), mode: "single", ...(source ? { source: { title: source.title, origin: source.origin, text: source.text } } : {}), ...(angle ? { postContext: { angle: POST_ANGLES.find((a) => a.id === angle)?.prompt } } : {}) }) });
    const d = await readJson(res);
    if (!res.ok) throw new Error(d.error || "Erreur de rédaction");
    return { text: String(d.text ?? ""), why: d.why ?? null, figureBase: d.figureBase ?? null };
  };
  // Réécriture d'une version LinkedIn selon une consigne (conversation « Réécrire » de la relecture)
  const refine = async (k, instruction, moodOverride, label) => {
    const t = (texts[k] ?? "").trim();
    if (!t || !instruction.trim() || busyKey === k) return;
    setBusyKey(k);
    try {
      const thread = threads[k] ?? [];
      const res = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "simple", theme: idea.trim(), expertise, tone: "Professionnel", maxChars: 1300, mood: (moodOverride !== undefined ? moodOverride : mood) ?? undefined, publishAs: voiceFor(k), mode: "single", refine: { text: t, instruction, history: thread.filter((m) => m.role === "user").map((m) => m.text) } }) });
      const d = await readJson(res);
      if (!res.ok) throw new Error(d.error || "Erreur inconnue");
      setTexts((m) => ({ ...m, [k]: String(d.text ?? t) }));
      if (d.why) setWhys((w) => ({ ...w, [k]: d.why }));
      if (moodOverride !== undefined) setMood(moodOverride);
      setThreads((m) => ({ ...m, [k]: [...(m[k] ?? []), { role: "user", text: label || instruction }, { role: "assistant", text: d.reply || "C'est fait : voici la nouvelle version.", remember: (d.remember ?? []).map((text) => ({ text, state: "open" })) }] }));
    } catch (e) { showToast?.(e.message); } finally { setBusyKey(null); }
  };
  const setRemember = (k, i, j, state) => setThreads((m) => ({ ...m, [k]: (m[k] ?? []).map((x, a) => (a === i ? { ...x, remember: x.remember.map((r, b) => (b === j ? { ...r, state } : r)) } : x)) }));
  const remember = async (k, i, j, text) => {
    try {
      const res = await fetch("/api/remarks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
      const d = await readJson(res);
      if (!res.ok) throw new Error(d.error || "Erreur");
      setRemember(k, i, j, "saved");
      showToast?.("Retenu : cela guidera vos prochains posts ✓");
    } catch (e) { showToast?.(e.message); }
  };
  const adapt = async (text) => {
    const res = await fetch("/api/networks/adapt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ network: "instagram", text }) });
    const d = await readJson(res);
    if (!res.ok) throw new Error(d.error || "Adaptation impossible");
    return d.text;
  };

  const writeAll = async () => {
    if (!ideaOk) { showToast?.("Décrivez votre idée en quelques mots."); return; }
    if (!shown.length) { showToast?.("Choisissez au moins un canal."); return; }
    setWriting(true);
    try {
      const lis = shown.filter((k) => k !== "instagram");
      const done = await Promise.all(lis.map(async (k) => [k, await generate(k)]));
      setExtras((m) => ({ ...m, ...Object.fromEntries(done.map(([k, g]) => [k, { ...(m[k] ?? {}), figureBase: g.figureBase }])) }));
      const next = Object.fromEntries(done.map(([k, g]) => [k, g.text]));
      setWhys(Object.fromEntries(done.map(([k, g]) => [k, g.why])));
      setOrigin({ ...next });
      if (shown.includes("instagram")) next.instagram = await adapt(next[lis[0]] ?? (await generate("linkedin_person")).text);
      setTexts(next);
      setActive(shown[0]);
    } catch (e) {
      showToast?.(e.message);
    } finally {
      setWriting(false);
    }
  };
  const rewrite = async (k) => {
    setBusyKey(k);
    try {
      let t;
      if (k === "instagram") t = await adapt(texts[firstLi] || (await generate("linkedin_person")).text);
      else { const g = await generate(k); t = g.text; setWhys((w) => ({ ...w, [k]: g.why })); setOrigin((o) => ({ ...o, [k]: t })); setExtras((m) => ({ ...m, [k]: { ...(m[k] ?? {}), figureBase: g.figureBase } })); }
      setTexts((m) => ({ ...m, [k]: t }));
    } catch (e) { showToast?.(e.message); } finally { setBusyKey(null); }
  };
  const onFile = async (f) => {
    if (!f) return;
    setImgBusy(true);
    try { setImage({ url: await uploadImageFile(f) }); } catch (e) { showToast?.(e.message); } finally { setImgBusy(false); }
  };
  const genImage = async () => {
    const text = texts[current] || texts[firstLi] || idea;
    if (!text.trim()) { showToast?.("Écrivez d'abord le texte : l'image l'illustre."); return; }
    setImgBusy(true);
    try {
      const res = await fetch("/api/image/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, prompt: "", useBrandKit: true }) });
      const d = await readJson(res);
      if (!res.ok) throw new Error(d.error || "Erreur");
      setImage({ url: d.url });
    } catch (e) { showToast?.(e.message); } finally { setImgBusy(false); }
  };

  // Compléments d'un post LinkedIn transmis au serveur (ou à l'écran « Moment »)
  const extrasFor = (k) => ({ generatedText: origin[k] || undefined, theme: idea.trim(), mood: mood ?? undefined, mentions: extras[k]?.mentions ?? [], poll: extras[k]?.poll ?? undefined, firstComment: extras[k]?.firstComment ?? "", documentSlides: extras[k]?.documentSlides ?? undefined, videoUrl: extras[k]?.videoUrl ?? undefined, youtubeUrl: extras[k]?.youtubeUrl ?? undefined });

  const save = async (mode) => {
    if (!hasText) { showToast?.("Écrivez d'abord les versions."); return; }
    if (shown.includes("instagram") && !igReady()) { showToast?.(igFormat === "reel" ? "Un réel Instagram exige une vidéo : importez-la." : igFormat === "story" ? "Une story exige une image ou une vidéo." : igFormat === "carousel" ? "Un carrousel Instagram exige de 2 à 10 images : ajoutez-les." : "Instagram exige une image : ajoutez-en une."); return; }
    for (const k of shown) {
      const issue = k !== "instagram" && extras[k]?.poll ? pollProblem(extras[k].poll) : null;
      if (issue) { showToast?.(`${issue} Complétez-le ou retirez-le avant d'enregistrer.`); return; }
    }
    setSaving(true);
    try {
      const body = { items: [{ channels: shown.map((k) => (k === "instagram" ? { channel: igChannelKey(igFormat), text: texts[k] ?? "", imageUrl: crops[k] || undefined, ...((igFormat === "story" || igFormat === "reel") && igVideo?.url ? { videoUrl: igVideo.url } : {}), ...(igFormat === "carousel" ? { documentSlides: igSlides } : {}) } : { channel: k, text: texts[k] ?? "", imageUrl: crops[k] || undefined, ...extrasFor(k) })), imageUrl: image?.url ?? null, asDraft: mode === "draft", scheduledAt: mode === "now" ? new Date(Date.now() + 90 * 1000).toISOString() : null }] };
      const res = await fetch("/api/drafts/direct", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await readJson(res);
      if (!res.ok) throw new Error(d.error || "Erreur");
      showToast?.(mode === "draft" ? "Brouillon enregistré ✓" : "Publication dans la minute ✓");
      onCreated?.(d.created ?? []);
    } catch (e) { showToast?.(e.message); } finally { setSaving(false); }
  };

  if (!channels.length) {
    return <div className="max-w-3xl mx-auto px-6 py-10"><p className="text-lg font-semibold">Aucun canal connecté</p><p className="text-sm text-gray-600 mt-2">Connectez LinkedIn ou Instagram dans « Connexions » pour écrire un post.</p></div>;
  }
  const len = (texts[current] ?? "").length;
  const ideaStage = stage === "idea";
  if (stage === "reel") return <ReelStory instagram={instagram} showToast={showToast} onBack={() => setStage("idea")} onNext={onNext} onCreated={onCreated} />;
  const setCurText = (t) => setTexts((m) => ({ ...m, [current]: typeof t === "function" ? t(m[current] ?? "") : t }));
  const setCurExtras = (patch) => setExtras((m) => ({ ...m, [current]: { ...(m[current] ?? {}), ...patch } }));
  const review = cur && cur.kind === "linkedin" && (texts[current] ?? "").trim() && renderReview
    ? renderReview({ channelKey: current, text: texts[current] ?? "", setText: setCurText, extras: extras[current] ?? {}, setExtras: setCurExtras, textareaRef: taRef, idea, source, why: whys[current] ?? null, setWhy: (w) => setWhys((m) => ({ ...m, [current]: w })), thread: threads[current] ?? [], loading: busyKey === current, mood, refine: (instr, mo, label) => refine(current, instr, mo, label), setRemember: (i, j, st) => setRemember(current, i, j, st), remember: (i, j, t) => remember(current, i, j, t), editing, setEditing, image, setImage, hasMedia: Boolean(image?.url || extras[current]?.videoUrl || extras[current]?.youtubeUrl) })
    : null;
  const steps = (
    <ol className="flex flex-wrap gap-2 text-[13px]" aria-label="Étapes">
      {["L'idée", "Les canaux", "L'écriture", "La relecture", "Le moment"].map((l, i) => (
        <li key={l} aria-current={step === i + 1 ? "step" : undefined} className={`px-3.5 py-1.5 rounded-full ${step === i + 1 ? "bg-[#C2456F] text-white font-semibold" : "text-gray-500"}`}>{i + 1} · {l}</li>
      ))}
    </ol>
  );
  if (ideaStage) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-6 space-y-5" data-testid="write-idea-stage">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#C2456F]">Écrire · un post</p>
          <h1 className="font-display text-4xl mt-1">De quoi voulez-vous <em className="text-[#C2456F]">parler ?</em></h1>
        </div>
        {steps}
        <section className="app-card p-6 space-y-4" aria-label="Votre idée">
          <IdeaSources idea={idea} setIdea={setIdea} source={source} setSource={setSource} language={profile?.postLanguage ?? ""} showToast={showToast} onOpenReel={instagram ? () => setStage("reel") : null} />
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-600">{source ? "Votre sujet, modifiable" : "Votre idée, en quelques mots"}</p>
          <textarea value={idea} onChange={(e) => setIdea(e.target.value)} rows={4} maxLength={1500} placeholder="ex : La prospection sur LinkedIn, ou une consigne libre : « explique pourquoi les managers ne relaient pas le message »" data-testid="write-idea" className="w-full border border-gray-200 rounded-xl p-3.5 text-[15px] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#C2456F]" />
          <div data-testid="write-angles">
            <p className="text-sm text-gray-600 mb-2">Sous quel angle traiter ce sujet ? <span className="text-gray-400">(facultatif)</span></p>
            <div className="flex flex-wrap gap-2">
              {POST_ANGLES.map((a) => (
                <button key={a.id} type="button" aria-pressed={angle === a.id} data-testid={`write-angle-${a.id}`} onClick={() => setAngle(angle === a.id ? null : a.id)} className={`px-4 py-2 rounded-full border text-sm ${angle === a.id ? "border-[#C2456F] bg-[#F6E3E0] text-[#9E3157] font-semibold" : "border-gray-200 bg-white text-gray-700"}`}>{a.label}</button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2" data-testid="write-starters">
            <span className="text-sm text-gray-500">Ou partez d&apos;un temps fort :</span>
            {NEWS_STARTERS.slice(0, 3).map((n) => (
              <button key={n.code} type="button" data-testid="write-starter" onClick={() => { setIdea(n.theme); setMood(n.mood); }} className={`px-4 py-2 rounded-full border text-sm ${idea === n.theme ? "border-[#C2456F] bg-[#F6E3E0] text-[#9E3157] font-semibold" : "border-gray-200 bg-white text-gray-700"}`}>{n.label}</button>
            ))}
          </div>
          {onGoSchedule && <p className="text-sm text-gray-500">Votre texte est déjà prêt ? <button type="button" onClick={onGoSchedule} data-testid="write-go-schedule" className="text-[#9E3157] font-semibold hover:underline">Choisir les canaux et la date directement</button></p>}
          <div className="border-t border-gray-100 pt-4 flex items-center gap-4 flex-wrap">
            <button type="button" onClick={() => setStage("write")} disabled={!ideaOk} data-testid="write-continue" className="bg-[#C2456F] hover:bg-[#9E3157] disabled:bg-gray-300 text-white font-semibold rounded-full px-6 py-3">Continuer : choisir les canaux →</button>
            {!ideaOk && <p className="text-sm text-gray-400">Décrivez votre sujet pour continuer.</p>}
          </div>
        </section>
      </div>
    );
  }
  const max = cur ? LIMITS[cur.kind] : 0;
  const btnLight = "border border-gray-300 text-gray-700 font-semibold rounded-full px-4 py-2 text-sm hover:border-[#C2456F] disabled:opacity-50";
  const footer = (
    <div className="sticky bottom-0 -mx-6 px-6 py-3 bg-white border-t border-gray-200 flex items-center gap-3 flex-wrap" data-testid="write-footer">
      {stage === "review" ? <button type="button" onClick={() => setStage("write")} data-testid="review-back" className="text-sm font-semibold text-[#9E3157] hover:underline">← Modifier le texte</button> : null}
      <span className="flex-1 min-w-[12rem] text-xs text-gray-500">{stage === "review" ? "Relisez chaque version avant de choisir le moment." : "Une version par canal coché : chacune se relit et se modifie séparément."}</span>
      <button type="button" onClick={() => save("draft")} disabled={saving || !hasText} data-testid="write-draft" className={btnLight}>Enregistrer en brouillon</button>
      {stage === "review" ? (
        <>
          <button type="button" onClick={() => save("now")} disabled={saving || !hasText} data-testid="write-now" title="Part dans la minute qui suit" className="border border-[#C2456F] text-[#9E3157] font-semibold rounded-full px-4 py-2 text-sm disabled:opacity-50">Publier maintenant</button>
          <button type="button" onClick={() => onNext?.({ picked: shown, texts, image, crops, igFormat, igVideo, igSlides, extras: Object.fromEntries(shown.filter((k) => k !== "instagram").map((k) => [k, extrasFor(k)])) })} disabled={!hasText} data-testid="write-next" className="bg-[#C2456F] hover:bg-[#9E3157] disabled:opacity-50 text-white font-semibold rounded-full px-5 py-2 text-sm">Choisir le moment →</button>
        </>
      ) : (
        <button type="button" onClick={() => setStage("review")} disabled={!hasText} data-testid="write-review" className="bg-[#C2456F] hover:bg-[#9E3157] disabled:opacity-50 text-white font-semibold rounded-full px-5 py-2 text-sm">Relire mon post →</button>
      )}
    </div>
  );
  const tabs = (
    <div className="flex flex-nowrap overflow-x-auto" role="tablist">
      {shown.map((k) => {
        const c = channels.find((x) => x.key === k);
        return <button key={k} type="button" role="tab" aria-selected={k === current} onClick={() => setActive(k)} data-testid={`write-tab-${k}`} className={`px-4 py-2 rounded-t-xl border border-b-0 text-sm flex items-center gap-2 mr-1 whitespace-nowrap shrink-0 ${k === current ? "bg-white font-semibold border-gray-200" : "bg-[#f4ece8] text-gray-600 border-transparent"}`}><span className="w-2 h-2 rounded-full" style={{ background: c.dot }} aria-hidden="true" />{c.label.replace(" mon profil", " profil")}</button>;
      })}
    </div>
  );
  if (stage === "review") {
    return (
      <div className="max-w-6xl mx-auto px-6 py-6 space-y-4" data-testid="write-review-stage">
        {steps}
        {tabs}
        <div className="grid xl:grid-cols-[minmax(0,1fr)_380px] gap-5 items-start">
          <div className="min-w-0" data-testid="review-main">
            {cur?.kind === "instagram" ? (
              <div className="space-y-4">
                <div className="app-card p-4"><InstagramFormat format={igFormat} setFormat={setIgFormat} video={igVideo} setVideo={setIgVideo} slides={igSlides} setSlides={setIgSlides} showToast={showToast} /></div>
                <ChannelPreview kind="instagram" text={texts[current] ?? ""} imageUrl={effImage(current)} name={instagram?.igUsername ?? ""} picture={instagram?.igPicture ?? ""} />
                <div className="app-card p-4 space-y-2">
                  <textarea value={texts[current] ?? ""} onChange={(e) => setTexts((m) => ({ ...m, [current]: e.target.value }))} rows={6} data-testid="review-instagram-text" className="w-full border border-gray-200 rounded-lg p-3 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#C2456F]" />
                  <div className="flex items-center gap-4 text-xs text-gray-500 flex-wrap">
                    <span className={(texts[current] ?? "").length > 2200 ? "text-red-600 font-semibold" : ""}>{(texts[current] ?? "").length} / 2 200</span><span>Pas de lien cliquable</span><span className="flex-1" />
                    <button type="button" onClick={() => rewrite(current)} disabled={busyKey === current} className="text-[#9E3157] font-semibold hover:underline">{busyKey === current ? "Rédaction…" : "Réécrire depuis LinkedIn"}</button>
                  </div>
                  {!igReady() && <p className="text-sm text-red-700">Instagram exige {igFormat === "reel" ? "une vidéo" : igFormat === "story" ? "une image ou une vidéo" : igFormat === "carousel" ? "de 2 à 10 images" : "une image"} : retournez à l&apos;écriture pour en ajouter.</p>}
                </div>
              </div>
            ) : review ? review.main : <p className="app-card p-6 text-sm text-gray-600">Aucun texte à relire pour ce canal.</p>}
          </div>
          <div className="space-y-4 min-w-0" data-testid="review-aside">{cur?.kind === "linkedin" ? review?.aside : null}</div>
        </div>
        {footer}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-6 space-y-4" data-testid="write-channels">
      {steps}
      <div className="grid lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_300px] gap-5 items-start">
        <section className="app-card p-4 space-y-3 lg:row-span-2 xl:row-span-1" aria-label="Idée et canaux">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">1 · L&apos;idée</p>
          <textarea value={idea} onChange={(e) => setIdea(e.target.value)} rows={5} placeholder="Votre idée, en quelques mots : ce qui s'est passé, ce que vous voulez dire." data-testid="write-idea" className="w-full border border-gray-200 rounded-xl p-3 text-[13.5px] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#C2456F]" />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Humeur">
            {MOOD_CHOICES.slice(0, 6).map((m) => (
              <button key={m.code} type="button" aria-pressed={mood === m.code} onClick={() => setMood(mood === m.code ? null : m.code)} title={m.hint} className={`px-3 py-1.5 rounded-full border text-[12.5px] ${mood === m.code ? "border-[#C2456F] bg-[#F6E3E0] text-[#9E3157] font-semibold" : "border-gray-200 bg-white text-gray-600"}`}>{m.label}</button>
            ))}
          </div>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 pt-2">2 · Les canaux</p>
          {channels.map((c) => (
            <label key={c.key} className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 cursor-pointer ${picked.includes(c.key) ? "border-[#C2456F] bg-[#fff8f8]" : "border-gray-200 bg-white"}`}>
              <input type="checkbox" checked={picked.includes(c.key)} onChange={() => toggle(c.key)} data-testid={`write-channel-${c.key}`} />
              <span className="w-2 h-2 rounded-full shrink-0" style={{ background: c.dot }} aria-hidden="true" />
              <span className="flex-1 text-sm"><b className="block">{c.label}</b><span className="text-xs text-gray-500">{c.kind === "instagram" ? "Image + légende courte" : c.sub}</span></span>
            </label>
          ))}
          <label className="flex items-center gap-3 rounded-xl border border-gray-200 px-3 py-2.5 opacity-50"><input type="checkbox" disabled /><span className="w-2 h-2 rounded-full bg-[#1877f2]" aria-hidden="true" /><span className="flex-1 text-sm"><b className="block">Facebook</b><span className="text-xs text-gray-500">Bientôt disponible</span></span></label>
          <button type="button" onClick={writeAll} disabled={writing || !shown.length} data-testid="write-go" className="w-full bg-[#C2456F] hover:bg-[#9E3157] disabled:opacity-50 text-white font-semibold rounded-xl py-2.5">{writing ? "Rédaction…" : hasText ? `Réécrire les ${shown.length} version${shown.length > 1 ? "s" : ""}` : `Écrire les ${shown.length} version${shown.length > 1 ? "s" : ""}`}</button>
        </section>

        <section className="min-w-0" aria-label="Versions">
          <div className="flex flex-nowrap overflow-x-auto" role="tablist">
            {shown.map((k) => {
              const c = channels.find((x) => x.key === k);
              return <button key={k} type="button" role="tab" aria-selected={k === current} onClick={() => setActive(k)} data-testid={`write-tab-${k}`} className={`px-4 py-2 rounded-t-xl border border-b-0 text-sm flex items-center gap-2 mr-1 whitespace-nowrap shrink-0 ${k === current ? "bg-white font-semibold border-gray-200" : "bg-[#f4ece8] text-gray-600 border-transparent"}`}><span className="w-2 h-2 rounded-full" style={{ background: c.dot }} aria-hidden="true" />{c.label.replace("LinkedIn · page", "LinkedIn · page").replace(" mon profil", " profil")}</button>;
            })}
          </div>
          <div className="app-card !rounded-tl-none">
            {cur ? (
              <>
                <div className="flex flex-wrap items-center gap-1.5 px-4 py-2.5 border-b border-gray-100">
                  {cur.kind === "instagram" && <span className={`px-3 py-1.5 rounded-full border text-[12.5px] ${igReady() ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-[#dd2a7b] bg-[#F6E3E0] text-[#9E3157] font-semibold"}`} data-testid="write-image-status">{igReady() ? (igFormat === "post" ? "Image ajoutée" : igFormat === "carousel" ? `${igSlides.length} images` : "Média ajouté") : igFormat === "reel" ? "Vidéo : obligatoire" : igFormat === "story" ? "Image ou vidéo : obligatoire" : igFormat === "carousel" ? "2 images au moins" : "Image : obligatoire"}</span>}
                  <button type="button" onClick={genImage} disabled={imgBusy} data-testid="write-image-generate" className="px-3 py-1.5 rounded-full border border-gray-200 text-[12.5px] text-gray-600 hover:border-[#C2456F]">{imgBusy ? "…" : "Générer l'image"}</button>
                  <button type="button" onClick={() => fileRef.current?.click()} disabled={imgBusy} data-testid="write-image-import" className="px-3 py-1.5 rounded-full border border-gray-200 text-[12.5px] text-gray-600 hover:border-[#C2456F]">Importer</button>
                  {image?.url && <button type="button" onClick={() => setImage(null)} className="text-xs text-[#9E3157] hover:underline">Retirer</button>}
                  {image?.url && <ChannelImage kind={cur.kind} baseUrl={image.url} ownUrl={crops[cur.key] || null} onChange={(u) => setCrops((m) => { const n = { ...m }; if (u) n[cur.key] = u; else delete n[cur.key]; return n; })} showToast={showToast} />}
                </div>
                {cur.kind === "instagram" && <div className="px-4 py-2.5 border-b border-gray-100"><InstagramFormat format={igFormat} setFormat={setIgFormat} video={igVideo} setVideo={setIgVideo} slides={igSlides} setSlides={setIgSlides} showToast={showToast} /></div>}
                <div className="p-4 flex gap-4 flex-wrap sm:flex-nowrap">
                  {cur.kind === "instagram" && effImage(cur.key) && (
                    <div className="w-44 shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={effImage(cur.key)} alt="Image du post" className="w-full aspect-square object-cover rounded-lg border border-gray-200" />
                      <p className="text-[11.5px] text-gray-500 mt-2">Recadrage propre à Instagram, l&apos;image LinkedIn reste intacte.</p>
                    </div>
                  )}
                  <textarea value={texts[current] ?? ""} onChange={(e) => setTexts((m) => ({ ...m, [current]: e.target.value }))} rows={14} placeholder={writing ? "Rédaction en cours…" : "Cliquez sur « Écrire les versions » : chaque canal reçoit son texte, que vous pouvez modifier ici."} ref={taRef} data-testid="write-text" className="flex-1 min-w-0 border border-gray-200 rounded-lg p-3 text-[14.5px] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#C2456F]" />
                </div>
                <div className="flex items-center gap-4 text-xs text-gray-500 px-4 py-2.5 border-t border-gray-100 flex-wrap">
                  <span className={len > max ? "text-red-600 font-semibold" : ""}>{len} / {max.toLocaleString("fr-FR")}</span>
                  <span>{cur.kind === "instagram" ? "Pas de lien cliquable" : "Accroche : les 2 premières lignes"}</span>
                  <span className="flex-1" />
                  <button type="button" onClick={() => rewrite(current)} disabled={busyKey === current || writing || !idea.trim()} data-testid="write-rewrite" className="text-[#9E3157] font-semibold hover:underline">{busyKey === current ? "Rédaction…" : cur.kind === "instagram" ? "Réécrire depuis LinkedIn" : "Réécrire cette version"}</button>
                </div>
              </>
            ) : <p className="p-6 text-sm text-gray-600">Cochez un canal pour écrire sa version.</p>}
          </div>
          
        </section>

        {cur ? <div className="lg:col-start-2 xl:col-start-3 xl:pt-10 space-y-4"><ChannelPreview kind={cur.kind} text={texts[current] ?? ""} imageUrl={effImage(cur.key)} name={cur.kind === "instagram" ? instagram?.igUsername ?? "" : cur.key === "linkedin_person" ? linkedin?.name ?? "" : cur.label.replace("LinkedIn · page ", "")} subtitle={cur.kind === "linkedin" && cur.key !== "linkedin_person" ? "Page" : ""} picture={cur.kind === "instagram" ? instagram?.igPicture ?? "" : ""} /></div> : <div />}
      </div>
      {footer}
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
    </div>
  );
}
