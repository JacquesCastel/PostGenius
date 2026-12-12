import { NextResponse } from "next/server";
import fs from "fs";
import fsp from "fs/promises";
import { Readable } from "stream";
import { prisma } from "@/lib/db";
import { parseVideoName, videoPath } from "@/lib/video";

// GET /api/media/instagram-video/:fichier.mp4 — lecture PUBLIQUE d'une vidéo, pour qu'Instagram puisse la télécharger (réel ou story).
// Réservée aux vidéos jointes à un post « Instagram seulement » existant ; le nom du fichier (identifiant + 16 caractères aléatoires) n'est pas devinable.
export async function GET(req, { params }) {
  const { file } = await params;
  const p = parseVideoName(file);
  if (!p || p.ext !== "mp4") return NextResponse.json({ error: "Vidéo introuvable." }, { status: 404 });
  const used = await prisma.draft.findFirst({ where: { userId: p.userId, target: "instagram", videoUrl: `/api/videos/${file}` }, select: { id: true } }).catch(() => null);
  if (!used) return NextResponse.json({ error: "Vidéo introuvable." }, { status: 404 });
  const full = videoPath(file);
  let st;
  try { st = await fsp.stat(full); } catch { return NextResponse.json({ error: "Vidéo introuvable." }, { status: 404 }); }

  let start = 0;
  let end = st.size - 1;
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (range && (range[1] || range[2])) {
    if (range[1]) { start = Number(range[1]); if (range[2]) end = Math.min(Number(range[2]), end); }
    else start = Math.max(st.size - Number(range[2]), 0);
    if (start > end) return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${st.size}` } });
  }
  const partial = Boolean(range);
  const stream = Readable.toWeb(fs.createReadStream(full, { start, end }));
  return new NextResponse(stream, {
    status: partial ? 206 : 200,
    headers: {
      "Content-Type": "video/mp4",
      "Accept-Ranges": "bytes",
      "Content-Length": String(end - start + 1),
      ...(partial ? { "Content-Range": `bytes ${start}-${end}/${st.size}` } : {}),
      "Cache-Control": "public, max-age=300",
    },
  });
}
