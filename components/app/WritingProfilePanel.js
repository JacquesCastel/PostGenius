"use client";
// Réglages avancés de rédaction, en trois niveaux (divulgation progressive) :
//   1 · Essentiel : température stylistique, posture d'énonciation, emojis
//   2 · Voix fine : typographie, chute, sourcing strict
//   3 · Charte : graphies imposées, hashtags, expressions interdites
// Les règles sont validées et compilées par lib/writingProfile (pur) ; ce composant ne fait que saisir et enregistrer.
import { useMemo, useState } from "react";
import { DEFAULTS, LIMITS, LANGUAGES, validateWritingProfile, compileWritingProfile, applyWritingRules } from "@/lib/writingProfile/index.js";

const WARMTH = ["Institutionnel", "Posé", "Équilibré", "Direct", "Incarné"];
const WARMTH_HELP = [
  "Phrases longues, le fait d'abord, aucune anecdote ni interpellation.",
  "Professionnel posé, une seule observation concrète.",
  "Alterne phrases courtes et longues, un cas concret.",
  "Phrases courtes, une scène vécue, une adresse au lecteur au plus.",
  "Conversationnel, ancré dans le vécu de l'auteur.",
];
const VOICES = [["je", "Je"], ["nous", "Nous"], ["tierce", "Troisième personne"]];
const ADDRESS_CHOICES = [["", "Pas de consigne"], ["tu", "Tutoiement"], ["vous", "Vouvoiement"]];
const EMOJIS = [["none", "Aucun"], ["symbols", "Symboles seulement (→ •)"], ["moderate", "Quelques emojis"]];
const CLOSINGS = [["reflectiveQuestion", "Une question ouverte"], ["conclusiveStatement", "Une affirmation nette"], ["resourcePointer", "Un renvoi vers une ressource"]];
const HASHTAG_MODES = [["free", "Libres"], ["closedList", "Liste fermée"], ["none", "Aucun"]];
const SAMPLE = "Notre offre est « vraiment » simple — et efficace ! 🚀 Découvrez-la : vercea #vercea #Vercea #motivation #success #b2b";

// Ton historique (pastilles supprimées) ↔ température : le ton reste enregistré (User.tone) pour les écrans et les posts qui le lisent.
const TONE_WARMTH = { Professionnel: 1, Pédagogique: 2, Direct: 3, Inspirant: 3, Storytelling: 4 };
const WARMTH_TONE = ["Professionnel", "Professionnel", "Pédagogique", "Direct", "Storytelling"];
export const warmthFromTone = (tone) => TONE_WARMTH[tone] ?? 2;
export const toneFromWarmth = (w) => WARMTH_TONE[w] ?? "Professionnel";

// Deux habillages : l'application (corail) et l'assistant d'inscription (prune).
const chip = (on, variant = "app") => `px-3 py-1.5 rounded-full text-xs border transition ${on ? (variant === "wizard" ? "bg-[#C2456F] text-white border-[#C2456F]" : "bg-[#ff5a5f] text-white border-[#ff5a5f]") : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"}`;
const input = "w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#ff5a5f]";

const split = (s) => String(s ?? "").split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean);
const tags = (s) => String(s ?? "").split(/[\s,;]+/).filter(Boolean).map((t) => (t.startsWith("#") ? t : `#${t}`));

function initial(profile, seedTone = null) {
  const p = validateWritingProfile(profile ?? {}).profile ?? validateWritingProfile({}).profile;
  return {
    warmth: profile?.tone?.warmth !== undefined || !seedTone ? p.tone.warmth : warmthFromTone(seedTone), voice: p.persona.voice, address: p.persona.address ?? "", entityName: p.persona.entityName ?? "", authorRole: p.persona.authorRole ?? "",
    emoji: p.emoji.policy, emojiMax: p.emoji.maxPerPost, frenchStrict: p.typography.frenchStrict, allowEmDash: p.typography.allowEmDash,
    closing: p.closing.style, resourceLabel: p.closing.resourceLabel ?? "", strict: p.sourcing.strict,
    orthography: p.orthography.map((r) => ({ write: r.write, never: r.neverWrite.join(", ") })),
    hashMode: p.hashtags.mode, hashList: p.hashtags.list.join(" "), hashMax: p.hashtags.max,
    banned: p.bannedPhrases.join("\n"), maxChars: p.length?.defaultMaxChars ?? "",
    inheritance: p.inheritance,
  };
}

