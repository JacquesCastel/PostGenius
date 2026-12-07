# G — Architecture commerciale et recommandations UX (révisées)

**Statut : proposition, rien n'est créé.** Intègre vos arbitrages : évolution progressive, URLs conservées, `/agences` enrichie sans doublon « Studio », priorités (Accueil, Produit, Agences, Preuves, Consultants et experts, Démonstrations), page Entreprises orientée recrutement de pilotes, **pas de structure uniforme en neuf sections**, preuves et démonstrations plus tôt, charte et composants conservés. Wireframes approfondis : `G-wireframes-v2.html` (desktop et mobile).

## 1. Ce qui change par rapport au rapport V1
| Point | V1 | V2 (ce document) |
|---|---|---|
| Positionnement | Recentrage « vérifiable » (contesté par vous) | **Territoire = la communication** ; vérifiabilité = axe de différenciation, pas le tout ; 4 couches (document E §1) |
| Pages nouvelles | 6 | **Phase 1 : 2 nouvelles** (`/consultants-experts`, `/demonstrations`) + **`/entreprises`** (légère, pilotes). `/programme-pilote` et `/cas-d-usage` : **repoussées** (contenu pilote intégré à `/entreprises`) |
| Structure des pages | 9 sections identiques | **Progression propre à chaque cible** (§3) |
| Preuves/démos | Section 7 de la page | **Dès le premier tiers** de chaque page segment |
| Entreprises | Gouvernance et pilote | **Recrutement de pilotes** ; aucune promesse de gouvernance collective |
| Signature | — | « L'intelligence de communiquer » **provisoire** : une seule constante, jamais dans les métadonnées ni en dur dans plusieurs fichiers |

## 2. Arborescence révisée
```
/                               Accueil                               (existant, repositionné — priorité 1)
├─ /produit                     Produit, organisé par pôles           (existant — priorité 2)
│   ├─ /produit/methode         Comment l'outil fonctionne            (existant)
│   └─ /produit/verification    Chiffres à vérifier                   (existant)
├─ /scoring                     Contrôle de forme                     (existant)
├─ Pour qui ▾
│   ├─ /agences                 Agences — univers « Studio » (enrichie, pas de page Studio) (existant — priorité 3)
│   ├─ /consultants-experts     NOUVELLE (priorité 5)
│   └─ /entreprises             NOUVELLE, légère : recrutement de pilotes (priorité 7)
├─ /preuves                     Preuves, 4 familles                   (existant — priorité 4)
│   └─ /preuves/test-e4         Test E4 (inchangé dans ses résultats)
├─ /demonstrations              NOUVELLE (priorité 6)
├─ /tarifs                      Tarifs (inchangés)
├─ /blog, /blog/[18]            Blog (URLs inchangées)
├─ /a-propos, /contact          existants
└─ Pied : /securite, /legal ou /mentions-legales /cgu /confidentialite, /privacy-policy
Historiques : /fonctionnalites, /comment-ca-marche  (correction P0, puis décision sur la redirection : document I §2)
Techniques / noindex : /beta, /demo-editoriale, /motion
```
**Expert / Studio / Business** restent des **univers de discours**, jamais des noms d'offres ni d'URL. Table de correspondance publique (sans promesse de plan) : Expert → Essentiel/Pro ; Studio → Agence ; Business → pilote, puis à définir. **Tarifs et quotas inchangés.**

## 3. Parcours et progression argumentative par cible
Principe **pain first** : chaque page s'ouvre sur la douleur supposée de la cible (à confirmer en entretien), puis montre tôt, puis prouve, puis propose. Les douleurs sont des **hypothèses** ; le wording final dépend des entretiens.

