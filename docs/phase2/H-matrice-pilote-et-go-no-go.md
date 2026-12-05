# Matrice de préparation du pilote et critères Go / No-Go

Date : 2026-12-05. Légende : ✅ prêt et testé · 🟡 prêt mais non éprouvé en conditions réelles ou dépend d'une action de votre part · ⛔ bloquant.

## 1. Matrice de préparation
| Domaine | État | Preuve / limite |
|---|---|---|
| Génération IA derrière authentification | ✅ | 401 sans compte ; E2E 16/16 |
| Démonstration publique sans appel IA | ✅ | E2E : aucun appel à une route IA |
| Limites de débit de génération | ✅ | testées au banc ; compteur en mémoire (mono-instance) |
| Plafond global de dépense IA 20 €/jour | ✅ | banc ; alertes e-mail non testées (pas de SMTP) |
| Plafond d'agence | 🟡 | préparé et testé en unitaire ; **à activer avant ouverture commerciale** |
| Protection du cron | ✅ | 401 sans secret ; vérifier qu'aucun cron externe n'en dépend |
| Vérification d'adresse e-mail | 🟡 | testée au banc ; **SMTP requis en production** |
| Révocation des sessions | ✅ | banc |
| Isolation interclients | ✅ | 2 610 attaques, 0 fuite ; contrôles positifs incomplets sur 2 cas |
| Routes sans garde | ✅ | 25 relues, aucune exposition |
| Dépendances | 🟡 | 2 alertes corrigées ; 5 restantes qualifiées non exploitables ; satori à tester |
| Conformité LinkedIn | 🟡 | 3 fonctions coupées ; **confirmation écrite de LinkedIn sur les produits API approuvés à obtenir** |
| Registre des traitements, sous-traitants | 🟡 | brouillon fait ; DPA et mentions légales à compléter par vous |
| Export / suppression de compte | ✅ | banc ; résiliation Stripe réelle non testée |
| Relevé de production | 🟡 | script prêt ; **à lancer par vous** (clé Stripe, drapeaux) |
| CI | 🟡 | écrite, jamais exécutée sur GitHub |
| E2E, cas de défaillance, restauration | ✅ | banc ; voir limites du rapport D |
| Publication LinkedIn réelle, jetons réels | 🟡 | **non testés en conditions réelles** (comptes de test à créer) |
| Meta (Instagram / Facebook) | 🟡 | non testé, dépend de la revue Meta ; **hors condition de lancement LinkedIn** |
| Paiement réel (Stripe) | 🟡 | événements signés rejoués seulement |
| Qualité éditoriale | 🟡 | cartographiée et évaluée (chantier F) ; aucune capacité nouvelle |
| Indicateurs de pilote | ✅ | `GET /api/admin/pilot-metrics`, testé |
| Sauvegarde et restauration | 🟡 | mécanique prouvée en local ; branche Neon et copie distante non éprouvées |
| Migrations versionnées | ⛔→proposition | `db push` actuel ; proposition rédigée, non appliquée (non bloquant pour un pilote restreint) |

## 2. Critères Go / No-Go
### Pour lancer un PILOTE restreint sur invitation (10–20 personnes)
**Go si, et seulement si :**
1. Vous avez décidé de déployer la phase 2 (rien n'est déployé à ce jour) et le déploiement s'est terminé avec le contrôle de fumée vert.
2. Le relevé de production confirme : clé Stripe présente, `CRON_SECRET` défini, SMTP défini, sauvegardes récentes.
3. `signupsClosed` est activé et les invitations sont nominatives.
4. Aucun défaut d'isolation interclient n'est connu (rapport B : aucun aujourd'hui).
5. Les trois fonctions LinkedIn à risque sont désactivées (état livré).
6. Les participants sont informés des fonctions non testées en conditions réelles.
7. Mentions légales et politique de confidentialité complétées (identité Wharf SARL, hébergeur, contact), sous-traitants listés.

**No-Go (arrêt immédiat) si :** fuite interclient avérée ; dépense IA au-delà du plafond ; publication erronée au nom d'un participant ; incident de confidentialité ; refus ou restriction notifiés par LinkedIn.

### Pour une OUVERTURE COMMERCIALE (inscription publique)
En plus de ce qui précède :
1. **Plafond d'agence activé** (valeur décidée par vous) — obligatoire.
2. Confirmation écrite de LinkedIn sur les produits API approuvés et sur chaque fonction (avant toute réactivation d'une fonction coupée).
3. Pilote mené à terme avec indicateurs lus (activation, rétention J7/J14, coût IA par participant) et coûts recalés sur la facturation réelle.
4. Publication, jeton expiré et renouvellement d'abonnement éprouvés sur des comptes de test réels (LinkedIn, Stripe).
5. Limitation de débit partagée si plusieurs instances ; migrations versionnées en place ; CI verte sur GitHub.
6. DPA signés ; avis juridique sur les textes légaux ; revue Meta si les réseaux Meta sont promis.
7. Test de restauration d'une branche Neon et de la sauvegarde distante.

## 3. Décisions qui vous reviennent
Déployer ou non la phase 2 et quand ; taille de la cohorte pilote ; valeur du plafond d'agence ; démarches auprès de LinkedIn (et Meta) ; pages légales ; réactivation éventuelle des fonctions coupées ; adoption des migrations versionnées.
