// Refonte du site commercial (branche feature/vercea-commercial-website-v2) : isolation et socle (lot S0), accueil (lot S1).
// Lancer : node --test scripts/site-refonte.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { previewActif, siteV2Actif, ouvert } from "../lib/sitePreview.js";
import { pagesOuvertes, navEntete, colonnesPied, pagesPlanDuSite, pourQui } from "../lib/siteNav.js";
import { accueilV3Ouvert, accueilV2Ouvert } from "../lib/siteAccueil.js";
import { consultantsOuvert, demosOuvert, entreprisesOuvert } from "../lib/siteNouvellesPages.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const liens = (nav) => nav.map(([h]) => h);

test("sans interrupteur : rien de nouveau n'est ouvert, le site est celui d'avant", () => {
  assert.equal(previewActif({}), false);
  assert.equal(siteV2Actif({}), false);
  assert.equal(accueilV3Ouvert({}), false);
  assert.equal(accueilV2Ouvert({}), false);
  assert.equal(consultantsOuvert({}) || demosOuvert({}) || entreprisesOuvert({}), false);
  const o = pagesOuvertes({ env: {} });
  assert.deepEqual(liens(navEntete(o)), ["/fonctionnalites", "/tarifs", "/blog", "/contact"]);
  assert.deepEqual(pagesPlanDuSite(o), []);
  // un interrupteur propre ne change pas la navigation d'avant tant que le nouveau site n'est pas actif
  assert.deepEqual(liens(navEntete(pagesOuvertes({ env: { SITE_CONSULTANTS: "1" } }))), ["/fonctionnalites", "/tarifs", "/blog", "/contact"]);
});

test("SITE_PREVIEW et SITE_V2 ouvrent tout le nouveau site ; seul SITE_V2 est la mise en production", () => {
  for (const env of [{ SITE_PREVIEW: "1" }, { SITE_V2: "1" }]) {
    assert.equal(siteV2Actif(env), true);
    assert.equal(accueilV3Ouvert(env), true);
    assert.ok(consultantsOuvert(env) && demosOuvert(env) && entreprisesOuvert(env));
  }
  assert.equal(previewActif({ SITE_V2: "1" }), false, "SITE_V2 ne rend pas le site non indexable");
  assert.equal(ouvert({ SITE_DEMOS: "1" }, "SITE_DEMOS"), true);
  assert.equal(ouvert({ SITE_DEMOS: "0" }, "SITE_DEMOS"), false);
});

test("navigation de la refonte : Produit · Pour qui · Démonstrations · Preuves · Tarifs · Blog · Contact ; Expert, Agence, Entreprise dans cet ordre", () => {
  const o = pagesOuvertes({ env: { SITE_V2: "1" }, aPropos: undefined });
  const nav = navEntete({ ...o, apropos: false });
  assert.deepEqual(liens(nav), ["/produit", "/consultants-experts", "/demonstrations", "/preuves", "/tarifs", "/blog", "/contact"]);
  const pq = nav[1];
  assert.equal(pq[1], "Pour qui");
  assert.deepEqual(pq[2], [["/consultants-experts", "Expert"], ["/agences", "Agence"], ["/entreprises", "Entreprise"]]);
  assert.deepEqual(pourQui({ consultants: false, agences: true, entreprises: false }), [["/agences", "Agence"]]);
});

test("le plan du site et le pied de page n'annoncent que les pages ouvertes", () => {
  const o = pagesOuvertes({ env: { SITE_V2: "1" } });
  const plan = pagesPlanDuSite(o).map(([h]) => h);
  for (const h of ["/consultants-experts", "/agences", "/entreprises", "/demonstrations"]) assert.ok(plan.includes(h), h);
  assert.ok(!pagesPlanDuSite(pagesOuvertes({ env: {} })).length);
  const c = colonnesPied(o).produit.map(([h]) => h);
  assert.ok(c.includes("/consultants-experts") && c.includes("/demonstrations"));
});

