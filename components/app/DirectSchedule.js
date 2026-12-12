"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { uploadImageFile } from "./uploadImage";
import ChannelPreview from "./ChannelPreview";
import ChannelImage from "./ChannelImage";
import SlidesPicker from "./SlidesPicker";
import { uploadVideoFile } from "./uploadVideo";
import InstagramFormat, { igChannelKey, igMediaOk } from "./InstagramFormat";

// Programmer un post déjà rédigé, sans passer par la création : canaux, texte par canal, image, moment.
// Les canaux sont des pastilles ; chaque canal coché a son onglet et sa propre version du texte.
const LIMITS = { linkedin: 3000, instagram: 2200 };

async function readJson(res) {
  try { return await res.json(); } catch { return {}; }
}

function tomorrowAt(h = 8, m = 30) {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const p = (n) => String(n).padStart(2, "0");
  return { date: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, time: `${p(h)}:${p(m)}` };
}

// Prochains créneaux conseillés : jours (1 = lundi … 7 = dimanche) et heure du coach, les trois prochaines occurrences à venir
export function upcomingSlots(slots, now = new Date(), count = 3) {
  const days = Array.isArray(slots?.days) ? slots.days : [];
  if (!days.length) return [];
  const [h, m] = String(slots.time ?? "08:30").split(":").map((x) => parseInt(x, 10));
  const out = [];
  for (let i = 0; i < 28 && out.length < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, Number.isFinite(h) ? h : 8, Number.isFinite(m) ? m : 30);
    if (d <= now || !days.includes(((d.getDay() + 6) % 7) + 1)) continue;
    const p = (n) => String(n).padStart(2, "0");
    out.push({ date: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, time: `${p(d.getHours())}:${p(d.getMinutes())}`, label: d.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "").replace(/^./, (c) => c.toUpperCase()) + " " + `${p(d.getHours())}:${p(d.getMinutes())}` });
  }
  return out;
}

export function channelList({ linkedin, orgs, instagram, clientSpace }) {
  const list = [];
  if (linkedin?.connected && !clientSpace) list.push({ key: "linkedin_person", kind: "linkedin", label: "LinkedIn · mon profil", sub: "Voix « je »", dot: "#0a66c2" });
  if (linkedin?.orgConnected) for (const o of orgs ?? []) list.push({ key: `linkedin_org:${o.urn}`, kind: "linkedin", label: `LinkedIn · page ${o.name}`, sub: "Voix « nous »", dot: "#0a66c2" });
  if (instagram) list.push({ key: "instagram", kind: "instagram", label: "Instagram", sub: "Image obligatoire, légende courte", dot: "#dd2a7b" });
  return list;
}

