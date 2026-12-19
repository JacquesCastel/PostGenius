"use client";

import { useEffect, useState } from "react";

// Double authentification du compte : activation (secret à saisir dans l'application d'authentification, puis un code pour confirmer),
// codes de secours affichés une seule fois, nouveaux codes, désactivation. Utilisé dans « Connexions et compte » et, plein écran,
// quand l'organisation l'impose (TwoFactorRequiredScreen).
const call = async (body) => {
  const res = await fetch("/api/account/two-factor", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error || "Erreur");
  return d;
};

export default function TwoFactorPanel({ onChanged = null, compact = false }) {
  const [st, setSt] = useState(null); // { enabled, recoveryLeft, requiredByOrganization }
  const [setup, setSetup] = useState(null); // { secret, otpauth }
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [codes, setCodes] = useState(null); // codes de secours à afficher une fois
  const [mode, setMode] = useState(null); // "disable" | "recovery"
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = () => fetch("/api/account/two-factor").then((r) => r.json()).then((d) => (d.error ? null : setSt(d))).catch(() => {});
  useEffect(() => { load(); }, []);
  if (!st) return null;

  const run = async (fn) => {
    setBusy(true);
    setError("");
    try { await fn(); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const start = () => run(async () => setSetup(await call({ action: "start" })));
  const confirm = (e) => { e.preventDefault(); run(async () => { const d = await call({ action: "confirm", code }); setCodes(d.recoveryCodes); setSetup(null); setCode(""); await load(); onChanged?.(); }); };
  const submitMode = (e) => {
    e.preventDefault();
    run(async () => {
      const d = await call({ action: mode, password, code });
      if (mode === "recovery") setCodes(d.recoveryCodes);
      setMode(null); setPassword(""); setCode("");
      await load();
      if (mode === "disable") onChanged?.();
    });
  };
  const input = "border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#ff5a5f]";

  return (
    <div className={compact ? "space-y-3" : "p-5 space-y-3"} data-testid="two-factor-panel">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <p className="font-medium text-sm text-[#1b2a4a]">Double authentification</p>
          <p className="text-xs text-gray-500">{st.enabled ? `Activée${st.recoveryLeft ? ` · ${st.recoveryLeft} code${st.recoveryLeft > 1 ? "s" : ""} de secours restant${st.recoveryLeft > 1 ? "s" : ""}` : " · plus de code de secours : générez-en"}` : "Un code à six chiffres, donné par une application d'authentification, est demandé à chaque connexion."}</p>
          {st.requiredByOrganization && <p className="text-xs text-amber-800 mt-1">Imposée par votre organisation.</p>}
        </div>
        {!st.enabled && !setup && <button type="button" onClick={start} disabled={busy} data-testid="2fa-start" className="text-xs bg-[#ff5a5f] hover:bg-[#e5454a] disabled:bg-gray-300 text-white px-3 py-1.5 rounded-xl">Activer</button>}
        {st.enabled && !mode && (
          <div className="flex gap-2">
            <button type="button" onClick={() => { setMode("recovery"); setError(""); }} className="text-xs border border-gray-200 hover:border-[#ff5a5f] text-gray-700 px-3 py-1.5 rounded-xl">Nouveaux codes de secours</button>
            {!st.requiredByOrganization && <button type="button" onClick={() => { setMode("disable"); setError(""); }} className="text-xs border border-gray-200 hover:border-red-400 hover:text-red-600 text-gray-700 px-3 py-1.5 rounded-xl">Désactiver</button>}
          </div>
        )}
      </div>

      {setup && (
        <form onSubmit={confirm} className="border border-gray-100 rounded-xl p-3 space-y-2 text-sm" data-testid="2fa-setup">
          <p className="text-gray-700">1. Dans votre application d&apos;authentification (Google Authenticator, Microsoft Authenticator, 1Password, Authy…), ajoutez un compte avec cette clé :</p>
          <p className="font-mono text-sm bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 break-all select-all" data-testid="2fa-secret">{setup.secret}</p>
          <p className="text-xs text-gray-500">Sur téléphone, vous pouvez aussi <a href={setup.otpauth} className="underline">ouvrir ce lien</a> pour pré-remplir l&apos;application.</p>
          <p className="text-gray-700">2. Saisissez le code à six chiffres affiché pour confirmer :</p>
          <div className="flex gap-2 flex-wrap">
            <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" placeholder="123 456" maxLength={9} className={`${input} w-36`} data-testid="2fa-code" />
            <button type="submit" disabled={busy || !code.trim()} className="bg-gray-900 hover:bg-gray-700 disabled:bg-gray-300 text-white text-sm px-4 py-2 rounded-xl">Confirmer</button>
          </div>
        </form>
      )}

      {mode && (
        <form onSubmit={submitMode} className="border border-gray-100 rounded-xl p-3 space-y-2 text-sm">
          <p className="text-gray-700">{mode === "disable" ? "Pour désactiver, confirmez votre mot de passe et un code :" : "Pour générer de nouveaux codes de secours (les anciens cessent de valoir), confirmez votre mot de passe et un code :"}</p>
          <div className="flex gap-2 flex-wrap">
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mot de passe" autoComplete="current-password" className={`${input} w-48`} />
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code" autoComplete="one-time-code" className={`${input} w-36`} />
            <button type="submit" disabled={busy || !password || !code.trim()} className="bg-gray-900 hover:bg-gray-700 disabled:bg-gray-300 text-white text-sm px-4 py-2 rounded-xl">Valider</button>
            <button type="button" onClick={() => { setMode(null); setPassword(""); setCode(""); }} className="text-sm text-gray-500 px-2">Annuler</button>
          </div>
        </form>
      )}

      {codes && (
        <div className="border border-amber-200 bg-amber-50 rounded-xl p-3 text-sm space-y-2" data-testid="2fa-recovery">
          <p className="font-medium text-amber-900">Codes de secours : notez-les maintenant, ils ne seront plus affichés.</p>
          <p className="text-xs text-amber-800">Chacun sert une seule fois si vous perdez votre téléphone. Gardez-les à part (gestionnaire de mots de passe, papier).</p>
          <ul className="grid grid-cols-2 gap-1 font-mono text-sm">{codes.map((c) => <li key={c} className="select-all">{c}</li>)}</ul>
          <button type="button" onClick={() => setCodes(null)} className="text-xs underline text-amber-900">J&apos;ai noté mes codes</button>
        </div>
      )}
      {error && <p className="text-xs text-red-700" data-testid="2fa-error">{error}</p>}
    </div>
  );
}

// Plein écran : l'organisation impose la double authentification et elle n'est pas encore activée. Rien d'autre n'est accessible avant.
export function TwoFactorRequiredScreen({ onDone, onLogout }) {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-6" data-testid="two-factor-required">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-lg w-full">
        <h1 className="text-xl font-extrabold mb-2">Activez la double authentification</h1>
        <p className="text-[#5a6b85] mb-4 text-sm">Votre organisation l&apos;exige pour tous ses membres. Cela prend deux minutes : une application d&apos;authentification sur votre téléphone, et un code à chaque connexion.</p>
        <TwoFactorPanel compact onChanged={onDone} />
        <div className="mt-6"><button onClick={onLogout} className="text-sm text-gray-500 hover:text-[#ff5a5f]">Se déconnecter</button></div>
      </div>
    </div>
  );
}

// Deuxième étape de la connexion : code de l'application, ou code de secours
export function TwoFactorLogin({ challenge, onDone, onBack }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/two-factor", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ challenge, code }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) { if (d.code === "challenge_expired") { onBack(d.error); return; } throw new Error(d.error || "Erreur"); }
      onDone(d.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-6" data-testid="two-factor-login">
      <form onSubmit={submit} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-sm w-full space-y-3">
        <h1 className="text-xl font-extrabold">Double authentification</h1>
        <p className="text-sm text-[#5a6b85]">Saisissez le code à six chiffres de votre application d&apos;authentification. Sans téléphone, utilisez un code de secours.</p>
        <input value={code} onChange={(e) => setCode(e.target.value)} autoFocus inputMode="text" autoComplete="one-time-code" placeholder="Code" className="w-full border border-gray-300 rounded-xl px-3.5 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#ff5a5f]" data-testid="2fa-login-code" />
        {error && <p className="text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={busy || !code.trim()} className="w-full bg-[#ff5a5f] hover:bg-[#e5454a] disabled:bg-gray-300 text-white font-semibold rounded-xl py-2.5">{busy ? "Vérification…" : "Se connecter"}</button>
        <button type="button" onClick={() => onBack()} className="w-full text-sm text-gray-500 hover:text-[#ff5a5f]">Retour</button>
      </form>
    </div>
  );
}
