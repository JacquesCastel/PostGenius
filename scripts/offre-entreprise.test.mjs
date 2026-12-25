import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PLANS, PLAN_IDS, ALL_PLAN_IDS, AGENCY_PLAN_IDS, isAgencyPlan, isPublicPlanId, isPlanId, changeKind, upgradeTarget, gainedFeatures, planOf } from "../lib/plans.js";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("l'offre Entreprise existe mais reste masquée : absente des offres publiques", () => {
  assert.ok(PLANS.entreprise);
  assert.deepEqual(PLAN_IDS, ["essentiel", "pro", "agence"]);
  assert.deepEqual(ALL_PLAN_IDS, ["essentiel", "pro", "agence", "entreprise"]);
  assert.equal(isPublicPlanId("entreprise"), false);
  assert.equal(isPublicPlanId("pro"), true);
  assert.equal(isPlanId("entreprise"), true); // l'administration peut l'attribuer
});

test("décisions du gérant : 149 €, 3 utilisateurs, 5 pages, fonctions de Pro et de l'Agence utiles", () => {
  const e = PLANS.entreprise;
  assert.equal(e.price, 149);
  assert.equal(e.users, 3);
  assert.equal(e.clients, 5);
  assert.equal(e.postsPerMonth, null);
  for (const k of ["campaigns", "veille", "scoring", "orgPublish", "orgStats", "events"]) assert.equal(e[k], true, k);
  // quotas par page : images et sources comme l'Agence, dictée et média comme Pro
  for (const k of ["imagesPerMonth", "knowledgeSources"]) assert.equal(e[k], PLANS.agence[k], k);
  for (const k of ["voiceMinutesPerMonth", "mediaMinutesPerMonth"]) assert.equal(e[k], PLANS.pro[k], k);
});

test("offres d'organisation : agence et entreprise", () => {
  assert.deepEqual(AGENCY_PLAN_IDS, ["agence", "entreprise"]);
  assert.equal(isAgencyPlan("entreprise"), true);
  assert.equal(isAgencyPlan("agence"), true);
  for (const p of ["pro", "essentiel", undefined, null, "inconnue"]) assert.equal(isAgencyPlan(p), false, String(p));
});

test("classement : l'Entreprise est au-dessus de l'Agence, rien ne change pour les trois offres existantes", () => {
  assert.equal(changeKind({ plan: "agence", interval: "month" }, { plan: "entreprise", interval: "month" }), "upgrade");
  assert.equal(changeKind({ plan: "entreprise", interval: "month" }, { plan: "pro", interval: "month" }), "downgrade");
  assert.equal(changeKind({ plan: "pro", interval: "month" }, { plan: "agence", interval: "month" }), "upgrade");
  assert.equal(changeKind({ plan: "entreprise", interval: "year" }, { plan: "entreprise", interval: "year" }), "same");
  // jamais de proposition de « montée » vers une offre inférieure ou masquée
  assert.equal(upgradeTarget("entreprise", "images"), null);
  assert.equal(upgradeTarget("entreprise", "posts"), null);
  assert.equal(upgradeTarget("agence", "images"), null);
  assert.equal(upgradeTarget("essentiel", "posts"), "pro");
  assert.ok(gainedFeatures("pro", "agence").length > 0);
  assert.equal(planOf({ plan: "entreprise" }).id, "entreprise");
});

test("l'offre masquée ne peut être ni choisie à l'inscription ni payée en ligne", () => {
  assert.match(src("app/api/auth/register/route.js"), /isPublicPlanId\(plan\) \? plan : DEFAULT_PLAN/);
  assert.doesNotMatch(src("app/api/auth/register/route.js"), /isPlanId/);
  assert.match(src("app/api/stripe/checkout/route.js"), /if \(!isPublicPlanId\(plan\) && !entreprise\)/);
  assert.match(src("app/api/admin/users/\[id\]/route.js".replace(/\\/g, "")), /isPlanId\(body\.plan\)/); // l'administration peut l'attribuer
});

test("organisation : création pour l'Entreprise, plafonds lus dans l'offre du propriétaire", () => {
  const a = src("lib/agency.js");
  assert.match(a, /!isAgencyPlan\(user\.plan\)/);
  assert.match(a, /export async function agencyLimits/);
  assert.match(a, /plan\.users \?\? MAX_AGENCY_MEMBERS/);
  assert.match(a, /plan\.clients \?\? MAX_AGENCY_CLIENTS/);
  const t = src("app/api/agency/team/route.js");
  assert.match(t, /limits\.users/);
  assert.doesNotMatch(t, /MAX_AGENCY_MEMBERS/);
  const c = src("app/api/agency/clients/route.js");
  assert.match(c, /limits\.clients/);
  assert.match(c, /plan: limits\.planId/);
  assert.doesNotMatch(c, /MAX_AGENCY_CLIENTS/);
});

test("l'application affiche l'espace de l'organisation pour l'Entreprise comme pour l'Agence", () => {
  const p = src("app/app/page.js");
  assert.match(p, /const agencyHome = isAgencyPlan\(user\?\.plan\)/);
  assert.equal((p.match(/isAgencyPlan\(user\.plan\)/g) ?? []).length, 2);
  assert.match(p, /ALL_PLAN_IDS\.indexOf\(currentPlan\)/);
});

test("pilote Entreprise : offre + durée bornée, sans Stripe", async () => {
  const { pilotGrant, PILOT_MAX_DAYS } = await import("../lib/pilotGrant.js");
  const now = Date.UTC(2026, 11, 19);
  const ok = pilotGrant(60, now);
  assert.equal(ok.ok, true);
  assert.equal(ok.data.plan, "entreprise");
  assert.equal(ok.data.trialEndsAt.getTime(), now + 60 * 86400000);
  for (const bad of [0, -1, 1.5, PILOT_MAX_DAYS + 1, "x", null]) assert.equal(pilotGrant(bad, now).ok, false, String(bad));
});

test("pilote Entreprise : branché sur l'administration, journalisé, refusé sur un compte géré", async () => {
  const { readFileSync } = await import("node:fs");
  const route = readFileSync(new URL("../app/api/admin/users/[id]/route.js", import.meta.url), "utf8");
  assert.match(route, /pilotGrant\(body\.pilotDays\)/);
  assert.match(route, /plan_granted_by_admin/);
  assert.match(route, /target\.agencyId/);
  const kinds = readFileSync(new URL("../lib/auditKinds.js", import.meta.url), "utf8");
  assert.match(kinds, /plan_granted_by_admin:/);
  const page = readFileSync(new URL("../app/app/page.js", import.meta.url), "utf8");
  assert.match(page, /data-testid="admin-pilot"/);
});

test("plafond de pages LinkedIn : la 6e est refusée, les pages déjà connectées restent", async () => {
  const { capPages } = await import("../lib/orgPagesCore.js");
  const P = (n) => ({ urn: `urn:li:organization:${n}`, name: `P${n}` });
  // 4 pages déjà connectées ailleurs, LinkedIn en renvoie 3 dont 1 déjà connue : 1 nouvelle passe, 1 refusée
  const r = capPages({ limit: 5, others: [1, 2, 3, 4].map((n) => P(n).urn), incoming: [P(1), P(5), P(6)] });
  assert.deepEqual(r.kept.map((p) => p.name), ["P1", "P5"]);
  assert.deepEqual(r.refused.map((p) => p.name), ["P6"]);
  assert.equal(r.used, 5);
  // jamais de retrait d'une page déjà connectée sur ce compte, même au-delà du plafond
  const r2 = capPages({ limit: 2, own: [P(1), P(2), P(3)], incoming: [P(3), P(4), P(1), P(2)] });
  assert.deepEqual(r2.kept.map((p) => p.name), ["P1", "P2", "P3"].sort((a, b) => ["P3", "P4", "P1", "P2"].indexOf(a) - ["P3", "P4", "P1", "P2"].indexOf(b)));
  assert.deepEqual(r2.refused.map((p) => p.name), ["P4"]);
  // pas de plafond : tout passe
  assert.equal(capPages({ limit: null, incoming: [P(1), P(2)] }).refused.length, 0);
  // câblage
  assert.equal(PLANS.entreprise.pages, 5);
  assert.equal(PLANS.agence.pages, undefined);
  for (const f of ["../app/api/linkedin/callback-org/route.js", "../app/api/linkedin/organizations/route.js"]) assert.match(readFileSync(new URL(f, import.meta.url), "utf8"), /capOrgPagesFor/);
});