// Formulaire → objet à valider (jamais de valeur par défaut inventée ici : le schéma les porte).
function toRaw(f, language) {
  const raw = {
    language: LANGUAGES.includes(language) ? language : "fr",
    tone: { warmth: f.warmth },
    persona: { voice: f.voice, ...(f.address && { address: f.address }), ...(f.entityName.trim() && { entityName: f.entityName.trim() }), ...(f.authorRole.trim() && { authorRole: f.authorRole.trim() }) },
    emoji: { policy: f.emoji, maxPerPost: Number(f.emojiMax) },
    typography: { frenchStrict: f.frenchStrict, allowEmDash: false }, // le moteur supprime toujours le tiret cadratin (règle de la maison) : pas de réglage trompeur
    orthography: f.orthography.filter((r) => r.write.trim() && split(r.never).length).map((r) => ({ write: r.write.trim(), neverWrite: split(r.never) })),
    hashtags: { mode: f.hashMode, list: tags(f.hashList), max: Number(f.hashMax) },
    closing: { style: f.closing, ...(f.resourceLabel.trim() && { resourceLabel: f.resourceLabel.trim() }) },
    sourcing: { strict: f.strict },
    bannedPhrases: split(f.banned),
  };
  if (f.maxChars !== "" && f.maxChars != null) raw.length = { defaultMaxChars: Number(f.maxChars) };
  if (f.inheritance && !f.__master) raw.inheritance = f.inheritance;
  return raw;
}

// Nombre de réglages qui s'écartent des valeurs par défaut, par niveau (pastille « n réglages »).
function counts(f) {
  const d = initial(null);
  const n1 = [f.warmth !== d.warmth, f.voice !== d.voice, f.address !== d.address, f.emoji !== d.emoji].filter(Boolean).length;
  const n2 = [f.frenchStrict !== d.frenchStrict, f.closing !== d.closing, f.strict !== d.strict].filter(Boolean).length;
  const n3 = [f.orthography.length > 0, f.hashMode !== d.hashMode, f.banned.trim() !== "", f.maxChars !== ""].filter(Boolean).length;
  return [n1, n2, n3];
}

// Formulaire ↔ profil : utilisés par les écrans qui enregistrent tout d'un seul bouton (Profil, onboarding).
export const initialWritingForm = (profile, seedTone = null) => initial(profile, seedTone);
export const writingFormToRaw = (form, language) => toRaw(form, language);

function Level({ n, title, subtitle, count, open, onToggle, children }) {
  return (
    <div className="border border-gray-100 rounded-xl bg-white">
      <button type="button" onClick={onToggle} aria-expanded={open} className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left">
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-gray-800">Niveau {n} · {title}</span>
          <span className="block text-xs text-gray-500">{subtitle}</span>
        </span>
        <span className="flex items-center gap-2 shrink-0">
          {count > 0 && <span className="text-[11px] bg-[#ff5a5f]/10 text-[#ff5a5f] rounded-full px-2 py-0.5">{count} réglage{count > 1 ? "s" : ""}</span>}
          <span aria-hidden className="text-gray-400">{open ? "−" : "+"}</span>
        </span>
      </button>
      {open && <div className="px-4 pb-4 space-y-4 border-t border-gray-100 pt-4">{children}</div>}
    </div>
  );
}

const Row = ({ label, help, children }) => (
  <div>
    <p className="text-sm font-medium text-gray-700 mb-1.5">{label}</p>
    {children}
    {help && <p className="text-xs text-gray-400 mt-1.5">{help}</p>}
  </div>
);

const Switch = ({ on, onChange, label, help }) => (
  <label className="flex items-start gap-3 cursor-pointer">
    <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} className="mt-1 accent-[#ff5a5f]" />
    <span><span className="text-sm text-gray-700">{label}</span>{help && <span className="block text-xs text-gray-400">{help}</span>}</span>
  </label>
);

const LOCK_LABELS = [["free", "Libre"], ["suggested", "Suggéré"], ["locked", "Imposé"]];

