import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { appV2Mode, appV2Active } from "../lib/appV2.js";

test("interrupteur : valeurs de APP_V2", () => {
  assert.equal(appV2Mode({ APP_V2: "1" }), "on");
  assert.equal(appV2Mode({ APP_V2: "admin" }), "admin");
  assert.equal(appV2Mode({}), "off");
  assert.equal(appV2Mode({ APP_V2: "oui" }), "off");
});

test("interrupteur : qui voit la nouvelle application", () => {
  // ouvert à tous
  assert.equal(appV2Active({ mode: "on", isAdmin: false, pref: null }), true);
  // aperçu administrateur
  assert.equal(appV2Active({ mode: "admin", isAdmin: true, pref: null }), true);
  assert.equal(appV2Active({ mode: "admin", isAdmin: false, pref: "1" }), false);
  // fermé : seul un administrateur peut l'essayer, et revenir en arrière
  assert.equal(appV2Active({ mode: "off", isAdmin: false, pref: "1" }), false);
  assert.equal(appV2Active({ mode: "off", isAdmin: true, pref: null }), false);
  assert.equal(appV2Active({ mode: "off", isAdmin: true, pref: "1" }), true);
  assert.equal(appV2Active({ mode: "admin", isAdmin: true, pref: "0" }), false);
});

const page = readFileSync(new URL("../app/app/page.js", import.meta.url), "utf8");
const shell = readFileSync(new URL("../components/app/ShellV2.js", import.meta.url), "utf8");
const status = readFileSync(new URL("../app/api/status/route.js", import.meta.url), "utf8");

test("le statut public annonce l'interrupteur", () => {
  assert.match(status, /appV2Mode\(\)/);
});

test("menu à cinq entrées : Aujourd'hui, Écrire, Mes posts, Mes résultats, Mon copilote (+ Mes clients en Agence)", () => {
  for (const l of ["Aujourd'hui", "Écrire", "Mes posts", "Mes résultats", "Mon copilote", "Mes clients"]) assert.ok(page.includes(`label: "${l}"`), l);
});

test("Mon espace est dans le menu de la photo, avec toutes ses entrées et la sortie de session", () => {
  for (const id of ["profile", "themes", "datalake", "connections", "brand-kit", "billing"]) assert.ok(shell.includes(`"${id}"`), id);
  assert.match(shell, /data-testid="avatar-menu"/);
  assert.match(shell, /Se déconnecter/);
});

