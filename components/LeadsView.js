"use client";
import { useState, useEffect, useMemo } from "react";
import { Users, Sparkles, Plus, Trash2, Pencil, ExternalLink, Download, Check, Copy, MessageSquare } from "lucide-react";
import { LEVELS, LEVEL_LABEL, STATUSES, isLinkedInLead, retention, splitName } from "@/lib/leadsText";

// Base de leads : les personnes qui commentent la page entreprise arrivent ici toutes seules ; on peut aussi en ajouter à la main.
// L'IA les note face au client idéal décrit ci-dessous. Aucun message n'est envoyé : la prise de contact reste manuelle.

const STATUS_LABEL = { new: "Nouveau", tocontact: "À contacter", contacted: "Contacté", won: "Gagné", lost: "Perdu" };
const LEVEL_STYLE = { excellent: "bg-green-100 text-green-800", bon: "bg-emerald-50 text-emerald-700", moyen: "bg-amber-50 text-amber-700", faible: "bg-gray-100 text-gray-500" };
const json = async (res) => res.json().catch(() => ({}));
const card = "bg-white rounded-2xl border border-gray-100 shadow-sm p-5";
const field = "w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#ff5a5f]";

function csv(leads) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const head = ["Nom", "Poste", "Entreprise", "Niveau", "Raison", "Statut", "Commentaire", "Post", "Profil", "Note", "Date"];
  const rows = leads.map((l) => [l.name, l.headline, l.company, LEVEL_LABEL[l.level] ?? "", l.reason, STATUS_LABEL[l.status], l.commentText, l.postUrl, l.profileUrl, l.note, l.createdAt?.slice(0, 10)]);
  return [head, ...rows].map((r) => r.map(q).join(";")).join("\n");
}

