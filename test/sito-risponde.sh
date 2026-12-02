#!/usr/bin/env bash
# Controllo «il sito risponde» (sola lettura: solo richieste GET, non scrive niente).
# Uso: SITE=https://.../IDEAS/ [ASPETTA_VERSIONE=1] bash test/sito-risponde.sh
# - controlla che pagina e file dell'app rispondano 200;
# - con ASPETTA_VERSIONE=1 aspetta (max 10 minuti) che online ci sia la stessa versione di sw.js del repository;
# - controlla che il server dei promemoria risponda (solo lettura).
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
[ $err = 0 ] && echo "SITO: OK" || echo "SITO: ERRORE"
exit $err
