"use client";
import { useMemo, useState } from "react";
import { postChannels } from "@/lib/postChannels";

// Calendrier des publications (écran « Calendrier ») : une carte par canal et par post, semaine ou mois, création au clic sur un jour,
// glisser-déposer pour déplacer, filtre par canal, chiffres de la semaine et accès aux trois façons de créer un post.
const CH = { linkedin: { label: "LinkedIn", box: "bg-[#e8f0fb] text-[#0a66c2]" }, instagram: { label: "Instagram", box: "bg-[#fbe6f0] text-[#b3175f]" } };
const STATUS = { programmé: "Programmé", publié: "Publié", "à valider": "À valider", erreur: "Erreur", brouillon: "Brouillon" };
const DRAG = ["programmé", "à valider"];
const same = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const startOfWeek = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const hhmm = (d) => d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

export function calendarEvents(drafts, chan = "all") {
  const out = [];
  for (const d of drafts) {
    const at = d.status === "publié" ? d.publishedAt ?? d.createdAt : ["programmé", "à valider", "erreur"].includes(d.status) ? d.scheduledAt : null;
    if (!at) continue;
    for (const c of postChannels(d)) if (chan === "all" || chan === c) out.push({ date: new Date(at), draft: d, channel: c });
  }
  return out.sort((a, b) => a.date - b.date);
}

