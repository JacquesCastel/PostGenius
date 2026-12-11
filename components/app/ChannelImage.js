"use client";
import { useState } from "react";
import ImageEditor from "@/components/ImageEditor";

// Recadrage propre à un canal : l'image commune reste intacte, le canal reçoit sa propre version recadrée (enregistrée par l'application).
// LinkedIn accepte tous les formats ; Instagram attend un cadrage entre 4:5 et 1,91:1 (le carré 1:1 convient).
export default function ChannelImage({ kind, baseUrl, ownUrl, onChange, showToast }) {
  const [open, setOpen] = useState(false);
  const src = ownUrl || baseUrl;
  if (!src) return null;
  const save = async (dataUrl) => {
    try {
      const res = await fetch("/api/image/upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: dataUrl }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Erreur");
      onChange(d.url);
      setOpen(false);
      showToast?.("Cadrage enregistré pour ce canal ✓");
    } catch (e) { showToast?.(e.message); }
  };
  const name = kind === "instagram" ? "Instagram" : "LinkedIn";
  return (
    <span className="inline-flex items-center gap-2 flex-wrap" data-testid="channel-image">
      <button type="button" onClick={() => setOpen(true)} data-testid="channel-crop" className="px-3 py-1.5 rounded-full border border-gray-200 text-[12.5px] text-gray-600 hover:border-[#C2456F]">Recadrer pour {name}</button>
      {ownUrl && <button type="button" onClick={() => onChange(null)} data-testid="channel-crop-reset" className="text-xs text-[#9E3157] hover:underline">Revenir à l&apos;image commune</button>}
      {open && <ImageEditor src={src} initialAspect={kind === "instagram" ? "square" : "landscape"} title={`Recadrer pour ${name}`} onCancel={() => setOpen(false)} onSave={save} />}
    </span>
  );
}
