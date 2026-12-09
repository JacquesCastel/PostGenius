"use client";
// Profil de rédaction maître de l'agence (section « Équipe ») : édition par le propriétaire, aperçu puis propagation vers les clients.
import { useEffect, useState } from "react";
import WritingProfilePanel from "@/components/app/WritingProfilePanel";

const PATH_LABELS = { tone: "température", persona: "posture", emoji: "emojis", typography: "typographie", orthography: "graphies", hashtags: "hashtags", closing: "chute", sourcing: "sourcing", bannedPhrases: "expressions interdites", length: "longueur" };
const label = (p) => PATH_LABELS[p.split(".")[0]] ?? p;

async function call(url, method, body) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error || "Erreur");
  return d;
}

export default function AgencyWritingMaster({ showToast }) {
  const [data, setData] = useState(null);
  const [preview, setPreview] = useState(null);
  const [adopt, setAdopt] = useState([]);
  const [busy, setBusy] = useState(false);
  const load = () => call("/api/agency/writing-master", "GET").then(setData).catch(() => setData({ error: true }));
  useEffect(() => { load(); }, []);
  if (!data || data.error) return null;

  const saveMaster = async (profile, locks) => {
    await call("/api/agency/writing-master", "PUT", { profile, locks });
    showToast?.("Profil maître enregistré ✓");
    setPreview(null);
    await load();
  };
  const run = async (dryRun) => {
    setBusy(true);
    try {
      const d = await call("/api/agency/writing-master/propagate", "POST", { dryRun, adopt });
      if (dryRun) setPreview(d.results);
      else { setPreview(null); setAdopt([]); showToast?.("Profil maître propagué ✓"); await load(); }
    } catch (e) { showToast?.(e.message); } finally { setBusy(false); }
  };

  return (
    <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4" data-testid="agency-writing-master">
      {data.canEdit ? (
        <>
          <WritingProfilePanel key={data.master?.version ?? 0} mode="master" profile={data.master?.profile ?? null} masterLocks={data.master?.locks ?? {}} onSaveMaster={saveMaster} showToast={showToast} />
          {data.master && (
            <div className="border-t border-gray-100 pt-4 space-y-3">
              <p className="text-sm font-medium text-gray-700">Appliquer aux clients</p>
              <p className="text-xs text-gray-500">{data.clients.linked} client{data.clients.linked > 1 ? "s" : ""} sur {data.clients.total} suivent le profil maître (version {data.master.version}). Les nouveaux clients le reçoivent à la création.</p>
              {data.unlinked.length > 0 && (
                <details className="text-xs text-gray-600">
                  <summary className="cursor-pointer">Rattacher des clients existants (leurs réglages de rédaction actuels seront remplacés)</summary>
                  <ul className="mt-2 space-y-1">
                    {data.unlinked.map((c) => (
                      <li key={c.id}><label className="flex items-center gap-2"><input type="checkbox" className="accent-[#ff5a5f]" checked={adopt.includes(c.id)} onChange={(e) => setAdopt((a) => (e.target.checked ? [...a, c.id] : a.filter((x) => x !== c.id)))} />{c.name}</label></li>
                    ))}
                  </ul>
                </details>
              )}
              <button type="button" disabled={busy} onClick={() => run(true)} className="px-3 py-1.5 rounded-lg border border-gray-200 text-sm text-gray-700">Voir l'impact avant d'appliquer</button>
              {preview && (
                <div className="space-y-2" data-testid="writing-master-preview">
                  {preview.filter((r) => r.changed).length === 0 ? <p className="text-xs text-gray-500">Rien à modifier : tous les clients liés sont à jour.</p> : (
                    <ul className="text-xs text-gray-700 space-y-1">
                      {preview.filter((r) => r.changed).map((r) => (
                        <li key={r.id}><strong>{r.name}</strong> {r.kind === "adopt" ? "(rattaché, réglages remplacés)" : ""} : {r.applied.length ? `mis à jour (${r.applied.map(label).join(", ")})` : "version mise à jour"}{r.kept.length ? ` · conserve ses écarts (${r.kept.map(label).join(", ")})` : ""}</li>
                      ))}
                    </ul>
                  )}
                  {preview.some((r) => r.changed) && <button type="button" disabled={busy} onClick={() => run(false)} className="px-4 py-2 rounded-lg bg-[#ff5a5f] text-white text-sm font-medium">Appliquer à {preview.filter((r) => r.changed).length} client{preview.filter((r) => r.changed).length > 1 ? "s" : ""}</button>}
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <p className="text-sm text-gray-500">Le profil de rédaction maître de l'agence est géré par son propriétaire. {data.master ? "Il est copié dans chaque nouvel espace client." : "Aucun n'est défini pour l'instant."}</p>
      )}
    </section>
  );
}
