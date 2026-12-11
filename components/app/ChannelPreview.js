"use client";
import { useState } from "react";
import { cutPreview } from "@/lib/channelPreview";

// Aperçu d'un post sur son canal : fil LinkedIn (coupure « …voir plus ») ou publication Instagram (image carrée, légende coupée).
export default function ChannelPreview({ kind, text, imageUrl, name = "", subtitle = "", picture = "" }) {
  const [device, setDevice] = useState("mobile"); // LinkedIn : le fil mobile est plus étroit que celui de l'ordinateur
  const { visible, cut } = cutPreview(text, kind, device);
  const empty = !String(text ?? "").trim();
  const avatar = picture ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={picture} alt="" referrerPolicy="no-referrer" className="w-9 h-9 rounded-full object-cover shrink-0" />
  ) : (
    <span className="w-9 h-9 rounded-full shrink-0" style={{ background: kind === "instagram" ? "linear-gradient(45deg,#f58529,#dd2a7b,#8134af)" : "#f6e3e0" }} aria-hidden="true" />
  );
  return (
    <section className="app-card p-4" aria-label={`Aperçu ${kind === "instagram" ? "Instagram" : "LinkedIn"}`} data-testid={`preview-${kind}`}>
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Aperçu {kind === "instagram" ? "Instagram" : "LinkedIn"}</p>
        {kind === "linkedin" && (
          <span className="ml-auto inline-flex rounded-full border border-gray-200 p-0.5 text-[11.5px]" role="group" aria-label="Appareil">
            {[["mobile", "Mobile"], ["desktop", "Ordinateur"]].map(([k, l]) => (
              <button key={k} type="button" aria-pressed={device === k} onClick={() => setDevice(k)} data-testid={`preview-device-${k}`} className={`px-2.5 py-1 rounded-full ${device === k ? "bg-[#F6E3E0] text-[#9E3157] font-semibold" : "text-gray-500"}`}>{l}</button>
            ))}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2 mb-2.5">
        {avatar}
        <span className="text-[13px] leading-tight min-w-0"><b className="block truncate">{name || (kind === "instagram" ? "votre compte" : "Votre nom")}</b>{subtitle && <span className="text-[11.5px] text-gray-500 block truncate">{subtitle}</span>}</span>
      </div>
      {kind === "instagram" && (
        imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" className="w-full aspect-square object-cover rounded-lg mb-2.5" data-testid="preview-image" />
        ) : (
          <div className="w-full aspect-square rounded-lg mb-2.5 bg-[#f6e3e0] text-[#9e3157] text-xs font-semibold flex items-center justify-center text-center p-4" data-testid="preview-no-image">Instagram affiche d&apos;abord l&apos;image : ajoutez-en une.</div>
        )
      )}
      <div className="text-[13px] leading-relaxed whitespace-pre-line break-words" data-testid="preview-text">
        {empty ? <span className="text-gray-400">Le texte apparaît ici, tel que le réseau l&apos;affiche.</span> : kind === "instagram" ? <><b>{name || "compte"}</b> {visible}</> : visible}
        {!empty && cut && <span className="text-gray-500"> {kind === "instagram" ? "… plus" : "…voir plus"}</span>}
      </div>
      {kind === "linkedin" && imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt="" className="w-full rounded-lg mt-3 border border-gray-100" data-testid="preview-image" />
      )}
      <p className="mt-3 text-[11.5px] text-gray-500 leading-snug">
        {kind === "instagram" ? "Seule l'accroche est visible avant « plus » : mettez l'essentiel dans la première ligne." : "La coupure « voir plus » tombe vers la troisième ligne : l'accroche doit tenir dedans."} Repère approximatif, l&apos;affichage varie selon l&apos;écran.
      </p>
    </section>
  );
}