| Page | Douleur d'entrée [H] | Progression (dans l'ordre) | Preuve/démo | CTA primaire | CTA secondaire |
|---|---|---|---|---|---|
| **Accueil** | Ce que je sais est dispersé et ce que je publie ressemble à tout le monde | 1 douleur et promesse (territoire communication, signature provisoire) → 2 **exemple fictif conservé (visible dès le premier écran)** → 3 trois portes « Pour qui » → 4 comment ça marche (4 pôles : connaissance, production vérifiée, pilotage, conception) → 5 preuves et limites → 6 offres → 7 FAQ | Exemple fictif + lien Démonstrations dans le hero ; carte preuve E4 en milieu | Essayer sur vos sources (`JOIN_HREF`) | Voir une démonstration |
| **Produit** | Passer de la matière au post sans perdre le fil ni les faits | Chaîne des pôles → chaque pôle (douleur, capacité, **maturité**, limite, lien preuve) → contrôles → sécurité | Étiquette de maturité par pôle ; « Intelligence éditoriale : partielle » assumée | Essayer | Comparer les offres |
| **Agences** | « Ce que nous savons d'un client se perd entre le conseil et la production ; valider à plusieurs est lourd ; la rentabilité d'un compte est floue » | 1 douleurs d'agence → 2 **démonstration scénario agence** (brief → plan validé → production → validation client) → 3 ce que Vercéa fait (contenu actuel conservé) → 4 **ce qui est prouvé / pas encore** (isolation au banc ; rentabilité : à mesurer en pilote) → 5 offre et prix 129 € → 6 expérimentation accompagnée | Démo en 2e bloc ; encart « prouvé / à prouver » en 4e | « Voir l'outil avec vos cas » (`/contact`, segment studio) | Démarrer l'essai |
| **Consultants et experts** | « Mon expertise reste dans des documents que je ne publie pas, ou je publie des contenus génériques » | 1 douleur → 2 **démonstration : une étude devient des prises de parole** (1 minute, exemple fictif) → 3 **fiabilité tôt** (chiffres signalés, E4 avec périmètre) car la crédibilité est le risque d'un expert → 4 singularité (voix, exemples ; mesure non publiée dite) → 5 essai autonome | Démo + preuve dans les deux premiers tiers | Essayer sur vos propres sources | Lire la méthode |
| **Entreprises** (légère) | « Le savoir-faire des experts internes ne se voit pas » | 1 constat → 2 **ce que nous cherchons** : profil de pilote, durée, ce que vous testez → 3 ce que nous mesurons et ne promettons pas (**pas de gouvernance collective**, pas de plan Entreprise, pas de SSO) → 4 sécurité et données (renvois) → 5 candidature | Renvoi démonstration (scénario entreprise étiqueté prospectif) | Candidater au pilote | Parler à l'équipe (`/contact`, segment business) |
| **Démonstrations** | « Je veux voir avant de m'engager » | Choix du scénario → déroulé commenté étape par étape, chaque étape étiquetée **Disponible / Illustration prospective** → ce que la démonstration ne prouve pas → CTA selon cible | La page est la démonstration | Selon scénario | — |
| **Preuves** | « Qu'est-ce qui est démontré, et comment ? » | Légende des niveaux → famille 1 résultats expérimentaux (E4) → famille 2 mécanismes déterministes → famille 3 **travaux futurs (E5–E9, pilote)** explicitement marqués → famille 4 corrections | Page de preuve | Lire E4 | Essayer |

**Démonstrations — contenus.** Scénarios (fictifs préparés, aucune génération en public) : (1) consultant : étude → posts ; (2) agence : plusieurs clients, validation ; (3) entreprise industrielle : savoir-faire d'experts — **étiqueté « Illustration prospective » pour la partie gouvernance**. Seul ce que le produit fait réellement est étiqueté « Disponible ». Le scénario 3 n'est publié qu'avec cette étiquette ou pas du tout (décision [D]).

## 4. Navigation
- **En-tête cible (7 entrées max)** : Produit · **Pour qui ▾** (Agences, Consultants et experts, Entreprises) · Démonstrations · Preuves · Tarifs · Blog · Contact. « À propos » passe au pied.
- **Règle conservée** : un lien n'apparaît que si sa page est ouverte (`lib/siteNav.js`) ; chaque nouvelle page a son interrupteur.
- **Pied** : Produit / Pour qui / Ressources (Preuves, Test E4, Démonstrations, Blog) / Société / Légal.
- **Mobile** : menu replié, « Pour qui » en sous-liste ; CTA primaire collant en bas sur les pages segment.

## 5. Composants et charte
Charte inchangée (couleurs `#C2456F`, `#F6E3E0`, `#EFE4E0`, polices display/sans, rayons 28 px). **Existants réutilisés** : `Shell`, `SousNavProduit`, étiquette `KICK`, `H2`, cartes blanches, pastille d'offre, `details`, bande d'appel rose. **Nouveaux composants (présentation seule, sans donnée)** : `DouleurBloc` (douleur en une phrase), `BandeauStatutPreuve` (niveau A–D / « travail futur »), `EtapeDemo` (étape avec étiquette Disponible/Prospectif), `EncartProuveAProuver`, `CarteScenario`, `CTASegment` (porte `data-segment`). Aucun ne fait appel à l'IA.

## 6. Mesure des parcours (sans CRM ni agent commercial)
Reprend le Lot 03 : événements Umami sans cookie (`cta_segment_click`, `demo_scenario_view`, `demo_scenario_complete`, `contact_submit{segment}`, `pilot_request_submit`, `trial_start{segment}`, `proof_click{niveau}`), `SiteVisit` et `utm_*` existants. **Aucun seuil chiffré avant un mois de données** ; l'apprentissage vient des entretiens.

## 7. Maillage
Accueil → 3 portes + Démonstrations + Preuves. Chaque page segment → Démonstration (scénario correspondant) → Preuves → Tarifs ou candidature. Preuves ↔ Vérification ↔ Scoring ↔ articles du territoire « pertinence, fiabilité et vérification ». Articles → page pilier de leur territoire (3 territoires prioritaires, document I §5). Aucun lien vers une page fermée.

## 8. Risques UX [F/H]
Pages minces si les démonstrations ne sont pas prêtes (→ n'ouvrir `/demonstrations` qu'avec 2 scénarios complets) ; surcharge de l'accueil (→ trois portes, pas trois pages dans la page) ; contradiction entre signature provisoire et métadonnées (→ signature en constante unique) ; confusion univers/offres (→ table de correspondance) ; `/entreprises` promettant plus que le pilote (→ liste explicite de ce qui n'est pas promis).

## 9. Points à arbitrer [D]
a. Scénario entreprise publié (étiqueté) ou différé ? b. `/entreprises` : page autonome ou section de `/contact` au démarrage ? c. Menu « Pour qui » ou lien direct vers chaque page ? d. Place de la signature provisoire (H1, sous-titre, ou absente tant que non validée). e. `/beta` fusionnée avec la candidature au pilote ?
