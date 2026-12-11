"use client";
import { useMemo, useRef, useState } from "react";
import { readXlsx, inflateInBrowser } from "@/lib/xlsxRead";
import { BATCH_TEMPLATE, editCell, parseCsv, reviewGrid } from "@/lib/batchImport";
import { channelList } from "./DirectSchedule";
import { uploadImageFile } from "./uploadImage";

// Import en lot : un fichier CSV (date, heure, canaux, texte), un tableau de contrôle ligne par ligne, puis on programme les lignes prêtes.
async function readJson(res) {
  try { return await res.json(); } catch { return {}; }
}
const fmt = (iso) => new Date(iso).toLocaleString("fr-FR", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default function BatchImport({ linkedin, orgs, instagram, clientSpace = false, showToast, onCreated, onBack }) {
  const channels = useMemo(() => channelList({ linkedin, orgs, instagram, clientSpace }), [linkedin, orgs, instagram, clientSpace]);
  const ctx = useMemo(() => ({ hasPerson: channels.some((c) => c.key === "linkedin_person"), hasInstagram: Boolean(instagram), orgs: (linkedin?.orgConnected ? orgs : []) ?? [] }), [channels, instagram, linkedin, orgs]);
  const [grid, setGrid] = useState([]); // lignes brutes du fichier (modifiables à l'écran)
  const [csv, setCsvText] = useState("");
  const setCsv = (t) => { setCsvText(t); setGrid(t.trim() ? parseCsv(t) : []); };
  const [only, setOnly] = useState(false); // n'afficher que les lignes à corriger
  const [fileName, setFileName] = useState("");
  const [images, setImages] = useState({}); // numéro de ligne → adresse de l'image
  const [adapt, setAdapt] = useState(true);
  const [validate, setValidate] = useState(true);
  const [busy, setBusy] = useState(false);
  const [uploadingRow, setUploadingRow] = useState(null);
  const fileRef = useRef(null);
  const imgRef = useRef(null);
  const pendingRow = useRef(null);

  const review = useMemo(() => (grid.length ? reviewGrid(grid, ctx) : { rows: [] }), [grid, ctx]);
  const rows = review.rows.map((r) => {
    const errors = [...r.errors];
    if (r.channels.includes("instagram") && !images[r.n]) errors.push("Image manquante");
    return { ...r, errors };
  });
  const ready = rows.filter((r) => !r.errors.length);
  const bad = rows.length - ready.length;
  const shownRows = only ? rows.filter((r) => r.errors.length) : rows;
  const edit = (n, column, value) => setGrid((g) => editCell(g, n, column, value));

  const onFile = async (f) => {
    if (!f) return;
    setFileName(f.name);
    setImages({});
    if (/\.xlsx$/i.test(f.name)) {
      try { setGrid(await readXlsx(await f.arrayBuffer(), inflateInBrowser)); setCsvText(""); } catch (e) { setGrid([]); showToast?.(e.message || "Classeur illisible."); }
      return;
    }
    if (/\.xls$/i.test(f.name)) { showToast?.("Ancien format .xls : enregistrez le classeur en .xlsx ou en CSV."); return; }
    setCsv(await f.text());
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob(["﻿" + BATCH_TEMPLATE], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = "modele-posts.csv"; a.click();
    URL.revokeObjectURL(url);
  };
  const pickImage = (n) => { pendingRow.current = n; imgRef.current?.click(); };
  const onImage = async (f) => {
    const n = pendingRow.current;
    if (!f || n == null) return;
    setUploadingRow(n);
    try { const url = await uploadImageFile(f); setImages((m) => ({ ...m, [n]: url })); } catch (e) { showToast?.(e.message); } finally { setUploadingRow(null); }
  };

  const submit = async () => {
    if (!ready.length) return;
    setBusy(true);
    try {
      const items = [];
      for (const r of ready) {
        let igText = r.text;
        // Une légende Instagram n'est pas un post LinkedIn : adaptation automatique (modifiable ensuite depuis « Mes posts »)
        if (r.channels.includes("instagram") && (adapt || r.text.length > 2200)) {
          const res = await fetch("/api/networks/adapt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ network: "instagram", text: r.text }) });
          const d = await readJson(res);
          if (!res.ok) throw new Error(`Ligne ${r.n} : ${d.error || "adaptation Instagram impossible"}`);
          igText = d.text;
        }
        items.push({
          channels: r.channels.map((c) => ({ channel: c, text: c === "instagram" ? igText : r.text })),
          imageUrl: images[r.n] ?? null,
          scheduledAt: r.scheduledAt,
          validate,
        });
      }
      const res = await fetch("/api/drafts/direct", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items }) });
      const d = await readJson(res);
      if (!res.ok) throw new Error(d.error || "Erreur");
      showToast?.(`${items.length} post${items.length > 1 ? "s" : ""} ${validate ? "envoyé" + (items.length > 1 ? "s" : "") + " en validation" : "programmé" + (items.length > 1 ? "s" : "")} ✓`);
      onCreated?.(d.created ?? []);
    } catch (e) {
      showToast?.(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-6 space-y-5" data-testid="batch-import">
      <div className="flex items-baseline gap-3 flex-wrap">
        <h1 className="font-display text-3xl">Import <em className="text-[#C2456F]">en lot</em></h1>
        <p className="text-sm text-gray-600">Un mois de posts programmés en une fois.</p>
        {onBack && <button type="button" onClick={onBack} className="ml-auto text-sm font-semibold text-[#9E3157] hover:underline">← Programmer un seul post</button>}
      </div>
      <div className="grid lg:grid-cols-[300px_minmax(0,1fr)] gap-5 items-start">
        <section className="app-card p-4 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">1 · Le fichier</p>
          <button type="button" onClick={() => fileRef.current?.click()} data-testid="batch-file" className="w-full border-2 border-dashed border-gray-300 rounded-xl p-5 text-sm text-gray-600 hover:border-[#C2456F]">{fileName || "Choisir un fichier .csv ou .xlsx"}</button>
          <input ref={fileRef} type="file" accept=".csv,.xlsx,text/csv,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
          <p className="text-xs text-gray-500 leading-relaxed">Colonnes : <b>date</b> (15/12/2026), <b>heure</b> (08:30), <b>canaux</b> (linkedin, page, instagram, ou linkedin+instagram), <b>texte</b>. Le classeur Excel (.xlsx, première feuille) se charge directement.</p>
          <button type="button" onClick={download} className="text-sm font-semibold text-[#9E3157] hover:underline">Télécharger le modèle</button>
          <details className="text-xs text-gray-600"><summary className="cursor-pointer">Ou coller le contenu</summary>
            <textarea value={csv} onChange={(e) => { setFileName(""); setCsv(e.target.value); }} rows={6} data-testid="batch-paste" className="mt-2 w-full border border-gray-200 rounded-lg p-2 text-xs font-mono" placeholder={BATCH_TEMPLATE} />
          </details>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 pt-2">2 · Options</p>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={adapt} onChange={(e) => setAdapt(e.target.checked)} /> Adapter chaque texte à Instagram (IA)</label>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={validate} onChange={(e) => setValidate(e.target.checked)} /> Valider avant l&apos;envoi</label>
        </section>
        <section className="app-card p-4 min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-3">3 · Vérification avant import</p>
          {review.error ? <p className="text-sm text-red-700" data-testid="batch-error">{review.error}</p> : !rows.length ? <p className="text-sm text-gray-600">Choisissez un fichier : les lignes apparaissent ici, une par post.</p> : (
            <>
              <div className="flex gap-2 flex-wrap mb-3 text-xs font-semibold">
                <span className="px-3 py-1 rounded-full bg-gray-100">{rows.length} ligne{rows.length > 1 ? "s" : ""} lue{rows.length > 1 ? "s" : ""}</span>
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700" data-testid="batch-ready">{ready.length} prête{ready.length > 1 ? "s" : ""}</span>
                {rows.length - ready.length > 0 && <span className="px-3 py-1 rounded-full bg-red-50 text-red-700">{rows.length - ready.length} à corriger</span>}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-xs uppercase tracking-wide text-gray-500"><th className="p-2">#</th><th className="p-2">Date</th><th className="p-2">Canaux</th><th className="p-2">Texte</th><th className="p-2">Contrôle</th></tr></thead>
                  <tbody>
                    {shownRows.map((r) => {
                      const bad1 = r.errors.length > 0;
                      const inp = "w-full border border-gray-200 rounded px-1.5 py-1 text-xs";
                      return (
                        <tr key={r.n} className="border-t border-gray-100 align-top" data-testid="batch-row">
                          <td className="p-2 text-gray-500">{r.n}</td>
                          <td className="p-2 whitespace-nowrap">{bad1 ? <span className="flex gap-1"><input aria-label={`Date ligne ${r.n}`} value={r.cells.date} onChange={(e) => edit(r.n, "date", e.target.value)} className={`${inp} w-24`} /><input aria-label={`Heure ligne ${r.n}`} value={r.cells.heure} onChange={(e) => edit(r.n, "heure", e.target.value)} className={`${inp} w-16`} /></span> : r.scheduledAt ? fmt(r.scheduledAt) : "—"}</td>
                          <td className="p-2">{bad1 ? <input aria-label={`Canaux ligne ${r.n}`} value={r.cells.canaux} onChange={(e) => edit(r.n, "canaux", e.target.value)} className={`${inp} w-36`} /> : r.channels.map((c) => channels.find((x) => x.key === c)?.label.replace("LinkedIn · ", "LinkedIn ") ?? c).join(" + ") || "—"}</td>
                          <td className="p-2 max-w-[22rem]">{bad1 ? <textarea aria-label={`Texte ligne ${r.n}`} value={r.cells.texte} onChange={(e) => edit(r.n, "texte", e.target.value)} rows={2} className={inp} /> : <span className="line-clamp-2">{r.text}</span>}</td>
                          <td className="p-2">
                            {bad1 ? (
                              <span className="text-red-700 font-semibold">
                                {r.errors.join(" · ")}
                                {r.errors.includes("Image manquante") && <button type="button" onClick={() => pickImage(r.n)} disabled={uploadingRow === r.n} className="ml-2 text-[#9E3157] underline">{uploadingRow === r.n ? "…" : "Ajouter"}</button>}
                              </span>
                            ) : <span className="text-emerald-700 font-semibold">Prêt</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-gray-500 mt-3">Les lignes à corriger se modifient ici, ou sont ignorées : rien n&apos;est programmé tant que vous n&apos;avez pas confirmé.</p>
            </>
          )}
        </section>
      </div>
      <div className="sticky bottom-0 -mx-6 px-6 py-3 bg-white border-t border-gray-200 flex items-center gap-3 flex-wrap" data-testid="batch-footer">
        <span className="flex-1 min-w-[12rem] text-xs text-gray-500">Une version par canal coché : chacune se relit et se modifie séparément.</span>
        <button type="button" onClick={() => { setGrid([]); setCsvText(""); setFileName(""); setImages({}); setOnly(false); onBack?.(); }} data-testid="batch-cancel" className="border border-gray-300 text-gray-700 font-semibold rounded-full px-4 py-2 text-sm">Annuler</button>
        <button type="button" onClick={() => setOnly((v) => !v)} disabled={!bad && !only} data-testid="batch-fix" className="border border-[#C2456F] text-[#9E3157] font-semibold rounded-full px-4 py-2 text-sm disabled:opacity-50">{only ? "Voir toutes les lignes" : `Corriger les ${bad} autre${bad > 1 ? "s" : ""}`}</button>
        <button type="button" onClick={submit} disabled={busy || !ready.length} data-testid="batch-submit" className="bg-[#C2456F] hover:bg-[#9E3157] disabled:opacity-50 text-white font-semibold rounded-full px-5 py-2 text-sm">{busy ? "Enregistrement…" : `${validate ? "Envoyer en validation" : "Programmer"} les ${ready.length} post${ready.length > 1 ? "s" : ""} prêt${ready.length > 1 ? "s" : ""}`}</button>
      </div>
      <input ref={imgRef} type="file" accept="image/*" className="hidden" onChange={(e) => { onImage(e.target.files?.[0]); e.target.value = ""; }} />
    </div>
  );
}