function LeadCard({ lead, onChange, onDelete, scopes = [], scope = "main", scoringAvailable = true }) {
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ name: lead.name ?? "", headline: lead.headline ?? "", company: lead.company ?? "", profileUrl: lead.profileUrl ?? "" });
  const [note, setNote] = useState(lead.note ?? "");
  const patch = (body) => onChange(lead.id, body);
  // Approche : signal d'achat, problème fréquent, premier message à valider. Rien n'est envoyé ni enregistré.
  const [ap, setAp] = useState(null); // { loading } | { error } | { signal, probleme, message }
  const prepare = async () => {
    setAp({ loading: true });
    try {
      const res = await fetch(`/api/leads/${lead.id}/approach`, { method: "POST" });
      const d = await json(res);
      if (!res.ok) throw new Error(d.error || "Erreur");
      setAp(d);
    } catch (e) {
      setAp({ error: e.message });
    }
  };
  const copy = async (text, what) => {
    try { await navigator.clipboard.writeText(text); setAp((a) => ({ ...a, copied: what })); setTimeout(() => setAp((a) => (a ? { ...a, copied: null } : a)), 2000); } catch {}
  };
  const { prenom, nom } = splitName(lead.name);
  const enrich = `prenom: ${prenom}\nnom: ${nom}\nentreprise: ${lead.company ?? ""}`;
  const fromLinkedIn = isLinkedInLead(lead);
  const left = fromLinkedIn ? retention(lead.createdAt) : null;
  return (
    <div className={card} data-testid="lead-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold break-words" data-testid="lead-name">{lead.name || "Personne LinkedIn (nom non communiqué)"}</p>
          {(lead.headline || lead.company) && <p className="text-xs text-gray-500 break-words">{[lead.headline, lead.company].filter(Boolean).join(" · ")}</p>}
        </div>
        {lead.level ? <span className={`text-xs font-medium px-2 py-1 rounded-full shrink-0 ${LEVEL_STYLE[lead.level]}`} data-testid="lead-level">{LEVEL_LABEL[lead.level]}</span> : <span className="text-xs text-gray-400 shrink-0" data-testid="lead-unscored">Pas encore noté</span>}
      </div>
      {fromLinkedIn && (
        <p className="text-[11px] text-amber-700 bg-amber-50 rounded-lg px-2 py-1 mt-2 inline-block" data-testid="lead-retention">
          Données LinkedIn : profil et note effacés dans {left.profileHours} h, commentaire effacé dans {left.commentHours} h.
        </p>
      )}
      {lead.reason && <p className="text-xs text-gray-600 mt-2">{lead.reason}</p>}
      {lead.commentText && <p className="text-sm text-gray-700 mt-3 border-l-2 border-gray-200 pl-3 whitespace-pre-wrap break-words">« {lead.commentText} »</p>}
      <div className="flex flex-wrap items-center gap-3 mt-3 text-xs">
        <select value={lead.status} onChange={(e) => patch({ status: e.target.value })} className="border border-gray-200 rounded-lg px-2 py-1" data-testid="lead-status" aria-label="Statut">
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        {lead.postUrl && <a href={lead.postUrl} target="_blank" rel="noopener noreferrer" className="text-[#0a66c2] flex items-center gap-1"><ExternalLink size={12} /> Voir le post</a>}
        {lead.profileUrl && <a href={lead.profileUrl} target="_blank" rel="noopener noreferrer" className="text-[#0a66c2] flex items-center gap-1"><ExternalLink size={12} /> Profil</a>}
        {scopes.length > 1 && (
          <select value={scope} onChange={(e) => patch({ contextId: e.target.value })} className="border border-gray-200 rounded-lg px-2 py-1" data-testid="lead-scope" aria-label="Thématique du lead" title="Thématique : sa cible et son « bon lead » servent à la note">
            {scopes.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
        {scoringAvailable && <button type="button" onClick={prepare} disabled={ap?.loading} className="text-[#ff5a5f] flex items-center gap-1 disabled:opacity-50" data-testid="lead-approach"><MessageSquare size={12} /> {ap?.loading ? "Préparation…" : ap?.message ? "Refaire l'approche" : "Préparer l'approche"}</button>}
        {!fromLinkedIn && <button type="button" onClick={() => setEdit((v) => !v)} className="text-gray-500 flex items-center gap-1" data-testid="lead-edit"><Pencil size={12} /> {edit ? "Fermer" : "Modifier"}</button>}
        <button type="button" onClick={() => onDelete(lead.id)} className="text-gray-400 hover:text-red-500 flex items-center gap-1 ml-auto" data-testid="lead-delete"><Trash2 size={12} /> Supprimer</button>
      </div>
      {ap && !ap.loading && (
        <div className="mt-3 rounded-xl border border-[#ffd5d6] bg-[#fff8f8] p-3 space-y-2" data-testid="lead-approach-panel">
          {ap.error ? <p className="text-xs text-red-600">{ap.error}</p> : (
            <>
              <p className="text-xs"><span className="font-semibold text-[#a3242a]">Accroche : </span>{ap.signal}</p>
              <p className="text-xs"><span className="font-semibold text-[#a3242a]">Poste : </span>{ap.probleme}</p>
              <textarea value={ap.message} onChange={(e) => setAp((a) => ({ ...a, message: e.target.value }))} rows={6} className={`${field} text-sm`} data-testid="lead-approach-message" aria-label="Message d'approche" />
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <button type="button" onClick={() => copy(ap.message, "message")} className="font-semibold text-white bg-[#ff5a5f] rounded-lg px-3 py-1.5 flex items-center gap-1.5" data-testid="lead-approach-copy"><Copy size={12} /> {ap.copied === "message" ? "Copié ✓" : "Copier le message"}</button>
                <button type="button" onClick={() => copy(enrich, "enrich")} className="text-gray-600 border border-gray-200 rounded-lg px-3 py-1.5 flex items-center gap-1.5" data-testid="lead-approach-enrich" title="Prénom, nom et entreprise, à coller dans votre outil d'enrichissement d'e-mail"><Copy size={12} /> {ap.copied === "enrich" ? "Copié ✓" : "Copier prénom / nom / entreprise"}</button>
                {lead.profileUrl && <a href={lead.profileUrl} target="_blank" rel="noopener noreferrer" className="text-[#0a66c2] flex items-center gap-1"><ExternalLink size={12} /> Ouvrir le profil</a>}
              </div>
              <p className="text-[11px] text-gray-400">Proposition à relire et adapter : rien n&apos;est envoyé ni enregistré. Copiez le message et envoyez-le vous-même sur LinkedIn.</p>
            </>
          )}
        </div>
      )}
      {edit && !fromLinkedIn && (
        <div className="mt-3 space-y-2">
          <p className="text-xs text-gray-400">LinkedIn ne donne pas toujours le nom ni le poste. Complétez-les ici : le lead sera renoté avec ces informations.</p>
          {[["name", "Nom"], ["headline", "Poste"], ["company", "Entreprise"], ["profileUrl", "Adresse du profil LinkedIn"]].map(([k, label]) => (
            <input key={k} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} placeholder={label} aria-label={label} className={field} data-testid={`lead-f-${k}`} />
          ))}
          <button type="button" onClick={async () => { await patch(f); setEdit(false); }} className="text-sm font-medium px-4 py-2 rounded-lg bg-[#ff5a5f] text-white flex items-center gap-2" data-testid="lead-save"><Check size={14} /> Enregistrer</button>
        </div>
      )}
      <textarea value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => note !== (lead.note ?? "") && patch({ note })} placeholder="Note (ce que vous vous êtes dit, prochaine étape…)" rows={2} className={`${field} mt-3 text-xs`} data-testid="lead-note" />
    </div>
  );
}

