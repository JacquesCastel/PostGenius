#!/usr/bin/env bash
#
# Test de restauration dans un environnement ISOLÉ (jamais en production).
#   1. Fichiers : sauvegarde de ./data par backup-data.sh (copie de travail), restauration dans un autre dossier, comparaison des empreintes.
#   2. Base : copie logique (pg_dump) de la base source vers une base temporaire, comparaison du nombre de lignes de chaque table, suppression.
# Usage : SOURCE_DATABASE_URL=postgresql://... [ADMIN_DATABASE_URL=postgresql://.../postgres] ./scripts/backup-restore-check.sh
#   La base source n'est que LUE (pg_dump). La base temporaire est créée puis supprimée sur le serveur ADMIN_DATABASE_URL
#   (défaut : même serveur que la source) : à n'utiliser que sur un serveur de test ou une branche Neon jetable.
# Refuse de s'exécuter si l'hôte de la base ressemble à la production Neon, sauf ALLOW_REMOTE=1 (branche jetable explicitement voulue).
set -euo pipefail
cd "$(dirname "$0")/.."
SRC="${SOURCE_DATABASE_URL:?SOURCE_DATABASE_URL requis}"
ADMIN="${ADMIN_DATABASE_URL:-${SRC%/*}/postgres}"
case "$SRC$ADMIN" in *neon.tech*) [ "${ALLOW_REMOTE:-}" = 1 ] || { echo "Hôte Neon détecté : relancer avec ALLOW_REMOTE=1 seulement sur une branche jetable."; exit 3; };; esac
WORK=$(mktemp -d); TMPDB="restore_check_$$"
trap 'psql "$ADMIN" -qc "DROP DATABASE IF EXISTS $TMPDB" >/dev/null 2>&1 || true; rm -rf "$WORK"' EXIT
FAIL=0

echo "== 1/2  Fichiers (data/)"
mkdir -p "$WORK/app/data" "$WORK/backups" "$WORK/restored"
cp -a data/images "$WORK/app/data/" 2>/dev/null || mkdir -p "$WORK/app/data/images"
mkdir -p "$WORK/app/data/media" "$WORK/app/data/logos" "$WORK/app/data/backgrounds" "$WORK/app/data/videos" "$WORK/app/data/state"
head -c 2048 /dev/urandom > "$WORK/app/data/media/echantillon.bin"
BASE_DIR="$WORK/app" BACKUP_DIR="$WORK/backups" BACKUP_CONFIG=/dev/null ./backup-data.sh >/dev/null
ARCH=$(ls -1t "$WORK/backups"/data-*.tar.gz | head -1)
tar -xzf "$ARCH" -C "$WORK/restored"
A=$(cd "$WORK/app/data" && find images media logos backgrounds -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum)
B=$(cd "$WORK/restored/data" && find images media logos backgrounds -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum)
N=$(cd "$WORK/restored/data" && find images media logos backgrounds -type f | wc -l)
if [ "$A" = "$B" ] && [ "$N" -gt 0 ]; then echo "   OK : $N fichier(s) restauré(s), empreintes identiques"; else echo "   ÉCHEC : fichiers différents"; FAIL=1; fi

echo "== 2/2  Base de données"
pg_dump "$SRC" --no-owner --no-privileges -Fc -f "$WORK/db.dump"
echo "   copie : $(du -h "$WORK/db.dump" | cut -f1)"
psql "$ADMIN" -qc "CREATE DATABASE $TMPDB" 
TMPURL="${ADMIN%/*}/$TMPDB"
pg_restore --no-owner --no-privileges -d "$TMPURL" "$WORK/db.dump"
TABLES=$(psql "$SRC" -Atc "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY 1")
BAD=0; COUNT=0
for t in $TABLES; do
  a=$(psql "$SRC" -Atc "SELECT COUNT(*) FROM \"$t\""); b=$(psql "$TMPURL" -Atc "SELECT COUNT(*) FROM \"$t\"" 2>/dev/null || echo manquante)
  COUNT=$((COUNT+1)); [ "$a" = "$b" ] || { echo "   ÉCART $t : source=$a restaurée=$b"; BAD=$((BAD+1)); }
done
if [ "$BAD" = 0 ]; then echo "   OK : $COUNT tables, nombre de lignes identique"; else echo "   ÉCHEC : $BAD table(s) différente(s)"; FAIL=1; fi
exit $FAIL
