# Chantier A — Backlog de sécurité mis à jour (fin de phase 2, état au 2026-12-05)

Légende : ✅ corrigé et testé sur le banc · 🟡 partiel / à valider · ⛔ reste à faire. Rien n'est déployé.

| Réf. audit | Sujet | État | Détail |
|---|---|---|---|
| A1 (P0) | Génération sans compte | ✅ | 401 au middleware ; démonstration publique = contenus préparés, sans appel IA. |
| A2 | Vérification d'e-mail | ✅ | Inscription libre → lecture seule jusqu'à confirmation. **Prérequis : SMTP en production.** |
| A3 | Limites de débit IA par utilisateur | ✅ | 10/min, 100/jour par espace, réglables. Compteurs en mémoire (mono-instance). |
| A4 | Plafond global d'agence | 🟡 | Préparé et testé (unitaire), inactif sans valeur. **Activation obligatoire avant ouverture commerciale ; valeur à décider.** |
| A5 | `CRON_SECRET` | ✅ | Refus en production sans secret. Vérifier qu'aucun cron externe n'appelle la route sans secret. |
| A8 | Limitation en mémoire | ⛔ | Acceptable en mono-instance ; à déplacer en base avant plusieurs instances. |
| A9 | CSP | ⛔ | Hors périmètre phase 2 (mode rapport à planifier). |
| A10 | Révocation des sessions | ✅ | Version de session ; incrémentée au changement de mot de passe. |
| A11 | Vulnérabilités de dépendances | 🟡 | Voir ci-dessous. |
| E | Plafond IA global 20 €/jour, alertes | ✅ | Voir chantier E. |

## Audit des 25 routes sans garde détectée
Relues une à une. Aucune n'expose de donnée d'un espace sans autorisation.
- **Gardées par une autre voie que le motif détecté** : `/api/advisor/*` (`advisorPreflight` : session, accès, débit) ; `/api/repurpose/media` et ses sous-routes (`mediaUser` : session ; les tâches sont filtrées par `userId`) ; `/api/approve/[token]/[draftId]` (jeton d'approbation + brouillon filtré par `userId` du lien) ; `/api/instagram/deauthorize` (signature Meta).
- **Publiques par conception, limitées en débit** : `/api/auth/register|forgot-password|reset-password`, `/api/contact`, `/api/chat` (+ plafond global 300/jour), `/api/email/unsubscribe*`.
- **Publiques sans donnée sensible** : `/api/health` (ok/non), `/api/status` (maintenance), `/api/analytics-config` (identifiant Umami public), `/api/auth/logout`.
- **Fichiers par URL à capacité** : `/api/images/*` (noms aléatoires, voulu : Meta exige des URL publiques) — voir rapport d'isolation.
- Testé : le banc d'isolation (2 610 attaques) n'a trouvé aucun accès croisé.

## Dépendances (`npm audit`, 7 alertes au départ)
Correctifs sans rupture appliqués (verrou uniquement, `package.json` inchangé) : **next 15.5.28 → 15.5.29**, **nodemailer → 10.6.3** (2 alertes mineures supprimées). Tests : 629 réussis, 0 échec ; build OK.

Restent 5 alertes, qualifiées :
| Paquet | Gravité | Exploitable en production ? | Décision |
|---|---|---|---|
| `prisma` (CLI) → `@prisma/config`, `effect`, `deepmerge-ts` | élevée | Non : outil de ligne de commande (`db push` au déploiement), ne traite aucune entrée d'utilisateur ; ReDoS dans `effect` sans exposition. | Mise à jour avec Prisma (non rompue ici) ; à planifier. |
| `satori` 0.26 (échappement SVG) | modérée | Faible : sert à générer des visuels depuis des gabarits internes ; le texte est celui de l'utilisateur, rendu en PNG par resvg, jamais renvoyé en SVG. | Correctif = changement majeur (0.64) : **non appliqué**, à tester séparément (rendu des visuels). |

## Stripe, quotas, modes d'accès (lecture du code)
- Webhook : signature vérifiée (`constructEvent` avec `STRIPE_WEBHOOK_SECRET`) ; événements gérés : abonnement créé/modifié/supprimé, paiement échoué, session de paiement terminée.
- **Point d'attention critique : `checkAccess` laisse passer tout le monde si `STRIPE_SECRET_KEY` est absente** (`lib/gating.js`). Sûr si la clé est présente en production ; à **confirmer avec le script de relevé de production (chantier D)**. Aucun changement de comportement apporté (touche l'offre).
- `ACCESS_MODE` : constante `"open"` dans `lib/access.js` (pas une variable d'environnement) ; inscription publique ouverte tant que le drapeau d'exploitation « inscriptions fermées » n'est pas activé.
- Quotas (posts, images, connaissances) appliqués côté serveur par `lib/gating.js` ; non modifiés.
- Non vérifié en conditions réelles : renouvellement, échec de paiement, changement d'offre (nécessite un compte Stripe de test : procédure au chantier D).
