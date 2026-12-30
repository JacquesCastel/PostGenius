"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { UserRound, LogOut, Menu, X } from "lucide-react";
import GoodbyeDialog from "./GoodbyeDialog";
import { JOIN_HREF, pick } from "@/lib/access";
import BrandMark, { BrandName } from "./v2/BrandMark";
import { BRAND_NAME } from "@/lib/brand";
import { navEntete, OUVERT_V2 } from "@/lib/siteNav";

// En-tête public partagé (landing, blog, contact, pages légales). Aussi rendu
// depuis app/app/page.js (client) sur l'écran de connexion/inscription — d'où
// le composant client avec vérification de session via /api/auth/me plutôt
// qu'une lecture de cookies côté serveur (incompatible avec cet usage-là).
const NAV = [
  ["/fonctionnalites", "Fonctionnalités"],
  ["/comment-ca-marche", "Comment ça marche"],
  ["/scoring", "Contrôle de forme"],
  ["/tarifs", "Tarifs"],
  ["/blog", "Blog"],
  ["/contact", "Contact"],
];

// Navigation du nouveau style (variante « v2 ») quand l'appelant n'en fournit pas : c'est le cas de l'écran de connexion de l'application
// (composant client, qui ne peut pas lire les interrupteurs du serveur). Les pages du nouveau site sont toutes ouvertes en production ;
// les pages publiques, elles, passent la navigation calculée par le gabarit (components/v2/Shell.js).
const NAV_V2 = navEntete(OUVERT_V2);

