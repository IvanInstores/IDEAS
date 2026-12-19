# Kit per l'analisi del design (16/12/2026, aggiornato 19/12/2026)
Non fa parte dell'app e non va nell'elenco dei file di `sw.js`. Copiare la cartella **fuori dall'archivio** prima di usarla (i video e le schermate non devono finire nell'archivio).
- `kit.js`: apre l'app (copia locale) su un telefono simulato con idee FINTE (nessun cloud, service worker bloccato). Predefinito: **S25** (384×780, Android, `Europe/Rome`); opzioni `dati: 'normali' | 'estremi' | 'vuoto'`, `scuro`, `base` (indirizzo), `ctxOpts` (es. `recordVideo`, `reducedMotion`). Tastiera Android: dopo aver toccato il testo `page.setViewportSize({ width: 384, height: 444 })`.
- `anteprima.js`: pagina con «Oggi / Modificata / Affiancate» da coppie di schermate (`node anteprima.js config.json uscita.html`; le immagini si cercano accanto a `config.json`).
- `salti.js` (passo 9): indice di salto della pagina mentre carica, rete Slow 4G, processore ×4, cache spenta, video (`node salti.js <indirizzo> <prefisso> [home|dafare]`).
- `interrompi.js` (passo 10): tocchi rapidi, «Salva» e subito «+», apri/chiudi subito, anche con «movimento ridotto» (`node interrompi.js <porta> <prefisso> [ridotto]`).
Server di prova: `python3 -m http.server <porta>` nella copia dell'app; si ferma tra un turno e l'altro, riavviarlo.