test("prévisualisation non indexable : robots.txt, plan du site vide, balise robots, aucun effet sur la production sans interrupteur", () => {
  assert.match(read("app/robots.js"), /if \(previewActif\(\)\) return \{ rules: \[\{ userAgent: "\*", disallow: "\/" \}\] \}/);
  assert.match(read("app/sitemap.js"), /if \(previewActif\(\)\) return \[\]/);
  assert.match(read("app/layout.js"), /previewActif\(\) \? \{ robots: \{ index: false/);
  assert.match(read("Caddyfile.preview.exemple"), /X-Robots-Tag "noindex/);
  assert.match(read("Caddyfile.preview.exemple"), /basic_auth/);
});

test("l'instance de prévisualisation est isolée de la production", () => {
  const c = read("docker-compose.preview.yml");
  assert.match(c, /name: postgenius-preview/);
  assert.match(c, /env_file: \.env\.preview/);
  assert.match(c, /SITE_PREVIEW: "1"/);
  assert.doesNotMatch(c, /\.\/data:/, "pas de volume de données partagé avec la production");
  assert.match(c, /services:\n  preview:/, "le service ne s'appelle pas « app » : sur le réseau de la production il y répondrait au nom utilisé par le Caddyfile");
  assert.doesNotMatch(c, /services:\n  app:/);
  assert.match(c, /aliases: \["app-preview"\]/);
  assert.doesNotMatch(read("Caddyfile"), /preview/, "le Caddyfile de production n'est pas modifié");
});

test("les pages de la refonte répondent 404 tant que leur page n'est pas ouverte", () => {
  for (const [dir, fn] of [["consultants-experts", "consultantsOuvert"], ["demonstrations", "demosOuvert"], ["entreprises", "entreprisesOuvert"]]) {
    assert.match(read(`app/${dir}/page.js`), new RegExp(`if \\(!${fn}\\(\\)\\) notFound\\(\\);`), dir);
  }
});

test("accueil : l'ancienne accueil reste servie sans interrupteur ; la nouvelle porte l'accroche et le cadre de marque", () => {
  const page = read("app/page.js");
  assert.match(page, /if \(accueilV3Ouvert\(\)\) return <HomeV3 \/>;\s*return accueilV2Ouvert\(\) \? <HomeV2 \/> : <LegacyHome \/>;/);
  const h = read("components/home/HomeV3.js") + read("lib/cms/accueil.js"); // la structure est dans la page, les textes par défaut dans lib/cms/accueil.js
  assert.match(h, /Votre matière vaut mieux que vos posts LinkedIn\./);
  assert.match(h, /Et si nous commencions par ce que vous savez \?/);
  for (const t of ["est le métier.", "est l'outil.", "est la matière première.", "est la valeur recherchée."]) assert.ok(h.includes(t), t);
  // Expert, Agence, Entreprise dans cet ordre ; Entreprise présenté comme offre (plus de programme pilote)
  const i = ["Expert", "Agence", "Entreprise"].map((n) => h.indexOf(`nom: "${n}"`));
  assert.ok(i[0] > 0 && i[0] < i[1] && i[1] < i[2]);
  assert.doesNotMatch(h, /Programme pilote|programme pilote/);
  assert.doesNotMatch(h, /\bSSO\b|gouvernance|viral|gain de temps|10 ?x|productivité/i);
});

test("accueil : l'exemple « 37 % » (fictif, annoncé comme tel) est dans la carte du haut de page et dans la section des contrôles, pas dans l'ancien schéma", () => {
  assert.doesNotMatch(read("components/site/CapitalIllustration.js"), /37/);
  const home = read("components/home/HomeV3.js");
  assert.match(home, /data-testid="accueil-exemple"/);
  const carte = home.slice(home.indexOf('data-testid="accueil-hero-carte"'), home.indexOf("</section>"));
  assert.match(carte, /Exemple fictif/);
  assert.match(carte, /37\{"\\u00A0"\}%/);
});

test("accueil : haut de page en verre (en-tête collant, hero à deux colonnes, capital éditorial juste dessous), sans nouvelle dépendance ni script", () => {
  const home = read("components/home/HomeV3.js");
  assert.equal((home.match(/<h1[ >]/g) ?? []).length, 1, "un seul h1");
  assert.match(home, /<Shell>/); // l'en-tête verre est celui du gabarit, donc de toutes les pages
  assert.doesNotMatch(home, /CapitalIllustration|use client|useEffect/);
  assert.match(home, /clamp\(40px,4\.6vw,64px\)/);
  for (const t of ["Démarrer gratuitement", "Voir une démonstration", "14 jours d\\u2019essai, sans carte bancaire"]) assert.ok(home.includes(t), t);
  assert.ok(home.indexOf('data-testid="accueil-hero"') < home.indexOf('data-testid="accueil-capital"'));
  assert.ok(home.indexOf('data-testid="accueil-capital"') < home.indexOf("{/* 2. Problématique */}"), "le capital éditorial remonte sous le hero");
  assert.match(home, /Tout part de votre capital éditorial\./);
  for (const t of ["Connaissances", "Identité éditoriale", "Intentions", "Ce que vous savez, documenté.", "Votre voix, vos mots, vos partis pris.", "À qui vous parlez, et pourquoi."]) assert.ok(home.includes(t), t);
  assert.match(home, /aria-hidden="true" className="absolute left-0 top-0 w-\[60%\] h-\[90%\] -rotate-\[5deg\]/);
  assert.match(home, /aria-hidden="true" className="absolute right-0 top-2 w-\[46%\] h-\[82%\] rotate-\[5deg\]/);
  const css = read("app/globals.css");
  assert.match(css, /\.glass \{[^}]*backdrop-filter: blur\(14px\) saturate\(105%\)/);
  assert.match(css, /prefers-reduced-transparency: reduce/);
  assert.match(css, /@supports not \(\(backdrop-filter: blur\(1px\)\)/);
  assert.match(css, /0 8px 24px -10px rgba\(46,31,50,\.22\)/);
  assert.doesNotMatch(read("package.json"), /liquid-glass/);
  // « glass » seulement sur l'en-tête de l'accueil et la carte du hero
  const usages = ["components/home/HomeV3.js", "components/SiteHeader.js", "components/v2/Shell.js", "components/site/PiedDePage.js"].map((f) => (read(f).match(/className="glass /g) ?? []).length);
  assert.deepEqual(usages, [1, 1, 0, 0]);
});

test("en-tête verre : cinq entrées sur toutes les pages du gabarit, Preuves, À propos et Contact restent dans le pied de page ; la navigation complète reste disponible", async () => {
  const { navEntete, navEnteteVerre, colonnesPied, OUVERT_V2 } = await import("../lib/siteNav.js");
  assert.deepEqual(navEnteteVerre(OUVERT_V2).map((e) => e[1]), ["Produit", "Pour qui", "Démonstrations", "Tarifs", "Blog"]);
  assert.ok(navEntete(OUVERT_V2).some((e) => e[1] === "Preuves"), "la navigation complète reste disponible (écran de connexion, repli)");
  const pied = colonnesPied(OUVERT_V2);
  const liens = [...pied.ressources, ...pied.societe].map((l) => l[1]);
  for (const l of ["Preuves", "À propos", "Contact"]) assert.ok(liens.includes(l), l);
  const shell = read("components/v2/Shell.js");
  assert.match(shell, /enteteVerre = true/);
  assert.match(shell, /nav=\{enteteVerre \? navEnteteVerre\(ouvertures\) : navEntete\(ouvertures\)\}/);
  // l'écran de connexion de l'application garde l'en-tête v2 (composant client, sans le gabarit)
  assert.doesNotMatch(read("app/app/page.js").match(/<SiteHeader[^>]*>/)?.[0] ?? "", /verre/);
  const header = read("components/SiteHeader.js");
  assert.match(header, /variant === "v2" && verre/);
  assert.match(header, /sticky top-0/);
  assert.match(header, /max-w-\[1160px\]/);
  assert.match(header, /href="\/app\?mode=login"[^>]*>Se connecter/);
});

test("assistant : le bouton flottant prend le framboise des boutons, plus le corail", () => {
  assert.doesNotMatch(read("components/ChatWidget.js").match(/fixed bottom-5 right-5[^"]*/)[0], /ff5a5f/);
  assert.match(read("components/ChatWidget.js"), /fixed bottom-5 right-5 z-50 w-14 h-14 rounded-full bg-\[#C2456F\]/);
});

test("S2 Expert : accroche, cinq axes, démonstration signalée fictive, offre lue dans lib/plans.js", () => {
  const e = read("app/consultants-experts/page.js");
  assert.match(e, /if \(!consultantsOuvert\(\)\) notFound\(\);/);
  assert.match(e, /Votre expertise mérite d'être entendue\./);
  assert.match(e, /Valoriser mon expertise/);
  for (const t of ["première matière éditoriale", "documents et vos expériences", "singularité mérite d'être préservée", "mobilisent progressivement", "maîtrise de vos contenus"]) assert.ok(e.includes(t), t);
  assert.match(e, /données entièrement fictives/);
  assert.match(e, /ce n&apos;est pas un résultat de test/);
  assert.match(e, /PLANS\.essentiel/);
  assert.doesNotMatch(e, /\b(19|49) ?€/, "aucun prix recopié");
});

test("S3 Agences : la page d'avant reste servie sans SITE_V2 ; la refonte porte les quatre dimensions et l'offre lue dans le code", () => {
  const p = read("app/agences/page.js");
  assert.match(p, /if \(!agencesOuvert\(\)\) notFound\(\);\s*if \(siteV2Actif\(\)\) return <AgencesV3 \/>;/);
  assert.match(p, /const metadataAvant = \{/);
  const a = read("components/site/AgencesV3.js");
  assert.match(a, /Faites de votre connaissance client le socle de chaque prise de parole\./);
  assert.match(a, /D'une mission à l'autre, ne repartez pas de zéro\./);
  assert.match(a, /Plusieurs clients\. Plusieurs identités\. Un environnement de travail\./);
  assert.match(a, /La fiabilité fait aussi partie de votre métier\./);
  assert.match(a, /Et si nous partions de votre manière de travailler \?/);
  const dims = ["Capitalisez", "Concevez", "Produisez", "Pilotez"].map((n) => a.indexOf(`nom: "${n}"`));
  assert.ok(dims[0] > 0 && dims.every((x, i) => i === 0 || x > dims[i - 1]));
  assert.match(a, /PLANS\.agence/);
  assert.match(a, /MAX_AGENCY_CLIENTS/);
  assert.doesNotMatch(a, /\b129 ?€/, "aucun prix recopié");
  assert.doesNotMatch(a, /rentabilit|gagnez|économis|viral/i, "aucune promesse de gain");
  // les problèmes d'abord : constat avant dimensions, dimensions avant organisation et offre
  assert.ok(a.indexOf("agences-probleme") < a.indexOf("agences-dimensions") && a.indexOf("agences-dimensions") < a.indexOf("agences-multiclient") && a.indexOf("agences-multiclient") < a.indexOf("agences-offre"));
});

test("S4 Produit et Méthode : pages d'avant servies sans SITE_V2 ; la refonte suit les cinq pôles dans l'ordre", () => {
  const p = read("app/produit/page.js");
  assert.match(p, /if \(!produitOuvert\(\)\) notFound\(\);\s*if \(siteV2Actif\(\)\) return <ProduitV3 \/>;/);
  assert.match(p, /const metadataAvant = \{/);
  const m = read("app/produit/methode/page.js");
  assert.match(m, /if \(!produitOuvert\(\)\) notFound\(\);\s*if \(siteV2Actif\(\)\) return <MethodeV3 \/>;/);
  const a = read("components/site/ProduitV3.js");
  const ids = ["Connaissance", "Orientation éditoriale", "Conception", "Production et contrôle", "Pilotage"].map((n) => a.indexOf(`nom: "${n}"`));
  assert.ok(ids[0] > 0 && ids.every((x, i) => i === 0 || x > ids[i - 1]), "cinq pôles, dans l'ordre");
  assert.match(a, /Ce que Vercéa ne fait pas \(ou pas encore\)/);
  assert.match(a, /Il note la mise en forme, pas la pertinence/);
  assert.doesNotMatch(a, /gagnez|viral|\bdeux fois\b|\bx ?\d\b/i);
  const v = read("components/site/MethodeV3.js");
  const k = ["Pôle 1", "Pôle 2", "Pôle 3", "Pôle 4 · Production", "Pôle 5 · Contrôle", "Pôle 6 · Quand il y a un doute", "Pôle 7 · Pilotage"].map((n) => v.indexOf(n));
  assert.ok(k.every((x, i) => x > 0 && (i === 0 || x > k[i - 1])), "méthode par pôle, dans l'ordre");
  assert.match(v, /lib\/produitMethode/);
  assert.match(v, /Ce que l'outil ne fait pas/);
});

test("S5 Preuves, Vérification, Scoring : pages d'avant servies sans SITE_V2 ; quatre niveaux distincts, E4 intégral, scoring ≠ pertinence", () => {
  const p = read("app/preuves/page.js");
  assert.match(p, /if \(!preuvesOuvertes\(\)\) notFound\(\);\s*if \(siteV2Actif\(\)\) return <PreuvesV3 \/>;/);
  const v = read("components/site/PreuvesV3.js");
  const niv = ["Résultats expérimentaux disponibles", "Mécanismes de contrôle existants", "Corrections publiées", "Expériences à venir"];
  const pos = niv.map((n) => v.indexOf(`<h2 className="font-display text-[28px] sm:text-[32px] tracking-[-0.01em] mb-3`) >= 0 && v.indexOf(`liaisons("${n}")`));
  assert.ok(pos.every((x, i) => x > 0 && (i === 0 || x > pos[i - 1])), "quatre niveaux dans l'ordre");
  // aucune preuve retirée : tout l'existant est conservé
  for (const m of ["E4.empreinte", "E4.gists.gel", "annexe-textes.md", "Figé avant", "Publié en entier", "Limites écrites", "Le défavorable aussi", "Ce qu'on publie ici", "Ce qu'on n'y met pas", "Une empreinte prouve qu'un texte n'a pas changé", "/preuves/test-e4"]) assert.ok(v.includes(m), `conservé : ${m}`);
  assert.match(v, /Rien ici n&apos;est un résultat/);
  assert.match(v, /C\.ETAT_TEST/);
  // le test E4 lui-même n'est pas touché
  { const e4 = read("app/preuves/test-e4/page.js"); assert.doesNotMatch(e4, /<BandeauNiveau/); // contenu historique intact : seuls l'alignement de l'en-tête et la note datée (V2.1) suivent le nouveau site
    assert.equal((e4.match(/siteV2Actif\(\) &&/g) || []).length, 2); assert.match(e4, /siteV2Actif\(\) && <NoteE4 \/>/); }
  const b = read("components/site/BandeauNiveau.js");
  assert.match(b, /Il ne mesure pas la pertinence stratégique d'une prise de parole et ne prédit pas sa performance/);
  assert.match(read("app/scoring/page.js"), /siteV2Actif\(\) && <BandeauNiveau type="forme"/);
  assert.match(read("app/produit/verification/page.js"), /siteV2Actif\(\) && <BandeauNiveau type="fond"/);
});

test("S6 Démonstrations : deux scénarios (Expert puis Agence), données fictives signalées, aucune génération", () => {
  const p = read("app/demonstrations/page.js");
  assert.match(p, /if \(!demosOuvert\(\)\) notFound\(\);\s*return <DemonstrationsV3 \/>;/);
  const d = read("components/site/DemonstrationsV3.js");
  assert.ok(d.indexOf('id: "expert"') > 0 && d.indexOf('id: "agence"') > d.indexOf('id: "expert"'));
  assert.match(d, /Des scénarios préparés, avec des données fictives/);
  assert.match(d, /aucune génération n&apos;a lieu sur cette page/);
  assert.match(d, /Exemple fictif · scénario préparé/);
  assert.doesNotMatch(d, /fetch\(|generate|openai|anthropic/i, "aucun appel IA public");
  assert.doesNotMatch(d, /\b\d+ ?€|gagnez|économis|viral|x ?\d\b/i);
});

test("S7 Entreprises : pilote et offre Entreprise, tarif tiré des sources, sans promesse SSO/gouvernance", () => {
  const p = read("app/entreprises/page.js");
  assert.match(p, /if \(!entreprisesOuvert\(\)\) notFound\(\);\s*return <EntreprisesV3 \/>;/);
  const e = read("components/site/EntreprisesV3.js");
  const ids = ["entreprises-probleme", "entreprises-capacites", "entreprises-offre", "entreprises-cadre"].map((i) => e.indexOf(i));
  assert.ok(ids.every((x, i) => x > 0 && (i === 0 || x > ids[i - 1])), "ordre : problématique, capacités, offre, démarrage ; plus de blocs objectifs, conditions, sécurité");
  assert.doesNotMatch(e, /Participer au programme pilote/);
  assert.equal((e.match(/>Commencer<\/Link>/g) ?? []).length, 1, "un seul bouton Commencer, en bas de page");
  assert.match(e, /href="\/app\?plan=entreprise"/);
  for (const id of ["entreprises-objectifs", "entreprises-conditions", "entreprises-securite"]) assert.ok(!e.includes(id), `${id} retiré`);
  assert.doesNotMatch(e, /Ce que nous pouvons affirmer|Ce que nous ne proposons pas/);
  assert.doesNotMatch(e, /gouvernance|conformité|certifié|\b\d+ ?€|gagnez|économis/i, "aucune promesse de gouvernance ni de certification, aucun prix écrit en dur");
  assert.match(e, /PLANS\.entreprise\.price/);
  assert.match(e, /SEAT_PRICES\.author/);
  assert.match(e, /data-testid="entreprises-offre"/);
  assert.match(e, /précisées lors de l'échange/);
});

test("S8 Tarifs, À propos, Contact : ajouts seulement avec le nouveau site ; prix et comparatif inchangés", () => {
  const t = read("app/tarifs/page.js");
  assert.match(t, /siteV2Actif\(\) && \(\s*<section[^>]*data-testid="tarifs-univers"/);
  assert.match(t, /Les univers ne sont pas des abonnements/);
  assert.match(t, /<PricingCards/); assert.match(t, /COMPARE\.filter/); // offres et comparatif conservés
  assert.doesNotMatch(t.slice(t.indexOf("tarifs-univers"), t.indexOf("PricingCards")), /\b\d+ ?€/, "aucun prix recopié dans la section ajoutée");
  const a = read("app/a-propos/page.js");
  assert.match(a, /Bien communiquer commence par bien comprendre\./);
  for (const m of ["La communication est le métier.", "L'intelligence est l'outil.", "La connaissance est la matière première.", "La pertinence est la valeur recherchée."]) assert.ok(a.includes(m), m);
  assert.match(a, /siteV2Actif\(\) && \(\s*<section[^>]*data-testid="apropos-principes"/);
  const c = read("app/contact/page.js");
  assert.match(c, /siteV2Actif\(\) && \(\s*<p[^>]*data-testid="contact-pilote"/);
  assert.doesNotMatch(c, /force-dynamic/, "dynamique via Shell/connection(), comme avant");
  // les pages institutionnelles suivent l'interrupteur de la refonte, tout en gardant le garde-fou des champs à compléter
  const i = read("lib/siteInstitutionnel.js");
  assert.match(i, /ouvert\(env, "SITE_APROPOS"\) && manquants\.length === 0/);
});

// Deuxième passe éditoriale V2 : textes validés présents, promesses non défendables absentes.
test("V2 : démonstrations, preuves, tarifs, contact, à propos portent les textes de la deuxième passe", async () => {
  const { readFileSync } = await import("node:fs");
  const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
  const demo = lire("components/site/DemonstrationsV3.js");
  assert.match(demo, /BROUILLON_EXPERT/); assert.match(demo, /Source fictive/); assert.match(demo, /demo-identites/);
  assert.doesNotMatch(demo + lire("components/site/demoExpert.js"), /arbitrer sur des impressions/);
  assert.doesNotMatch(lire("app/consultants-experts/page.js"), /arbitrer sur des impressions/);
  const pr = lire("components/site/PreuvesV3.js");
  assert.match(pr, /La confiance se construit/); assert.match(pr, /articleCorrectionPublie/); assert.match(lire("lib/articleCorrection.js"), /correction-ce-que-fait-reellement-le-controle-des-chiffres-de-vercea/); assert.match(lire("lib/articleCorrection.js"), /published: true/);
  assert.match(pr, /analyse de sensibilité/); assert.match(pr, /moteur historique/);
  const ta = lire("app/tarifs/page.js");
  assert.match(ta, /Donnez une expression régulière à votre expertise\./); assert.match(ta, /masquerBadge=\{siteV2Actif\(\)\}/);
  assert.match(lire("components/PricingCards.js"), /masquerBadge = false/); // défaut inchangé
  const ct = lire("app/contact/page.js");
  assert.match(ct, /Parlons de votre/); assert.match(ct, /Offre Entreprise/); assert.doesNotMatch(ct, /[Pp]rogramme pilote/); assert.doesNotMatch(ct.split("const POINTS_V2")[1].split("const POINTS =")[0], /24 h/);
  assert.doesNotMatch(ct, /force-dynamic/);
  assert.match(lire("components/site/EntreprisesV3.js"), /Expérimentons de nouvelles façons de valoriser/);
  assert.match(lire("app/a-propos/page.js"), /Nous sommes convaincus que la valeur d'une prise de parole/);
});

// V2.1 : aucune promesse absolue sur le contrôle des chiffres ni sur la validation avant publication dans les textes de la refonte.
test("V2.1 : pas de détection exhaustive ni de validation absolue promises", async () => {
  const { readFileSync, readdirSync } = await import("node:fs");
  const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
  const fichiers = ["components/home/HomeV3.js", "lib/cms/accueil.js", ...readdirSync(new URL("../components/site/", import.meta.url)).filter((f) => f.endsWith(".js")).map((f) => `components/site/${f}`), "app/consultants-experts/page.js"];
  for (const f of fichiers) {
    const t = lire(f);
    assert.doesNotMatch(t, /[Tt]out chiffre absent/, f);
    assert.doesNotMatch(t, /chiffres? absents?[^.]{0,60}(sont|est|serait) (systématiquement )?(signalés?|détectés?)/, f);
    assert.doesNotMatch(t, /jusqu(?:'|&apos;)à votre relecture/, f);
    assert.doesNotMatch(t, /Rien n(?:'|&apos;)est publié sans/, f);
    assert.doesNotMatch(t, /vous relisez avant toute publication/, f);
  }
  assert.match(lire("lib/cms/accueil.js"), /compare les chiffres de vos contenus aux informations fournies et signale les écarts détectés/);
});

test("pages « pour qui » : haut de page en deux colonnes avec carte de verre (exemple fictif annoncé), un seul h1, textes et boutons conservés", () => {
  const hero = read("components/site/HeroPourQui.js");
  assert.equal((hero.match(/<h1[ >]/g) ?? []).length, 1);
  assert.match(hero, /className="glass relative rounded-\[24px\]/);
  assert.match(hero, /Exemple fictif/);
  assert.match(hero, /aria-hidden="true"/);
  for (const [f, testid] of [["app/consultants-experts/page.js", "expert-hero"], ["components/site/AgencesV3.js", "agences-hero"], ["components/site/EntreprisesV3.js", "entreprises-hero"]]) {
    const src = read(f);
    assert.match(src, /<HeroPourQui\s+testid="/, f);
    assert.ok(src.includes(`testid="${testid}"`), f);
    assert.doesNotMatch(src, /<h1[ >]/, `${f} : le h1 vient du composant commun`);
    assert.doesNotMatch(src, /entete-centre" data-testid="[a-z]+-hero"/, f);
  }
  assert.match(read("app/consultants-experts/page.js"), /Valoriser mon expertise/);
  assert.match(read("components/site/AgencesV3.js"), /Demander une démonstration personnalisée/);
  assert.doesNotMatch(read("components/site/EntreprisesV3.js").match(/<HeroPourQui[\s\S]*?\/>\n/)[0], /<Link/, "pas de bouton dans le haut de la page Entreprise (« Commencer » reste en bas)");
});

test("pages Produit et Démonstrations : même haut de page que les pages « pour qui » ; Tarifs et les pages de lecture gardent le leur", () => {
  for (const [f, testid] of [["components/site/ProduitV3.js", "produit-hero"], ["components/site/DemonstrationsV3.js", "demos-hero"]]) {
    const src = read(f);
    assert.match(src, new RegExp(`<HeroPourQui\\s+testid="${testid}"`), f);
    assert.doesNotMatch(src, /<h1[ >]/, `${f} : le h1 vient du composant commun`);
  }
  assert.match(read("components/site/DemonstrationsV3.js"), /data-testid="demos-avertissement"/, "l'avertissement « données fictives » reste");
  assert.match(read("app/tarifs/page.js"), /data-testid="tarifs-entete"/);
});