// variant : "classic" (style actuel) ou "v2" (nouveau style). La logique de session est la même pour les deux.
export default function SiteHeader({ variant = "classic", nav = NAV_V2, verre = false } = {}) {
  const [loggedIn, setLoggedIn] = useState(false);
  const [userName, setUserName] = useState("");
  const [goodbye, setGoodbye] = useState(false); // fenêtre d'au revoir après la déconnexion
  const [open, setOpen] = useState(false); // menu sur téléphone et tablette

  // Session : au chargement, et au retour sur une page restaurée par le navigateur (bouton retour sur téléphone : la page revient de
  // la mémoire sans repasser par le serveur). Connecté : sur une page du site atteinte par le bouton
  // retour (ou avancer), on repart sur le tableau de bord ; la page d'accueil, tapée ou ouverte volontairement, reste affichée. Un clic volontaire sur un lien du site reste libre.
  useEffect(() => {
    // Trois façons d'arriver ici par l'historique : page restaurée de la mémoire (persisted), rechargée par le bouton retour
    // (type « back_forward »), ou affichée sans rechargement par le routeur après un « popstate » (le cas du bouton « Tableau de bord »,
    // qui est une navigation interne : le navigateur ne signale alors rien).
    const viaHistory = (persisted) => {
      if (persisted || Date.now() - (window.__lpPopAt ?? 0) < 4000) return true;
      try { return performance.getEntriesByType("navigation")[0]?.type === "back_forward"; } catch { return false; }
    };
    const check = (persisted = false) =>
      fetch("/api/auth/me", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          setLoggedIn(Boolean(d.user));
          setUserName(d.user?.name ?? "");
          const path = window.location.pathname;
          if (d.user && !path.startsWith("/app") && path !== "/" && viaHistory(persisted)) window.location.replace("/app");
        })
        .catch(() => {});
    check();
    const onPop = () => { window.__lpPopAt = Date.now(); };
    if (!window.__lpPopListener) { window.__lpPopListener = true; window.addEventListener("popstate", onPop); }
    const onShow = (e) => { if (e.persisted) check(true); };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setOpen(false);
    setGoodbye(true);
  };

  if (goodbye) return <GoodbyeDialog name={userName} />;

  if (variant === "v2" && verre) {
    // En-tête « verre » de l'accueil : pilule collante, cinq entrées, « Se connecter » et « Démarrer ». Même logique de session que les autres.
    const foc = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E1F33]";
    const cta = `inline-flex items-center justify-center min-h-11 bg-[#C2456F] hover:bg-[#9E3157] text-white text-[15px] font-semibold px-5 rounded-full transition-colors whitespace-nowrap ${foc}`;
    const lien = `inline-flex items-center min-h-11 px-3 rounded-full text-[15px] font-medium text-[#2E1F33] hover:text-[#9E3157] transition-colors ${foc}`;
    return (
      <header className="sticky top-0 z-40 px-3 sm:px-6 pt-3 font-body-v2" data-testid="site-header-verre">
        <div className="glass glass-header mx-auto max-w-[1160px] rounded-full pl-4 pr-2 py-1.5 flex items-center justify-between gap-3">
          <Link href={loggedIn ? "/app" : "/"} className={`flex items-center gap-2.5 shrink-0 min-h-11 rounded-full ${foc}`} aria-label={loggedIn ? `${BRAND_NAME} : tableau de bord` : `${BRAND_NAME} : accueil`}>
            <BrandMark size={34} />
            <BrandName className="font-display text-[24px] font-medium text-[#2E1F33]" />
          </Link>
          <nav className="hidden lg:flex items-center gap-1 mx-auto" aria-label="Navigation principale">
            {nav.map(([href, label, enfants]) => enfants?.length ? (
              <div key={label} className="relative group" data-testid="site-nav-pourqui">
                <button type="button" aria-haspopup="true" className={`${lien} gap-1`}>{label}<span aria-hidden className="text-[11px] text-[#C2456F]">▾</span></button>
                <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2 hidden group-hover:block group-focus-within:block z-20">
                  <div className="bg-white border border-[#EFE4E0] rounded-2xl shadow-[0_18px_40px_rgba(46,31,51,0.14)] p-2 min-w-[190px] flex flex-col">
                    {enfants.map(([h, l], i) => (
                      <Link key={h} href={h} className={`flex items-center min-h-11 px-4 rounded-xl text-[15px] hover:bg-[#F6E3E0] hover:text-[#7A2342] ${foc}`}><span className="text-[#C2456F] text-xs font-semibold mr-2">0{i + 1}</span>{l}</Link>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <Link key={href} href={href} className={lien}>{label}</Link>
            ))}
          </nav>
          <div className="flex items-center gap-1 shrink-0">
            <div className="hidden sm:flex items-center gap-1">
              {!loggedIn && <Link href="/app?mode=login" data-testid="site-login" className={lien}>Se connecter</Link>}
              <Link href={loggedIn ? "/app" : JOIN_HREF} data-testid="site-cta" className={cta}>{loggedIn ? "Tableau de bord" : pick("Bêta", "Démarrer")}</Link>
              {loggedIn && <button onClick={logout} title="Se déconnecter" aria-label="Se déconnecter" className={`w-11 h-11 rounded-full flex items-center justify-center text-[#2E1F33] hover:text-[#9E3157] ${foc}`}><LogOut size={17} /></button>}
            </div>
            <button type="button" onClick={() => setOpen((o) => !o)} aria-label={open ? "Fermer le menu" : "Ouvrir le menu"} aria-expanded={open} data-testid="site-menu-toggle" className={`lg:hidden w-11 h-11 rounded-full flex items-center justify-center text-[#2E1F33] hover:text-[#9E3157] ${foc}`}>
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {open && (
          <nav className="lg:hidden mx-auto max-w-[1160px] mt-2 bg-white rounded-3xl border border-[#EFE4E0] shadow-[0_18px_40px_rgba(46,31,51,0.14)] p-2 flex flex-col" data-testid="site-menu" aria-label="Menu">
            {nav.map(([href, label, enfants]) => enfants?.length ? (
              <div key={label} className="px-4 pt-3 pb-1">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#9E3157]">{label}</p>
                {enfants.map(([h, l], i) => (
                  <Link key={h} href={h} onClick={() => setOpen(false)} className={`flex items-center min-h-11 text-[15px] font-medium text-[#2E1F33] hover:text-[#9E3157] ${foc}`}><span className="text-[#C2456F] text-xs font-semibold mr-2">0{i + 1}</span>{l}</Link>
                ))}
              </div>
            ) : (
              <Link key={href} href={href} onClick={() => setOpen(false)} className={`flex items-center min-h-11 px-4 rounded-2xl text-[15px] font-medium text-[#2E1F33] hover:bg-[#F6E3E0] ${foc}`}>{label}</Link>
            ))}
            {loggedIn ? (
              <>
                <Link href="/app" onClick={() => setOpen(false)} className={`flex items-center min-h-11 px-4 rounded-2xl text-[15px] font-semibold text-[#9E3157] hover:bg-[#F6E3E0] ${foc}`}>Tableau de bord</Link>
                <button type="button" onClick={logout} className={`sm:hidden text-left min-h-11 px-4 rounded-2xl text-[15px] font-medium text-[#2E1F33] hover:bg-[#F6E3E0] ${foc}`}>Se déconnecter</button>
              </>
            ) : (
              <>
                <Link href="/app?mode=login" onClick={() => setOpen(false)} className={`flex items-center min-h-11 px-4 rounded-2xl text-[15px] font-medium text-[#2E1F33] hover:bg-[#F6E3E0] ${foc}`}>Se connecter</Link>
                <Link href={JOIN_HREF} onClick={() => setOpen(false)} className={`${cta} mt-1`}>{pick("Bêta", "Démarrer")}</Link>
              </>
            )}
          </nav>
        )}
      </header>
    );
  }

  if (variant === "v2") {
    const cta = "bg-[#C2456F] hover:bg-[#9E3157] text-white text-sm font-semibold px-4 sm:px-5 py-2.5 rounded-full transition-colors whitespace-nowrap";
    const ring = "w-10 h-10 rounded-full border border-[#E8DCD8] bg-white flex items-center justify-center text-[#2E1F33] hover:border-[#C2456F] hover:text-[#9E3157] transition-colors";
    return (
      <header className="w-full max-w-[1200px] mx-auto px-4 sm:px-8 py-5 font-body-v2">
        <div className="flex items-center justify-between gap-3">
          <Link href={loggedIn ? "/app" : "/"} className="flex items-center gap-2.5 shrink-0" aria-label={loggedIn ? `${BRAND_NAME} : tableau de bord` : `${BRAND_NAME} : accueil`}>
            <BrandMark size={36} />
            <BrandName className="font-display text-[26px] font-medium text-[#2E1F33]" />
          </Link>
          <nav className="hidden lg:flex items-center gap-7 text-[15px] font-medium text-[#4A3A50] mx-auto" aria-label="Navigation principale">
            {nav.map(([href, label, enfants]) => enfants?.length ? (
              <div key={label} className="relative group" data-testid="site-nav-pourqui">
                <button type="button" aria-haspopup="true" className="hover:text-[#9E3157] transition-colors inline-flex items-center gap-1">{label}<span aria-hidden className="text-[11px] text-[#C2456F]">▾</span></button>
                <div className="absolute left-1/2 -translate-x-1/2 top-full pt-3 hidden group-hover:block group-focus-within:block z-20">
                  <div className="bg-white border border-[#EFE4E0] rounded-2xl shadow-[0_18px_40px_rgba(46,31,51,0.10)] p-2 min-w-[190px] flex flex-col">
                    {enfants.map(([h, l], i) => (
                      <Link key={h} href={h} className="px-4 py-2.5 rounded-xl text-[15px] hover:bg-[#F6E3E0] hover:text-[#7A2342]"><span className="text-[#C2456F] text-xs font-semibold mr-2">0{i + 1}</span>{l}</Link>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <Link key={href} href={href} className="hover:text-[#9E3157] transition-colors">{label}</Link>
            ))}
          </nav>
          <div className="flex items-center gap-2 shrink-0">
            <Link href={loggedIn ? "/app" : JOIN_HREF} data-testid="site-cta" className={cta}>
              {loggedIn ? <><span className="sm:hidden">Mon espace</span><span className="hidden sm:inline">Tableau de bord</span></> : <><span className="min-[380px]:hidden">{pick("Bêta", "Essai")}</span><span className="hidden min-[380px]:inline sm:hidden">{pick("Bêta", "Commencer")}</span><span className="hidden sm:inline">{pick("Rejoindre la bêta", "Commencer")}</span></>}
            </Link>
            {loggedIn ? (
              <button onClick={logout} title="Se déconnecter" aria-label="Se déconnecter" className={`hidden sm:flex ${ring}`}><LogOut size={17} /></button>
            ) : (
              <Link href="/app?mode=login" title="Se connecter" aria-label="Se connecter" data-testid="site-login" className={`flex ${ring}`}><UserRound size={17} /></Link>
            )}
            <button type="button" onClick={() => setOpen((o) => !o)} aria-label={open ? "Fermer le menu" : "Ouvrir le menu"} aria-expanded={open} data-testid="site-menu-toggle" className={`lg:hidden ${ring}`}>
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
        {open && (
          <nav className="lg:hidden mt-3 bg-white rounded-3xl border border-[#EFE4E0] p-2 flex flex-col" data-testid="site-menu" aria-label="Menu">
            {nav.map(([href, label, enfants]) => enfants?.length ? (
              <div key={label} className="px-4 pt-3 pb-1">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#C2456F]">{label}</p>
                {enfants.map(([h, l], i) => (
                  <Link key={h} href={h} onClick={() => setOpen(false)} className="block py-2.5 text-[15px] font-medium text-[#2E1F33] hover:text-[#9E3157]"><span className="text-[#C2456F] text-xs font-semibold mr-2">0{i + 1}</span>{l}</Link>
                ))}
              </div>
            ) : (
              <Link key={href} href={href} onClick={() => setOpen(false)} className="px-4 py-3 rounded-2xl text-[15px] font-medium text-[#2E1F33] hover:bg-[#F6E3E0]">{label}</Link>
            ))}
            {loggedIn && <Link href="/app" onClick={() => setOpen(false)} className="px-4 py-3 rounded-2xl text-[15px] font-semibold text-[#9E3157] hover:bg-[#F6E3E0]">Tableau de bord</Link>}
            {loggedIn ? (
              <button type="button" onClick={logout} className="sm:hidden text-left px-4 py-3 rounded-2xl text-[15px] font-medium text-[#2E1F33] hover:bg-[#F6E3E0]">Se déconnecter</button>
            ) : (
              <Link href="/app?mode=login" onClick={() => setOpen(false)} className="sm:hidden px-4 py-3 rounded-2xl text-[15px] font-medium text-[#2E1F33] hover:bg-[#F6E3E0]">Se connecter</Link>
            )}
          </nav>
        )}
      </header>
    );
  }

  return (
    <header className="max-w-6xl mx-auto px-4 sm:px-6 pt-5">
      <div className="bg-white/80 backdrop-blur rounded-full shadow-lg shadow-rose-100/50 border border-white px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2 sm:gap-4">
        <Link href={loggedIn ? "/app" : "/"} className="flex items-center gap-2 shrink-0" aria-label={loggedIn ? "Vercéa : tableau de bord" : "Vercéa : accueil"}>
          <BrandMark size={34} />
          <span className="font-extrabold text-[#1b2a4a]">Vercéa</span>
        </Link>
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#5a6b85] mx-auto">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} className="hover:text-[#ff5a5f] transition-colors">{label}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <Link
            href={loggedIn ? "/app" : JOIN_HREF}
            data-testid="site-cta"
            className="bg-[#ff5a5f] hover:bg-[#f63d44] text-white text-sm font-semibold px-3.5 sm:px-5 py-2 rounded-full shadow-md shadow-rose-300/40 transition-colors whitespace-nowrap"
          >
            {loggedIn ? <><span className="sm:hidden">Mon espace</span><span className="hidden sm:inline">Tableau de bord</span></> : <><span className="min-[380px]:hidden">{pick("Bêta", "Essai")}</span><span className="hidden min-[380px]:inline sm:hidden">{pick("Bêta", "Commencer")}</span><span className="hidden sm:inline">{pick("Rejoindre la bêta", "Commencer")}</span></>}
          </Link>
          {loggedIn ? (
            <button
              onClick={logout}
              title="Se déconnecter"
              aria-label="Se déconnecter"
              className="hidden sm:flex w-9 h-9 rounded-full border border-[#ffd5d6] items-center justify-center text-[#1b2a4a] hover:text-[#ff5a5f] hover:border-[#ff5a5f] transition-colors"
            >
              <LogOut size={17} />
            </button>
          ) : (
            <Link
              href="/app?mode=login"
              title="Se connecter"
              aria-label="Se connecter"
              data-testid="site-login"
              className="flex w-9 h-9 rounded-full border border-[#ffd5d6] items-center justify-center text-[#1b2a4a] hover:text-[#ff5a5f] hover:border-[#ff5a5f] transition-colors"
            >
              <UserRound size={17} />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={open}
            data-testid="site-menu-toggle"
            className="lg:hidden w-9 h-9 rounded-full border border-[#ffd5d6] flex items-center justify-center text-[#1b2a4a] hover:text-[#ff5a5f] hover:border-[#ff5a5f] transition-colors"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="lg:hidden mt-2 bg-white rounded-3xl shadow-lg shadow-rose-100/50 border border-white p-2 flex flex-col" data-testid="site-menu">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)} className="px-4 py-3 rounded-2xl text-[15px] font-medium text-[#1b2a4a] hover:bg-[#fff1f1]">{label}</Link>
          ))}
          {loggedIn && <Link href="/app" onClick={() => setOpen(false)} className="px-4 py-3 rounded-2xl text-[15px] font-semibold text-[#d63b42] hover:bg-[#fff1f1]">Tableau de bord</Link>}
          {loggedIn ? (
            <button type="button" onClick={logout} className="sm:hidden text-left px-4 py-3 rounded-2xl text-[15px] font-medium text-[#1b2a4a] hover:bg-[#fff1f1]">Se déconnecter</button>
          ) : (
            <Link href="/app?mode=login" onClick={() => setOpen(false)} className="sm:hidden px-4 py-3 rounded-2xl text-[15px] font-medium text-[#1b2a4a] hover:bg-[#fff1f1]">Se connecter</Link>
          )}
        </nav>
      )}
    </header>
  );
}
