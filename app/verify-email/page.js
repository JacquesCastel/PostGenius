"use client";

import { useState, useEffect } from "react";
import { RefreshCw, AlertCircle, Check } from "lucide-react";
import BrandMark from "@/components/v2/BrandMark";

// Page ouverte depuis le lien de confirmation : /verify-email?token=...
// La confirmation se fait par un appel POST depuis cette page (et non par le simple chargement du lien), pour qu'un scanner d'e-mails
// qui ouvre les liens ne consomme pas le jeton à la place de la personne.
export default function VerifyEmail() {
  const [state, setState] = useState("loading"); // loading | ok | error
  const [message, setMessage] = useState("");

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) { setState("error"); setMessage("Lien invalide."); return; }
    fetch("/api/auth/verify-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) })
      .then(async (r) => { const d = await r.json().catch(() => ({})); if (r.ok) setState("ok"); else { setState("error"); setMessage(d.error || "Confirmation impossible."); } })
      .catch(() => { setState("error"); setMessage("Erreur réseau. Réessayez."); });
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-6">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 max-w-md w-full text-center" data-testid="verify-email">
        <div className="flex items-center justify-center gap-2.5 mb-6"><BrandMark size={32} /><span className="font-extrabold text-[#1b2a4a]">Vercéa</span></div>
        {state === "loading" && <p className="text-[#5a6b85] flex items-center justify-center gap-2"><RefreshCw size={16} className="animate-spin" /> Confirmation en cours…</p>}
        {state === "ok" && (
          <>
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3"><Check size={24} /></div>
            <h1 className="text-xl font-extrabold mb-2">Adresse confirmée</h1>
            <p className="text-[#5a6b85] mb-5">Votre essai gratuit peut commencer.</p>
            <a href="/app" className="inline-block bg-[#ff5a5f] text-white font-semibold rounded-xl px-5 py-2.5">Ouvrir Vercéa</a>
          </>
        )}
        {state === "error" && (
          <>
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3"><AlertCircle size={24} /></div>
            <h1 className="text-xl font-extrabold mb-2">Confirmation impossible</h1>
            <p className="text-[#5a6b85] mb-5">{message}</p>
            <a href="/app" className="inline-block bg-[#ff5a5f] text-white font-semibold rounded-xl px-5 py-2.5">Se connecter</a>
          </>
        )}
      </div>
    </div>
  );
}
