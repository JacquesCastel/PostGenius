// Contrôle de bout en bout : ce qui part au modèle quand un post est rédigé pour une entreprise (thématique, page, profil personnel).
// Le vrai moteur (app/api/generate/route.js) est exécuté ; seuls la base et l'appel Anthropic sont remplacés. Lancer : node --test scripts/generation-company-context.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { loadModule, fakeReq } from "./_harness.mjs";
import { overlayProfile } from "../lib/contextOverlay.js";
import { publishVoiceBlock } from "../lib/publishVoice.js";
import { writingRulesPrompt } from "../lib/linkedinRules.js";
import * as W from "../lib/writingProfile/index.js";
import * as rules from "../lib/linkedinRules.js";

process.env.ANTHROPIC_API_KEY = "test";

async function promptFor({ writingProfile, ctx = null, publishAs = null, brandVoice = "" }) {
  const wp = W.validateWritingProfile(writingProfile).profile;
  const user = { headline: "Fondateur", styleNotes: W.compileStyleNotes(wp), companyName: "Wharf", brandVoice, editorialLine: "", businessDescription: "", targetAudience: "", market: "", commGoals: "", postLanguage: "fr", styleExamples: null };
  let sent = null;
  globalThis.fetch = async (_u, init) => { sent = JSON.parse(init.body); return { ok: true, json: async () => ({ content: [{ text: JSON.stringify({ text: "Un post.", extra: null }) }], usage: {} }), text: async () => "" }; };
  const route = await loadModule("app/api/generate/route.js", {
    prisma: { user: { findUnique: async () => user } },
    stubs: {
      ...rules,
      // Modules sans effet sur ce contrôle (remplacés par des valeurs neutres)
      REFINE_CHAT_JSON: "", REFINE_CHAT_INSTRUCTION: "", historyBlock: () => "", cleanRefineChat: () => null, normalizeVideoExtra: (x) => x,
      normalizeLanguage: () => "fr", languageInstruction: () => "", systemPromptFor: (s) => s, normalizeMood: () => null, moodInstruction: () => "",
      cleanSource: () => null, sourceBlock: () => "", cleanPostContext: () => null, postContextBlock: () => "", audienceLine: () => "",
      usedSources: () => [], numberBase: () => ({}), stripAiDashes: (t) => t, stripAiDashesIn: (x) => x,
      getUserId: async () => "u1", checkAccess: async () => ({ ok: true }), getRemarks: async () => [], remarksPromptBlock: () => "",
      elementsFor: async () => [], languageBlock: () => "", memoryFor: async () => ({ block: "" }), styleExamplesFor: async () => "",
      knowledgeFor: async () => ({ block: "", picked: [] }), getContextFor: async () => ctx, getMomentFor: async () => null, momentBlock: () => "",
      overlayProfile, publishVoiceBlock, logUsage: () => {}, repairAiTells: async ({ text }) => text,
    },
  });
  const res = await route.POST(fakeReq({ theme: "Le design narratif", expertise: "Design de marque", tone: "Direct", type: "simple", maxChars: 1300, ...(ctx ? { contextId: ctx.id } : {}), ...(publishAs ? { publishAs } : {}) }));
  return { status: res.status, body: res.body, prompt: sent?.messages?.[0]?.content ?? "" };
}

const WP = { persona: { voice: "nous", entityName: "Wharf" }, emoji: { policy: "none" }, vocabulary: [{ term: "récit de transition" }, { term: "design narratif" }] };
const COMPANY = { id: "c1", name: "Belvante", kind: "company", role: "", website: "", businessDescription: "Usinage", targetAudience: "", market: "", commGoals: "", brandVoice: "Sobre et précis.", themes: "", editorialLine: "" };

