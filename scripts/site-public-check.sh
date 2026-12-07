#!/usr/bin/env bash
#
# Contrôle de l'état PUBLIC du site : LECTURE SEULE, requêtes GET/HEAD sur des pages publiques uniquement. Aucun secret, aucune base.
# Sert à confronter le sitemap réellement servi au code, sans déduire la production des drapeaux du dépôt.
#   ./scripts/site-public-check.sh https://vercea.app            (à lancer depuis n'importe quel poste)
# Sortie : une ligne par URL du sitemap : code, redirection éventuelle, canonical, noindex, nombre de <h1>, titre.
set -uo pipefail
SITE="${1:-https://vercea.app}"; SITE="${SITE%/}"
UA="Mozilla/5.0 (compatible; controle-public-lecture-seule)"
echo "== Contrôle public $SITE — $(date -u '+%FT%TZ')"
echo "-- robots.txt"; curl -s -A "$UA" -m 20 "$SITE/robots.txt" | head -20
SM=$(curl -s -A "$UA" -m 20 "$SITE/sitemap.xml")
URLS=$(printf '%s' "$SM" | grep -o '<loc>[^<]*</loc>' | sed 's#</\?loc>##g')
echo "-- sitemap : $(printf '%s\n' "$URLS" | grep -c .) URL"
printf '%s\n' "$URLS" | sed 's#^#   #'
echo "-- détail par URL (code | redirection | canonical | noindex | h1 | titre)"
for u in $URLS; do
  H=$(curl -s -A "$UA" -m 20 -o /tmp/spc.$$ -w '%{http_code}|%{redirect_url}' "$u")
  B=$(cat /tmp/spc.$$ 2>/dev/null)
  CAN=$(printf '%s' "$B" | grep -o '<link rel="canonical" href="[^"]*"' | head -1 | sed 's/.*href="//;s/"$//')
  NOI=$(printf '%s' "$B" | grep -qi 'name="robots" content="[^"]*noindex' && echo noindex || echo -)
  H1=$(printf '%s' "$B" | grep -o '<h1[ >]' | wc -l | tr -d ' ')
  TT=$(printf '%s' "$B" | grep -o '<title>[^<]*</title>' | head -1 | sed 's/<[^>]*>//g')
  echo "$u | ${H} | ${CAN:--} | $NOI | h1=$H1 | $TT"
done
rm -f /tmp/spc.$$
echo "-- adresses historiques (code attendu : 200 si pas de redirection, 308 sinon ; /privacy-policy et /privacy ne doivent jamais rediriger vers un autre domaine)"
for p in /fonctionnalites /comment-ca-marche /mentions-legales /cgu /confidentialite /privacy-policy /privacy /legal /a-propos /preuves /preuves/test-e4 /agences /produit /beta /demo-editoriale; do
  echo "$p -> $(curl -s -A "$UA" -m 20 -o /dev/null -w '%{http_code} %{redirect_url}' "$SITE$p")"
done
