// /a-propos et /legal : fermées tant qu'un champ à compléter reste, même interrupteur posé ; rien n'est inventé ni recopié.
// Lancer : node --test scripts/institutionnel.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { aProposOuvert, legalOuvert, textesALegalCompleter, MARQUEUR_A_COMPLETER } from "../lib/siteInstitutionnel.js";
import { A_PROPOS, champsManquants, portraitPresent } from "../lib/aPropos.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const complet = { pourquoi: "Une histoire vraie.", editeur: { raisonSociale: "X SAS", formeJuridique: "SAS au capital de 1 000 €", villeSiege: "Paris" }, portrait: { prenomNom: "A B", role: "Fondateur", presentation: "Je…" }, engagementCorrection: "Toute correction est publiée avec sa date." };

test("/a-propos : fermée sans interrupteur, fermée tant qu'un champ manque, ouverte seulement si tout est rempli ET interrupteur « 1 »", () => {
  assert.equal(aProposOuvert({}, []), false);
  assert.equal(aProposOuvert({ SITE_APROPOS: "true" }, []), false);
  assert.equal(aProposOuvert({ SITE_APROPOS: "1" }, ["pourquoi"]), false);
  assert.equal(aProposOuvert({ SITE_APROPOS: "1" }, []), true);
  assert.deepEqual(champsManquants(complet), []);
  assert.ok(champsManquants({ ...complet, pourquoi: "  " }).includes("pourquoi"));
  assert.ok(champsManquants({ ...complet, editeur: { ...complet.editeur, formeJuridique: null } }).includes("editeur.formeJuridique"));
});