export default function PlanningCalendar({ drafts, onReschedule, onCreateAt, onGoCreate, onGoDirect, onGoBatch, onOpen, onGoDrafts }) {
  const [mode, setMode] = useState("week");
  const [chan, setChan] = useState("all");
  // À l'ouverture : la semaine en cours ; si elle est vide et qu'un post est prévu plus tard, on s'ouvre sur ce post (sinon un post programmé pour jeudi prochain reste invisible)
  const [anchor, setAnchor] = useState(() => {
    const now = new Date();
    const wk0 = startOfWeek(now);
    const wk1 = new Date(wk0.getFullYear(), wk0.getMonth(), wk0.getDate() + 7);
    const evs = calendarEvents(drafts);
    if (evs.some((e) => e.date >= wk0 && e.date < wk1)) return now;
    const nx = evs.find((e) => e.date >= wk1);
    return nx ? new Date(nx.date) : now;
  });
  const [over, setOver] = useState(null);
  const today = new Date();
  const events = useMemo(() => calendarEvents(drafts, chan), [drafts, chan]);
  const week = mode === "week";
  const first = week ? startOfWeek(anchor) : startOfWeek(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
  const days = Array.from({ length: week ? 7 : 42 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + i));
  const shift = (n) => setAnchor((a) => (week ? new Date(a.getFullYear(), a.getMonth(), a.getDate() + 7 * n) : new Date(a.getFullYear(), a.getMonth() + n, 1)));
  const wk = startOfWeek(today);
  const inWeek = events.filter((e) => e.date >= wk && e.date < new Date(wk.getFullYear(), wk.getMonth(), wk.getDate() + 7));
  const postsOfWeek = (st) => new Set(inWeek.filter((e) => e.draft.status === st).map((e) => e.draft.id)).size;
  const title = week
    ? `Semaine du ${days[0].toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}`
    : anchor.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  const loose = useMemo(() => new Set(drafts.filter((d) => d.status === "brouillon" || (!d.scheduledAt && !["publié", "programmé", "à valider", "erreur"].includes(d.status))).map((d) => d.id)).size, [drafts]);
  const inView = events.some((e) => e.date >= days[0] && e.date < new Date(days[days.length - 1].getFullYear(), days[days.length - 1].getMonth(), days[days.length - 1].getDate() + 1));
  const nextEv = events.find((e) => e.date >= new Date(today.getFullYear(), today.getMonth(), today.getDate()));
  const future = (d) => d >= new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const pill = (on, c) => `px-3 py-1.5 rounded-full border text-[12.5px] ${on ? "border-[#C2456F] bg-[#F6E3E0] text-[#9E3157] font-semibold" : "border-gray-200 bg-white text-gray-600"} ${c ?? ""}`;

  return (
    <div className="max-w-6xl mx-auto px-6 py-6 space-y-4" data-testid="planning-calendar">
      <div className="flex items-baseline gap-3 flex-wrap">
        <h1 className="font-display text-3xl">Calendrier</h1>
        <p className="text-sm text-gray-600">Posts écrits avec l&apos;IA et posts saisis à la main, au même endroit.</p>
      </div>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_260px] gap-5 items-start">
        <section className="app-card p-4 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-3">
            <button type="button" onClick={() => shift(-1)} aria-label={week ? "Semaine précédente" : "Mois précédent"} className="px-2 py-1 rounded hover:bg-gray-100">‹</button>
            <b className="text-[15px] capitalize" data-testid="planning-title">{title}</b>
            <button type="button" onClick={() => shift(1)} aria-label={week ? "Semaine suivante" : "Mois suivant"} className="px-2 py-1 rounded hover:bg-gray-100">›</button>
            <span className="flex-1" />
            {[["week", "Semaine"], ["month", "Mois"]].map(([k, l]) => <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} data-testid={`planning-mode-${k}`} className={pill(mode === k)}>{l}</button>)}
            {[["all", "Tous"], ["linkedin", "LinkedIn"], ["instagram", "Instagram"]].map(([k, l]) => <button key={k} type="button" aria-pressed={chan === k} onClick={() => setChan(k)} data-testid={`planning-chan-${k}`} className={pill(chan === k)}>{l}</button>)}
          </div>
          {!inView && nextEv && (
            <p className="mb-3 text-[13px] text-gray-600" data-testid="planning-empty-hint">
              Aucun post sur cette période.{" "}
              <button type="button" onClick={() => setAnchor(new Date(nextEv.date))} data-testid="planning-jump" className="text-[#9E3157] font-semibold underline">Voir le prochain post prévu ({nextEv.date.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })})</button>
            </p>
          )}
          {loose > 0 && (
            <p className="mb-3 rounded-lg bg-[#fff7e6] border border-[#f1d9a6] px-3 py-2 text-[13px] text-gray-700" data-testid="planning-loose">
              {loose} brouillon{loose > 1 ? "s" : ""} sans date : {loose > 1 ? "ils n'apparaissent" : "il n'apparaît"} pas dans le calendrier tant {loose > 1 ? "qu'ils ne sont pas programmés" : "qu'il n'est pas programmé"}.{" "}
              {onGoDrafts && <button type="button" onClick={onGoDrafts} data-testid="planning-go-drafts" className="text-[#9E3157] font-semibold underline">Voir les brouillons</button>}
            </p>
          )}
          <div className={`grid border border-gray-200 rounded-xl overflow-hidden ${week ? "grid-cols-1 md:grid-cols-7" : "grid-cols-7"}`} data-testid="planning-grid">
            {days.map((d, i) => {
              const evs = events.filter((e) => same(e.date, d));
              const muted = !week && d.getMonth() !== anchor.getMonth();
              return (
                <div
                  key={i}
                  onDragOver={onReschedule ? (e) => { e.preventDefault(); setOver(i); } : undefined}
                  onDragLeave={() => setOver(null)}
                  onDrop={onReschedule ? (e) => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData("text/plain"); if (id) onReschedule(id, d); } : undefined}
                  className={`p-2 border-l border-t border-gray-100 first:border-l-0 min-w-0 ${week ? "min-h-[22rem]" : "min-h-24"} ${muted ? "bg-gray-50 text-gray-300" : "bg-white"} ${over === i ? "bg-[#fff1f1]" : ""}`}
                >
                  <p className={`text-xs mb-1 ${same(d, today) ? "text-[#C2456F] font-bold" : "text-gray-500"}`}>{d.toLocaleDateString("fr-FR", { weekday: "short" })} <b className={same(d, today) ? "" : "text-gray-900"}>{d.getDate()}</b></p>
                  {evs.slice(0, week ? 40 : 3).map((e, j) => {
                    const drag = onReschedule && DRAG.includes(e.draft.status) && e.channel === "linkedin" || (onReschedule && DRAG.includes(e.draft.status) && postChannels(e.draft)[0] === e.channel);
                    return (
                      <div
                        key={`${e.draft.id}-${e.channel}-${j}`}
                        draggable={Boolean(drag)}
                        onDragStart={drag ? (ev) => ev.dataTransfer.setData("text/plain", e.draft.id) : undefined}
                        onClick={() => onOpen?.(e.draft)}
                        title={String(e.draft.text ?? "").slice(0, 140)}
                        data-testid="planning-card"
                        className={`${CH[e.channel].box} rounded-lg px-2 py-1.5 mt-1 text-[11.5px] leading-snug font-semibold cursor-pointer ${drag ? "cursor-grab" : ""}`}
                      >
                        {hhmm(e.date)} {CH[e.channel].label}
                        <span className={`block font-medium opacity-85 ${e.draft.status === "erreur" ? "text-red-700 opacity-100" : ""}`}>{STATUS[e.draft.status] ?? e.draft.status}</span>
                      </div>
                    );
                  })}
                  {!week && evs.length > 3 && <p className="text-[11px] text-gray-400 mt-1">+{evs.length - 3}</p>}
                  {onCreateAt && future(d) && !muted && (week || evs.length === 0) && (
                    <button type="button" onClick={() => onCreateAt(d)} data-testid="planning-create-at" className="w-full mt-1.5 border-2 border-dashed border-gray-200 rounded-lg py-1.5 text-[11.5px] text-gray-500 hover:text-[#9E3157] hover:border-[#C2456F]">+ Programmer ici</button>
                  )}
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[12.5px] text-gray-500">Glissez un post programmé pour le déplacer. Un clic sur un jour vide ouvre « Programmer » à cette date.</p>
        </section>
        <aside className="app-card p-4" data-testid="planning-side">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-3">Cette semaine</p>
          <div className="space-y-2.5 text-[13px]">
            <div><b className="text-2xl">{postsOfWeek("programmé")}</b> post{postsOfWeek("programmé") > 1 ? "s" : ""} programmé{postsOfWeek("programmé") > 1 ? "s" : ""}</div>
            <div><b className={`text-2xl ${postsOfWeek("erreur") ? "text-red-700" : ""}`}>{postsOfWeek("erreur")}</b> à corriger</div>
            <div><b className="text-2xl text-[#9E3157]">{postsOfWeek("à valider")}</b> à valider</div>
          </div>
          <div className="mt-5 flex flex-col gap-2">
            {onGoCreate && <button type="button" onClick={onGoCreate} data-testid="planning-go-create" className="bg-[#C2456F] hover:bg-[#9E3157] text-white font-semibold rounded-xl py-2.5 text-sm">Écrire avec l&apos;IA</button>}
            {onGoDirect && <button type="button" onClick={onGoDirect} data-testid="planning-go-direct" className="border border-[#C2456F] text-[#9E3157] font-semibold rounded-xl py-2.5 text-sm bg-white">Programmer directement</button>}
            {onGoBatch && <button type="button" onClick={onGoBatch} data-testid="planning-go-batch" className="border border-gray-300 text-gray-700 font-semibold rounded-xl py-2.5 text-sm bg-white">Importer en lot</button>}
          </div>
        </aside>
      </div>
    </div>
  );
}