test("thématique d'entreprise : la voix, le vocabulaire et la hiérarchie de la personne arrivent au modèle", async () => {
  const { status, body, prompt } = await promptFor({ writingProfile: WP, ctx: COMPANY, publishAs: { kind: "person" } });
  assert.equal(status, 200, JSON.stringify(body));
  assert.match(prompt, /Entreprise \/ marque : Belvante/, "le contexte de l'entreprise est bien posé");
  assert.match(prompt, /ORDRE DE PRIORITÉ STRICT/);
  assert.match(prompt, /première personne du pluriel/);
  assert.match(prompt, /VOCABULAIRE DE L'AUTEUR/);
  assert.match(prompt, /« récit de transition », « design narratif »/);
});

test("page entreprise + posture « je » (défaut) : la voix de la marque prime, une seule consigne de personne reste applicable", async () => {
  const { prompt } = await promptFor({ writingProfile: { persona: { voice: "je" } }, ctx: COMPANY, publishAs: { kind: "org", pageName: "Belvante" } });
  assert.match(prompt, /première personne du singulier[^\n]*Seule exception : pour un post publié sur une page entreprise/);
  assert.match(prompt, /OÙ CE POST SERA PUBLIÉ : la PAGE ENTREPRISE « Belvante »[\s\S]*première personne du pluriel/);
});

test("profil personnel + posture « nous » : la posture prime sur le « je » du moteur", async () => {
  const { prompt } = await promptFor({ writingProfile: WP, publishAs: { kind: "person" } });
  assert.match(prompt, /prime sur toute consigne « OÙ CE POST SERA PUBLIÉ »/);
  assert.ok(prompt.indexOf("prime sur toute consigne") < prompt.indexOf("OÙ CE POST SERA PUBLIÉ : le PROFIL PERSONNEL"), "la priorité est énoncée avant la consigne du moteur");
});

test("autre entreprise que celle de la posture : on écrit au nom de l'entreprise du post, pas de celle du profil", async () => {
  const { prompt } = await promptFor({ writingProfile: { persona: { voice: "nous", entityName: "Wharf" } }, ctx: COMPANY, publishAs: { kind: "org", pageName: "Belvante" } });
  assert.match(prompt, /au nom de Wharf\.[^\n]*Si ce post est écrit pour une autre entreprise que celle-ci \(voir « Entreprise \/ marque » plus loin\), écris au nom de cette entreprise/);
  assert.match(prompt, /Entreprise \/ marque : Belvante/);
  const t = (await promptFor({ writingProfile: { persona: { voice: "tierce", entityName: "Wharf" } }, ctx: COMPANY })).prompt;
  assert.match(t, /en nommant Wharf\.[^\n]*nomme cette entreprise/);
});

test("vocabulaire : transmis tel quel avec le contexte d'une entreprise ; un terme interdit n'est jamais transmis", async () => {
  const { prompt } = await promptFor({ writingProfile: { ...WP, bannedPhrases: ["design narratif"] }, ctx: COMPANY });
  const vocab = prompt.slice(prompt.indexOf("<<<VOCABULAIRE DE L'AUTEUR"), prompt.indexOf("FIN DU VOCABULAIRE>>>"));
  assert.match(vocab, /« récit de transition »/);
  assert.ok(!vocab.includes("design narratif"));
  assert.match(vocab, /Jamais en bourrage/);
});

test("l'ordre du prompt : règles de la personne (P1) avant les exemples, le contexte d'entreprise et la voix de publication", async () => {
  const { prompt } = await promptFor({ writingProfile: WP, ctx: COMPANY, publishAs: { kind: "org", pageName: "Belvante" } });
  const at = (s) => prompt.indexOf(s);
  assert.ok(at("<<<RÈGLES ÉDITORIALES VERCÉA") > at("Entreprise / marque") && at("<<<RÈGLES ÉDITORIALES VERCÉA") < at("OÙ CE POST SERA PUBLIÉ"));
  assert.ok(at("<<<VOCABULAIRE DE L'AUTEUR") > at("FIN DES RÈGLES ÉDITORIALES VERCÉA>>>"));
});

test("contrôle avant publication : l'en-tête de hiérarchie du bloc n'est pas lu comme une consigne de tutoiement", async () => {
  const { deriveConsigneRules } = await loadModule("lib/consigneRules.js");
  const rulesFor = (wp) => deriveConsigneRules({ orgVoice: false, sources: [{ origin: "Consignes de style", text: W.withoutHierarchy(W.compileStyleNotes(W.validateWritingProfile(wp).profile)) }], avoid: [], maxChars: 1300, language: "fr" }).map((r) => r.id ?? r.kind);
  assert.ok(!rulesFor({ persona: { voice: "je" } }).includes("address"), "pas de réglage de tutoiement : pas de contrôle");
  assert.ok(rulesFor({ persona: { voice: "je", address: "tu" } }).includes("address"));
  assert.ok(rulesFor({ persona: { voice: "je", address: "vous" } }).includes("address"));
  assert.ok(rulesFor({}).includes("emoji"), "les vraies consignes restent contrôlées");
  // avant la correction : l'en-tête seule déclenchait le contrôle
  const raw = W.compileStyleNotes(W.validateWritingProfile({}).profile);
  assert.ok(/tutoiement/.test(raw) && !/tutoiement/.test(W.withoutHierarchy(raw)));
  const route = (await import("node:fs")).readFileSync(new URL("../app/api/consignes/route.js", import.meta.url), "utf8");
  assert.match(route, /text: withoutHierarchy\(profile\?\.styleNotes\)/);
});
