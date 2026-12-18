"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

// Visionneuse de carrousel (document) comme dans le fil LinkedIn : une page à la fois, flèches, repère « 3 / 12 » et pastilles.
// Les slides sont des adresses d'images (liste, ou texte JSON comme enregistré avec le brouillon). Purement visuel.
export function listeSlides(v) {
  let a = v;
  if (typeof a === "string") { try { a = JSON.parse(a); } catch { return []; } }
  return (Array.isArray(a) ? a : []).filter((u) => typeof u === "string" && u);
}

export default function CarouselViewer({ slides, title = "", index, onIndexChange, className = "" }) {
  const urls = listeSlides(slides);
  const [interne, setInterne] = useState(0);
  const controle = typeof index === "number";
  const courant = Math.min(Math.max(controle ? index : interne, 0), Math.max(urls.length - 1, 0));
  if (!urls.length) return null;
  const aller = (i) => {
    const n = Math.min(Math.max(i, 0), urls.length - 1);
    if (!controle) setInterne(n);
    onIndexChange?.(n);
  };
  const touche = (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); aller(courant - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); aller(courant + 1); }
  };
  return (
    <div className={`bg-[#f3f2ef] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0a66c2] ${className}`} data-testid="carousel-viewer" role="group" aria-roledescription="carrousel" aria-label={title || "Carrousel"} tabIndex={0} onKeyDown={touche}>
      <div className="relative flex items-center justify-center bg-[#e9e5df]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={urls[courant]} alt={`Slide ${courant + 1} sur ${urls.length}`} className="block w-full max-h-[520px] object-contain" data-testid="carousel-viewer-slide" />
        {courant > 0 && (
          <button type="button" onClick={() => aller(courant - 1)} aria-label="Slide précédente" data-testid="carousel-viewer-prev" className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/95 shadow flex items-center justify-center text-gray-700 hover:bg-white">
            <ChevronLeft size={20} />
          </button>
        )}
        {courant < urls.length - 1 && (
          <button type="button" onClick={() => aller(courant + 1)} aria-label="Slide suivante" data-testid="carousel-viewer-next" className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/95 shadow flex items-center justify-center text-gray-700 hover:bg-white">
            <ChevronRight size={20} />
          </button>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 bg-white border-t border-[#e0dfdc] px-3 py-2 text-xs text-[#00000099]">
        <span className="truncate font-semibold text-[#000000e6]" data-testid="carousel-viewer-title">{title || "Carrousel"}</span>
        <span className="shrink-0 tabular-nums" data-testid="carousel-viewer-count">{courant + 1} / {urls.length}</span>
      </div>
      {urls.length > 1 && urls.length <= 20 && (
        <div className="flex justify-center gap-1.5 bg-white pb-2" aria-hidden="true">
          {urls.map((u, i) => (
            <span key={`${u}-${i}`} className={`h-1.5 rounded-full ${i === courant ? "w-4 bg-[#0a66c2]" : "w-1.5 bg-[#00000026]"}`} />
          ))}
        </div>
      )}
    </div>
  );
}
