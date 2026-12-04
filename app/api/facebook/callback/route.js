import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { oauthTarget, oauthTargetMatches, clearOauthTarget, READ_ONLY_MESSAGE } from "@/lib/oauthTarget";
import { encryptToken } from "@/lib/crypto";

// Retour de Facebook Login : code → jeton → jeton long → pages administrées → la première page est connectée.
// Le jeton de page tiré d'un jeton utilisateur long n'expire pas.
const GRAPH = "https://graph.facebook.com/v21.0";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const appUrl = process.env.APP_URL || "http://localhost:3000";

  const target = await oauthTarget(req);
  if (target.error === "read_only") return NextResponse.redirect(`${appUrl}/app?facebook=error&msg=${encodeURIComponent(READ_ONLY_MESSAGE)}`);
  if (target.error) return NextResponse.redirect(`${appUrl}/app?facebook=not_logged_in`);
  const userId = target.userId;

  if (searchParams.get("error") || !code) return NextResponse.redirect(`${appUrl}/app?facebook=refused`);
  const saved = req.cookies.get("fb_oauth_state")?.value;
  if (!saved || saved !== state) return NextResponse.redirect(`${appUrl}/app?facebook=state_mismatch`);
  if (!oauthTargetMatches(req, userId)) return NextResponse.redirect(`${appUrl}/app?facebook=target_mismatch`);

  const appId = process.env.FACEBOOK_APP_ID, appSecret = process.env.FACEBOOK_APP_SECRET, redirectUri = process.env.FACEBOOK_REDIRECT_URI;
  const get = async (path, params) => {
    const r = await fetch(`${GRAPH}${path}?${new URLSearchParams(params)}`);
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d?.error?.message || `Facebook a répondu ${r.status}`);
    return d;
  };
  try {
    const short = await get("/oauth/access_token", { client_id: appId, client_secret: appSecret, redirect_uri: redirectUri, code });
    const long = await get("/oauth/access_token", { grant_type: "fb_exchange_token", client_id: appId, client_secret: appSecret, fb_exchange_token: short.access_token });
    const pages = await get("/me/accounts", { fields: "id,name,access_token,picture{url}", access_token: long.access_token });
    const page = pages.data?.[0];
    if (!page) throw new Error("Aucune page Facebook administrée par ce compte. Créez ou rejoignez une page, puis réessayez.");
    const data = { pageId: String(page.id), pageName: page.name ?? null, pagePicture: page.picture?.data?.url ?? null, pageToken: encryptToken(page.access_token) };
    await prisma.facebookAccount.upsert({ where: { userId }, update: data, create: { userId, ...data } });
    const res = NextResponse.redirect(`${appUrl}/app?facebook=connected`);
    res.cookies.delete("fb_oauth_state");
    clearOauthTarget(res);
    return res;
  } catch (e) {
    console.error("Erreur callback Facebook:", e.message);
    return NextResponse.redirect(`${appUrl}/app?facebook=error&msg=${encodeURIComponent(e.message.slice(0, 200))}`);
  }
}