// Nouvelle application : une ligne par lead (initiale, nom, poste, signal, état), qui déplie la fiche complète
const STATUS_TONE = { new: ["#F6E3E0", "#7A2342"], tocontact: ["#FCE6D6", "#6E2E0E"], contacted: ["#DCE9DF", "#1F4030"], won: ["#DCE9DF", "#1F4030"], lost: ["#EDE4E0", "#4A3A50"] };
const AVATAR_TONE = ["#C2456F", "#2B5340", "#8A3B12", "#7A2342"];
function LeadRowV2({ lead, index, open, onToggle }) {
  const [bg, fg] = STATUS_TONE[lead.status] ?? STATUS_TONE.new;
  const signal = lead.reason || (lead.commentText ? `« ${lead.commentText.slice(0, 120)}${lead.commentText.length > 120 ? "…" : ""} »` : "");
  const initial = (lead.name || "?").trim().slice(0, 1).toUpperCase();
  return (
    <div className="flex flex-wrap items-center gap-4 py-4 border-t border-[#a88692]/20 first:border-t-0" data-testid="lead-row">
      <span className="shrink-0 w-10 h-10 rounded-full text-white flex items-center justify-center font-semibold" style={{ background: AVATAR_TONE[index % AVATAR_TONE.length] }} aria-hidden="true">{initial}</span>
      <div className="flex-1 min-w-[14rem] text-[15px]">
        <p className="font-semibold">{lead.name || "Personne LinkedIn (nom non communiqué)"} {(lead.headline || lead.company) && <span className="font-normal text-[13px] text-gray-500">{[lead.headline, lead.company].filter(Boolean).join(" · ")}</span>}</p>
        {signal && <p className="text-[13px] text-gray-600 mt-0.5 break-words">{signal}</p>}
      </div>
      {lead.level && <span className={`text-xs font-medium px-2 py-1 rounded-full ${LEVEL_STYLE[lead.level]}`}>{LEVEL_LABEL[lead.level]}</span>}
      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap" style={{ background: bg, color: fg }}>{STATUS_LABEL[lead.status] ?? lead.status}</span>
      <button type="button" onClick={onToggle} aria-expanded={open} data-testid="lead-row-action" className="text-sm font-semibold text-[#9e3157] hover:underline">{open ? "Replier" : "Ouvrir"}</button>
    </div>
  );
}