// Verrou d'une section : l'agence choisit (mode maître) ; le client voit l'état hérité (réglage imposé = non modifiable).
function Guard({ path, mode, locks, setLock, variant, children }) {
  const state = locks?.[path] ?? "free";
  if (mode === "master") {
    return (
      <div className="rounded-lg border border-dashed border-gray-200 p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-gray-400">Pour les clients</span>
          <div className="flex gap-1" role="radiogroup" aria-label={`Verrou ${path}`}>
            {LOCK_LABELS.map(([v, l]) => <button type="button" key={v} role="radio" aria-checked={state === v} onClick={() => setLock(path, v)} className={chip(state === v, variant)}>{l}</button>)}
          </div>
        </div>
        {children}
      </div>
    );
  }
  if (state === "locked") {
    return (
      <fieldset disabled className="space-y-1 opacity-70" data-testid={`locked-${path}`}>
        <p className="text-[11px] text-gray-500">🔒 Imposé par votre agence</p>
        {children}
      </fieldset>
    );
  }
  return (
    <div>
      {state === "suggested" && <p className="text-[11px] text-gray-400 mb-1">Suggéré par votre agence : vous pouvez l'adapter.</p>}
      {children}
    </div>
  );
}

// Deux usages : autonome (mode maître de l'agence : son propre bouton d'enregistrement) ou contrôlé (`form` + `onFormChange` : l'écran parent
// enregistre tout d'un seul bouton, aucun bouton ici). `essential` n'affiche que le niveau 1 (inscription).
export default function WritingProfilePanel({ profile, language, showToast, mode = "self", masterLocks = null, onSaveMaster = null, form = null, onFormChange = null, onReset = null, essential = false, variant = "app" }) {
  const controlled = form != null;
  const [fLocal, setFLocal] = useState(() => ({ ...initial(profile), ...(mode === "master" ? { __master: true } : {}) }));
  if (!controlled && mode !== "master") throw new Error("WritingProfilePanel : fournir `form` et `onFormChange`, ou mode=\"master\"");
  const f = controlled ? form : fLocal;
  const [open, setOpen] = useState([true, false, false]);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const set = (k, v) => { if (controlled) onFormChange?.({ ...form, [k]: v }); else { setFLocal((x) => ({ ...x, [k]: v })); setDirty(true); } };
  const [locks, setLocks] = useState(masterLocks ?? {});
  const setLock = (path, v) => { setLocks((l) => ({ ...l, [path]: v })); setDirty(true); };
  // Client lié à un profil maître : verrous hérités (enregistrés dans son propre profil)
  const inherited = mode === "master" ? locks : profile?.inheritance?.locks ?? {};
  const G = (path, children) => <Guard path={path} mode={mode} locks={inherited} setLock={setLock} variant={variant}>{children}</Guard>;
  const master = mode === "master";

  const raw = useMemo(() => toRaw(f, language), [f, language]);
  const check = useMemo(() => validateWritingProfile(raw), [raw]);
  const compiled = useMemo(() => { try { return check.ok ? compileWritingProfile(raw) : ""; } catch (e) { return `⚠ ${e.message}`; } }, [check, raw]);
  const demo = useMemo(() => (check.ok ? applyWritingRules(SAMPLE, check.profile) : null), [check]);
  const [n1, n2, n3] = counts(f);
  const toggle = (i) => setOpen((o) => o.map((v, j) => (j === i ? !v : v)));

  const saveMaster = async () => {
    setSaving(true);
    try { await onSaveMaster?.(raw, locks); setDirty(false); } catch (e) { showToast?.(e.message); } finally { setSaving(false); }
  };
  const setRule = (i, k, v) => set("orthography", f.orthography.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

  return (
    <section id="field-writingProfile" className="space-y-3" data-testid="writing-profile-panel">
      <div>
        <p className="text-sm font-medium text-gray-700">{master ? "Profil de rédaction maître de l'agence" : essential ? "Votre façon d'écrire" : "Réglages de rédaction"}</p>
        <p className="text-xs text-gray-500">{master ? "Copié dans chaque nouvel espace client. Pour chaque réglage : Libre (aucune attente), Suggéré (le client peut l'adapter) ou Imposé (non modifiable)." : "Ces règles s'ajoutent à vos consignes ci-dessus. Certaines sont garanties après génération : le texte est corrigé automatiquement."}</p>
      </div>

      <Level n={1} title="L'essentiel" subtitle="Température, posture, emojis" count={n1} open={open[0]} onToggle={() => toggle(0)}>
        {G("tone", <Row label={`Température : ${WARMTH[f.warmth]}`} help={WARMTH_HELP[f.warmth]}>
          <input type="range" min="0" max="4" step="1" value={f.warmth} onChange={(e) => set("warmth", Number(e.target.value))} className="w-full accent-[#ff5a5f]" aria-label="Température stylistique" />
          <div className="flex justify-between text-[11px] text-gray-400"><span>Institutionnel · analytique</span><span>Incarné · conversationnel</span></div>
        </Row>)}
        {G("persona", <Row label="Qui parle ?">
          <div className="flex flex-wrap gap-1.5">{VOICES.map(([v, l]) => <button type="button" key={v} onClick={() => set("voice", v)} className={chip(f.voice === v, variant)}>{l}</button>)}</div>
          {f.voice !== "je" && (
            <input value={f.entityName} onChange={(e) => set("entityName", e.target.value)} maxLength={LIMITS.entityName} placeholder={f.voice === "tierce" ? "Nom à employer (obligatoire), ex : CANTEVEL Conseil" : "Nom de l'organisation (facultatif)"} className={`${input} mt-2`} />
          )}
          <p className="text-xs text-gray-500 mt-3 mb-1.5">Comment vous adressez-vous au lecteur ?</p>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Adresse au lecteur">
            {ADDRESS_CHOICES.map(([v, l]) => <button type="button" key={v || "none"} role="radio" aria-checked={f.address === v} onClick={() => set("address", v)} className={chip(f.address === v, variant)}>{l}</button>)}
          </div>
        </Row>)}
        {G("emoji", <Row label="Emojis">
          <div className="flex flex-wrap gap-1.5">{EMOJIS.map(([v, l]) => <button type="button" key={v} onClick={() => set("emoji", v)} className={chip(f.emoji === v, variant)}>{l}</button>)}</div>
          {f.emoji === "moderate" && (
            <label className="text-xs text-gray-500 mt-2 flex items-center gap-2">Au plus
              <input type="number" min="1" max={LIMITS.emojiMax} value={f.emojiMax} onChange={(e) => set("emojiMax", e.target.value)} className="w-16 border border-gray-200 rounded-lg px-2 py-1 text-sm" /> par post
            </label>
          )}
        </Row>)}
      </Level>

      {!essential && <>
      <Level n={2} title="Voix fine" subtitle="Typographie, chute, sourcing" count={n2} open={open[1]} onToggle={() => toggle(1)}>
        <p className="text-xs text-gray-500">Le tiret cadratin (—) est toujours supprimé : c'est l'un des signes les plus repérables d'un texte généré.</p>
        {language === "fr" || !language ? G("typography", (
          <Switch on={f.frenchStrict} onChange={(v) => set("frenchStrict", v)} label="Typographie française stricte" help="Guillemets « », espace insécable avant ; ! ? :, points de suspension en un seul caractère." />
        )) : null}
        {G("closing", <Row label="Comment finir un post ?">
          <div className="flex flex-wrap gap-1.5">{CLOSINGS.map(([v, l]) => <button type="button" key={v} onClick={() => set("closing", v)} className={chip(f.closing === v, variant)}>{l}</button>)}</div>
          {f.closing === "resourcePointer" && <input value={f.resourceLabel} onChange={(e) => set("resourceLabel", e.target.value)} maxLength={LIMITS.resourceLabel} placeholder="ex : notre guide, en commentaire" className={`${input} mt-2`} />}
        </Row>)}
        {G("sourcing", <Switch on={f.strict} onChange={(v) => set("strict", v)} label="Sourcing strict" help="Aucun fait, chiffre ou exemple absent des connaissances que vous avez fournies. Le post sera plus court, jamais inventé." />)}
      </Level>

      <Level n={3} title="Charte" subtitle="Graphies imposées, hashtags, expressions interdites" count={n3} open={open[2]} onToggle={() => toggle(2)}>
        {G("orthography", <Row label="Graphies imposées" help="Ex : écrire « Vercéa », jamais « Vercea ». Appliqué après génération, mot entier, casse respectée.">
          <div className="space-y-2">
            {f.orthography.map((r, i) => (
              <div key={i} className="flex flex-wrap gap-2 items-center">
                <input value={r.write} onChange={(e) => setRule(i, "write", e.target.value)} placeholder="Toujours écrire" maxLength={LIMITS.term} className={`${input} flex-1 min-w-[8rem]`} />
                <input value={r.never} onChange={(e) => setRule(i, "never", e.target.value)} placeholder="Jamais : variante1, variante2" className={`${input} flex-1 min-w-[10rem]`} />
                <button type="button" onClick={() => set("orthography", f.orthography.filter((_, j) => j !== i))} className="text-xs text-gray-400 hover:text-red-500" aria-label="Retirer cette règle">Retirer</button>
              </div>
            ))}
            {f.orthography.length < LIMITS.orthography && <button type="button" onClick={() => set("orthography", [...f.orthography, { write: "", never: "" }])} className="text-xs text-[#ff5a5f]">+ Ajouter une graphie</button>}
          </div>
        </Row>)}
        {G("hashtags", <Row label="Hashtags">
          <div className="flex flex-wrap gap-1.5">{HASHTAG_MODES.map(([v, l]) => <button type="button" key={v} onClick={() => set("hashMode", v)} className={chip(f.hashMode === v, variant)}>{l}</button>)}</div>
          {f.hashMode === "closedList" && <textarea rows={2} value={f.hashList} onChange={(e) => set("hashList", e.target.value)} placeholder="#Vercea #B2B (la casse saisie est imposée)" className={`${input} mt-2`} />}
          {f.hashMode !== "none" && (
            <label className="text-xs text-gray-500 mt-2 flex items-center gap-2">Au plus
              <input type="number" min="0" max={LIMITS.hashtagMax} value={f.hashMax} onChange={(e) => set("hashMax", e.target.value)} className="w-16 border border-gray-200 rounded-lg px-2 py-1 text-sm" /> hashtags
            </label>
          )}
        </Row>)}
        {G("bannedPhrases", <Row label="Expressions interdites" help="Une par ligne. Signalées si elles apparaissent, jamais réécrites en silence.">
          <textarea rows={3} value={f.banned} onChange={(e) => set("banned", e.target.value)} placeholder={"game-changer\nrévolutionnaire"} className={input} />
        </Row>)}
        {G("length", <Row label="Longueur maximale (caractères)" help="Laissez vide pour garder la longueur par défaut du profil.">
          <input type="number" min={LIMITS.maxChars[0]} max={LIMITS.maxChars[1]} value={f.maxChars} onChange={(e) => set("maxChars", e.target.value)} className="w-32 border border-gray-200 rounded-lg px-3 py-2 text-sm" />
        </Row>)}
      </Level>
      </>}

      {!check.ok && (
        <ul className="text-xs text-red-600 list-disc pl-5" role="alert" data-testid="writing-profile-errors">{check.errors.map((e) => <li key={e}>{e}</li>)}</ul>
      )}

      {check.ok && !essential && (
        <details className="text-xs text-gray-600">
          <summary className="cursor-pointer text-gray-500">Voir ce qui est envoyé à l'IA et corrigé après génération</summary>
          <div className="mt-2 space-y-2">
            <pre className="whitespace-pre-wrap bg-gray-50 border border-gray-100 rounded-lg p-3 max-h-64 overflow-auto">{compiled}</pre>
            {demo && (
              <div className="bg-gray-50 border border-gray-100 rounded-lg p-3 space-y-1">
                <p className="text-gray-400">Exemple de correction automatique</p>
                <p className="line-through text-gray-400 break-words">{SAMPLE}</p>
                <p className="break-words">{demo.text}</p>
              </div>
            )}
          </div>
        </details>
      )}

      {master ? (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={saving || !check.ok || !dirty} onClick={saveMaster} className="px-4 py-2 rounded-lg bg-[#ff5a5f] text-white text-sm font-medium disabled:opacity-40" data-testid="writing-profile-save">
            {saving ? "Enregistrement…" : "Enregistrer le profil maître"}
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400">
          {essential && <span>Plus de réglages (typographie, chute, hashtags, graphies…) dans Paramètres, étape « Votre voix ».</span>}
          {onReset && (profile || n1 + n2 + n3 > 0) && <button type="button" onClick={onReset} className="text-gray-500 hover:text-red-500" data-testid="writing-profile-reset">Réinitialiser ces réglages</button>}
        </div>
      )}
    </section>
  );
}
