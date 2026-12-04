import { NextResponse } from "next/server";
import crypto from "crypto";
import { oauthTarget, bindOauthTarget, READ_ONLY_MESSAGE } from "@/lib/oauthTarget";

// Connexion d'une page Facebook (Facebook Login). Variables .env : FACEBOOK_APP_ID, FACEBOOK_APP_SECRET, FACEBOOK_REDIRECT_URI
// (https://vercea.app/api/facebook/callback). Permissions : pages_show_list, pages_manage_posts, pages_read_engagement
// (soumises à la revue de Meta ; avant cela, seuls les comptes testeurs de l'application fonctionnent).
export async function GET(req) {
  const appUrl = process.env.APP_URL || "http://localhost:3000";
  const target = await oauthTarget(req);
  if (target.error === "read_only") return NextResponse.redirect(`${appUrl}/app?facebook=error&msg=${encodeURIComponent(READ_ONLY_MESSAGE)}`);
  if (target.error) return NextResponse.redirect(`${appUrl}/app?facebook=not_logged_in`);

  const appId = process.env.FACEBOOK_APP_ID;
  const redirectUri = process.env.FACEBOOK_REDIRECT_URI;
  if (!appId || !redirectUri) return NextResponse.json({ error: "FACEBOOK_APP_ID / FACEBOOK_REDIRECT_URI manquants dans .env" }, { status: 500 });

  const state = crypto.randomBytes(16).toString("hex");
  const url = new URL("https://www.facebook.com/v21.0/dialog/oauth");
  url.searchParams.set("client_id", appId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("state", state);
  url.searchParams.set("scope", "pages_show_list,pages_manage_posts,pages_read_engagement");
  url.searchParams.set("response_type", "code");

  const res = NextResponse.redirect(url.toString());
  res.cookies.set("fb_oauth_state", state, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 600, path: "/" });
  bindOauthTarget(res, target.userId);
  return res;
}