export default function LeadsView({ showToast, initialScope = "main", v2 = false }) {
  const [openLead, setOpenLead] = useState(null);
  const [data, setData] = useState(null);
  const [icp, setIcp] = useState("");
  const [target, setTarget] = useState(""); // cible du profil, ajoutée aux critères de la note
  const [icpSaved, setIcpSaved] = useState(true);
  const [busy, setBusy] = useState(null); // "icp" | "score"
  const [filter, setFilter] = useState({ status: "", level: "" });
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ name: "", headline: "", company: "", commentText: "" });
  const [error, setError] = useState(null);
  const [scope, setScope] = useState(initialScope); // thématique dont on voit les leads, la cible et le « bon lead »

  const load = async (s = scope) => {
    const d = await fetch(`/api/leads?contextId=${encodeURIComponent(s)}`).then(json);
    if (d.leads) { setData(d); setIcp(d.icp ?? ""); setTarget(d.target ?? ""); setIcpSaved(true); }
    else setError(d.error || "Chargement impossible");
  };
  useEffect(() => { load(scope).catch(() => setError("Chargement impossible")); }, [scope]);
  const scopes = data?.scopes ?? [];
  const scoringAvailable = data?.scoringAvailable !== false; // faux : qualification IA et messages d'approche indisponibles (conformité)
  const scopeName = scopes.find((s) => s.id === scope)?.name ?? "";

  const saveIcp = async () => {
    setBusy("icp");
    const res = await fetch("/api/leads/icp", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ icp, contextId: scope }) });
    setBusy(null);
    if (res.ok) { setIcpSaved(true); showToast("Critères enregistrés ✓"); } else showToast((await json(res)).error || "Enregistrement impossible");
  };
  const score = async () => {
    if (busy) return;
    if (!icpSaved) await saveIcp();
    setBusy("score");
    setError(null);
    try {
      const res = await fetch("/api/leads/score", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contextId: scope }) });
      const d = await json(res);
      if (!res.ok) throw new Error(d.error || "Qualification impossible");
      showToast(d.scored ? `${d.scored} lead${d.scored > 1 ? "s" : ""} qualifié${d.scored > 1 ? "s" : ""}${d.left ? ` · ${d.left} restant${d.left > 1 ? "s" : ""}, relancez` : " ✓"}` : "Rien à qualifier");
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  };
  const change = async (id, body) => {
    const res = await fetch(`/api/leads/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await json(res);
    if (!res.ok) return showToast(d.error || "Modification impossible");
    // Un lead déplacé vers une autre thématique quitte la liste affichée
    if ("contextId" in body) { showToast("Lead déplacé : il sera noté avec les critères de sa nouvelle thématique ✓"); return load(); }
    setData((x) => ({ ...x, leads: x.leads.map((l) => (l.id === id ? d.lead : l)) }));
  };
  const remove = async (id) => {
    if (!window.confirm("Supprimer ce lead ?")) return;
    const res = await fetch(`/api/leads/${id}`, { method: "DELETE" });
    if (res.ok) setData((x) => ({ ...x, leads: x.leads.filter((l) => l.id !== id) }));
  };
  const add = async () => {
    const res = await fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...draft, contextId: scope }) });
    const d = await json(res);
    if (!res.ok) return showToast(d.error || "Ajout impossible");
    setData((x) => ({ ...x, leads: [d.lead, ...x.leads] }));
    setDraft({ name: "", headline: "", company: "", commentText: "" });
    setAdding(false);
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob(["﻿" + csv(data.leads.filter((l) => !isLinkedInLead(l)))], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = "leads.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  const leads = data?.leads ?? [];
  const shown = useMemo(() => leads.filter((l) => (!filter.status || l.status === filter.status) && (!filter.level || (filter.level === "none" ? !l.level : l.level === filter.level))), [leads, filter]);
  const unscored = leads.filter((l) => !l.level).length;

  return (
    <main className={v2 ? "max-w-5xl mx-auto p-6 flex flex-col gap-6" : "max-w-3xl mx-auto p-6 space-y-4"} data-testid="leads-view">
      {v2 && data && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-5 order-1" data-testid="leads-kpis">
          {(() => {
            const counts = {};
            for (const l of leads) if (l.level) counts[l.level] = (counts[l.level] ?? 0) + 1;
            const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
            return [
              ["Nouveaux", String(leads.filter((l) => l.status === "new").length), "à traiter", "#9e3157"],
              ["Contactés", String(leads.filter((l) => l.status === "contacted").length), "par vos soins", "#2b5340"],
              scoringAvailable
                ? ["Niveau le plus fréquent", top ? LEVEL_LABEL[top[0]] : "–", top ? `${top[1]} lead${top[1] > 1 ? "s" : ""} noté${top[1] > 1 ? "s" : ""}` : "pas encore de lead noté", "#8a3b12"]
                : ["Contacts suivis", String(leads.length), "dans votre base", "#8a3b12"],
            ].map(([label, value, sub, color]) => (
              <section key={label} className="app-card px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
                <p className="font-display text-4xl leading-tight mt-1" style={{ color }}>{value}</p>
                <p className="text-xs text-gray-500">{sub}</p>
              </section>
            ));
          })()}
        </div>
      )}
      {leads.some(isLinkedInLead) && <div className={`bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 ${v2 ? "order-6" : ""}`} data-testid="leads-retention-notice">
        <p className="font-semibold mb-1">Données reçues de LinkedIn : conservation limitée</p>
        <p>Les règles de LinkedIn n&apos;autorisent à garder le profil d&apos;un commentateur que <strong>24 heures</strong> et son commentaire que <strong>48 heures</strong>. Passé ce délai, Vercéa les efface automatiquement, avec leur note, et ne permet pas de les exporter. Les leads que vous saisissez vous-même sont conservés tant que vous le souhaitez.</p>
      </div>}
      <div className={`${card} ${v2 ? "order-5" : ""}`}>
        <p className="text-sm font-semibold flex items-center gap-2"><Users size={15} className="text-[#ff5a5f]" /> {v2 ? "Suivre vos contacts" : "Base de contacts"}</p>
        <p className="text-xs text-gray-400 mt-1">{scoringAvailable
          ? "Les personnes qui commentent votre page entreprise sont ajoutées ici automatiquement, avec leur commentaire. Ils sont notés selon votre client idéal, par des règles simples (poste, entreprise, commentaire), sans intelligence artificielle. Vercéa n'envoie aucun message : le contact reste entre vos mains."
          : "Ajoutez à la main les personnes qui comptent pour vous, avec un statut et des notes, et exportez-les quand vous voulez. Vercéa n'envoie aucun message : le contact reste entre vos mains."}</p>
        {scopes.length > 1 && (
          <div className="flex flex-wrap gap-1.5 mt-4" data-testid="leads-scopes" role="tablist" aria-label="Thématique">
            {scopes.map((s) => (
              <button key={s.id} type="button" role="tab" aria-selected={scope === s.id} onClick={() => setScope(s.id)} data-testid="leads-scope" className={`text-xs px-3 py-1.5 rounded-full border ${scope === s.id ? "bg-[#ff5a5f] text-white border-[#ff5a5f]" : "border-gray-200 text-gray-600 hover:border-gray-300"}`}>{s.name} · {s.count}</button>
            ))}
          </div>
        )}
        <label className="block text-xs font-medium text-gray-500 mt-4 mb-1">{scopes.length > 1 ? `Ce qu'est un bon lead pour « ${scopeName} »` : "Ce qu'est un bon lead pour vous"}</label>
        <textarea value={icp} onChange={(e) => { setIcp(e.target.value); setIcpSaved(false); }} rows={3} maxLength={800} placeholder="Ex. : dirigeants de PME de 20 à 200 salariés en France, qui veulent développer leur marque employeur" className={field} data-testid="leads-icp" />
        {target && <p className="text-[11px] text-gray-400 mt-1" data-testid="leads-target">{scopes.length > 1 ? "La cible de cette thématique" : "Votre cible sur LinkedIn"} est aussi prise en compte : « {target} ». Elle se modifie dans le Profil, étape « Vos contacts » (ou dans « Mes thématiques »).</p>}
        <div className="flex flex-wrap gap-2 mt-3">
          <button type="button" onClick={saveIcp} disabled={busy || icpSaved} className="text-sm font-medium px-4 py-2 rounded-lg border border-gray-200 disabled:opacity-40" data-testid="leads-icp-save">Enregistrer</button>
          {scoringAvailable && <button type="button" onClick={score} disabled={busy || !(icp.trim() || target.trim()) || !leads.length} className="text-sm font-medium px-4 py-2 rounded-lg bg-[#ff5a5f] text-white flex items-center gap-2 disabled:opacity-40" data-testid="leads-score"><Sparkles size={14} /> {busy === "score" ? "Qualification…" : unscored ? `Noter les leads (${unscored})` : "Tout est qualifié"}</button>}
          <button type="button" onClick={() => setAdding((v) => !v)} className="text-sm font-medium px-4 py-2 rounded-lg border border-gray-200 flex items-center gap-2" data-testid="leads-add"><Plus size={14} /> Ajouter une personne</button>
          {leads.some((l) => !isLinkedInLead(l)) && <button type="button" onClick={download} className="text-sm font-medium px-4 py-2 rounded-lg border border-gray-200 flex items-center gap-2" data-testid="leads-csv"><Download size={14} /> Exporter mes leads saisis</button>}
        </div>
        {!scoringAvailable && <p className="text-xs text-gray-500 mt-2" data-testid="leads-scoring-off">La notation des leads et la préparation de messages d'approche ne sont pas disponibles pour le moment. Vous pouvez suivre vos contacts à la main : statut, notes, export.</p>}
        {error && <p className="text-xs text-red-600 mt-2" data-testid="leads-error">{error}</p>}
      </div>

      {adding && (
        <div className={`${card} space-y-2 ${v2 ? "order-5" : ""}`}>
          {[["name", "Nom"], ["headline", "Poste"], ["company", "Entreprise"]].map(([k, label]) => <input key={k} value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} placeholder={label} aria-label={label} className={field} data-testid={`lead-new-${k}`} />)}
          <textarea value={draft.commentText} onChange={(e) => setDraft({ ...draft, commentText: e.target.value })} rows={2} placeholder="Ce qu'elle a dit ou fait (facultatif)" className={field} data-testid="lead-new-comment" />
          <button type="button" onClick={add} className="text-sm font-medium px-4 py-2 rounded-lg bg-[#ff5a5f] text-white" data-testid="lead-new-save">Ajouter</button>
        </div>
      )}

      {data && leads.length > 0 && (
        <div className={`flex flex-wrap gap-2 text-xs ${v2 ? "order-2" : ""}`}>
          <select value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value })} className="border border-gray-200 rounded-lg px-2 py-1.5" aria-label="Filtrer par statut" data-testid="leads-filter-status">
            <option value="">Tous les statuts</option>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
          <select value={filter.level} onChange={(e) => setFilter({ ...filter, level: e.target.value })} className="border border-gray-200 rounded-lg px-2 py-1.5" aria-label="Filtrer par niveau" data-testid="leads-filter-level">
            <option value="">Tous les niveaux</option>
            {LEVELS.map((l) => <option key={l} value={l}>{LEVEL_LABEL[l]}</option>)}
            <option value="none">Pas encore notés</option>
          </select>
          <span className="text-gray-400 self-center" data-testid="leads-count">{shown.length} sur {leads.length}</span>
        </div>
      )}

      {data && !leads.length && (
        <div className={`${card} text-sm text-gray-500 ${v2 ? "order-3" : ""}`} data-testid="leads-empty">
          {scoringAvailable
            ? <>Aucun lead pour l&apos;instant. {data.pageConnected ? "Dès qu'une personne commente votre page, elle apparaît ici (lecture toutes les 30 minutes environ)." : "Connectez votre page entreprise (écran Connexions) pour récupérer automatiquement les commentaires, ou ajoutez une personne à la main."}</>
            : <>Aucun contact pour l&apos;instant. Ajoutez à la main les personnes que vous voulez suivre : statut, notes, export.</>}
        </div>
      )}
      {v2 ? (
        shown.length > 0 && (
          <section className="app-card px-6 py-2 order-3" data-testid="leads-list">
            {shown.map((l, i) => (
              <div key={l.id}>
                <LeadRowV2 lead={l} index={i} open={openLead === l.id} onToggle={() => setOpenLead(openLead === l.id ? null : l.id)} />
                <div className={openLead === l.id ? "pb-4" : "hidden"}><LeadCard lead={l} onChange={change} onDelete={remove} scopes={scopes} scope={scope} scoringAvailable={scoringAvailable} /></div>
              </div>
            ))}
          </section>
        )
      ) : shown.map((l) => <LeadCard key={l.id} lead={l} onChange={change} onDelete={remove} scopes={scopes} scope={scope} scoringAvailable={scoringAvailable} />)}
      {v2 && <p className="text-xs text-gray-500 order-7">Un lead est un signal, pas une promesse de vente. Vercéa ne contacte personne à votre place.</p>}
    </main>
  );
}