test("aucune vue n'est retirée : chaque ancienne entrée reste atteignable dans le nouveau menu", () => {
  const reachable = [...page.matchAll(/match: \[([^\]]*)\]/g)].flatMap((m) => m[1].match(/"[^"]+"/g) ?? []).map((s) => s.slice(1, -1));
  const tabs = [...shell.matchAll(/\["([a-z-]+)", "/g)].map((m) => m[1]);
  const all = new Set([...reachable, ...tabs, "dashboard", "copilot", "clients"]);
  for (const v of ["dashboard", "create", "campaigns", "datalake", "share", "events", "history", "engage", "leads", "stats", "copilot", "profile", "themes", "connections", "brand-kit", "billing", "clients"]) assert.ok(all.has(v), `vue ${v} introuvable dans le nouveau menu`);
});

test("l'ancien menu reste le défaut et le menu administrateur / agence / client n'est pas touché", () => {
  assert.match(page, /const v2Shell = appV2Active\(/);
  assert.match(page, /!user\.isSuperAdmin && !agencyHome && !clientMode/);
  assert.ok(page.includes('label: "Tableau de bord"'), "ancien menu conservé");
});

test("les identifiants de test du menu sont conservés", () => {
  assert.ok(page.includes('data-testid="app-logo"'));
});

test("tranche 2 : Aujourd'hui en liste de choses à faire, onglets discrets, ancien tableau de bord intact hors interrupteur", () => {
  assert.match(page, /v2 && todoItems\.length > 0/);
  assert.ok(page.includes('data-testid="dash-todo"'));
  assert.ok(page.includes('{v2 && weekBlock}'));
  // l'ancien bandeau et les grands onglets existent toujours pour l'ancienne application
  assert.ok(page.includes('data-testid="dash-hero"'));
  assert.ok(page.includes('aria-label="Sections du tableau de bord"'));
  // aucune fonction retirée : planning et résultats restent des onglets
  for (const t of ['"today"', '"planning"', '"results"']) assert.ok(page.includes(t));
});

test("tranche 2 : logo Vercéa et photo LinkedIn dans la nouvelle application", () => {
  assert.match(page, /v2Shell \? <BrandV2 \/>/);
  assert.match(page, /photoUrl=\{linkedin\?\.picture/);
  assert.match(shell, /export function BrandV2/);
  assert.match(shell, /data-testid="avatar-photo"/);
  assert.match(shell, /onError=\{\(\) => setBroken\(true\)\}/); // photo cassée : on retombe sur l'initiale
});

test("pictos du menu : ceux des maquettes, un par entrée", () => {
  for (const k of ["sun", "pen", "doc", "bar", "spark"]) assert.ok(page.includes(`pico: "${k}"`), k);
  assert.match(shell, /export function NavIconV2/);
  assert.ok(shell.includes('M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z'), "étoile du copilote");
});

test("création d'un post : les quatre étapes sont indiquées (idée, relecture, moment, terminé)", () => {
  assert.match(shell, /\["Idée", "Relecture", "Moment", "Terminé"\]/);
  assert.match(page, /<CreateStepsV2 step=\{scheduleDraft && scheduleFromCreate \? 3 : 2\}/);
  assert.match(page, /<CreateStepsV2 step=\{nextStep && !result && !seriesResult && !loading \? 4 : 1\}/);
});

test("création : les choix du copilote sont résumés et dépliables, sans retirer aucun bloc", () => {
  assert.match(shell, /export function CreateChoicesV2/);
  assert.ok(shell.includes("Le copilote a choisi pour vous"));
  // les blocs d'origine restent dans la page, seulement masqués tant qu'on ne clique pas sur « Changer »
  for (const id of ["mood-block", "context-picker", "moment-picker", "publish-as", "pillar-block"]) {
    assert.ok(page.includes(`data-testid="${id}"`), id);
  }
  assert.match(page, /v2Shell && isTopic && genMode === "single" && !v2Open\.mood \? "hidden"/);
  assert.match(page, /!v2Open\.where \? "hidden"/);
  // l'ancienne phrase d'introduction reste pour l'ancienne application
  assert.match(page, /isTopic && !v2Shell && \(/);
});

test("téléphone : barre du bas à cinq icônes, mêmes entrées que le menu, bouton d'aide remonté", () => {
  assert.match(shell, /export function BottomBarV2/);
  assert.match(page, /<BottomBarV2 items=\{NAV_V2\.filter\(\(i\) => !i\.mobileOnly\)\}/);
  assert.ok(page.includes('pb-[calc(8rem+env(safe-area-inset-bottom,0px))] md:pb-0'), "le contenu ne passe pas sous la barre");
  assert.ok(page.includes('bottom-24 md:bottom-5'), "le bouton « ? » ne passe pas sous la barre");
});

test("titres de la nouvelle application : Mes sources, Réponses à traiter, Mes résultats, Mon copilote", () => {
  for (const t of ['"Mes sources"', '"Réponses à traiter"', '"Mes résultats"', '"Mon copilote"']) assert.ok(page.includes(t), t);
  assert.ok(page.includes('"Datalake éditorial"'), "ancien titre conservé");
});

test("couleurs : l'aperçu LinkedIn garde les couleurs de LinkedIn, le reste suit la charte", () => {
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.ok(css.includes('.app-v2 [class*="text-[#0a66c2]"]:not([data-testid="li-preview"] *)'));
  assert.ok(css.includes('.app-v2 [class*="text-[#1b2a4a]"]'));
  assert.ok(css.includes("accent-color: #c2456f"));
});

test("Mes posts : liste à onglets d'état, calendrier et tableau (glisser-déposer conservé)", () => {
  assert.match(shell, /export function PostsToolbarV2/);
  for (const k of ["list", "calendar", "board"]) assert.ok(shell.includes(`["${k}", "`), k);
  assert.match(page, /const v2List = v2Shell && postsMode === "list"/);
  assert.match(page, /\.filter\(\(col\) => !v2List \|\| col\.id === effCol\)/);
  assert.match(shell, /export function PostRowV2/);
  // le tableau et son glisser-déposer existent toujours, ainsi que le calendrier de l'ancienne application
  assert.ok(page.includes("handleKanbanDrop(col.id"));
  assert.match(page, /\(!v2Shell \|\| postsMode === "calendar"\)/);
});

test("Mes résultats : quatre chiffres en haut dans la nouvelle application, l'écran Statistiques reste dessous", () => {
  assert.ok(page.includes('data-testid="results-kpis"'));
  for (const l of ["Posts publiés", "Impressions", "Réactions", "Contrôle de forme"]) assert.ok(page.includes(`["${l}"`), l);
  assert.ok(page.includes('<h2 className="font-semibold text-lg">Statistiques</h2>'));
});

test("Mon profil : barre de complétude et ce qui manque, au-dessus du profil existant", () => {
  assert.match(shell, /export function ProfileCompletenessV2/);
  assert.ok(page.includes("{v2Shell && <ProfileCompletenessV2 profile={profile} />}"));
  assert.ok(page.includes("<ProfilePage"));
});

test("Mes posts en liste : même largeur que l'en-tête, une ligne par post (la carte complète se déplie) sans défilement interne ni titre de colonne", () => {
  assert.ok(page.includes('<main className={`p-6 ${v2Shell ? "max-w-5xl mx-auto" : ""}`}>'));
  assert.ok(page.includes('v2List ? "app-card px-6 py-2 flex flex-col" : "space-y-3 max-h-[68vh] overflow-y-auto pr-1"'));
  assert.ok(page.includes('${v2List ? "hidden" : ""}'));
});

test("Aujourd'hui : calé sur la maquette (salutation, choses à faire, semaine, idées et campagne en deux colonnes)", () => {
  assert.ok(page.includes('data-testid="dash-greeting"'));
  assert.ok(page.includes('"Rien d\'urgent aujourd\'hui."'));
  assert.ok(page.includes('lg:grid-cols-[1.35fr_1fr]'));
  assert.ok(page.includes('data-testid="reco-compact"'));
  assert.ok(page.includes('"Voir le calendrier"'));
  // l'ancien tableau de bord garde ses blocs : seconde vie, compteurs, grands onglets
  for (const id of ["dash-repurpose", "dash-kpi", 'aria-label="Sections du tableau de bord"']) assert.ok(page.includes(id), id);
  // ... et rien n'est perdu : seconde vie dans Écrire, planning derrière « Voir le calendrier »
  assert.ok(shell.includes('data-testid="write-repurpose"'));
  assert.ok(page.includes('data-testid="dash-back-today"'));
});

test("Écrire : titre et cinq cartes de la maquette, puis « Reprendre » (brouillons)", () => {
  assert.ok(shell.includes("Par où voulez-vous"));
  for (const cta of ["Écrire un post →", "Planifier une campagne →", "Choisir un contenu →", "Préparer un événement →", "Programmer un post →"]) assert.ok(shell.includes(cta), cta);
  assert.ok(shell.includes('data-testid="write-resume"'));
  assert.match(page, /view === "dashboard" \|\| view === "write" \|\| view === "create"[^\n]*\? "hidden" : ""/);
  assert.ok(page.includes('setListCol("brouillon")'));
});

test("Créer un post : calé sur la maquette (titre, idée, temps forts, générer, angles) sans retirer de mode", () => {
  assert.ok(shell.includes("· Un post"));
  assert.ok(shell.includes("De quoi voulez-vous"));
  assert.ok(page.includes('"Votre idée, en quelques mots"'));
  assert.ok(page.includes("ou partez d'un temps fort :"));
  // « Plus d'options » est remplacé par le choix d'angles quand une source est lue
  assert.ok(!page.includes("Plus d'options : public, forme, longueur, langue"));
  assert.ok(page.includes('data-testid="angle-picker"'));
  // les modes article / document / série restent atteignables (repliés)
  assert.ok(page.includes('data-testid="create-modes-toggle"'));
  assert.ok(page.includes('data-testid="create-modes"'));
  assert.ok(page.includes('data-testid="mode-series"'));
  // l'ancien libellé et le bouton pleine largeur restent pour l'ancienne application
  assert.ok(page.includes("Réglages avancés : public, forme, longueur →"));
});

test("Écrire n'a plus d'onglets : le repère « Écrire » du titre ramène à l'accueil d'Écrire", () => {
  assert.ok(shell.includes('section === "write") return null'));
  assert.ok(shell.includes('data-testid="create-back-write"'));
  assert.ok(page.includes('onBack={() => setView("write")}'));
});

test("Mes posts (maquette A5) : titre, onglets d'état avec « Réponses à traiter », une ligne par post qui déplie la carte complète", () => {
  assert.ok(shell.includes("Tout ce que vous avez"));
  assert.ok(shell.includes('data-testid="posts-tab-engage"'));
  assert.ok(shell.includes('data-testid="post-row"'));
  for (const a of ["Relire et valider", "Modifier", "Ouvrir", "Reprendre"]) assert.ok(shell.includes(`"${a}"`), a);
  // la carte complète (actions, glisser-déposer) reste dans la page, repliée en liste
  assert.ok(page.includes('openPostId === p.id ? "mb-4" : "hidden"'));
  assert.ok(page.includes("<Fragment key={p.id}>"));
  assert.ok(page.includes('view === "history" && postsForTarget.length > 0'));
});

test("Mes résultats (maquette A6) : titre, onglets Posts / Leads, période, quatre chiffres, posts les plus lus, observation prudente", () => {
  assert.ok(page.includes('"Mes résultats" title={<>Ce que vos posts'));
  assert.ok(shell.includes('["stats", "Posts"]'));
  for (const id of ["results-period", "results-kpis", "results-insights"]) assert.ok(page.includes(`data-testid="${id}"`), id);
  assert.ok(page.includes("Vos posts les plus lus"));
  assert.ok(page.includes("C'est une observation, pas une règle"));
  // l'écran Statistiques d'origine reste dessous
  assert.ok(page.includes('<h2 className="font-semibold text-lg">Statistiques</h2>'));
  assert.ok(page.includes("Suivi des campagnes"));
});

test("Leads (maquette B8) : trois chiffres, une ligne par lead qui déplie la fiche complète, notice de conservation conservée", () => {
  const leads = readFileSync(new URL("../components/LeadsView.js", import.meta.url), "utf8");
  assert.ok(leads.includes('data-testid="leads-kpis"'));
  assert.ok(leads.includes('data-testid="lead-row"'));
  assert.ok(leads.includes("Un lead est un signal, pas une promesse de vente"));
  // l'avis de conservation des données LinkedIn (24 h / 48 h) reste affiché, et les fiches complètes restent dans la page
  assert.ok(leads.includes('data-testid="leads-retention-notice"'));
  assert.ok(leads.includes("<LeadCard key={l.id}"));
  assert.ok(page.includes("<LeadsView key={activeContextId") && page.includes("v2={v2Shell}"));
});

test("Campagnes, À partir d'un contenu, Événements, Seconde vie : repère « Écrire · … » + titre, comme les autres écrans", () => {
  for (const v of ["share", "events", "repurpose"]) assert.ok(page.includes(`${v}: ["`), v);
  assert.ok(page.includes("Vos <em"));
  assert.ok(shell.includes('data-testid="page-head-back"'));
  assert.ok(page.includes('view === "campaigns" || view === "share" || view === "events" || view === "repurpose"'));
  // Campagnes : le titre dépend de l\'étape (liste ou assistant)
  assert.ok(page.includes("Planifier <em"));
  assert.ok(page.includes('data-testid="campaigns-head"'));
});

test("Réponses à traiter : même repère et mêmes onglets d'état que Mes posts, « Réponses à traiter » actif", () => {
  assert.ok(shell.includes("export function PostStatusTabsV2"));
  assert.ok(page.includes('kicker="Mes posts" title={<>Réagir et'));
  assert.ok(page.includes('|| view === "engage"}'));
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.ok(css.includes('input[type="radio"]'));
});

test("Mon copilote (maquette B9) : titre, onglets en pastilles, « Ce que le copilote sait de vous », propositions et réglages conservés", () => {
  assert.ok(page.includes('kicker="Mon copilote" title={<>Une idée,'));
  assert.ok(page.includes('data-testid="copilot-knows"'));
  assert.ok(page.includes("Ce que le copilote sait de vous"));
  assert.ok(page.includes("<CopilotWorkspace"));
  assert.ok(page.includes("<CopilotSettings"));
  assert.ok(page.includes("Réglages et suivi"));
  assert.ok(page.includes("view === \"copilot\" ||"));
});

test("assistant de campagne : onglets de départ (thème, article, document, veille) en pastilles comme le reste", () => {
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.ok(css.includes('[role="tablist"][class*="bg-gray-100"]'));
  assert.ok(page.includes('["theme", "Un thème", PenLine]'));
});

test("Écrire : un bouton « Retour à Écrire » en haut de chaque écran de la section (création, campagnes, contenu, événements, seconde vie)", () => {
  assert.ok(shell.includes("export function BackLinkV2"));
  assert.ok(shell.includes('data-testid="back-to-write"'));
  assert.ok(shell.includes("Retour à Écrire"));
  assert.ok(page.includes("<BackLinkV2 onClick={onBackWrite} />"));
  assert.ok(page.includes('onBack={() => setView("write")}'));
});

test("barre du bas : cachée dès la largeur tablette (la règle d'affichage ne doit pas écraser md:hidden)", () => {
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  const rule = css.match(/\.app-v2 \.app-bottombar \{[^}]*\}/)[0];
  assert.ok(rule.includes("display: none"), "masquée par défaut");
  assert.ok(css.includes("@media (max-width: 767px) { .app-v2 .app-bottombar { display: flex; } }"));
});

test("Relecture (maquette B1) : actions « Retour », « Enregistrer en brouillon », « Choisir le moment → » ; la publication immédiate reste, en secondaire", () => {
  assert.ok(page.includes('{v2Shell ? "Retour" : "Paramètres"}'));
  assert.ok(page.includes('v2Shell ? "Enregistrer en brouillon" : "Brouillon"'));
  assert.ok(page.includes('{v2Shell ? "Choisir le moment →" : "Programmer"}'));
  assert.ok(page.includes('{v2Shell ? "Publier maintenant" : "Publier"}'));
  // mêmes fonctions que l'ancienne barre
  for (const f of ["onClick={scheduleNow}", "onClick={publishNow}", "onClick={saveDraftFlow}", "onClick={saveBothFlow}"]) assert.ok(page.includes(f), f);
});

test("Étape Moment (B2), À partir d'un contenu (B3), assistant de campagne (B4) : habillage des maquettes, fonctions conservées", () => {
  // Moment : page entière avec créneaux, où publier et récapitulatif ; même enregistrement qu'avant
  assert.ok(page.includes('data-testid="schedule-page"'));
  assert.ok(page.includes("Programmer le post"));
  assert.ok(page.includes("Programmer la publication"), "ancienne fenêtre conservée pour l'ancienne application");
  assert.ok(page.includes("body: JSON.stringify({ status: effStatus, scheduledAt: date.toISOString(), target: tgt })"));
  assert.ok(shell.includes('backLabel = "Retour à Écrire"'));
  // Partager : onglets + deux colonnes, mêmes boutons
  const share = readFileSync(new URL("../components/ShareView.js", import.meta.url), "utf8");
  assert.ok(share.includes('data-testid="share-tabs"'));
  for (const id of ["share-write", "share-keep", "share-engage"]) assert.ok(share.includes(`data-testid="${id}"`), id);
  // Assistant : étapes en pastilles, mêmes quatre étapes
  assert.ok(page.includes('data-testid="campaign-steps"'));
  assert.ok(page.includes('const STEPS = ["Thème", "Cadrage", "Exemple", "Lancement"]'));
});

test("Moment : blocs Validation (interrupteur) et Image dans « Où publier », le statut suit l'interrupteur", () => {
  for (const id of ["schedule-validation", "schedule-validate", "schedule-image", "schedule-add-image"]) assert.ok(page.includes(`data-testid="${id}"`), id);
  assert.ok(page.includes("Me demander de valider avant l&apos;envoi"));
  assert.ok(page.includes('const effStatus = v2 ? (validate ? "à valider" : "programmé") : statusAfter;'));
  assert.ok(page.includes("body: JSON.stringify({ status: effStatus,"));
});

test("À partir d'un contenu : document et dictée se traitent sur la même page (pas de redirection vers Créer un post)", () => {
  const share = readFileSync(new URL("../components/ShareView.js", import.meta.url), "utf8");
  assert.ok(share.includes('data-testid="share-file"'));
  assert.ok(share.includes('data-testid="share-voice"'));
  assert.ok(share.includes("setMode(id)"));
  assert.ok(share.includes('fetch("/api/generate/source", { method: "POST", body })'));
  assert.ok(!share.includes("onPickMode?.(id)"), "plus de renvoi vers une autre page");
  // mêmes actions ensuite : écrire un post, ajouter à la base
  assert.ok(share.includes('data-testid="share-write"') && share.includes('data-testid="share-keep"'));
});

test("Relecture (maquette B1) : « Votre post », contrôle de forme en tête de colonne, « Réécrire », ordre des modules", () => {
  assert.ok(page.includes('v2Shell ? "Votre post" : "Aperçu"'));
  assert.ok(page.includes('data-testid="result-tags"'));
  assert.ok(page.includes('data-testid="result-score"'));
  assert.ok(page.includes('{v2 ? "Réécrire" : "Améliorer ce post"}'));
  assert.ok(page.includes("Ce score décrit la forme du texte. Il ne prédit pas les résultats."));
  // aucun module retiré : compagnon, réécriture, forme détaillée, pourquoi ce post, remarque restent
  for (const m of ["<ReviewCard", "<RefineChat", "<PostWhy", "Une remarque pour vos prochains posts", "Voir et améliorer la forme du post"]) assert.ok(page.includes(m), m);
});

test("Étapes de création cliquables : on peut revenir à l'étape précédente, sans doublon de brouillon", () => {
  assert.ok(shell.includes('data-testid={`create-step-${n}`}'));
  assert.ok(shell.includes("onStep && n < step"));
  // Moment → relecture : le post reste à l'écran et le brouillon créé à l'instant est retiré
  assert.ok(page.includes("if (!v2Shell) clearResultArea();"));
  assert.ok(page.includes('fetch(`/api/drafts/${closing.id}`, { method: "DELETE" })'));
  assert.ok(page.includes("if (v2Shell) clearResultArea();"));
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.ok(css.includes("margin: 1.5rem 0 0"), "espace entre le titre et les étapes");
});

test("Réponses à traiter : liste des posts récents avec commentaires non traités, ouverture de l'outil de réponse existant", () => {
  assert.ok(page.includes("function CommentsToHandleV2"));
  for (const id of ["comments-todo", "comment-todo-row", "comment-todo-reply", "comment-todo-done"]) assert.ok(page.includes(`data-testid="${id}"`), id);
  assert.ok(page.includes('fetch("/api/linkedin/stats-personal")'));
  assert.ok(page.includes("onReply={(d) => setCommentsDraft(d)}"));
  // honnêteté sur la limite LinkedIn : pas de texte de commentaire affiché
  assert.ok(page.includes("LinkedIn ne donne pas le texte des commentaires d&apos;un profil personnel"));
  assert.ok(!/comment-todo-row[\s\S]{0,600}commentText/.test(page));
});

test("Plan de campagne avant rédaction : l'IA propose titre et angle par créneau, le client les modifie, la rédaction les suit", () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
  const outline = read("app/api/campaign/outline/route.js");
  assert.ok(outline.includes('checkFeature(userId, "campaigns"'), "même droit que la planification");
  assert.ok(outline.includes("freeSlotsFor"), "dates = créneaux réellement libres");
  assert.ok(outline.includes("ne jamais inventer de chiffre"), "pas de chiffre ni de fait inventé");
  assert.ok(!/prisma\.(campaign|draft)\.(create|update)/.test(outline), "rien n'est créé avant la validation");
  const lib = read("lib/campaign.js");
  assert.ok(lib.includes("export function cleanOutline") && lib.includes("PLAN VALIDÉ PAR LE CLIENT POUR CE POST"));
  assert.ok(read("app/api/campaign/plan/route.js").includes("outline: cleanOutline(outline)"));
  // interface : proposer, modifier, régénérer, valider ; et lancer sans plan reste possible
  for (const id of ["campaign-outline", "campaign-outline-row", "campaign-outline-propose", "campaign-outline-validate", "campaign-outline-regen", "campaign-launch-noplan"]) assert.ok(page.includes(`data-testid="${id}"`), id);
  assert.ok(page.includes("...(outline ? { outline:"));
});

test("plan validé : nettoyage (limites, valeurs vides, types)", () => {
  const src = readFileSync(new URL("../lib/campaign.js", import.meta.url), "utf8");
  const body = src.match(/export function cleanOutline[\s\S]*?\n\}\n/)[0].replace("export function cleanOutline", "function");
  const cleanOutline = eval(`(${body})`);
  assert.deepEqual(cleanOutline([{ title: "  A ", angle: "b" }, { title: "", angle: "" }, null]), [{ title: "A", angle: "b" }, { title: "", angle: "" }, { title: "", angle: "" }]);
  assert.equal(cleanOutline("x"), null);
  assert.equal(cleanOutline([{}, {}]), null, "un plan vide n'est pas un plan");
  assert.equal(cleanOutline(Array.from({ length: 20 }, (_, i) => ({ title: `t${i}`, angle: "a" }))).length, 12, "douze posts au plus");
  assert.equal(cleanOutline([{ title: "x".repeat(500), angle: "y".repeat(900) }])[0].title.length, 200);
});

test("À partir d'un contenu : « Une vidéo ou un audio » se transcrit sur la même page, avec les limites de la dictée", () => {
  const share = readFileSync(new URL("../components/ShareView.js", import.meta.url), "utf8");
  assert.ok(share.includes('["audio", "Une vidéo ou un audio"]'));
  for (const id of ["share-audio", "share-audio-input", "share-audio-read"]) assert.ok(share.includes(`data-testid="${id}"`), id);
  // même service et mêmes plafonds que la dictée : 8 Mo, 3 minutes, rien conservé
  assert.ok(share.includes('fetch("/api/transcribe", { method: "POST", body })'));
  assert.ok(share.includes("8 * 1024 * 1024") && share.includes("seconds > 180"));
  assert.ok(share.includes("il n&apos;est pas conservé"));
  // le texte transcrit est relu et suit les mêmes actions que les autres onglets
  assert.ok(share.includes('setOrigin("audio")'));
  assert.ok(share.includes('data-testid="share-write"') && share.includes('data-testid="share-keep"'));
});

test("Copilote en conversation (maquette B9) : fil en bulles, sources sous la réponse, actions « Écrire un post là-dessus / Voir les sources / Autre idée »", () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
  // le service de conversation existant est réutilisé (historique conservé, consignes à retenir, dictée) : rien de nouveau côté IA
  const route = read("app/api/editorial/chat/route.js");
  assert.ok(route.includes("usedSources: picked.slice(0, 5)"));
  assert.ok(route.includes("export async function DELETE") && route.includes("export async function GET"));
  assert.ok(read("lib/datalakeBlock.js").includes("export async function datalakeFor"));
  assert.ok(read("lib/datalakeBlock.js").includes("return (await datalakeFor(userId, topic, contextId)).block;"), "l'ancien bloc ne change pas");
  for (const id of ["copilot-conversation", "copilot-reply-actions", "copilot-write", "copilot-sources", "copilot-another"]) assert.ok(page.includes(`"${id}"`), id);
  assert.ok(page.includes("Appuyé sur :"));
  assert.ok(page.includes("Parlez à votre copilote"));
  // l'ancienne présentation reste pour l'ancienne application, et « Effacer la conversation » aussi
  assert.ok(page.includes("Affiner les propositions — échangez avec le copilote"));
  assert.ok(page.includes("Effacer la conversation"));
});

test("Copilote : « Voir les sources » ouvre un volet sous la réponse, sans quitter la conversation", () => {
  assert.ok(page.includes('data-testid="copilot-sources-panel"'));
  assert.ok(page.includes("const toggleSources = async (msgId)"));
  assert.ok(page.includes('"Masquer les sources" : "Voir les sources"'));
  assert.ok(!page.includes("onClick={onGoSources}"), "plus de changement d'écran depuis la réponse");
});

test("Campagnes : le repère et le titre s'affichent sur chaque écran de la section (liste, assistant, import, plan éditorial)", () => {
  const uses = page.match(/<CampaignsHeadV2 /g) ?? [];
  assert.equal(uses.length, 4, "liste, plan éditorial, import d'un brief, assistant");
  assert.ok(page.includes("function CampaignsHeadV2"));
  assert.ok(page.includes("Le plan <em"));
});
