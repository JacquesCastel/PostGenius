"use client";
import { useState } from "react";

// Photos d'un carrousel : choisies par l'utilisateur, mises au format 4:5 (1080 × 1350, remplies et centrées), enregistrées, réordonnables.
// Sert au carrousel Instagram (2 à 10 images) et au carrousel LinkedIn publié en document (2 à 20 images).
async function readJson(res) { try { return await res.json(); } catch { return {}; } }
async function photoToPortraitPng(file) {
  const src = await createImageBitmap(file);
  const w = 1080, h = 1350, canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h);
  const k = Math.max(w / src.width, h / src.height);
  ctx.drawImage(src, (w - src.width * k) / 2, (h - src.height * k) / 2, src.width * k, src.height * k);
  return canvas.toDataURL("image/png");
}

export default function SlidesPicker({ slides, setSlides, min = 2, max = 10, showToast, testId = "slides-picker" }) {
  const [pct, setPct] = useState(null);
  const add = async (list) => {
    const files = [...(list ?? [])].filter((f) => f.type.startsWith("image/")).slice(0, max - slides.length);
    if (!files.length || pct != null) { if (list?.length && !files.length) showToast?.(`Photos acceptées : images, ${max} au plus.`); return; }
    const next = [...slides];
    for (let i = 0; i < files.length; i++) {
      setPct(Math.round((i / files.length) * 100));
      try {
        const res = await fetch("/api/image/upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: await photoToPortraitPng(files[i]) }) });
        const d = await readJson(res);
        if (!res.ok || !d.url) throw new Error(d.error || "Envoi impossible.");
        next.push(d.url); setSlides([...next]);
      } catch (e) { showToast?.(`${files[i].name} : ${e.message}`); break; }
    }
    setPct(null);
  };
  const move = (i, dir) => { const j = i + dir; if (j < 0 || j >= slides.length) return; const n = [...slides]; [n[i], n[j]] = [n[j], n[i]]; setSlides(n); };
  return (
    <div className="space-y-2" data-testid={testId}>
      <div className="flex flex-wrap gap-2">
        {slides.map((u, i) => (
          <div key={u} className="relative w-20" data-testid="ig-slide">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u} alt={`Page ${i + 1}`} className="w-20 h-[100px] object-cover rounded-lg border border-gray-200" />
            <span className="absolute top-1 left-1 text-[10px] font-bold bg-white/90 rounded px-1">{i + 1}</span>
            <div className="flex justify-between mt-1 text-[11px]">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Avancer" className="px-1.5 rounded border border-gray-200 disabled:opacity-30">←</button>
              <button type="button" onClick={() => setSlides(slides.filter((_, k) => k !== i))} aria-label="Retirer" className="px-1.5 rounded border border-gray-200 text-[#9E3157]">×</button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === slides.length - 1} aria-label="Reculer" className="px-1.5 rounded border border-gray-200 disabled:opacity-30">→</button>
            </div>
          </div>
        ))}
      </div>
      {slides.length < max && (
        <label className="inline-block px-3 py-1.5 rounded-full border border-gray-200 text-[12.5px] text-gray-600 hover:border-[#C2456F] cursor-pointer">
          {pct != null ? `Envoi… ${pct} %` : slides.length ? "Ajouter des photos" : "Choisir les photos du carrousel"}
          <input type="file" accept="image/*" multiple className="hidden" data-testid="ig-slides-file" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
        </label>
      )}
      <p className="text-xs text-gray-500">{slides.length} / {max} images · au moins {min} · mises au format 4:5.</p>
    </div>
  );
}
