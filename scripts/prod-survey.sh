#!/usr/bin/env bash
#
# Relevé de l'état de production — LECTURE SEULE, AUCUN SECRET AFFICHÉ.
#
# À lancer sur le serveur : cd /opt/postgenius && ./scripts/prod-survey.sh   (ajouter --no-db pour ne pas interroger la base)
# Ne modifie rien : pas de redémarrage, pas d'écriture (hors sortie standard), pas de requête SQL autre que SELECT.
# Pour chaque variable du fichier .env : seul son NOM et son état (défini / vide / absent) sont affichés. La VALEUR n'est affichée que
# pour une liste blanche de réglages non secrets (drapeaux, plafonds, périmètres). Aucune valeur d'identifiant, de clé ni d'adresse
# de base n'est jamais lue dans la sortie : le script ne les imprime pas.
# La sortie peut être envoyée telle quelle (elle ne contient ni secret ni donnée personnelle : seulement des comptages).
#
set -uo pipefail
APP_DIR="${APP_DIR:-/opt/postgenius}"
ENV_FILE="${ENV_FILE:-$APP_DIR/.env}"
SEEN=""
DB=1; [ "${1:-}" = "--no-db" ] && DB=0
EXEC="${SURVEY_EXEC:-docker compose exec -T app}"   # commande qui lance node dans l'application (surchargée seulement pour les essais)

# Réglages dont la valeur n'est pas secrète (liste blanche exacte ou par préfixe)
SAFE_RE='^(NODE_ENV|APP_URL|APP_V2|EDITORIAL_ENGINE|EDITORIAL_ADVISOR|PERFORMANCE_INSIGHTS|PERFORMANCE_INSIGHTS_ACCOUNTS|LINKEDIN_PEOPLE_SEARCH|LINKEDIN_SCOPES|LINKEDIN_MEMBER_SCOPES|LINKEDIN_ORG_SCOPES|LINKEDIN_STATS_SCOPES|GEN_LIMIT_PER_MIN|GEN_LIMIT_PER_DAY|GEN_LIMITS_OFF|CHAT_DAILY_LIMIT|AI_DAILY_BUDGET_EUR|AGENCY_AI_MONTHLY_BUDGET_EUR|AI_USD_PER_EUR|COMPLIANCE_FEATURES|UMAMI_DISABLED|ANTHROPIC_MODEL|COMPOSE_PROFILES|MEDIA_UPLOAD_LIMIT|MEDIA_CHUNK_LIMIT|MEDIA_MAX_MB|MEDIA_MAX_MINUTES|SMOKE_URL)$'
# Réglages dont la présence est attendue en production (alerte si absents)
EXPECTED='CRON_SECRET STRIPE_SECRET_KEY STRIPE_WEBHOOK_SECRET SMTP_HOST ANTHROPIC_API_KEY OPENAI_API_KEY AUTH_SECRET TOKEN_ENCRYPTION_KEY DATABASE_URL APP_URL AGENCY_AI_MONTHLY_BUDGET_EUR'

echo "== Relevé de production Vercéa — $(date -u '+%FT%TZ') (lecture seule)"
echo
echo "-- Version"
[ -f "$APP_DIR/.deployed-sha" ] && echo "SHA déployé : $(cat "$APP_DIR/.deployed-sha")" || echo "SHA déployé : inconnu"
command -v git >/dev/null && [ -d "$APP_DIR/.git" ] && echo "HEAD du dépôt : $(git -C "$APP_DIR" rev-parse --short HEAD 2>/dev/null) ($(git -C "$APP_DIR" rev-parse --abbrev-ref HEAD 2>/dev/null))"
[ -f "$APP_DIR/data/state/version.json" ] && echo "version.json : $(cat "$APP_DIR/data/state/version.json")"
[ -f "$APP_DIR/deploys.log" ] && { echo "Derniers déploiements :"; tail -n 5 "$APP_DIR/deploys.log" | sed 's/^/  /'; }

echo
echo "-- Conteneurs"
if command -v docker >/dev/null; then (cd "$APP_DIR" && docker compose ps --format 'table {{.Service}}\t{{.Status}}' 2>/dev/null | sed 's/^/  /'); else echo "  docker absent"; fi

echo
echo "-- Réglages (.env) : nom, état ; valeur seulement si non secrète"
if [ -r "$ENV_FILE" ]; then
  while IFS= read -r line; do
    case "$line" in ''|\#*) continue;; esac
    name="${line%%=*}"; val="${line#*=}"; name="${name#export }"
    [[ "$name" =~ ^[A-Z0-9_]+$ ]] || continue
    val="${val%\"}"; val="${val#\"}"; val="${val%\'}"; val="${val#\'}"
    if [ -z "$val" ]; then state="vide"; elif [[ "$name" =~ $SAFE_RE ]]; then state="= $val"; else state="défini"; fi
    printf '  %-34s %s\n' "$name" "$state"
    [ -n "$val" ] && SEEN="$SEEN $name"
  done < "$ENV_FILE"
  echo
  echo "-- Réglages attendus, absents ou vides"
  for n in $EXPECTED; do case " $SEEN " in *" $n "*) ;; *) echo "  ABSENT : $n";; esac; done
else
  echo "  $ENV_FILE illisible"
fi

echo
echo "-- Sauvegardes"
for f in "$APP_DIR/data/backup-status.json" "$APP_DIR/data/health.json"; do [ -f "$f" ] && echo "  $(basename "$f") : $(head -c 400 "$f")"; done
ls -1t /opt/postgenius-backups 2>/dev/null | head -3 | sed 's/^/  archive : /'

if [ "$DB" = 1 ] && command -v "${EXEC%% *}" >/dev/null; then
  echo
  echo "-- Base de données (SELECT uniquement, comptages agrégés)"
  (cd "$APP_DIR" && $EXEC node -e '
    const { PrismaClient } = require("@prisma/client");
    const p = new PrismaClient();
    (async () => {
      const q = async (label, sql) => { try { const r = await p.$queryRawUnsafe(sql); console.log("  " + label + " : " + JSON.stringify(r, (k, v) => typeof v === "bigint" ? Number(v) : v)); } catch (e) { console.log("  " + label + " : indisponible (" + String(e.message).split("\n")[0].slice(0, 80) + ")"); } };
      await q("comptes par offre", "SELECT plan, COUNT(*) AS n FROM \"User\" GROUP BY plan ORDER BY plan");
      await q("abonnements par statut", "SELECT COALESCE(\"subscriptionStatus\", $$aucun$$) AS statut, COUNT(*) AS n FROM \"User\" GROUP BY 1");
      await q("agences", "SELECT COUNT(*) AS n FROM \"Agency\"");
      await q("brouillons par statut", "SELECT status, COUNT(*) AS n FROM \"Draft\" GROUP BY status");
      await q("réglages d exploitation (SiteContent ops-flags)", "SELECT value FROM \"SiteContent\" WHERE key = $$ops-flags$$");
      await q("tables de la phase 2 présentes", "SELECT to_regclass($$\"AiCall\"$$) IS NOT NULL AS ai_call, to_regclass($$\"AiBudgetAlert\"$$) IS NOT NULL AS ai_budget_alert, to_regclass($$\"EmailVerificationToken\"$$) IS NOT NULL AS email_verification");
      await p.$disconnect();
    })().catch((e) => { console.log("  erreur : " + String(e.message).split("\n")[0].slice(0, 100)); process.exit(0); });
  ' 2>&1 | sed 's/^/  /' | sed 's/^    /  /')
fi
echo
echo "== Fin du relevé (rien n'a été modifié)"
