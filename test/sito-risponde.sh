#!/usr/bin/env bash
# Controllo «il sito risponde» (non scrive niente da nessuna parte).
# Uso: SITE=https://.../IDEAS/ [ASPETTA_VERSIONE=1] bash test/sito-risponde.sh
# - controlla che pagina e file dell'app rispondano 200;
# - con ASPETTA_VERSIONE=1 aspetta (max 10 minuti) che online ci sia la stessa versione di sw.js del repository;
# - controlla che il server dei promemoria risponda (solo lettura);
# - controlla il passaggio /gtoken (accesso a Google Drive) con un codice FINTO: Google risponde «invalid_grant»
#   solo se il segreto su Cloudflare è giusto e il Client ID di config.js è quello del server. Nessun accesso
#   vero, niente salvato. Poi controlla che /gtoken rifiuti le richieste che arrivano da altri siti.
SITE="${SITE:-https://ivaninstores.github.io/IDEAS/}"; SITE="${SITE%/}/"
PUSH="${PUSH:-https://idee-promemoria.idee-instores.workers.dev/}"
FILES=(index.html styles.css app.js sync.js push.js config.js reminder-core.js vendor/lucide.min.js manifest.webmanifest sw.js icons/icon.svg icons/icon-192.png icons/icon-512.png)
err=0
ko() { echo "ERRORE: $*"; err=1; }

if [ "${ASPETTA_VERSIONE:-0}" = 1 ]; then
  atteso=$(grep -Eo "idee-v[0-9]+" sw.js | head -1)
  for i in $(seq 1 60); do
    online=$(curl -s --max-time 20 "${SITE}sw.js?c=$RANDOM" | grep -Eo "idee-v[0-9]+" | head -1)
    [ "$online" = "$atteso" ] && break; sleep 10
  done
  [ "$online" = "$atteso" ] && echo "OK versione online = $online" || ko "versione online '${online:-nessuna}' invece di '$atteso' dopo 10 minuti"
fi

code=$(curl -s -o /tmp/pagina.html -w '%{http_code}' --max-time 20 "$SITE?c=$RANDOM")
if [ "$code" = 200 ] && grep -qi "<title" /tmp/pagina.html; then echo "OK pagina principale"; else ko "pagina principale: codice $code"; fi
for f in "${FILES[@]}"; do
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "${SITE}${f}?c=$RANDOM")
  [ "$code" = 200 ] && echo "OK $f" || ko "$f: codice $code"
done
if curl -s --max-time 20 "$PUSH" | grep -q '"app":"idee-promemoria"'; then echo "OK server promemoria"; else ko "server promemoria non risponde come previsto"; fi

GT="${PUSH%/}/gtoken"; ORIGIN="${ORIGIN:-$(echo "$SITE" | grep -Eo '^https?://[^/]+')}"
CID="${CID:-$(grep -Eo "googleClientId: *'[^']+'" config.js | cut -d"'" -f2)}"
code=$(curl -s -o /tmp/gtoken.txt -w '%{http_code}' --max-time 30 -X POST -H "Origin: $ORIGIN" \
  --data-urlencode grant_type=authorization_code --data-urlencode "client_id=$CID" --data-urlencode code=controllo-automatico \
  --data-urlencode code_verifier=controlloautomaticocontrolloautomaticocontrollo --data-urlencode "redirect_uri=$SITE" "$GT")
if grep -q '"invalid_grant"' /tmp/gtoken.txt; then echo "OK accesso a Google Drive (/gtoken): segreto giusto"
elif grep -q '"invalid_client"' /tmp/gtoken.txt; then ko "/gtoken: Google rifiuta il segreto (GOOGLE_CLIENT_SECRET su Cloudflare sbagliato o cambiato): la sincronizzazione con Drive si ferma"
elif grep -q '"not_configured"' /tmp/gtoken.txt; then ko "/gtoken: manca il segreto GOOGLE_CLIENT_SECRET su Cloudflare: la sincronizzazione con Drive si ferma"
elif grep -q '"invalid_request"' /tmp/gtoken.txt; then ko "/gtoken: il Client ID di config.js non è quello del server (server/wrangler.toml)"
else ko "/gtoken: risposta inattesa (codice $code): $(head -c 200 /tmp/gtoken.txt)"; fi
code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 -X POST -H 'Origin: https://esempio.invalid' --data grant_type=controllo "$GT")
[ "$code" = 403 ] && echo "OK /gtoken rifiuta gli altri siti" || ko "/gtoken: da un altro sito risponde $code invece di 403"
[ $err = 0 ] && echo "SITO: OK" || echo "SITO: ERRORE"
exit $err
