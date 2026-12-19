"use client";

import { useState, useEffect, use } from "react";
import { RefreshCw, AlertCircle, Check, Clock } from "lucide-react";
import BrandMark from "@/components/v2/BrandMark";

// Page ouverte par une personne extérieure à l'organisation (avocat, conseil…) depuis son lien privé : elle relit les posts qui lui sont confiés,
// valide son étape ou demande une modification. Aucun compte : le lien fait office d'accès, et il n'ouvre que ces posts.

const fmt = (d) => (d ? new Date(d).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : null);

function PostCard({ post, token, onDone }) {
  const [mode, setMode] = useState(null); // null | "changes"
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const send = async (action) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/relecture/${token}/${post.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, comment }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Erreur");
      onDone(post.id, action);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <article className="bg-white rounded-xl border border-gray-200 p-5 space-y-3" data-testid="external-post">
      <div className="flex items-center gap-2 flex-wrap text-xs text-gray-500">
        <span className="px-2 py-0.5 rounded-full bg-gray-100 font-medium">{post.page}</span>
        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 font-medium">Étape « {post.step} » · {post.stepIndex} sur {post.stepTotal}</span>
        {post.scheduledAt && <span className="flex items-center gap-1"><Clock size={12} /> Publication prévue {fmt(post.scheduledAt)}</span>}
      </div>
      {post.imageUrl && <img src={post.imageUrl} alt="" className="rounded-lg w-full max-h-72 object-cover" />}
      <pre dir="auto" className="whitespace-pre-wrap text-sm font-sans leading-relaxed">{post.text}</pre>
      {error && <p className="text-sm text-red-600 flex items-center gap-1.5"><AlertCircle size={14} /> {error}</p>}
      {mode === "changes" ? (
        <div className="space-y-2">
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={4} maxLength={1000} autoFocus placeholder="Qu'est-ce qui doit changer ?" data-testid="external-comment" className="w-full border border-gray-300 rounded-lg p-2 text-sm" />
          <div className="flex gap-2">
            <button type="button" onClick={() => send("changes")} disabled={busy || !comment.trim()} data-testid="external-changes-send" className="bg-gray-900 hover:bg-gray-700 disabled:bg-gray-300 text-white text-sm font-medium px-4 py-2 rounded-lg">Envoyer la demande</button>
            <button type="button" onClick={() => { setMode(null); setError(null); }} disabled={busy} className="text-sm text-gray-500 hover:text-gray-800 px-3 py-2">Annuler</button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2 flex-wrap">
          <button type="button" onClick={() => send("approve")} disabled={busy} data-testid="external-approve" className="bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white text-sm font-medium px-5 py-2 rounded-lg flex items-center gap-1.5">
            {busy ? <RefreshCw size={14} className="animate-spin" /> : <Check size={14} />} Valider ce post
          </button>
          <button type="button" onClick={() => setMode("changes")} disabled={busy} data-testid="external-changes" className="border border-gray-300 hover:border-gray-900 text-gray-700 text-sm font-medium px-4 py-2 rounded-lg">Demander une modification</button>
        </div>
      )}
    </article>
  );
}

export default function ExternalReviewPage({ params }) {
  const { token } = use(params);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [done, setDone] = useState({ approved: 0, changes: 0 });
  useEffect(() => {
    fetch(`/api/relecture/${token}`)
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || "Erreur");
        setData(d);
      })
      .catch((e) => setError(e.message));
  }, [token]);
  const onDone = (id, action) => {
    setDone((d) => (action === "approve" ? { ...d, approved: d.approved + 1 } : { ...d, changes: d.changes + 1 }));
    setData((d) => ({ ...d, posts: d.posts.filter((p) => p.id !== id) }));
  };
  return (
    <div className="min-h-screen p-6">
      <div className="w-full max-w-2xl mx-auto space-y-4">
        <div className="flex items-center justify-center gap-2 mb-2">
          <BrandMark size={40} />
          <h1 className="font-bold text-xl">Vercéa</h1>
        </div>
        {error ? (
          <p className="text-sm text-red-600 bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-2" data-testid="external-error"><AlertCircle size={16} /> {error}</p>
        ) : !data ? (
          <p className="text-sm text-gray-400 flex items-center justify-center gap-2 py-10"><RefreshCw size={16} className="animate-spin" /> Chargement…</p>
        ) : (
          <>
            <div>
              <h2 className="font-semibold text-lg">Bonjour {data.reviewer}</h2>
              <p className="text-sm text-gray-500">{data.organisation ? `${data.organisation} vous demande de relire ces posts avant publication. ` : ""}Validez l&apos;étape qui vous est confiée, ou demandez une modification en précisant laquelle.{data.expiresAt ? ` Lien valable jusqu'au ${new Date(data.expiresAt).toLocaleDateString("fr-FR")}.` : ""}</p>
            </div>
            {(done.approved > 0 || done.changes > 0) && (
              <p className="text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg p-3" data-testid="external-summary">
                {done.approved > 0 && `${done.approved} post${done.approved > 1 ? "s validés" : " validé"}. `}{done.changes > 0 && `${done.changes} demande${done.changes > 1 ? "s" : ""} de modification envoyée${done.changes > 1 ? "s" : ""}. `}L&apos;organisation est prévenue.
              </p>
            )}
            {data.posts.length === 0
              ? <p className="text-sm text-gray-500 bg-white rounded-xl border border-gray-200 p-6 text-center">Aucun post n&apos;attend votre relecture pour le moment. Gardez ce lien : vous recevrez un e-mail à chaque nouveau post.</p>
              : data.posts.map((p) => <PostCard key={p.id} post={p} token={token} onDone={onDone} />)}
          </>
        )}
      </div>
    </div>
  );
}
