# D8 — Vérifications techniques et juridiques : éléments, justificatifs, procédure de relevé

Règle : **aucune garantie n'est affirmée tant qu'un justificatif n'existe pas.** Les textes publics (Sécurité, Confidentialité, tarifs) ne citent que ce que le code ou un document établit.

## 1. Liste des éléments à vérifier
| # | Élément | Ce que dit le site / le code | À établir | Justificatif attendu | Responsable |
|---|---|---|---|---|---|
| 1 | Politique de sauvegarde | Confidentialité : « jusqu'à 14 jours dans nos sauvegardes » ; Sécurité : 14 archives = médias ; base chez Neon | Fréquence, rétention et chiffrement réels de la base (Neon : fenêtre de restauration du plan souscrit) et des médias (script de sauvegarde Hetzner) | Capture des réglages Neon (plan, rétention PITR) ; cron et script de sauvegarde ; journal des 14 derniers jours | Jacques |
| 2 | Capacité de restauration | Aucune affirmation publique | Une restauration réelle de base et de médias dans un environnement de test | Procès-verbal daté : durée, résultat, vérification d'intégrité | Jacques |
| 3 | SCC et DPA | Confidentialité : « encadrés par les clauses contractuelles types » | DPA signé avec Anthropic, OpenAI, Neon, Hetzner, Brevo, Stripe ; mécanisme de transfert (SCC / cadre UE-États-Unis) | Contrats ou liens publics des DPA acceptés, date d'acceptation | Jacques + juriste |
| 4 | Localisation et conservation | « serveur en Allemagne, base à Francfort » ; textes et images envoyés aux fournisseurs d'IA (États-Unis) | Région réelle de chaque service ; politique de rétention/non-entraînement des fournisseurs d'IA | Capture des consoles (région) ; conditions API de chaque fournisseur | Jacques |
| 5 | Délai de grâce de paiement | Non affirmé publiquement ; « 7 jours » non retrouvé dans le code | Règle réelle en cas d'échec de paiement (Stripe : relances, durée avant blocage) | Réglage Stripe (Smart Retries) + code de gestion du statut d'abonnement | Jacques + moi (lecture du code) |
| 6 | Rétention des données de profil | Code : profil de commentateur 24 h (`lib/leadsText.js`), commentaire/lead 48 h (`lib/leads.js`) ; capture coupée | Confirmer que la purge tourne en production, y compris sans capture | Sortie de la tâche planifiée, comptage `Lead` par ancienneté | Jacques (requête SQL de comptage) |
| 7 | Drapeaux de production | `SITE_*`, `ACCESS_MODE` (constante `open`), `COMPLIANCE_FEATURES` | Valeurs réelles non secrètes (voir §2) | Sortie du relevé | Jacques |
| 8 | Budget IA des agences | `AGENCY_AI_MONTHLY_BUDGET_EUR` non défini (« [config] absent ») | Définir le budget ou accepter l'absence de plafond mensuel | Valeur décidée ; test d'alerte `alerte-budget-ia` | Jacques (décision) |
| 9 | Autres affirmations déjà vérifiées au code | bcrypt 12, AES-256-GCM, cookie 30 j, support 2 h, reset 1 h, MCP 60/min, HSTS, X-Frame-Options | Rien | Références de code dans `RESTITUTION_EXECUTION.md` §1.5 | — |

## 2. Procédure de contrôle public et de relevé des configurations non secrètes
Principe : lecture seule, aucune valeur secrète affichée, résultat consigné dans un fichier daté (non commité).
**Contrôle public** (depuis n'importe quelle machine) :
```bash
scripts/site-public-check.sh https://vercea.app | tee /tmp/site-public-$(date +%F).txt
```
Contrôle attendu : codes HTTP des 33 URL, redirections actives, présence des titres, absence des phrases retirées (leads notés, alertes de commentaires, etc.).
**Relevé serveur** (sur le serveur, noms seulement, jamais les valeurs secrètes) :
```bash
cd /opt/postgenius
docker compose exec -T app sh -c 'for v in SITE_REDIRECTIONS SITE_PRODUIT COMPLIANCE_FEATURES AGENCY_AI_MONTHLY_BUDGET_EUR NODE_ENV; do printf "%s=" "$v"; printenv "$v" | sed "s/^$/(vide)/"; [ -z "$(printenv $v)" ] && echo "(absent)"; done' | tee /tmp/flags-$(date +%F).txt
grep -c . /tmp/flags-$(date +%F).txt
```
(Les noms `SITE_*` exacts sont à confirmer dans `lib/siteFlags*` ou la configuration : le relevé ci-dessus liste ceux que je pense présents ; `scripts/prod-survey.sh` fait déjà un relevé plus large : l'exécuter et me transmettre la sortie.)
**Restauration** : procédure de test sur base temporaire Neon (branche) ; ne jamais restaurer sur la production pour tester.

## 3. Livrable attendu de votre part
Un dossier daté contenant : sortie du contrôle public, relevé des drapeaux, captures Neon/Stripe/Hetzner (sans clés), DPA signés, procès-verbal de restauration. À partir de ces justificatifs, chaque phrase du Lot J est confirmée ou retirée.
