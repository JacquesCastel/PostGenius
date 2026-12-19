import { NextResponse } from "next/server";
import { getSessionData, UNVERIFIED_ALLOWED } from "@/lib/sessionToken";
import { generationGate } from "@/lib/aiLimits";
import { complianceGate } from "@/lib/compliance";

// Empêche le cache HTTP du navigateur sur les routes API dépendantes de la
// session (données par utilisateur/client impersonné) — sans ça, après un
// changement de compte (mode agence) suivi d'un window.location.reload(),
// le navigateur pouvait réutiliser une réponse mise en cache de l'ancien
// compte pour des GET identiques (/api/auth/me, /api/drafts, /api/profile...),
// laissant afficher des données périmées (ex. liste de posts non actualisée).
// Exclut les routes qui servent des fichiers binaires immuables (images,
// logos, fonds, médias) : elles gèrent volontairement leur propre cache long.
const ASSET_ROUTES = /^\/api\/(images|logos|backgrounds|media)\//;

// Vue support (admin qui regarde un compte client) : lecture seule. Toute
// requête qui modifie quelque chose est refusée ici, pour toutes les routes API
// d'un coup — sauf la sortie du mode et la déconnexion.
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const SUPPORT_EXIT = /^\/api\/(agency\/impersonate|auth\/logout)$/;

// Double authentification imposée par l'organisation et pas encore activée : seules l'activation, l'état de la session et la déconnexion restent permises.
const TWO_FACTOR_ALLOWED = /^\/api\/(account\/two-factor|auth\/[a-z-]+)$/;
const READONLY_ALLOWED = /^\/api\/(agency\/impersonate|auth\/logout|agency\/posts\/[^/]+\/review)$/;

export async function middleware(req) {
  const { pathname } = req.nextUrl;
  // Page d'accueil du site : elle reste accessible à une personne connectée (qui retrouve son tableau de bord par le bouton de l'en-tête).
  if (pathname === "/") return NextResponse.next();
  // Adresse e-mail pas encore confirmée (inscription libre) : lecture seule, sauf connexion/déconnexion/confirmation (/api/auth/*).
  if (!SAFE_METHODS.has(req.method) && !UNVERIFIED_ALLOWED.test(pathname)) {
    const session = await getSessionData(req);
    if (session?.unverified) {
      return NextResponse.json(
        { error: "Confirmez votre adresse e-mail pour continuer : un lien vous a été envoyé.", code: "email_unverified" },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }
  }
  if (pathname.startsWith("/api/") && !TWO_FACTOR_ALLOWED.test(pathname)) {
    const session = await getSessionData(req);
    if (session?.mustEnroll2fa && !session.support) {
      return NextResponse.json(
        { error: "Votre organisation impose la double authentification : activez-la pour continuer.", code: "two_factor_required" },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }
  }
  // Rôle lecteur ou validateur dans une organisation : lecture seule. Restent permis : se déconnecter, ouvrir ou quitter un client (lecture).
  if (!SAFE_METHODS.has(req.method) && !READONLY_ALLOWED.test(pathname)) {
    const session = await getSessionData(req);
    if (session?.readOnly) {
      return NextResponse.json(
        { error: "Votre rôle dans l'organisation est en lecture seule : vous ne pouvez pas modifier.", code: "role_read_only" },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }
  }
  // Génération IA : session obligatoire (aucun appel IA anonyme) et limites de débit par espace (lib/aiLimits.js)
  if (req.method === "POST" && pathname.startsWith("/api/")) {
    const block = generationGate(pathname, req.method, await getSessionData(req));
    if (block) return NextResponse.json(block.body, { status: block.status, headers: { "Cache-Control": "no-store", ...block.headers } });
    // Fonctions LinkedIn à conformité non démontrée : désactivées par défaut (lib/compliance.js)
    const off = complianceGate(pathname, req.method);
    if (off) return NextResponse.json(off.body, { status: off.status, headers: { "Cache-Control": "no-store" } });
  }
  const isExit = SUPPORT_EXIT.test(pathname) && (req.method === "DELETE" || pathname.endsWith("/logout"));
  if (!SAFE_METHODS.has(req.method) && !isExit) {
    const session = await getSessionData(req);
    if (session?.support) {
      return NextResponse.json(
        { error: "Vue support : lecture seule. Quittez ce mode pour modifier." },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }
  }
  // La route demandée est transmise à la route appelée (en-tête interne) : le registre de consommation IA en déduit la fonctionnalité
  // sans modifier les routes. Un en-tête reçu du client est écrasé.
  const forwarded = new Headers(req.headers);
  forwarded.set("x-vercea-route", pathname);
  const res = NextResponse.next({ request: { headers: forwarded } });
  if (!ASSET_ROUTES.test(pathname)) {
    res.headers.set("Cache-Control", "no-store");
  }
  return res;
}

export const config = {
  matcher: ["/", "/api/:path*"],
};
