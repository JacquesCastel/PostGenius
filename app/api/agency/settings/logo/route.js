import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { prisma } from "@/lib/db";
import { requireAgency } from "@/lib/agency";
import { can } from "@/lib/orgRoles";
import { recordAudit } from "@/lib/audit";

// Logo de l'organisation (propriétaire ou administrateur). Les fichiers vont dans le même dossier que les logos de charte
// (servis par /api/images/logos/<fichier>). Pas de SVG ici : le logo s'affiche dans l'application, une image ne doit pas pouvoir porter de script.
const LOGO_DIR = process.env.IMAGE_DIR ? path.join(path.dirname(process.env.IMAGE_DIR), "logos") : path.join(process.cwd(), "data", "logos");
const TYPES = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
const OWN = /^\/api\/images\/logos\/([a-f0-9]{16}\.(png|jpg|webp))$/;

async function guard(req) {
  const auth = await requireAgency(req);
  if (auth.error) return { res: NextResponse.json({ error: auth.error }, { status: auth.status }) };
  if (!can(auth.role, "security.manage")) return { res: NextResponse.json({ error: "Réservé au propriétaire et aux administrateurs." }, { status: 403 }) };
  return { auth };
}

// Retire l'ancien fichier s'il vient de cette route (jamais un logo de charte d'un autre compte : le nom est aléatoire et propre à l'envoi)
async function forget(url) {
  const m = typeof url === "string" ? OWN.exec(url) : null;
  if (m) await fs.unlink(path.join(LOGO_DIR, m[1])).catch(() => {});
}

export async function POST(req) {
  const { auth, res } = await guard(req);
  if (res) return res;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || typeof file === "string") return NextResponse.json({ error: "Fichier manquant." }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return NextResponse.json({ error: "Format non pris en charge : utilisez PNG, JPG ou WEBP." }, { status: 400 });
  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.byteLength > 2 * 1024 * 1024) return NextResponse.json({ error: "Image trop lourde (2 Mo au plus)." }, { status: 400 });
  await fs.mkdir(LOGO_DIR, { recursive: true });
  const name = `${crypto.randomBytes(8).toString("hex")}.${ext}`;
  await fs.writeFile(path.join(LOGO_DIR, name), buffer);
  const before = await prisma.agency.findUnique({ where: { id: auth.agencyId }, select: { logoUrl: true } });
  const logoUrl = `/api/images/logos/${name}`;
  await prisma.agency.update({ where: { id: auth.agencyId }, data: { logoUrl } });
  await forget(before?.logoUrl);
  void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "org_settings_changed", targetType: "agency", targetId: auth.agencyId, meta: { fields: ["logoUrl"] } });
  return NextResponse.json({ logoUrl });
}

export async function DELETE(req) {
  const { auth, res } = await guard(req);
  if (res) return res;
  const before = await prisma.agency.findUnique({ where: { id: auth.agencyId }, select: { logoUrl: true } });
  await prisma.agency.update({ where: { id: auth.agencyId }, data: { logoUrl: null } });
  await forget(before?.logoUrl);
  void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "org_settings_changed", targetType: "agency", targetId: auth.agencyId, meta: { fields: ["logoUrl"] } });
  return NextResponse.json({ logoUrl: null });
}