test("plafond de places : 3 utilisateurs, refus et libellés propres à l'Entreprise", async () => {
  assert.equal(PLANS.entreprise.users, 3);
  const team = readFileSync(new URL("../app/api/agency/team/route.js", import.meta.url), "utf8");
  assert.match(team, /seatsUsed\(auth\.agencyId\)\) >= limits\.users/);
  assert.match(team, /Votre organisation/);
  assert.match(team, /plan: limits\.planId/);
  const { seatsLimitAdminMail } = await import("../lib/agencyTeam.js").catch(() => ({}));
  if (seatsLimitAdminMail) {
    const m = seatsLimitAdminMail({ agencyName: "Acme", ownerName: "A", ownerEmail: "a@b.fr", seats: 3, offer: "Entreprise" });
    assert.match(m.subject, /^Entreprise « Acme »/);
  }
});

test("vocabulaire : l'offre Entreprise parle de pages, l'Agence de clients", () => {
  const page = readFileSync(new URL("../app/app/page.js", import.meta.url), "utf8");
  assert.match(page, /ORG_PAGES_VOCAB = user\?\.plan === "entreprise"/);
  assert.match(page, /V\("Mes clients", "Mes pages"\)/);
  assert.match(page, /V\("Ajouter un client", "Ajouter une page"\)/);
  assert.match(page, /V\("Aucun client affecté", "Aucune page affectée"\)/);
});

test("places Entreprise : 3 incluses couvrent les auteurs d'abord, jamais de quantité négative", async () => {
  const { extraSeats, seatOperations, seatLineItems, entrepriseUserLimit, INCLUDED_SEATS, ENTREPRISE_MAX_USERS } = await import("../lib/entrepriseSeats.js");
  assert.deepEqual(extraSeats(["owner", "admin", "validator"]), { authors: 2, validators: 1, author: 0, validator: 0 });
  assert.deepEqual(extraSeats(["owner", "admin", "member", "editor", "validator", "reader"]), { authors: 4, validators: 2, author: 1, validator: 2 });
  assert.deepEqual(extraSeats(["owner", "validator", "validator", "validator", "reader"]), { authors: 1, validators: 4, author: 0, validator: 2 });
  assert.deepEqual(extraSeats([]), { authors: 0, validators: 0, author: 0, validator: 0 });
  const env = { STRIPE_PRICE_ENTREPRISE_AUTEUR_MONTH: "pa_m", STRIPE_PRICE_ENTREPRISE_AUTEUR_YEAR: "pa_y", STRIPE_PRICE_ENTREPRISE_VALIDATEUR_MONTH: "pv_m", STRIPE_PRICE_ENTREPRISE_VALIDATEUR_YEAR: "pv_y" };
  const priceFor = (k, i) => env[`STRIPE_PRICE_ENTREPRISE_${k === "author" ? "AUTEUR" : "VALIDATEUR"}_${i === "year" ? "YEAR" : "MONTH"}`] ?? null;
  // création, modification, suppression à 0
  assert.deepEqual(seatOperations([], { author: 1, validator: 0 }, "month", priceFor), [{ price: "pa_m", quantity: 1 }]);
  const items = [{ id: "si_base", price: { id: "base" }, quantity: 1 }, { id: "si_a", price: { id: "pa_m" }, quantity: 1 }, { id: "si_v", price: { id: "pv_m" }, quantity: 2 }];
  assert.deepEqual(seatOperations(items, { author: 3, validator: 2 }, "month", priceFor), [{ id: "si_a", quantity: 3 }]);
  assert.deepEqual(seatOperations(items, { author: 0, validator: 0 }, "month", priceFor), [{ id: "si_a", deleted: true }, { id: "si_v", deleted: true }]);
  assert.deepEqual(seatOperations(items, { author: -4, validator: 2 }, "month", priceFor), [{ id: "si_a", deleted: true }]);
  assert.deepEqual(seatLineItems({ author: 2, validator: 1 }, "year", priceFor), [{ price: "pa_y", quantity: 2 }, { price: "pv_y", quantity: 1 }]);
  // plafond : 3 sans abonnement ou sans prix d'extension, 25 avec
  assert.equal(entrepriseUserLimit({ subscriptionStatus: null, env }), INCLUDED_SEATS);
  assert.equal(entrepriseUserLimit({ subscriptionStatus: "active", env: {} }), INCLUDED_SEATS);
  assert.equal(entrepriseUserLimit({ subscriptionStatus: "active", env }), ENTREPRISE_MAX_USERS);
});

test("places Entreprise : synchronisation Stripe avec un faux client (prorata, erreur non bloquante)", async () => {
  const { syncSeatsCore } = await import("../lib/entrepriseSeatsSync.js");
  process.env.STRIPE_PRICE_ENTREPRISE_AUTEUR_MONTH = "pa_m"; process.env.STRIPE_PRICE_ENTREPRISE_VALIDATEUR_MONTH = "pv_m";
  const planFromPriceId = (id) => (id === "base_m" ? { plan: "entreprise", interval: "month" } : null);
  const calls = [];
  const sub = { id: "sub_1", status: "active", items: { data: [{ id: "si_b", price: { id: "base_m" }, quantity: 1 }] } };
  const client = { subscriptions: { retrieve: async () => sub, update: async (id, body) => { calls.push([id, body]); return sub; } } };
  const owner = { plan: "entreprise", stripeSubscriptionId: "sub_1", subscriptionStatus: "active" };
  // 4 auteurs : un auteur supplémentaire, prorata
  const r = await syncSeatsCore({ owner, roles: ["owner", "admin", "editor", "member"], client, planFromPriceId });
  assert.equal(r.updated, true);
  assert.deepEqual(calls[0], ["sub_1", { items: [{ price: "pa_m", quantity: 1 }], proration_behavior: "create_prorations" }]);
  // 3 membres : rien à changer
  assert.equal((await syncSeatsCore({ owner, roles: ["owner", "admin", "editor"], client, planFromPriceId })).updated, false);
  // pas d'abonnement ou autre offre : rien
  assert.ok((await syncSeatsCore({ owner: { ...owner, stripeSubscriptionId: null }, roles: [], client, planFromPriceId })).skipped);
  assert.ok((await syncSeatsCore({ owner: { ...owner, plan: "agence" }, roles: [], client, planFromPriceId })).skipped);
  // erreur Stripe : renvoyée, jamais levée
  const bad = { subscriptions: { retrieve: async () => { throw new Error("réseau"); } } };
  assert.ok((await syncSeatsCore({ owner, roles: ["owner"], client: bad, planFromPriceId })).error);
});

