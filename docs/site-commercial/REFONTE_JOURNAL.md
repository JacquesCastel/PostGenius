# Refonte du site commercial : journal des lots

Branche de référence : `feature/vercea-commercial-website-v2` (créée depuis `main` au commit `0de588b`, après les PR #496 à #501). Aucun développement sur `main`, aucune fusion intermédiaire, aucun déploiement. Prévisualisation : `PREVISUALISATION.md`.

## Interrupteurs (tous absents en production)

| Variable | Effet |
|---|---|
| `SITE_PREVIEW=1` | instance de prévisualisation : tout le nouveau site s'ouvre, le site se déclare non indexable (robots.txt, balise robots, plan du site vide) |
| `SITE_V2=1` | mise en production du nouveau site, d'un geste, sur autorisation explicite uniquement |
| `SITE_CONSULTANTS`, `SITE_DEMOS`, `SITE_ENTREPRISES` | ouverture page par page des nouvelles pages (comme `SITE_PRODUIT`, `SITE_PREUVES`, `SITE_AGENCES` pour les existantes) |

Sans aucun de ces interrupteurs, le rendu public est celui d'avant la refonte (vérifié : nouvelles pages et pages fermées en 404, navigation d'avant, robots.txt d'avant). Le repli des composants clients (écran de connexion) n'est pas modifié.

## S0 — Socle (fait)
- `lib/sitePreview.js`, `lib/siteNouvellesPages.js` ; `lib/siteNav.js` : navigation « Produit · Pour qui · Démonstrations · Preuves · Tarifs · Blog · Contact » (Pour qui : Expert, Agence, Entreprise, seulement les pages ouvertes), pied de page et plan du site.
- `components/SiteHeader.js` : sous-menu « Pour qui » (bureau et téléphone).
- Pages `/consultants-experts`, `/demonstrations`, `/entreprises` : 404 par défaut, gabarit provisoire en prévisualisation (contenus des lots S2, S6, S7).
- Prévisualisation isolée : `docker-compose.preview.yml`, `Caddyfile.preview.exemple`, `PREVISUALISATION.md`.
- URL existantes, redirections, canonical, articles : non modifiés (aucune route supprimée ni redirigée).

## S1 — Accueil (première version)
- `components/home/HomeV3.js` et `components/site/CapitalIllustration.js` (illustration : matière première → capital éditorial → angle, campagne, prise de parole). Ancienne accueil conservée, servie sans interrupteur.
- Progression : promesse, constat, capital éditorial et cadre de marque, trois univers (Expert, Agence, Entreprise en programme pilote), fonctionnement en quatre temps, singularité et contrôles (exemple « 37 % » conservé ici, fictif et signalé), méthode et preuves (test E4 et ses limites, « ce que nous ne promettons pas »), conversion « Et si nous commencions par ce que vous savez ? ».
- Captures : `captures/accueil-desktop.jpg` (1440 px), `captures/accueil-mobile.jpg` (390 px), prises en prévisualisation locale sans base ; sans données réelles.

## Points d'arbitrage marketing (S1)
1. Signature « L'intelligence de communiquer » : affichée en kicker au-dessus du titre, à titre provisoire.
2. Entreprise : mention « Programme pilote en cours de constitution » ; à valider (pas de promesse organisationnelle).
3. Section « Fonctionnement » en quatre temps : « Vercéa propose » décrit des sujets et angles issus du profil et des sources, ce que fait le copilote aujourd'hui ; ne pas y ajouter de diagnostic stratégique (futur).
4. La FAQ de l'ancienne accueil n'est pas reprise dans cette version (à rapatrier en S8/S9 si souhaité).
5. Les métadonnées structurées (`JsonLd`) disent encore « posts LinkedIn assistés par IA » : à adapter en S9 sans figer la signature.
6. Le CTA principal mène à `/produit` (ou `/fonctionnalites` si fermée) ; le CTA secondaire à `/demonstrations` en prévisualisation (repli `/preuves`).
7. Pied de page v2 : sa phrase de présentation cite encore les « publications LinkedIn » (lot S8).

## À venir
S2 Expert, S3 Agences, S4 Produit et Méthode, S5 Preuves, Vérification, Scoring, S6 Démonstrations, S7 Entreprises, S8 Tarifs, À propos, Contact, S9 SEO, accessibilité, recette globale.
