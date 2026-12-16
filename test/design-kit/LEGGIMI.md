# Kit per l'analisi del design (16/12/2026)
- `kit.js`: apre l'app su un telefono simulato con idee FINTE (nessun cloud, service worker bloccato). Prima: copiare l'app in una cartella fuori dall'archivio e servirla su `http://localhost:8790/` (`python3 -m http.server 8790`), oppure impostare `KIT_BASE`.
- `anteprima.js`: crea una pagina con i pulsanti «Oggi / Modificata / Affiancate» da coppie di schermate (`node anteprima.js config.json uscita.html`).
Non fa parte dell'app e non va nell'elenco dei file di `sw.js`.