test("Stripe Entreprise : câblage (forfait reconnu parmi plusieurs lignes, plan caché protégé)", () => {
  const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
  assert.match(read("../lib/billingSync.js"), /lines\.find\(\(i\) => planFromPriceId/);
  assert.match(read("../lib/stripe.js"), /STRIPE_PRICE_ENTREPRISE_MONTH/);
  const co = read("../app/api/stripe/checkout/route.js");
  assert.match(co, /plan === "entreprise" && user\.plan === "entreprise"/);
  assert.match(co, /!isPublicPlanId\(plan\) && !entreprise/);
  assert.match(co, /entrepriseSeatLines/);
  for (const f of ["../app/api/agency/team/members/[id]/route.js", "../app/api/auth/register/route.js"]) assert.match(read(f), /syncSeats\(/);
  assert.match(read("../lib/scheduler.js"), /reconcileEntrepriseSeats/);
  assert.match(read("../lib/agency.js"), /entrepriseUserLimit/);
});

test("achat en ligne de l'Entreprise : éteint par défaut, ouvert par ENTREPRISE_EN_VENTE=1", async () => {
  const { entrepriseEnVente, isPublicPlanId } = await import("../lib/plans.js");
  assert.equal(entrepriseEnVente({}), false);
  assert.equal(entrepriseEnVente({ ENTREPRISE_EN_VENTE: "0" }), false);
  assert.equal(entrepriseEnVente({ ENTREPRISE_EN_VENTE: "oui" }), false);
  assert.equal(entrepriseEnVente({ ENTREPRISE_EN_VENTE: "1" }), true);
  assert.equal(isPublicPlanId("entreprise", {}), false);
  assert.equal(isPublicPlanId("entreprise", { ENTREPRISE_EN_VENTE: "1" }), true);
  assert.equal(isPublicPlanId("pro", {}), true);
  assert.equal(isPublicPlanId("n'importe quoi", { ENTREPRISE_EN_VENTE: "1" }), false);
  assert.equal(PLAN_IDS.includes("entreprise"), false, "les trois offres publiques et leurs textes ne changent pas");
  const t = src("app/tarifs/page.js");
  assert.match(t, /\.\.\.\(entrepriseEnVente\(\) \? \[carte\("entreprise"\)\] : \[\]\)/, "4e carte seulement si l'achat est ouvert");
  assert.match(t, /publicPlanIds\(\)\.map\(\(id\) =>/, "colonnes du comparatif");
  assert.match(t, /offresTexte\(\)\.map/);
  assert.match(t, /faqTarifs\(\)\.map/);
  assert.doesNotMatch(t.slice(t.indexOf("tarifs-entreprise"), t.indexOf("Comparatif détaillé", t.indexOf("tarifs-entreprise"))), /\b\d+ ?€/, "aucun prix écrit en dur");
  // textes et FAQ : trois offres par défaut, quatre quand l'achat est ouvert
  const { offresTexte, faqTarifs } = await import("../lib/tarifsTexte.js");
  assert.equal(offresTexte({}).length, 3);
  assert.equal(offresTexte({ ENTREPRISE_EN_VENTE: "1" }).length, 4);
  assert.match(faqTarifs({})[0][1], /^Trois offres/);
  assert.match(faqTarifs({ ENTREPRISE_EN_VENTE: "1" })[0][1], /^Quatre offres.*Entreprise 149 € HT par mois/);
  const { COMPARE } = await import("../lib/planFeatures.js");
  const tableau = COMPARE.filter((r) => r.onlyEntreprise);
  assert.ok(tableau.length >= 3 && tableau.every((r) => r.value(PLANS.entreprise) === true && r.value(PLANS.agence) === false));
});

test("quotas mutualisés : réserve commune, plafond à 3 parts, refus quand elle est épuisée", async () => {
  const { pooledLimit } = await import("../lib/orgQuotaCore.js");
  const base = { share: 50, pages: 5 };
  // personne n'a rien consommé : la limite est « consommé + reste autorisé » = plafond d'une page (150)
  assert.equal(pooledLimit({ ...base, usedByUser: 0, usedByOrg: 0 }), 150);
  // une page a déjà pris 120 : il lui reste 30 avant son plafond de 150
  assert.equal(pooledLimit({ ...base, usedByUser: 120, usedByOrg: 120 }), 150);
  // réserve presque vide (240 sur 250) : 10 restent pour tout le monde
  assert.equal(pooledLimit({ ...base, usedByUser: 40, usedByOrg: 240 }), 50);
  // réserve épuisée : limite = consommé, donc « consommé ≥ limite » refuse
  assert.equal(pooledLimit({ ...base, usedByUser: 10, usedByOrg: 250 }), 10);
  // une page qui dépasse déjà son plafond ne peut plus rien ajouter
  assert.equal(pooledLimit({ ...base, usedByUser: 160, usedByOrg: 160 }), 160);
  // illimité, non inclus, organisation sans page : pas de mutualisation
  assert.equal(pooledLimit({ share: null, pages: 5 }), null);
  assert.equal(pooledLimit({ share: 0, pages: 5 }), 0);
  assert.equal(pooledLimit({ share: 50, pages: 0 }), 50);
  // câblage : lib/gating.js (gelé) n'est pas touché, la mutualisation passe par effectiveLimits
  const q = src("lib/quotas.js");
  assert.match(q, /pooled && u\?\.agencyId && u\.plan === "entreprise"/);
  assert.match(q, /effectiveLimits\(userId, \{ pooled: false \}\)/);
  assert.match(q, /imagesPerMonth === undefined/);
});

test("alertes de la réserve commune : 80 % puis 100 %, images et minutes de média seulement", async () => {
  const { poolAlerts } = await import("../lib/orgQuotaCore.js");
  const shares = { imagesPerMonth: 50, mediaMinutesPerMonth: 120 };
  assert.deepEqual(poolAlerts({ pages: 5, shares, used: { imagesPerMonth: 100, mediaMinutesPerMonth: 100 } }), []);
  assert.deepEqual(poolAlerts({ pages: 5, shares, used: { imagesPerMonth: 200, mediaMinutesPerMonth: 100 } }), [{ key: "imagesPerMonth", n: 200, limit: 250, level: 80 }]);
  assert.deepEqual(poolAlerts({ pages: 5, shares, used: { imagesPerMonth: 250, mediaMinutesPerMonth: 480.2 } }).map((a) => [a.key, a.level]), [["imagesPerMonth", 100], ["mediaMinutesPerMonth", 80]].map(([k]) => [k, k === "imagesPerMonth" ? 100 : 80]));
  assert.deepEqual(poolAlerts({ pages: 5, shares: { imagesPerMonth: null, mediaMinutesPerMonth: 0 }, used: { imagesPerMonth: 999, mediaMinutesPerMonth: 999 } }), []);
  const e = src("lib/engagementEmails.js");
  assert.match(e, /runPoolQuotaAlerts\(now, mStart\)/);
  assert.match(e, /quota-pool:\$\{o\.agencyId\}/);
  assert.match(src("lib/lifecycleEmails.js"), /"quota-pool": "quota"/);
});

test("vocabulaire : les écrans secondaires (rapport, validation, quotas, affectation) suivent aussi l'offre", () => {
  const page = src("app/app/page.js");
  for (const t of [
    'V("Partager au client", "Partager le rapport")',
    'V("Quotas du client", "Quotas de la page")',
    'V("Nouveau client", "Nouvelle page")',
    'V("Affectation des clients", "Affectation des pages")',
    'V("Équipiers qui gèrent ce client", "Équipiers qui gèrent cette page")',
    'V("Envois automatiques au client", "Envois automatiques à la personne qui valide")',
    'V("Validés par le client", "Validés")',
    '"Fixez une limite pour que cette page ne consomme pas toute la réserve commune."',
  ]) assert.ok(page.includes(t), t);
});

test("Abonnement : la carte Entreprise apparaît dans l'application quand l'achat en ligne est ouvert", () => {
  const page = src("app/app/page.js");
  assert.match(page, /const CARD_IDS = currentPlan === "entreprise" \? \["entreprise"\] : user\?\.entrepriseOnSale \? ALL_PLAN_IDS : PLAN_IDS/);
  assert.match(page, /\{CARD_IDS\.map\(\(id\) => \{/);
  const me = src("app/api/auth/me/route.js");
  assert.equal((me.match(/entrepriseOnSale: entrepriseEnVente\(\)/g) ?? []).length, 2, "dans la réponse normale ET dans la vue support");
  assert.match(me, /billingEnabled: Boolean\(process\.env\.STRIPE_SECRET_KEY\),\n\s+entrepriseOnSale/);
});

test("/tarifs : le bloc « Quelle offre pour quel univers » suit l'ouverture de l'achat de l'Entreprise", () => {
  const t = src("app/tarifs/page.js");
  const bloc = t.slice(t.indexOf("tarifs-univers"), t.indexOf("<PricingCards"));
  assert.match(bloc, /entrepriseEnVente\(\) \? <>L&apos;offre \{PLANS\.entreprise\.name\}/);
  assert.match(bloc, /Voir l&apos;offre Entreprise/);
  assert.match(bloc, /Pour les organisations : plusieurs pages, une équipe et un circuit de validation\./, "texte sans prix quand l'achat est fermé, sans programme pilote");
  assert.doesNotMatch(bloc, /pilote/i);
  assert.doesNotMatch(bloc, /\b\d+ ?€/, "aucun prix écrit en dur");
});

test("accueil, bloc « Pour qui » : l'univers Entreprise suit l'ouverture de l'achat", () => {
  const a = src("lib/cms/accueil.js");
  assert.match(a, /const ENT = entrepriseEnVente\(\);/);
  assert.match(a, /lien: "Découvrir l'offre Entreprise",/);
  assert.doesNotMatch(a, /programme pilote/i);
  assert.match(a, /Quatre offres, Essentiel, Pro, Agence et Entreprise/);
  assert.match(a, /Trois offres, Essentiel, Pro et Agence, détaillées/, "texte d'avant conservé quand l'achat est fermé");
});

test("menu Organisation : l'offre Entreprise sépare membres, sécurité, journal et facturation", () => {
  const p = src("app/app/page.js");
  assert.match(p, /group: "Organisation"/);
  for (const id of ["org-security", "org-settings", "org-audit"]) assert.ok(p.includes(`"${id}"`), id);
  assert.match(p, /part=\{ORG_PAGES_VOCAB \? "members" : "all"\}/, "l'agence garde sa page unique");
  assert.match(p, /<TeamPanel showToast=\{showToast\} part="security" \/>/);
  assert.match(p, /label: "Facturation", icon: CreditCard, group: "Organisation"/);
});

test("Membres et rôles (Entreprise) : tableau, recherche, filtre de rôle et résumé des postes", () => {
  const p = src("app/app/page.js");
  for (const id of ["members-summary", "members-search", "members-role-filter", "member-pages"]) assert.ok(p.includes(`data-testid="${id}"`), id);
  assert.match(p, /Voix et pages autorisées/);
  assert.match(p, /const shown = part === "members"/);
});

test("Sécurité (Entreprise) : comptage 2FA, liste, relance par e-mail, SSO sur demande", () => {
  const p = src("app/app/page.js");
  for (const id of ["security-2fa-count", "security-2fa-missing-toggle", "security-2fa-remind", "security-sso"]) assert.ok(p.includes(`data-testid="${id}"`), id);
  const r = src("app/api/agency/security/remind/route.js");
  assert.match(r, /can\(auth\.role, "security\.manage"\)/, "réservé aux administrateurs");
  assert.match(r, /COOLDOWN_MS/, "une relance par heure");
  assert.match(r, /userId: \{ not: auth\.userId \}/, "pas d'e-mail à soi-même");
  assert.match(src("lib/emailKinds.js"), /equipe-relance-2fa/, "type d'e-mail déclaré");
  assert.match(src("lib/auditKinds.js"), /two_factor_reminder_sent/);
});

test("Facturation (Entreprise) : montant du renouvellement = forfait + places en plus", async () => {
  const { renewalAmount } = await import("../lib/entrepriseRenewal.js");
  // 3 auteurs : forfait seul
  assert.equal(renewalAmount({ basePrice: 149, roles: ["owner", "editor", "editor"] }).amount, 149);
  // 4 auteurs + 1 lecteur : 149 + 49 + 15
  assert.equal(renewalAmount({ basePrice: 149, roles: ["owner", "admin", "editor", "editor", "reader"] }).monthly, 149 + 49 + 15);
  // les validateurs ne consomment pas les places incluses avant les auteurs : 2 auteurs + 2 lecteurs => 1 place libre, 1 lecteur en plus
  assert.equal(renewalAmount({ basePrice: 149, roles: ["owner", "editor", "reader", "reader"] }).monthly, 149 + 15);
  // annuel : 9 mois sur 12
  assert.equal(renewalAmount({ basePrice: 149, roles: ["owner"], interval: "year" }).amount, 1341);
  assert.equal(renewalAmount({ basePrice: 149, roles: ["owner", "admin", "editor", "editor"], interval: "year" }).amount, (149 + 49) * 9);
  assert.match(src("app/app/page.js"), /data-testid="org-billing-renewal"/);
});

test("Journal d'audit et résultats de l'organisation : mise en page des maquettes 05 et 08", () => {
  const p = src("app/app/page.js");
  assert.match(p, /<th className="py-2 px-3 whitespace-nowrap">Date et heure<\/th>/);
  assert.match(p, /data-testid="audit-list"/);
  assert.match(p, /data-testid="org-charts-row"/, "graphique et circuit côte à côte");
  assert.match(p, /\{!defaultOpen && <button type="button" onClick=\{\(\) => setOpen/, "écran dédié : pas de bouton replier");
});

test("Validation interne (maquette 03) : texte à gauche, circuit, décision, contrôles et historique à droite", () => {
  const p = src("app/app/page.js");
  for (const id of ["review-aside", "review-circuit", "review-decision", "review-decision-note", "review-checks", "review-history"]) assert.ok(p.includes(`data-testid="${id}"`), id);
  assert.match(p, /const wide = Boolean\(onRequestChanges\)/, "le mode large ne concerne que la validation interne");
  assert.match(p, /const note = wide \? decision : window\.prompt/, "commentaire dans un champ, plus de fenêtre contextuelle");
  assert.match(p, /disabled=\{busy \|\| editing \|\| !decision\.trim\(\)\}/, "commentaire obligatoire pour demander une modification");
});

test("Types d'utilisateurs et droits (maquette 09) : tableau généré depuis la table de droits", async () => {
  const { rightsMatrix } = await import("../lib/orgRightsMatrix.js");
  const { can } = await import("../lib/orgRoles.js");
  const m = rightsMatrix();
  assert.deepEqual(m.roles.map((r) => r.id), ["owner", "admin", "editor", "validator", "reader"]);
  const row = (label) => m.rows.find((r) => r.label.startsWith(label)).cells;
  assert.deepEqual(row("Facturation"), [true, false, false, false, false], "la facturation reste au propriétaire");
  assert.deepEqual(row("Valider ou"), [true, true, false, true, false]);
  assert.deepEqual(row("Valider en urgence"), [true, true, false, false, false]);
  assert.deepEqual(row("Rédiger"), [true, true, true, false, false]);
  assert.deepEqual(row("Voir les posts"), [true, true, true, true, true]);
  // chaque cellule reflète can() : aucun droit recodé dans le tableau
  assert.equal(row("Gérer les membres")[1], can("admin", "members.manage"));
  assert.match(src("app/app/page.js"), /data-testid="roles-matrix"/);
  assert.match(src("app/app/page.js"), /id: "org-roles", label: "Types d'utilisateurs"/);
});

test("Statistiques du circuit de validation (maquette 11) : médiane, premier coup, retards, validateurs, posts bloqués", async () => {
  const { summarizeReviewStats, lateAfterHours } = await import("../lib/orgReviewStatsCore.js");
  const now = new Date("2026-12-19T12:00:00Z");
  const h = (n) => new Date(now - n * 3600000).toISOString();
  const T = "urn:li:organization:1";
  const drafts = [
    { id: "a", userId: "u1", target: T, status: "programmé", text: "Un\nDeux", reviewState: "approved", reviewRequestedAt: h(30), reviewedAt: h(20) },
    { id: "b", userId: "u1", target: T, status: "programmé", text: "B", reviewState: "approved", reviewRequestedAt: h(10), reviewedAt: h(8) },
    { id: "c", userId: "u1", target: T, status: "à valider", text: "Bloqué ici", reviewState: "pending", reviewRequestedAt: h(60), reviewedAt: null },
    { id: "d", userId: "u2", target: null, status: "à valider", text: "Autre voix", reviewState: "pending", reviewRequestedAt: h(5), reviewedAt: null },
  ];
  const events = [
    { kind: "post_changes_requested", actorId: "v", targetId: "a", at: h(25) },
    { kind: "post_validated", actorId: "v", targetId: "a", at: h(20) },
    { kind: "post_validated", actorId: "w", targetId: "b", at: h(8) },
  ];
  const wf = { steps: [{ remindAfterHours: 24 }, { remindAfterHours: 48 }] };
  const r = summarizeReviewStats({ drafts, events, people: { v: { name: "Étienne" } }, workflow: wf, days: 30, now });
  assert.equal(r.passed, 4);
  assert.equal(r.delay.n, 2);
  assert.equal(r.delay.medianHours, 6); // (10 h et 2 h)
  assert.deepEqual([r.firstTry.n, r.firstTry.count, r.firstTry.enough], [2, 1, false], "pas de pourcentage sous 8 posts");
  assert.equal(lateAfterHours(wf), 24);
  assert.equal(r.late.count, 1, "seul le post en attente depuis 60 h dépasse 24 h");
  assert.equal(lateAfterHours({ steps: [{}] }), null);
  assert.equal(summarizeReviewStats({ drafts, events, workflow: { steps: [{}] }, days: 30, now }).late.count, null, "sans délai fixé : pas de retard compté");
  assert.equal(r.blocked.count, 1);
  assert.equal(r.blocked.items[0].title, "Bloqué ici");
  const v = r.validators.find((x) => x.key === "v");
  assert.deepEqual([v.name, v.treated, v.changes], ["Étienne", 2, 1]);
  assert.equal(r.validators.find((x) => x.key === "w").name, "Personne retirée");
  // filtre par page
  const only = summarizeReviewStats({ drafts, events, workflow: wf, days: 30, now, page: "person:u2" });
  assert.equal(only.passed, 1);
  // sécurité d'accès de la route
  const route = src("app/api/agency/review-stats/route.js");
  assert.match(route, /can\(auth\.role, "dashboard\.read"\)/);
  assert.match(src("app/app/page.js"), /data-testid="review-stats"/);
});

test("Coach de l'organisation (maquette 12) : pages, page ou voix dès 30 posts, limites affichées", async () => {
  const { coachOfDrafts, scopeKind, postMatchesScope, VOICE_MIN } = await import("../lib/orgCoachCore.js");
  const now = Date.parse("2026-12-19T12:00:00Z");
  const mk = (i, target, userId, imp, daysAgo, type = "simple") => {
    const pub = new Date(now - daysAgo * 86400000);
    return { id: `p${i}`, userId, target, publishedAt: pub, text: `Texte ${i}`, type, performance: [{ offsetHours: 168, capturedAt: new Date(+pub + 168 * 3600000), impressions: imp, likes: imp / 50, comments: 2, shares: 1 }] };
  };
  const drafts = [];
  for (let i = 0; i < 12; i++) drafts.push(mk(i, "urn:li:organization:1", "u1", i % 2 ? 900 : 300, 10 + i, i % 2 ? "carrousel" : "simple"));
  drafts.push(mk(99, "person", "u2", 500, 12));
  assert.equal(VOICE_MIN, 30);
  assert.deepEqual(["pages", "urn:li:organization:1", "person:u2"].map(scopeKind), ["pages", "page", "voice"]);
  assert.equal(postMatchesScope(drafts[12], "pages"), false, "un profil n'entre pas dans la vue des pages");
  const all = coachOfDrafts(drafts, { scope: "pages", now });
  assert.equal(all.measured, 12);
  assert.ok(all.insights.some((i) => i.dimension === "format" && i.direction === "up"), "le carrousel ressort");
  assert.equal(coachOfDrafts(drafts, { scope: "urn:li:organization:1", now }).measured, 12);
  // une voix sous 30 posts : aucun conseil
  const voice = coachOfDrafts(drafts, { scope: "person:u2", now });
  assert.equal(voice.voiceTooFew, true);
  assert.deepEqual(voice.insights, []);
  // moins de 8 posts : aucun conseil
  assert.equal(coachOfDrafts(drafts.slice(0, 5), { scope: "pages", now }).insights.length, 0);
  assert.match(src("app/api/agency/org-coach/route.js"), /can\(auth\.role, "dashboard\.read"\)/);
  assert.match(src("app/app/page.js"), /data-testid="coach-limits"/);
});

test("Motifs de modification et validation d'urgence : liste fermée, journal d'audit, droit réservé", async () => {
  const { REVIEW_REASONS, normalizeReason, countReasons } = await import("../lib/reviewReasons.js");
  assert.deepEqual(REVIEW_REASONS.map(([c]) => c), ["figure", "tone", "format", "other"]);
  assert.equal(normalizeReason("tone"), "tone");
  assert.equal(normalizeReason("n'importe quoi"), null, "un motif inconnu n'est jamais enregistré");
  assert.equal(normalizeReason(undefined), null);
  const c = countReasons([{ kind: "post_changes_requested", reason: "figure" }, { kind: "post_changes_requested", reason: "figure" }, { kind: "post_changes_requested" }, { kind: "post_validated", reason: "tone" }]);
  assert.deepEqual(c, { figure: 2, tone: 0, format: 0, other: 0, none: 1 });

  // statistiques : motifs comptés, validations d'urgence à part, hors « premier coup »
  const { summarizeReviewStats, REVIEW_KINDS } = await import("../lib/orgReviewStatsCore.js");
  assert.ok(REVIEW_KINDS.includes("post_urgent_validated"));
  const now = new Date("2026-12-19T12:00:00Z");
  const h = (n) => new Date(now - n * 3600000).toISOString();
  const d = (id, req, done) => ({ id, userId: "u", target: null, status: "programmé", text: id, reviewState: "approved", reviewRequestedAt: h(req), reviewedAt: h(done) });
  const r = summarizeReviewStats({
    drafts: [d("a", 30, 20), d("b", 10, 8), d("u", 5, 4)],
    events: [
      { kind: "post_changes_requested", actorId: "v", targetId: "a", at: h(25), reason: "format" },
      { kind: "post_validated", actorId: "v", targetId: "a", at: h(20) },
      { kind: "post_validated", actorId: "v", targetId: "b", at: h(8) },
      { kind: "post_urgent_validated", actorId: "adm", targetId: "u", at: h(4) },
    ],
    days: 30, now,
  });
  assert.equal(r.reasons.format, 1);
  assert.equal(r.urgent, 1);
  assert.equal(r.firstTry.n, 2, "le post validé en urgence n'entre pas dans « premier coup »");
  assert.ok(!r.validators.some((v) => v.key === "adm"), "l'urgence n'est pas comptée comme une validation de circuit");

  // route : droit dédié, raison obligatoire, trace dans le journal
  const route = src("app/api/agency/posts/[id]/review/route.js");
  assert.match(route, /decision !== "urgent"/);
  assert.match(route, /can\(auth\.role, "review\.bypass"\)/);
  assert.match(route, /!comment\) return NextResponse\.json\(\{ error: "Dites pourquoi/);
  assert.match(route, /kind: "post_urgent_validated"/);
  assert.match(route, /normalizeReason\(body\.reason\)/);
  const { can } = await import("../lib/orgRoles.js");
  assert.deepEqual(["owner", "admin", "editor", "validator", "reader"].map((r) => can(r, "review.bypass")), [true, true, false, false, false]);
  assert.match(src("lib/auditKinds.js"), /post_urgent_validated/);
  const p = src("app/app/page.js");
  assert.match(p, /data-testid="review-urgent"/);
  assert.match(p, /data-testid="review-reason"/);
  assert.match(p, /data-testid="rs-reasons"/);
});

test("paquet A : circuit par page ou voix, partage du coach, clés d'accès IA en lecture seule", async () => {
  const { normalizeCircuits, ruleForAccount, withCircuit } = await import("../lib/reviewCircuitsCore.js");
  const step = { id: "s1", name: "Relecture", role: "validator", userIds: [], mode: "any", condition: "always" };
  const base = { required: true, workflow: { steps: [{ ...step, name: "Défaut" }] }, circuits: normalizeCircuits({ pageA: { steps: [step] }, pageB: { required: false }, pageC: { steps: [] }, x: "n" }) };
  assert.deepEqual(Object.keys(base.circuits).sort(), ["pageA", "pageB"], "entrées illisibles ignorées");
  assert.equal(ruleForAccount(base, "pageA").workflow.steps[0].name, "Relecture");
  assert.equal(ruleForAccount(base, "pageB").required, false, "page dispensée de validation");
  assert.equal(ruleForAccount(base, "autre").workflow.steps[0].name, "Défaut", "sans circuit propre : celui de l'organisation");
  assert.equal(ruleForAccount({ required: false, workflow: null }, "p").required, false);
  const added = withCircuit(null, "p1", { steps: [step] });
  assert.equal(added.circuits.p1.steps.length, 1);
  assert.deepEqual(withCircuit(added.circuits, "p1", null).circuits, {});
  assert.ok(withCircuit({}, "p1", { steps: [{ name: "" }] }).error);

  const ir = src("lib/internalReview.js");
  assert.match(ir, /ruleForAccount\(\{ \.\.\.rest, circuits \}, userId\)/);
  assert.match(ir, /return \(await reviewRuleFor\(userId\)\)\.required/);
  const st = src("app/api/agency/review-settings/route.js");
  assert.match(st, /body\.account !== undefined\) return patchAccountCircuit/);
  assert.match(st, /n'appartient pas à l'organisation/);
  assert.match(src("app/api/agency/queue/route.js"), /ruleForAccount\(rule, d\.user\.id\)/);

  const prisma = src("prisma/schema.prisma");
  for (const col of ["reviewCircuits Json?", "coachShare String?", "aiKeysReadOnly Boolean @default(false)"]) assert.ok(prisma.includes(col), col);

  const coach = src("app/api/agency/org-coach/route.js");
  assert.match(coach, /!admin && !shared/);
  assert.match(coach, /scope !== `person:\$\{auth\.userId\}`/);
  assert.match(coach, /export async function PATCH/);
  assert.match(src("app/api/auth/me/route.js"), /agencyCoachShared/);

  assert.match(src("app/api/agency/security/route.js"), /aiKeysReadOnly/);
  assert.match(src("app/api/mcp/route.js"), /if \(m\?\.agency\?\.aiKeysReadOnly\) auth\.write = false/);
  const p = src("app/app/page.js");
  for (const id of ["wf-target", "wf-account-mode", "coach-share", "security-ai-keys"]) assert.ok(p.includes(`data-testid="${id}"`), id);
});

test("paquet B : validation par une personne extérieure, lien privé", async () => {
  const wf = await import("../lib/reviewWorkflowCore.js");
  const core = await import("../lib/externalReviewCore.js");
  const ok = wf.normalizeWorkflow({ steps: [
    { id: "a", name: "Relecture", role: "validator", userIds: [], mode: "any", condition: "always" },
    { id: "j", name: "Juridique", role: "external", externalId: "ext1", userIds: ["u1"], mode: "all", condition: "figures" },
  ] });
  assert.equal(ok.workflow.steps[1].externalId, "ext1");
  assert.deepEqual(ok.workflow.steps[1].userIds, [], "une étape extérieure n'a pas de membres désignés");
  assert.equal(ok.workflow.steps[1].mode, "any");
  assert.match(wf.normalizeWorkflow({ steps: [{ name: "Juridique", role: "external" }] }).error, /désignez la personne extérieure/);
  const step = ok.workflow.steps[1];
  assert.equal(wf.canApproveStep(step, { userId: "u1", role: "owner" }, []), false, "aucun membre ne valide une étape extérieure");
  assert.equal(wf.canApproveStep(ok.workflow.steps[0], { userId: "u1", role: "validator" }, []), true);

  // L'étape en cours doit être confiée à CETTE personne
  const draft = { text: "Nous avons gagné 120 clients", reviewFlow: null };
  assert.equal(core.stepFor(ok.workflow, draft, "ext1"), null, "la première étape (interne) n'est pas terminée");
  const d2 = { ...draft, reviewFlow: wf.addApproval(draft, ok.workflow.steps[0], "u1") };
  assert.equal(core.stepFor(ok.workflow, d2, "ext1").step.id, "j");
  assert.equal(core.stepFor(ok.workflow, d2, "autre"), null, "une autre personne extérieure n'y accède pas");
  const d3 = { ...draft, text: "Sans chiffre", reviewFlow: wf.addApproval({ ...draft, text: "Sans chiffre" }, ok.workflow.steps[0], "u1") };
  assert.equal(core.stepFor(ok.workflow, d3, "ext1"), null, "l'étape conditionnelle ne s'applique pas");
  // Approbation de la personne extérieure : comptée, circuit terminé
  const d4 = { ...d2, reviewFlow: wf.addApproval(d2, step, wf.externalActor("ext1")) };
  assert.equal(wf.evaluate(ok.workflow, d4).complete, true);

  // Lien : jeton long, expiration, révocation
  assert.ok(core.isExternalToken(core.newExternalToken()));
  assert.equal(core.isExternalToken("abc"), false);
  const now = new Date("2026-12-19T10:00:00Z");
  assert.equal(core.linkState({ expiresAt: core.expiryFrom(now) }, now), "active");
  assert.equal(core.linkState({ expiresAt: new Date("2026-12-01") }, now), "expired");
  assert.equal(core.linkState({ revokedAt: now }, now), "revoked");
  assert.equal(core.linkState(null, now), "unknown");

  // Routes publiques : contrôle refait à chaque décision, journal, limitation de débit, commentaire obligatoire
  const act = src("app/api/relecture/[token]/[draftId]/route.js");
  assert.match(act, /rateLimit\(`relecture-act:/);
  assert.match(act, /stepFor\(rule\.workflow, draft, reviewer\.id\)/);
  assert.match(act, /user: \{ agencyId: reviewer\.agencyId \}/, "le post doit appartenir à l'organisation de la personne");
  assert.match(act, /kind: "post_external_validated"/);
  assert.match(act, /kind: "post_external_changes"/);
  assert.match(act, /Précisez ce qu'il faut modifier/);
  const list = src("app/api/relecture/[token]/route.js");
  assert.match(list, /postsForReviewer\(reviewer\)/);
  assert.match(list, /status: state === "unknown" \? 404 : 410/);
  for (const k of ["post_external_validated", "post_external_changes", "external_reviewer_added", "external_reviewer_revoked", "external_reviewer_renewed"]) assert.match(src("lib/auditKinds.js"), new RegExp(k));
  assert.match(src("lib/emailKinds.js"), /relecture-externe/);
  assert.match(src("app/robots.js"), /\/relecture\//);
  assert.match(src("app/relecture/[token]/layout.js"), /index: false/);
  // Gestion : droit de configuration, jeton jamais dans la liste publique, circuit refusé si la personne est révoquée
  const adm = src("app/api/agency/external-reviewers/route.js");
  assert.match(adm, /can\(auth\.role, "review\.configure"\)/);
  assert.match(adm, /revokedAt: new Date\(\)/);
  assert.match(src("app/api/agency/review-settings/route.js"), /la personne extérieure désignée n'existe plus/);
  assert.match(src("app/api/agency/posts/[id]/review/route.js"), /review_external/);
  assert.match(src("lib/reviewReminders.js"), /notifyExternalStep\(agencyId, step\.externalId, agencyName\)/);
  assert.match(src("prisma/schema.prisma"), /model ExternalReviewer \{/);
  const p = src("app/app/page.js");
  for (const id of ["external-reviewers", "wf-external-pick", "external-add"]) assert.ok(p.includes(`data-testid="${id}"`), id);
});

test("Connaissance : droits d'usage des sources (levée du gel validée par Jacques le 19 décembre 2026)", async () => {
  const a = await import("../lib/knowledgeAudience.js").catch(() => null);
  // Le module touche la base : on teste la logique pure par lecture du code si l'import échoue (module @prisma/client absent de l'environnement)
  const text = src("lib/knowledgeAudience.js");
  assert.match(text, /owner" \|\| role === "admin"\) return \["all", "authors", "admins"\]/);
  assert.match(text, /editor" \|\| role === "member"\) return \["all", "authors"\]/);
  assert.match(text, /return \["all"\];/);
  if (a) {
    assert.deepEqual(a.audiencesForRole("reader"), ["all"]);
    assert.deepEqual(a.audiencesForRole("validator"), ["all"]);
    assert.deepEqual(a.audiencesForRole("editor"), ["all", "authors"]);
    assert.deepEqual(a.audiencesForRole("admin"), ["all", "authors", "admins"]);
    assert.equal(a.canManageAudience("editor"), false);
    assert.equal(a.canManageAudience("owner"), true);
  }
  // Sélection : sans droits transmis, comportement historique ; avec, filtre sur l'audience
  const k = src("lib/knowledge.js");
  assert.match(k, /export function sourceScope\(contextId = null, momentId = null, audiences = null\)/);
  assert.match(k, /Array\.isArray\(audiences\) \? \{ AND: \[scope, \{ audience: \{ in: audiences \} \}\] \} : scope/);
  assert.match(k, /sourceScope\(contextId, momentId, audiences\)/);
  // Chemins interactifs : droits de la personne connectée ; chemins automatiques : sources ouvertes à toute l'équipe seulement
  for (const f of ["app/api/generate/route.js", "app/api/figures/route.js", "app/api/knowledge/suggest/route.js", "app/api/generate/context/route.js"]) assert.match(src(f), /audiencesForRequest\(req\)/, f);
  for (const f of ["lib/campaign.js", "lib/advisorRoute.js", "lib/datalakeBlock.js", "lib/datalakeEngine.js", "lib/languageStore.js"]) assert.match(src(f), /AUTOMATIC_AUDIENCES/, f);
  // Routes de gestion des sources : on ne lit, modifie, supprime ni relit que ce à quoi on a droit
  assert.match(src("app/api/knowledge/route.js"), /audience: \{ in: audiences \}/);
  assert.match(src("app/api/knowledge/[id]/route.js"), /audience: \{ in: audiences \}/);
  assert.match(src("app/api/knowledge/[id]/reanalyze/route.js"), /audience: \{ in: audiences \}/);
  assert.match(src("app/api/knowledge/route.js"), /addedById: actor\.userId/);
  const org = src("app/api/agency/knowledge/route.js");
  assert.match(org, /canManageAudience\(auth\.role\)/);
  assert.match(org, /kind: "knowledge_audience_changed"/);
  assert.match(src("lib/auditKinds.js"), /knowledge_audience_changed/);
  const prisma = src("prisma/schema.prisma");
  assert.ok(prisma.includes('audience  String   @default("all")') && prisma.includes("addedById String?"));
  const p = src("app/app/page.js");
  for (const id of ["org-knowledge", "knowledge-table", "knowledge-audience", "knowledge-account"]) assert.ok(p.includes(`data-testid="${id}"`), id);
  assert.ok(p.includes('{ id: "org-knowledge", label: "Connaissance"'));
});

test("temps par étape du circuit", async () => {
  const { stepTimes, summarizeReviewStats } = await import("../lib/orgReviewStatsCore.js");
  const t0 = new Date("2026-12-01T08:00:00Z");
  const at = (h) => new Date(t0.getTime() + h * 3600000).toISOString();
  const post = (id, a, b) => ({ d: { id, reviewRequestedAt: t0, reviewFlow: { approvals: [{ step: "relecture", at: at(a), by: "u1" }, { step: "juridique", at: at(b), by: "ext:1" }] } } });
  const rows = Array.from({ length: 8 }, (_, i) => post(`p${i}`, 2 + i, 10 + i)); // relecture 2..9 h, juridique : 8 h chacune
  const r = stepTimes(rows, { relecture: "Relecture", juridique: "Juridique" }, ["relecture", "juridique"]);
  assert.deepEqual(r.map((x) => x.name), ["Relecture", "Juridique"]);
  assert.equal(r[0].medianHours, 5.5);
  assert.equal(r[1].medianHours, 8);
  assert.equal(r[0].enough, true);
  assert.equal(stepTimes(rows.slice(0, 3), {}, [])[0].enough, false, "sous 8 posts : pas de temps affiché");
  assert.deepEqual(stepTimes([{ d: { id: "x", reviewRequestedAt: t0, reviewFlow: null } }]), []);
  // urgence exclue : un post validé en urgence n'entre pas dans les temps par étape
  const d = (id) => ({ id, userId: "a", target: "person", status: "programmé", text: "x", reviewState: "approved", reviewRequestedAt: t0, reviewedAt: at(12), reviewFlow: { approvals: [{ step: "s", at: at(3), by: "u" }] } });
  const out = summarizeReviewStats({ drafts: [d("n"), d("u")], events: [{ kind: "post_urgent_validated", targetId: "u", actorId: "adm", at: at(12) }], days: 365, now: new Date("2026-12-10T00:00:00Z"), stepNames: { s: "Seule" } });
  assert.equal(out.steps[0].n, 1);
  assert.equal(out.steps[0].name, "Seule");
  const p = src("app/app/page.js");
  assert.ok(p.includes('data-testid="rs-steps"'));
  assert.match(src("lib/orgReviewStats.js"), /reviewFlow: true/);
});

test("création d'une page Entreprise : l'assistant de configuration reste dans l'interface, avec sa charte", () => {
  const p = src("app/app/page.js");
  // L'assistant s'affiche dans le menu et l'en-tête de l'interface (plus d'écran à part) pour l'offre Entreprise
  assert.match(p, /const embedWizard = orgPageSpace && !profile\?\.onboardedAt && setupOpen;/);
  assert.match(p, /!impersonating\?\.support && !orgPageSpace\) \{\s*return \(\s*<OnboardingWizard/);
  assert.match(p, /\{embedWizard && view === "dashboard" \? \(\s*<main[^>]*>\s*<OnboardingWizard\s+embedded/);
  assert.ok(p.includes('"page-setup"') && p.includes('data-testid="page-setup-title"'));
  // Autres offres : l'assistant plein écran reste tel quel (logo, carte centrée)
  assert.match(p, /\{!embedded && \(\s*<div className="flex items-center justify-center gap-2 mb-5">\s*<BrandMark/);
  // Charte de l'interface Entreprise : teintes de l'assistant remplacées
  const css = p.slice(p.indexOf("const ORG_EMBED_CSS"), p.indexOf("function OnboardingWizard("));
  for (const c of ["C2456F", "9E3157", "2E1F33", "FCF8F5"]) assert.ok(css.includes(c), c);
  assert.ok(css.includes("#ff5a5f") && css.includes("#1b2a4a"));
});

test("Espace page Entreprise : plus de vocabulaire « client »", () => {
  const src = readFileSync(new URL("../app/app/page.js", import.meta.url), "utf8");
  for (const s of ['V("Mode client", "Page ouverte")', 'V("Connecter LinkedIn", "Connecter la page LinkedIn")', "Changer de page", "Revenir à mes pages"]) {
    assert.ok(src.includes(s) || src.includes(s.replace(/"/g, "'")), s);
  }
});

test("Assistant intégré : « Terminer » désactivé paraît désactivé et un indice s'affiche", () => {
  const page = src("app/app/page.js");
  assert.ok(page.includes(".org-embed button:disabled{background-color:#d1d5db"));
  assert.ok(page.includes('data-testid="wizard-person-hint"'));
});

test("Création de page en un geste : carte « À configurer », assistant à la demande, copie d'une page", () => {
  const page = src("app/app/page.js");
  assert.ok(page.includes("const orgPageSpace = ORG_PAGES_VOCAB && clientMode && !user.isSuperAdmin;"));
  assert.ok(page.includes("const embedWizard = orgPageSpace && !profile?.onboardedAt && setupOpen;"));
  assert.ok(page.includes("&& !impersonating?.support && !orgPageSpace) {"));
  assert.ok(page.includes('data-testid="page-setup-card"') && page.includes('data-testid="page-setup-start"'));
  assert.ok(page.includes('data-testid="new-page-copy"') && page.includes("sources={clients}"));
  const api = src("app/api/agency/clients/route.js");
  assert.ok(api.includes("copyFrom") && api.includes("agencyId: auth.agencyId }"));
  assert.ok(api.includes("base.businessDescription") && !api.includes("base.writingProfile"));
});

test("Entreprise : le profil de rédaction n'est plus dans Membres et rôles ; chaque page peut reprendre celui d'une autre", () => {
  const page = src("app/app/page.js");
  assert.ok(page.includes('{section === "team" && !ORG_PAGES_VOCAB && <AgencyWritingMaster'));
  assert.ok(page.includes("function CopyVoiceFromPage(") && page.includes('data-testid="copy-voice-run"'));
  assert.ok(page.includes("<CopyVoiceFromPage pageId={pageId}") && page.includes("pageId={impersonating?.id ?? null}"));
  assert.ok(page.includes('"ne voit que les pages qui lui sont affectées'));
  const api = src("app/api/agency/clients/[id]/writing-profile/route.js");
  assert.ok(api.includes("requireAgency") && api.includes("ownClient") && !api.includes("export async function PUT"));
});

test("Facturation Entreprise : une seule offre, support prioritaire inclus, plus de bandeau en double", () => {
  const page = src("app/app/page.js");
  assert.ok(page.includes('currentPlan === "entreprise" ? ["entreprise"]'));
  assert.ok(!page.includes('data-testid="entreprise-subscribe"'));
  assert.ok(page.includes('data-testid="entreprise-places"') && page.includes('"Support prioritaire"]'));
  assert.equal(PLANS.entreprise.imagesPerMonth, 100);
  assert.equal(PLANS.entreprise.knowledgeSources, 100);
});

test("Entreprise : le lien principal ouvre un vrai tableau de bord (indicateurs, à traiter, une carte par page)", () => {
  const page = src("app/app/page.js");
  assert.ok(page.includes("function OrgPagesDashboard("));
  for (const id of ['data-testid="org-pages-dashboard"', 'data-testid="org-kpis"', 'data-testid="org-todo"', 'data-testid="org-page-card"', 'data-testid="org-new-page"']) assert.ok(page.includes(id), id);
  assert.ok(page.includes('{section === "clients" && ORG_PAGES_VOCAB && ('));
  assert.ok(page.includes('{section === "clients" && !ORG_PAGES_VOCAB && (<>'));
  assert.ok(page.includes('V("Clients", "Tableau de bord")'));
  // l'offre Agence garde son tableau
  assert.ok(page.includes('data-testid="agency-summary"'));
});

test("Entreprise : plus de « agence » dans le menu, le titre du planning et l'écran d'accès suspendu", () => {
  const page = src("app/app/page.js");
  assert.ok(page.includes(`...(user.plan === "entreprise" ? [] : [{ id: "brand-kit", label: "Charte de l'agence"`));
  assert.ok(page.includes(`V("Planning de l'agence", "Planning des pages")`));
  assert.ok(page.includes(`V("L'accès de votre agence est suspendu", "L'accès de votre organisation est suspendu")`));
});

test("Entreprise : écran « Paramètres » (nom, raison sociale, SIRET, TVA, facturation)", async () => {
  const page = src("app/app/page.js");
  assert.ok(page.includes("function OrgSettingsPanel(") && page.includes('data-testid="org-settings-save"'));
  assert.ok(page.includes('{section === "org-settings" && <OrgSettingsPanel'));
  assert.ok(page.includes('{ id: "org-settings", label: "Paramètres"'));
  assert.ok(page.includes('"org-settings": "Paramètres"'));
  const schema = src("prisma/schema.prisma");
  for (const f of ["legalName", "website", "siret", "vatNumber", "billingEmail", "billingAddress"]) assert.match(schema, new RegExp(`${f}\\s+String\\?`), f);
  const api = src("app/api/agency/settings/route.js");
  assert.ok(api.includes('can(auth.role, "security.manage")') && api.includes("org_settings_changed"));
  assert.ok(!/export (const|function) (?!GET|PATCH)/.test(api.replace(/export async function (GET|PATCH)/g, "")), "pas d'export hors GET/PATCH dans une route");
  const { cleanSetting } = await import("../lib/orgSettingsCore.js");
  assert.deepEqual(cleanSetting("name", "  Acme  "), { value: "Acme" });
  assert.ok(cleanSetting("name", "  ").error);
  assert.deepEqual(cleanSetting("siret", "123 456 789 00012"), { value: "12345678900012" });
  assert.ok(cleanSetting("siret", "123").error);
  assert.deepEqual(cleanSetting("vatNumber", "fr 12 345678901"), { value: "FR12345678901" });
  assert.ok(cleanSetting("vatNumber", "12").error);
  assert.deepEqual(cleanSetting("website", "acme.fr"), { value: "https://acme.fr" });
  assert.ok(cleanSetting("billingEmail", "pas-un-mail").error);
  assert.deepEqual(cleanSetting("legalName", ""), { value: null });
});

test("Entreprise : logo de l'organisation (envoi dans Paramètres, affiché en haut à droite)", () => {
  const page = src("app/app/page.js");
  assert.ok(page.includes('data-testid="org-logo-input"') && page.includes('data-testid="org-logo-header"'));
  assert.ok(page.includes('user.plan === "entreprise" && (user.agencyLogoUrl || user.agencyName)'));
  assert.ok(page.includes("onLogo={(url) => setUser((u) => ({ ...u, agencyLogoUrl: url }))}"));
  assert.match(src("prisma/schema.prisma"), /logoUrl\s+String\?\n\}/);
  const me = src("app/api/auth/me/route.js");
  assert.ok(me.includes("agencyLogoUrl:") && me.includes("logoUrl: true"));
  const api = src("app/api/agency/settings/logo/route.js");
  assert.ok(api.includes('can(auth.role, "security.manage")'));
  assert.ok(!api.includes("svg+xml"), "pas de SVG");
  assert.ok(api.includes("2 * 1024 * 1024") && api.includes("crypto.randomBytes(8)"));
  assert.ok(!/export (const|function) (?!GET|PATCH)/.test(api.replace(/export async function (POST|DELETE)/g, "")));
});

test("En-tête Entreprise : nom de l'organisation à côté du logo, un seul titre « Tableau de bord », largeur alignée", () => {
  const page = src("app/app/page.js");
  assert.ok(page.includes('data-testid="org-name-header"') && page.includes('data-testid="org-identity"'));
  const dash = page.slice(page.indexOf("function OrgPagesDashboard("), page.indexOf("function ClientsView("));
  assert.ok(!dash.includes(">Tableau de bord</h2>"), "pas de second titre");
  assert.ok(page.includes('${agencyHome ? "max-w-6xl" : "max-w-5xl"} mx-auto'));
});

test("Entreprise : sélecteur d'espace dans le menu et fil d'Ariane neutre à la place du bandeau jaune", () => {
  const page = src("app/app/page.js");
  assert.ok(page.includes("function OrgScopeSwitcher(") && page.includes('data-testid="org-scope-switcher"'));
  assert.ok(page.includes("{ORG_PAGES_VOCAB && !user.isSuperAdmin && (agencyHome || clientMode) && ("));
  assert.ok(page.includes('{ORG_PAGES_VOCAB && clientMode && (\n        <div className="max-w-5xl mx-auto px-6 mt-3" data-testid="page-breadcrumb">'));
  assert.ok(page.includes("{impersonating && !(ORG_PAGES_VOCAB && clientMode) && ("), "le bandeau jaune reste pour l'Agence et la vue support");
  assert.ok(page.includes('data-testid="crumb-org"'));
  // les deux outils du bandeau restent accessibles dans le fil d'Ariane
  const crumb = page.slice(page.indexOf('data-testid="page-breadcrumb"'), page.indexOf("Bandeau mode client (impersonation agence)"));
  assert.ok(crumb.includes('data-testid="banner-report"'));
  // Entreprise : pas de « lien de validation » de client final (la validation passe par le circuit interne et les relecteurs externes)
  assert.ok(!crumb.includes('data-testid="banner-approval"'));
  const dash = page.slice(page.indexOf("function OrgPagesDashboard("), page.indexOf("function ClientsView("));
  assert.ok(!dash.includes("Lien de validation"));
});

test("Entreprise : à la limite de pages, « Nouvelle page » devient « Plus de pages » avec le formulaire de demande", () => {
  const page = src("app/app/page.js");
  const dash = page.slice(page.indexOf("function OrgPagesDashboard("), page.indexOf("function ClientsView("));
  assert.ok(dash.includes("const atLimit = clients.length >= limit;") && dash.includes("PLANS.entreprise.clients"));
  // la demande reste dans le back office : fenêtre intégrée, pas de départ vers le site commercial
  assert.ok(dash.includes('data-testid="org-more-pages"') && dash.includes("MorePagesDialog") && !dash.includes('href="/contact'));
  assert.ok(page.includes('data-testid="more-pages-dialog"') && page.includes("/api/agency/pages-request"));
  const route = src("app/api/agency/pages-request/route.js");
  assert.ok(route.includes("requireAgency") && route.includes("contactMessage.create") && route.includes("rateLimit"));
  assert.ok(dash.includes('data-testid="org-new-page"'));
  assert.equal(PLANS.entreprise.clients, 5);
  assert.ok(src("app/contact/page.js").includes('["pages", "Plus de pages"'));
});

test("Entreprise : l'assistant et le profil d'une page parlent de la page, à la troisième personne", () => {
  const page = src("app/app/page.js");
  assert.ok(page.includes("const PAGE_STAGE_TEXT = {") && page.includes("const stageFor = (stage, asPage) =>"));
  const txt = page.slice(page.indexOf("const PAGE_STAGE_TEXT = {"), page.indexOf("const stageFor = (stage, asPage) =>"));
  for (const w of ["Identité de la page", "Son entreprise", "Ses contacts", "Sa voix", "Son vocabulaire", "Ses sources", "Son rythme et ses connexions"]) assert.ok(txt.includes(w), w);
  assert.ok(!/\b(vous|votre|vos)\b/i.test(txt.replace("après validation si vous le souhaitez", "")), "aucun « vous » dans les textes d'une page");
  // assistant de configuration (forClient) et écran de profil (pageId) utilisent les textes de la page ; le parcours personnel reste inchangé
  assert.ok(page.includes("stageFor(PROFILE_STAGES.find((s) => s.id === flow[step].stageId), Boolean(forClient))"));
  assert.ok(page.includes("PROFILE_STAGES.map((st) => stageFor(st, Boolean(pageId)))"));
  assert.ok(page.includes('title: "Votre voix"') && page.includes('title: "Vos contacts"'), "textes personnels conservés");
  assert.ok(page.includes("Le copilote connaît la page") && page.includes("Le profil de la page est complet"));
});

test("profil personnel (hors agence) : alerte e-mail quand le relevé quotidien compte plus de commentaires", () => {
  const alert = src("lib/linkedin/profileCommentAlert.js");
  assert.ok(alert.includes("user.agencyId") && alert.includes("return { skipped: \"not-eligible\" }"), "comptes hors agence seulement");
  assert.ok(alert.includes("day: { lt: day }") && alert.includes("first-snapshot"), "comparaison au relevé précédent, rien au premier relevé");
  assert.ok(alert.includes("added <= 0") && alert.includes("profile_comments:${day}"), "uniquement en cas d'augmentation, un message par jour");
  assert.ok(alert.includes("user.emailOptOut") && alert.includes("notifyOwn") && alert.includes("sendPushToUser"));
  assert.ok(alert.includes("catch (e)") && !alert.includes("throw"), "ne lève jamais");
  const stats = src("lib/linkedin/profileStats.js");
  assert.ok(stats.includes("alertProfileComments(userId, { day, comments: a.commentCount })"), "branchée sur le relevé, sans appel LinkedIn de plus");
  assert.ok(stats.indexOf("statSnapshot.upsert") < stats.indexOf("alertProfileComments(userId"));
  assert.ok(src("lib/teamEmails.js").includes('kind: "commentaires-profil"') && src("lib/emailKinds.js").includes('kind: "commentaires-profil"'));
  assert.ok(src("lib/lifecycleEmails.js").includes('profile_comments: "commentaires-profil"'));
});