export default function DirectSchedule({ initialDate = null, prefill = null, linkedin, orgs, instagram, clientSpace = false, showToast, onCreated, onGoBatch }) {
  const channels = useMemo(() => channelList({ linkedin, orgs, instagram, clientSpace }), [linkedin, orgs, instagram, clientSpace]);
  const [picked, setPicked] = useState(() => (prefill?.picked?.length ? prefill.picked : channels[0] ? [channels[0].key] : []));
  const [texts, setTexts] = useState(() => prefill?.texts ?? {});
  const [active, setActive] = useState(null);
  const [crops, setCrops] = useState(() => prefill?.crops ?? {}); // cadrage propre à un canal
  const [igFormat, setIgFormat] = useState(() => prefill?.igFormat ?? "post"); // format Instagram : post | story | réel
  const [igVideo, setIgVideo] = useState(() => prefill?.igVideo ?? null);
  const [igSlides, setIgSlides] = useState(() => prefill?.igSlides ?? []);
  // Média des posts LinkedIn (vidéo ou carrousel publié en document) : le même pour tous les canaux LinkedIn choisis
  const [liKind, setLiKind] = useState("none"); // none | video | carousel
  const [liVideo, setLiVideo] = useState(null); // { url, name }
  const [liSlides, setLiSlides] = useState([]);
  const [liPct, setLiPct] = useState(null);
  const effImage = (k) => crops[k] || image?.url || null;
  const [image, setImage] = useState(() => prefill?.image ?? null); // { url } : adresse enregistrée par l'application
  const [uploading, setUploading] = useState(false);
  const [adapting, setAdapting] = useState(false);
  const init = useMemo(() => {
    const t = tomorrowAt();
    if (initialDate instanceof Date && !isNaN(initialDate)) {
      const p = (n) => String(n).padStart(2, "0");
      t.date = `${initialDate.getFullYear()}-${p(initialDate.getMonth() + 1)}-${p(initialDate.getDate())}`;
    }
    return t;
  }, [initialDate]);
  const [date, setDate] = useState(init.date);
  const [time, setTime] = useState(init.time);
  const [validate, setValidate] = useState(false);
  const [perChannel, setPerChannel] = useState(false); // « Heure par canal »
  const [times, setTimes] = useState({}); // canal → { date, time }
  const [slots, setSlots] = useState(null); // jours et heure conseillés par le coach
  useEffect(() => {
    fetch("/api/stats/coach?scope=all").then(readJson).then((x) => setSlots(x?.slots ?? { days: [] })).catch(() => setSlots({ days: [] }));
  }, []);
  const suggestions = useMemo(() => upcomingSlots(slots), [slots]);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  const shown = picked.filter((k) => channels.some((c) => c.key === k));
  const current = shown.includes(active) ? active : shown[0] ?? null;
  const cur = channels.find((c) => c.key === current);
  const toggle = (k) => setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));
  const needsImage = shown.includes("instagram");
  const firstLinkedin = shown.find((k) => k !== "instagram");

  const onFile = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      setImage({ url: await uploadImageFile(file) });
    } catch (e) {
      showToast?.(e.message || "Erreur d'import");
    } finally {
      setUploading(false);
    }
  };

  const adaptInstagram = async () => {
    const src = texts[firstLinkedin] ?? "";
    if (src.trim().length < 3) { showToast?.("Écrivez d'abord le texte LinkedIn : on l'adapte ensuite pour Instagram."); return; }
    setAdapting(true);
    try {
      const res = await fetch("/api/networks/adapt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ network: "instagram", text: src }) });
      const d = await readJson(res);
      if (!res.ok) throw new Error(d.error || "Adaptation impossible");
      setTexts((t) => ({ ...t, instagram: d.text }));
    } catch (e) {
      showToast?.(e.message);
    } finally {
      setAdapting(false);
    }
  };

  const stamp = (c) => {
    const t = perChannel ? times[c] ?? { date, time } : { date, time };
    return new Date(`${t.date}T${t.time}`).toISOString();
  };
  // mode : "schedule" (date choisie), "now" (dans la minute), "draft"
  const submit = async (mode) => {
    if (!shown.length) { showToast?.("Choisissez au moins un canal."); return; }
    if (needsImage && !shown.filter((k) => k === "instagram").every((k) => igMediaOk(igFormat, effImage(k), igVideo, igSlides))) { showToast?.(igFormat === "carousel" ? "Un carrousel Instagram exige de 2 à 10 images : ajoutez-les." : "Instagram exige une image : ajoutez-en une."); return; }
    const hasLi = shown.some((k) => k !== "instagram");
    if (hasLi && liKind === "video" && !liVideo?.url) { showToast?.("Importez la vidéo LinkedIn, ou choisissez « Aucun »."); return; }
    if (hasLi && liKind === "carousel" && liSlides.length < 2) { showToast?.("Un carrousel LinkedIn exige au moins 2 images."); return; }
    const asDraft = mode === "draft";
    const base = mode === "now" ? new Date(Date.now() + 90 * 1000).toISOString() : asDraft ? null : stamp(shown[0]);
    setBusy(true);
    try {
      const chans = shown.map((k) => ({ channel: k === "instagram" ? igChannelKey(igFormat) : k, ...(k === "instagram" && (igFormat === "story" || igFormat === "reel") && igVideo?.url ? { videoUrl: igVideo.url } : {}), ...(k === "instagram" && igFormat === "carousel" ? { documentSlides: igSlides } : {}), text: texts[k] ?? "", ...(crops[k] ? { imageUrl: crops[k] } : {}), ...(k !== "instagram" ? prefill?.extras?.[k] ?? {} : {}), ...(k !== "instagram" && liKind === "video" && liVideo?.url ? { videoUrl: liVideo.url } : {}), ...(k !== "instagram" && liKind === "carousel" && liSlides.length ? { documentSlides: liSlides } : {}), ...(mode === "schedule" && perChannel ? { scheduledAt: stamp(k) } : {}) }));
      const body = { items: [{ channels: chans, imageUrl: image?.url ?? null, scheduledAt: mode === "schedule" && perChannel ? stamp(shown[0]) : base, asDraft, validate: mode === "now" ? false : validate }] };
      const res = await fetch("/api/drafts/direct", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await readJson(res);
      if (!res.ok) throw new Error(d.error || "Erreur");
      showToast?.(asDraft ? "Brouillon enregistré ✓" : mode === "now" ? "Publication dans la minute ✓" : validate ? "Post en attente de validation ✓" : "Post programmé ✓");
      onCreated?.(d.created ?? []);
    } catch (e) {
      showToast?.(e.message);
    } finally {
      setBusy(false);
    }
  };

  const len = (texts[current] ?? "").length;
  const max = cur ? LIMITS[cur.kind] : 0;

  if (!channels.length) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-10" data-testid="direct-empty">
        <p className="text-lg font-semibold">Aucun canal connecté</p>
        <p className="text-sm text-gray-600 mt-2">Connectez LinkedIn ou Instagram dans « Connexions » pour programmer un post.</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-6 space-y-5" data-testid="direct-schedule">
      <div className="flex items-baseline gap-3 flex-wrap">
        <h1 className="font-display text-3xl">Programmer un <em className="text-[#C2456F]">post</em></h1>
        <p className="text-sm text-gray-600">Votre texte, vos canaux, votre date : sans passer par la création.</p>
        {onGoBatch && <button type="button" onClick={onGoBatch} data-testid="direct-go-batch" className="ml-auto text-sm font-semibold text-[#9E3157] hover:underline">Importer en lot →</button>}
      </div>
      <div className="grid lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_300px] gap-5 items-start">
        <section className="app-card p-4 space-y-3 lg:row-span-2 xl:row-span-1" aria-label="Canaux et image">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Canaux</p>
          {channels.map((c) => (
            <label key={c.key} className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 cursor-pointer ${picked.includes(c.key) ? "border-[#C2456F] bg-[#fff8f8]" : "border-gray-200 bg-white"}`}>
              <input type="checkbox" checked={picked.includes(c.key)} onChange={() => toggle(c.key)} data-testid={`direct-channel-${c.key}`} />
              <span className="w-2 h-2 rounded-full shrink-0" style={{ background: c.dot }} aria-hidden="true" />
              <span className="flex-1 text-sm"><b className="block">{c.label}</b><span className="text-xs text-gray-500">{c.sub}</span></span>
            </label>
          ))}
          <label className="flex items-center gap-3 rounded-xl border border-gray-200 px-3 py-2.5 opacity-50">
            <input type="checkbox" disabled /><span className="w-2 h-2 rounded-full bg-[#1877f2]" aria-hidden="true" />
            <span className="flex-1 text-sm"><b className="block">Facebook</b><span className="text-xs text-gray-500">Bientôt disponible</span></span>
          </label>
          {shown.includes("instagram") && <><p className="text-xs font-semibold uppercase tracking-wide text-gray-500 pt-2">Format Instagram</p><InstagramFormat format={igFormat} setFormat={setIgFormat} video={igVideo} setVideo={setIgVideo} slides={igSlides} setSlides={setIgSlides} showToast={showToast} /></>}
          {shown.some((k) => k !== "instagram") && (
            <div className="space-y-2" data-testid="direct-linkedin-media">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 pt-2">Média LinkedIn</p>
              <div className="flex flex-wrap gap-1.5">
                {[["none", "Image seule"], ["video", "Vidéo"], ["carousel", "Carrousel"]].map(([k, l]) => (
                  <button key={k} type="button" onClick={() => setLiKind(k)} aria-pressed={liKind === k} data-testid={`direct-li-${k}`}
                    className={`px-3 py-1.5 rounded-full border text-[12.5px] ${liKind === k ? "border-[#C2456F] bg-[#F6E3E0] text-[#9E3157] font-semibold" : "border-gray-200 text-gray-600 hover:border-[#C2456F]"}`}>{l}</button>
                ))}
              </div>
              {liKind === "video" && (liVideo?.url ? (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-emerald-700" data-testid="direct-li-video-ok">Vidéo : {liVideo.name}</span>
                  <button type="button" onClick={() => setLiVideo(null)} className="text-[#9E3157] hover:underline">Retirer</button>
                </div>
              ) : (
                <label className="inline-block px-3 py-1.5 rounded-full border border-gray-200 text-[12.5px] text-gray-600 hover:border-[#C2456F] cursor-pointer">
                  {liPct != null ? `Envoi… ${liPct} %` : "Importer une vidéo (MP4, 200 Mo max)"}
                  <input type="file" accept="video/mp4,video/quicktime,.mp4,.mov,.m4v" className="hidden" data-testid="direct-li-video-file" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f || liPct != null) return; try { setLiVideo(await uploadVideoFile(f, setLiPct)); showToast?.("Vidéo ajoutée ✓"); } catch (err) { showToast?.(err.message); } finally { setLiPct(null); } }} />
                </label>
              ))}
              {liKind === "carousel" && <SlidesPicker slides={liSlides} setSlides={setLiSlides} min={2} max={20} showToast={showToast} testId="direct-li-carousel" />}
              {liKind !== "none" && <p className="text-xs text-gray-500">{liKind === "video" ? "La vidéo remplace l'image sur LinkedIn." : "Le carrousel est publié en document et remplace l'image."}</p>}
            </div>
          )}
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 pt-2">Image</p>
          {image?.url ? (
            <div className="space-y-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.url} alt="Image du post" className="w-full rounded-lg border border-gray-200" data-testid="direct-image" />
              <button type="button" onClick={() => { setImage(null); setCrops({}); }} className="text-xs text-[#9E3157] hover:underline">Retirer l&apos;image</button>
              {cur && <ChannelImage kind={cur.kind} baseUrl={image.url} ownUrl={crops[cur.key] || null} onChange={(u) => setCrops((m) => { const n = { ...m }; if (u) n[cur.key] = u; else delete n[cur.key]; return n; })} showToast={showToast} />}
            </div>
          ) : (
            <button type="button" onClick={() => fileRef.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files?.[0]); }} disabled={uploading} data-testid="direct-image-add" className="w-full border-2 border-dashed border-gray-300 rounded-xl p-5 text-sm text-gray-600 hover:border-[#C2456F]">
              {uploading ? "Import…" : needsImage ? "Déposez une image (obligatoire pour Instagram)" : "Déposez une image ou cliquez pour en choisir une"}
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
        </section>

        <section className="min-w-0" aria-label="Texte par canal">
          <div className="flex flex-wrap" role="tablist">
            {shown.map((k) => {
              const c = channels.find((x) => x.key === k);
              return (
                <button key={k} type="button" role="tab" aria-selected={k === current} onClick={() => setActive(k)} data-testid={`direct-tab-${k}`} className={`px-4 py-2 rounded-t-xl border border-b-0 text-sm flex items-center gap-2 mr-1 ${k === current ? "bg-white font-semibold border-gray-200" : "bg-[#f4ece8] text-gray-600 border-transparent"}`}>
                  <span className="w-2 h-2 rounded-full" style={{ background: c.dot }} aria-hidden="true" />{c.label}
                </button>
              );
            })}
          </div>
          <div className="app-card !rounded-tl-none p-4">
            {cur ? (
              <>
                <textarea value={texts[current] ?? ""} onChange={(e) => setTexts((t) => ({ ...t, [current]: e.target.value }))} rows={14} placeholder={cur.kind === "instagram" ? "Légende Instagram : accroche courte, quelques hashtags, pas de lien." : "Collez ou écrivez votre post."} data-testid="direct-text" className="w-full border border-gray-200 rounded-lg p-3 text-[15px] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#C2456F]" />
                <div className="flex items-center gap-4 text-xs text-gray-500 mt-2 flex-wrap">
                  <span className={len > max ? "text-red-600 font-semibold" : ""}>{len} / {max.toLocaleString("fr-FR")}</span>
                  {cur.kind === "instagram" && <span>Pas de lien cliquable</span>}
                  <span className="flex-1" />
                  {cur.kind === "instagram" && firstLinkedin && (
                    <button type="button" onClick={adaptInstagram} disabled={adapting} data-testid="direct-adapt" className="text-[#9E3157] font-semibold hover:underline">{adapting ? "Adaptation…" : "Adapter depuis LinkedIn (IA)"}</button>
                  )}
                </div>
              </>
            ) : (
              <p className="text-sm text-gray-600 p-4">Cochez un canal pour écrire sa version.</p>
            )}
          </div>
          {cur && <div className="mt-4"><ChannelPreview kind={cur.kind} text={texts[current] ?? ""} imageUrl={effImage(cur.key)} name={cur.kind === "instagram" ? instagram?.igUsername ?? "" : cur.key === "linkedin_person" ? linkedin?.name ?? "" : cur.label.replace("LinkedIn · page ", "")} subtitle={cur.kind === "instagram" ? "" : cur.key === "linkedin_person" ? "" : "Page"} picture={cur.kind === "instagram" ? instagram?.igPicture ?? "" : ""} /></div>}
        </section>

        <section className="app-card p-4 space-y-3 lg:col-start-2 xl:col-start-3" aria-label="Moment">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Le moment</p>
          <div className="flex gap-2 flex-wrap" role="group" aria-label="Heure">
            {[[false, "Même heure partout"], [true, "Heure par canal"]].map(([v, label]) => (
              <button key={label} type="button" aria-pressed={perChannel === v} onClick={() => setPerChannel(v)} data-testid={v ? "direct-per-channel" : "direct-same-time"} className={`px-3 py-1.5 rounded-full border text-[12.5px] ${perChannel === v ? "border-[#C2456F] bg-[#F6E3E0] text-[#9E3157] font-semibold" : "border-gray-200 bg-white text-gray-600"}`}>{label}</button>
            ))}
          </div>
          {perChannel ? (
            <div className="space-y-2" data-testid="direct-times">
              {shown.map((k) => {
                const t = times[k] ?? { date, time };
                const set = (patch) => setTimes((m) => ({ ...m, [k]: { ...t, ...patch } }));
                return (
                  <div key={k}>
                    <p className="text-xs text-gray-500 mb-1">{channels.find((c) => c.key === k).label}</p>
                    <div className="grid grid-cols-2 gap-2">
                      <input type="date" aria-label="Date" value={t.date} onChange={(e) => set({ date: e.target.value })} className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm" />
                      <input type="time" aria-label="Heure" value={t.time} onChange={(e) => set({ time: e.target.value })} className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm" />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs text-gray-500">Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} data-testid="direct-date" className="mt-1 w-full border border-gray-200 rounded-lg px-2 py-2 text-sm text-gray-900" /></label>
              <label className="text-xs text-gray-500">Heure<input type="time" value={time} onChange={(e) => setTime(e.target.value)} data-testid="direct-time" className="mt-1 w-full border border-gray-200 rounded-lg px-2 py-2 text-sm text-gray-900" /></label>
            </div>
          )}
          {suggestions.length > 0 && (
            <div data-testid="direct-suggestions">
              <p className="text-xs text-gray-500 mb-1.5">Meilleurs créneaux pour votre audience</p>
              <div className="flex gap-1.5 flex-wrap">
                {suggestions.map((sg) => (
                  <button key={sg.label} type="button" onClick={() => { setDate(sg.date); setTime(sg.time); if (perChannel) setTimes({}); }} className={`px-3 py-1.5 rounded-full border text-[12.5px] ${date === sg.date && time === sg.time ? "border-[#C2456F] bg-[#F6E3E0] text-[#9E3157] font-semibold" : "border-gray-200 bg-white text-gray-600"}`}>{sg.label}</button>
                ))}
              </div>
            </div>
          )}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={validate} onChange={(e) => setValidate(e.target.checked)} /> Me demander de valider avant l&apos;envoi</label>
          <div className="rounded-lg bg-[#fbf7f4] p-3 text-xs leading-relaxed text-gray-700" data-testid="direct-summary">
            <b>Résumé</b>
            {shown.length ? shown.map((k) => {
              const t = perChannel ? times[k] ?? { date, time } : { date, time };
              return <div key={k}>{channels.find((c) => c.key === k).label} · {t.date.split("-").reverse().join("/")} à {t.time}</div>;
            }) : <div>Aucun canal choisi</div>}
          </div>
        </section>
      </div>
      <div className="sticky bottom-0 -mx-6 px-6 py-3 bg-white border-t border-gray-200 flex items-center gap-3 flex-wrap" data-testid="direct-footer">
        <span className="flex-1 min-w-[12rem] text-xs text-gray-500">Une version par canal coché : chacune se relit et se modifie séparément.</span>
        <button type="button" onClick={() => submit("draft")} disabled={busy || !shown.length} data-testid="direct-draft" className="border border-gray-300 text-gray-700 font-semibold rounded-full px-4 py-2 text-sm hover:border-[#C2456F] disabled:opacity-50">Enregistrer en brouillon</button>
        <button type="button" onClick={() => submit("now")} disabled={busy || !shown.length} data-testid="direct-now" title="Part dans la minute qui suit" className="border border-[#C2456F] text-[#9E3157] font-semibold rounded-full px-4 py-2 text-sm disabled:opacity-50">Publier maintenant</button>
        <button type="button" onClick={() => submit("schedule")} disabled={busy || !shown.length} data-testid="direct-submit" className="bg-[#C2456F] hover:bg-[#9E3157] disabled:opacity-50 text-white font-semibold rounded-full px-5 py-2 text-sm">{busy ? "Enregistrement…" : validate ? "Envoyer en validation" : "Programmer"}</button>
      </div>
    </div>
  );
}
