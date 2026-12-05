"use client";

import { useState } from "react";

// Export et suppression du compte (droits d'accès, de portabilité et d'effacement). La suppression exige le mot de passe et le mot SUPPRIMER.
export default function AccountDataPanel() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/account", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password, confirm }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "La suppression a échoué.");
      window.location.href = "/";
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="p-5 space-y-3" data-testid="account-data-panel">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="max-w-xl">
          <p className="text-sm font-medium">Mes données</p>
          <p className="text-xs text-gray-400">Téléchargez toutes les données de votre compte (fichier JSON), sans mots de passe ni jetons de connexion.</p>
        </div>
        <a href="/api/account/export" className="text-xs border border-gray-200 hover:border-gray-400 text-gray-700 px-3 py-1.5 rounded-xl shrink-0">Exporter mes données</a>
      </div>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="max-w-xl">
          <p className="text-sm font-medium">Supprimer mon compte</p>
          <p className="text-xs text-gray-400">Définitif : le compte, ses posts, sources, médias et connexions sont effacés et l'abonnement en cours est résilié. Pensez à exporter vos données avant.</p>
        </div>
        {!open && (
          <button type="button" onClick={() => setOpen(true)} className="text-xs border border-gray-200 hover:border-red-400 hover:text-red-600 text-gray-700 px-3 py-1.5 rounded-xl shrink-0">
            Supprimer mon compte
          </button>
        )}
      </div>
      {open && (
        <form onSubmit={remove} className="rounded-xl border border-red-200 p-4 space-y-3 max-w-md">
          <label className="block text-xs text-gray-600">Mot de passe actuel
            <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
          </label>
          <label className="block text-xs text-gray-600">Pour confirmer, tapez SUPPRIMER
            <input value={confirm} onChange={(e) => setConfirm(e.target.value)} required className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
          </label>
          {error && <p className="text-xs text-red-600" role="alert">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={busy || confirm.trim() !== "SUPPRIMER" || !password} className="text-xs bg-red-600 text-white px-3 py-1.5 rounded-xl disabled:opacity-40">{busy ? "Suppression…" : "Supprimer définitivement"}</button>
            <button type="button" onClick={() => { setOpen(false); setError(""); }} className="text-xs text-gray-600 px-3 py-1.5">Annuler</button>
          </div>
        </form>
      )}
    </div>
  );
}