test("les informations de l'éditeur sont celles qu'il a données ; le reste reste vide tant que personne ne l'écrit", () => {
  assert.deepEqual(A_PROPOS.editeur, { raisonSociale: "Wharf", formeJuridique: "SARL au capital de 10 000 €", villeSiege: "Paris" });
  assert.deepEqual(champsManquants(A_PROPOS), [], "pourquoi + éditeur remplis : la page peut s'ouvrir");
  assert.match(A_PROPOS.pourquoi, /^L'idée est simple\. Elle est venue/);
  assert.equal(portraitPresent(A_PROPOS), false, "portrait volontairement absent");
  const demi = { ...A_PROPOS, portrait: { prenomNom: "A B", role: null, presentation: null } };
  assert.deepEqual(champsManquants(demi), ["portrait.role", "portrait.presentation"], "portrait à moitié rempli = page fermée");
  // tant qu'un champ manque, la page reste fermée même interrupteur posé
  assert.equal(aProposOuvert({ SITE_APROPOS: "1" }, champsManquants(demi)), false);
  assert.equal(aProposOuvert({ SITE_APROPOS: "1" }, champsManquants(A_PROPOS)), true);
  assert.equal(aProposOuvert({}, champsManquants(A_PROPOS)), false, "sans interrupteur : fermée");
});

test("/legal : fermée si un texte contient « À COMPLÉTER », même interrupteur posé", () => {
  assert.equal(legalOuvert({}, ["texte"]), false);
  assert.equal(legalOuvert({ SITE_LEGAL: "1" }, ["édité par [À COMPLÉTER : raison sociale]"]), false);
  assert.equal(legalOuvert({ SITE_LEGAL: "1" }, ["X SAS"]), true);
  assert.equal(legalOuvert({ SITE_LEGAL: "true" }, ["X SAS"]), false);
  assert.equal(textesALegalCompleter(["a", "[À COMPLÉTER : ville]", "À compléter"]), 2);
});

test("les textes légaux actuels contiennent bien des champs à compléter : /legal ne s'ouvrirait pas avec eux", () => {
  assert.match(read("lib/footer-pages.js"), /\[À COMPLÉTER/);
  assert.match("[À COMPLÉTER : ville]", MARQUEUR_A_COMPLETER);
});

test("/legal lit les pages existantes (rien de recopié) ; les adresses actuelles et la privacy policy ne sont pas touchées", () => {
  const p = read("app/legal/page.js");
  assert.match(p, /getFooterPage\(cle\)/);
  assert.match(p, /if \(!legalOuvert\(process\.env, textes\)\) notFound\(\);/);
  assert.doesNotMatch(p, /Hetzner|Neon|SIREN|tribunaux/, "aucun texte légal écrit dans la page");
  // les redirections vers /legal passent toutes par lib/redirections.js (conditionnelles : SITE_REDIRECTIONS=1 et page ouverte) ; la privacy policy n'en a jamais
  for (const f of ["app/mentions-legales/page.js", "app/cgu/page.js", "app/confidentialite/page.js"]) assert.doesNotMatch(read(f), /redirect\(|permanentRedirect/, f);
  for (const f of ["app/privacy-policy/page.js", "app/privacy/page.js"]) assert.doesNotMatch(read(f), /redirigerSiNecessaire|permanentRedirect/, f);
  assert.doesNotMatch(read("next.config.mjs"), /legal/, "aucune redirection vers /legal dans la configuration");
});

test("les pages valident leur interrupteur à chaque requête et ne sont ni dans le plan du site ni dans la navigation", () => {
  for (const f of ["app/a-propos/page.js", "app/legal/page.js"]) assert.match(read(f), /export const dynamic = "force-dynamic"/, f);
  assert.match(read("app/a-propos/page.js"), /if \(!aProposOuvert\(process\.env, champsManquants\(d\)\)\) notFound\(\);/);
  assert.doesNotMatch(read("app/sitemap.js"), /a-propos|\/legal/);
  assert.doesNotMatch(read("components/SiteHeader.js") + read("components/SiteFooter.js"), /a-propos|\/legal/);
});

test("a-propos : aucune promesse de portée ; la réponse chiffrée vient du test E4 (lib/e4Page.js), pas d'un nombre écrit en dur", () => {
  const p = read("app/a-propos/page.js");
  assert.doesNotMatch(p, /garanti(e|t|s)? (que|de|la|le)|zéro erreur|augmente(z)? (votre|vos) (portée|vues)/i);
  assert.match(p, /\{B\.textes\} posts sur 10/);
  assert.match(p, /Nous ne le promettons pas/);
});

test("pages publiques sans équivalent v2 : /privacy-policy et /securite utilisent le gabarit du nouveau site", () => {
  for (const f of ["app/privacy-policy/page.js", "app/securite/page.js"]) {
    const s = read(f);
    assert.match(s, /import Shell from "@\/components\/v2\/Shell"/, f);
    assert.doesNotMatch(s, /SiteHeader|SiteFooter/, f);
  }
  assert.match(read("app/privacy-policy/page.js"), /alternates: \{ canonical: "\/privacy-policy" \}/);
});

test("pages de preuve : les liens vers le test, l'annexe et les gists s'ouvrent dans un nouvel onglet, sans fuite du référent", () => {
  const p = read("app/preuves/page.js"), t = read("app/preuves/test-e4/page.js");
  const cible = 'target="_blank" rel="noopener noreferrer"';
  for (const motif of ["<a href={E4.gists.gel} ", '<Link href="/preuves/test-e4" ', "annexe-textes.md`} "]) assert.ok(p.includes(`${motif}${cible}`), motif);
  assert.ok(t.includes(`<a key={titre} href={href} ${cible}`));
});

test("écran de connexion et fenêtre d'au revoir : palette du nouveau site, identifiants de test conservés", () => {
  const page = read("app/app/page.js");
  const auth = page.slice(page.indexOf("function AuthScreen"), page.indexOf("// Modal de programmation"));
  assert.match(auth, /<SiteHeader variant="v2" \/>/); assert.match(auth, /<SiteFooter variant="v2" \/>/);
  assert.doesNotMatch(auth, /#ff5a5f|bg-gradient-to-b from-rose-50|#d63b42|#b3282f/);
  for (const id of ["auth-email", "auth-password", "auth-submit", "reg-continue"]) assert.ok(auth.includes(id), id);
  const g = read("components/GoodbyeDialog.js");
  assert.doesNotMatch(g, /#ff5a5f|from-rose-50|LpMark/);
  for (const id of ["goodbye", "goodbye-title", "goodbye-home", "goodbye-login"]) assert.ok(g.includes(`"${id}"`), id);
  assert.ok(g.includes("/app?mode=login"));
});

test("parcours d'inscription : le menu du site reste en haut sur tous les écrans ; la mise en page est celle de la maquette (panneau avant le parcours, pastilles pendant)", () => {
  const page = read("app/app/page.js");
  assert.doesNotMatch(page, /EnteteParcours/, "plus d'en-tête sans menu");
  assert.equal((page.match(/<ParcoursApercu /g) ?? []).length, 4, "le même panneau sur tous les écrans : questions, compte, parcours, fin");
  const q = page.slice(page.indexOf("data-testid=\"register-questions\"") - 500, page.indexOf("data-testid=\"register-questions\""));
  assert.match(q, /<SiteHeader variant="v2" \/>/);
  const a = page.slice(page.indexOf("function AuthScreen"), page.indexOf("// Modal de programmation"));
  assert.match(a, /<SiteHeader variant="v2" \/>\n      <main className=\{`flex-1 flex/, "écran du compte : le menu du site");
  const w = page.slice(page.indexOf("function OnboardingWizard"), page.indexOf("// Vue Clients — tableau de bord agence"));
  assert.match(w, /\{selfFlow && <SiteHeader variant="v2" \/>\}/);
  assert.doesNotMatch(w, /linear-gradient\(180deg,#fff1f2|#ff5a5f/);
  for (const id of ["wizard-header", "wizard-pills", "wizard-pill", "wizard-where-count"]) assert.ok(w.includes(id), id);
  assert.match(w, /Étape \{selfFlow \? pillIdx \+ 1 : step \+ 1\} sur \{selfFlow \? pills\.length : flow\.length\}/, "le compteur suit les cinq pastilles");
  assert.equal((page.match(/data-testid="reg-to-login"/g) ?? []).length, 1);
});

test("inscription : l'acceptation des CGU et de la politique de confidentialité est rappelée à la création du compte", () => {
  const page = read("app/app/page.js");
  assert.match(page, /data-testid="auth-cgu"/);
  assert.match(page, /href="\/legal#cgu"[^>]*target="_blank"/);
  assert.match(page, /href="\/legal#confidentialite"[^>]*target="_blank"/);
});

test("inscription, étape e-mail et mot de passe : même mise en page que les trois questions (formulaire à gauche, panneau à droite), sans page de vente", () => {
  const page = read("app/app/page.js");
  const a = page.slice(page.indexOf("function AuthScreen"), page.indexOf("// Modal de programmation"));
  assert.match(a, /\{mode === "register" && \(\s*<div className="space-y-4 max-w-lg lg:order-2" data-testid="register-account-aside">\s*<ParcoursApercu courant=\{0\.5\} \/>/);
  assert.doesNotMatch(a, /Créez vos posts et/, "plus de page de vente nulle part dans l'écran de connexion et d'inscription");
  assert.equal((page.match(/<ParcoursApercu /g) ?? []).length, 4, "écran des trois questions + étape du compte + parcours + fin");
  assert.match(a, /lg:order-1/);
});

test("parcours d'inscription : la même interface sur les cinq étapes (contenu à gauche, panneau « Ce qui vous attend » à droite avec l'étape en cours) ; les explications de « Vos sites » sont sous le panneau", () => {
  const page = read("app/app/page.js");
  const w = page.slice(page.indexOf("function OnboardingWizard"), page.indexOf("// Vue Clients — tableau de bord agence"));
  assert.match(w, /lg:grid-cols-\[minmax\(0,1fr\)_26rem\]/);
  assert.match(w, /<aside className="hidden lg:flex lg:flex-col lg:gap-4 lg:sticky lg:top-6" data-testid="wizard-aside">\s*<ParcoursApercu courant=\{pillIdx\} \/>\s*\{kind === "company" && !manualSite && <OnboardingSitesAside \/>\}/);
  assert.match(w, /data-testid="wizard-header">/);
  assert.match(w, /lg:hidden" data-testid="wizard-header"/, "les pastilles ne servent que sur téléphone et tablette");
  assert.doesNotMatch(page.slice(page.indexOf("function OnboardingSitesStep"), page.indexOf("// Vue Clients — tableau de bord agence")), /lg:w-\[380px\]/, "plus de colonne latérale propre à l'étape");
  assert.match(page, /function OnboardingSitesAside\(\)/);
  assert.match(page, /onClick=\{start\} className="bg-\[#C2456F\] hover:bg-\[#9E3157\]/);
});

test("parcours : le compagnon est dans la palette du site ; la carte « Ce que vous choisirez à chaque post » est empilée (elle ne se laisse plus écraser par le panneau de droite)", () => {
  const page = read("app/app/page.js");
  assert.match(page, /rounded-\[20px\] px-6 sm:px-\[26px\] py-5 flex flex-col gap-4" data-testid="wizard-where-recap"/);
  const a = page.indexOf("function ProfileCompanion(");
  const comp = page.slice(a, page.indexOf("\nfunction ", a + 10));
  assert.doesNotMatch(comp, /#ff5a5f|#f63d44|#c2410c|from-orange-400|#ffd9c7/);
  assert.match(comp, /onClick=\{onGoNext\} className="bg-\[#C2456F\] hover:bg-\[#9E3157\]/);
  const next = page.slice(page.indexOf("function NextStepCard("), page.indexOf("\nfunction ", page.indexOf("function NextStepCard(") + 10));
  assert.match(next, /from-orange-400 to-\[#ff5a5f\]/, "la carte du tableau de bord n'est pas touchée");
});

test("fin du parcours : un écran récapitule les données d'inscription avant le tableau de bord (inscription libre seulement)", () => {
  const page = read("app/app/page.js");
  const r = page.slice(page.indexOf("function OnboardingRecap("), page.indexOf("function OnboardingWizard("));
  assert.match(r, /Votre compte est prêt\./);
  assert.match(r, /<ParcoursApercu courant=\{5\} titre="Votre parcours" \/>/, "toutes les étapes cochées");
  assert.match(r, /<SiteHeader variant="v2" \/>/);
  for (const id of ["wizard-recap", "wizard-recap-list", "wizard-recap-trial", "wizard-recap-done"]) assert.ok(r.includes(id), id);
  for (const k of ["fields.name", "fields.companyName", "fields.targetAudience", "fields.leadIcp", "fields.themes", "fields.tone", "linkedinConnected"]) assert.ok(r.includes(k), k);
  assert.doesNotMatch(r, /password|motDePasse/i, "aucun mot de passe dans le récapitulatif");
  const w = page.slice(page.indexOf("function OnboardingWizard("), page.indexOf("// Vue Clients — tableau de bord agence"));
  assert.match(w, /if \(selfFlow\) setRecap\(data\.profile\); else onDone\(data\.profile\);/, "l'agence garde sa sortie directe");
  assert.match(w, /if \(selfFlow && recap\) return <OnboardingRecap /);
  assert.match(w, /onDone=\{\(\) => onDone\(recap\)\}/);
});

test("une seule largeur de page (1200 px, alignée sur le menu), texte calé à gauche, sur toutes les pages du nouveau site ; mesure de lecture dans les paragraphes", () => {
  const pages = ["app/produit/page.js", "app/produit/methode/page.js", "app/produit/verification/page.js", "app/preuves/page.js", "app/preuves/test-e4/page.js",
    "app/securite/page.js", "app/privacy-policy/page.js", "app/legal/page.js", "app/tarifs/page.js", "app/contact/page.js", "app/beta/page.js", "app/scoring/page.js", "app/blog/page.js", "app/a-propos/page.js"];
  for (const f of pages) assert.match(read(f), /<div className="w-full max-w-\[1200px\] mx-auto px-4 sm:px-8 pt-8 pb-24/, f);
  for (const f of pages) assert.doesNotMatch(read(f), /<div className="max-w-\[(820|860|900|960|1100)px\] mx-auto px-4 sm:px-8 pt-8 pb-24/, `${f} : plus de largeur propre`);
  assert.doesNotMatch(read("app/a-propos/page.js"), /py-12 max-w-\[820px\] mx-auto/, "colonne de lecture calée à gauche");
  assert.match(read("components/SiteHeader.js"), /<header className="w-full max-w-\[1200px\] mx-auto px-4 sm:px-8/, "le menu a la même largeur : le logo et le titre partent du même bord");
  assert.match(read("app/globals.css"), /:where\(\.page-v2\) :where\(p, li\) \{ max-width: 46rem; \}/);
  assert.match(read("components/v2/Shell.js"), /flex-1 w-full page-v2/);
});

test("toutes les pages du nouveau site : l'en-tête (kicker, titre, accroche, introduction) est centré, produit compris ; le contenu en dessous reste calé à gauche", () => {
  for (const f of ["app/preuves/page.js", "app/preuves/test-e4/page.js", "app/a-propos/page.js", "app/blog/page.js", "app/contact/page.js", "app/beta/page.js", "app/legal/page.js", "app/securite/page.js", "app/privacy-policy/page.js",
    "app/tarifs/page.js", "app/produit/page.js", "app/produit/methode/page.js", "app/produit/verification/page.js", "app/scoring/page.js"]) {
    assert.match(read(f), /entete-centre|text-center/, f);
  }
  assert.doesNotMatch(read("app/tarifs/page.js"), /<div className="text-center">/, "tarifs : classe commune, pas un texte centré que la mesure de lecture décalait");
  assert.match(read("components/v2/SousNavProduit.js"), /flex flex-wrap justify-center gap-2/, "la sous-navigation produit est centrée");
  assert.match(read("app/produit/methode/page.js"), /mt-6 flex flex-wrap justify-center gap-2\.5/); // page d'avant ; la refonte est à gauche (MethodeV3)
  assert.match(read("app/globals.css"), /\.entete-centre \{ text-align: center; \}/);
  assert.match(read("app/globals.css"), /\.entete-centre > :where\(p, h1, h2\) \{ margin-left: auto; margin-right: auto; \}/);
  const c = read("app/contact/page.js");
  assert.ok(c.indexOf('entete-centre') < c.indexOf('<ul className="mt-9 space-y-5">'));
  const sc = read("app/scoring/page.js");
  assert.match(sc, /flex flex-col gap-10 \$\{siteV2Actif\(\) \? "" : "items-center"\}/, "scoring : texte centré (page d'avant), à gauche avec le nouveau site");
});

test("connexion et mot de passe oublié : une carte centrée, sans page de vente ni chiffre inventé ; lien vers l'inscription", () => {
  const page = read("app/app/page.js");
  const a = page.slice(page.indexOf("function AuthScreen"), page.indexOf("// Modal de programmation"));
  assert.doesNotMatch(a, /Engagement|\+38|avec l'IA<\/h1>|Créez vos posts/, "ni maquette de post, ni engagement chiffré, ni titre de vente");
  assert.match(a, /justify-items-center items-start py-12 sm:py-16/);
  assert.match(a, /mode === "register" \? "max-w-xl lg:order-1" : "max-w-md"/);
  assert.match(a, /font-display text-\[26px\] font-medium \$\{mode === "register" \? "" : "text-center"\}/);
  assert.match(a, /data-testid="auth-to-register"/);
  for (const id of ["auth-email", "auth-password", "auth-submit"]) assert.ok(a.includes(id), id);
});

test("le pied de page du site est présent sur TOUS les écrans de l'inscription : trois questions, compte, connexion, étapes 2 à 5 et écran de fin", () => {
  const page = read("app/app/page.js");
  const auth = page.slice(page.indexOf("function AuthScreen"), page.indexOf("// Modal de programmation"));
  assert.equal((auth.match(/<SiteHeader variant="v2" \/>/g) ?? []).length, 2, "deux écrans dans AuthScreen : trois questions, et compte/connexion");
  assert.equal((auth.match(/<SiteFooter variant="v2" \/>/g) ?? []).length, 2, "…chacun avec son pied de page");
  assert.doesNotMatch(auth, /mode !== "register" && <SiteFooter/, "le pied de page n'est plus retiré pour l'inscription");
  const w = page.slice(page.indexOf("function OnboardingWizard("), page.indexOf("// Vue Clients — tableau de bord agence"));
  assert.match(w, /\{selfFlow && <SiteFooter variant="v2" \/>\}/, "étapes 2 à 5");
  const r = page.slice(page.indexOf("function OnboardingRecap("), page.indexOf("function OnboardingWizard("));
  assert.match(r, /<SiteFooter variant="v2" \/>/, "écran de fin");
});
