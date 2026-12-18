# Messaggio per la chat nuova di IDEAS

**Scritto il 18/12/2026 alle 15:01 (ora italiana).** Ogni cosa qui era vera a quest'ora, ma può essere cambiata: prima di agire su un file, un dato o un servizio, controlla che sia ancora così.

## Compiti della chat nuova
a. Leggere il messaggio e i file indicati, e verificare di avere tutto. Guardare data e ora del messaggio: ciò che è segnato «non verificato», o che può essere cambiato da allora, si controlla prima di usarlo.
b. Non avvisare le altre chat del cambio.
c. Dire all'utente in due righe com'è andato il cambio, poi il punto della situazione. **Non iniziare lavori nuovi**: aspettare che l'utente dica da dove ripartire (proposta: punti 5-11 dell'editor).

## Cosa leggere (e nient'altro)
1. `CLAUDE.md`: regole fisse; in particolare «Sequenza di 11 skill e metodo di lavoro», «Applicazione a IDEAS», le righe «Lezioni di collaudo (18/12)» e «Telefono dell'utente: Android (Samsung S25), tema scuro» in «Dove si salva».
2. `STATO.md`: «Dove siamo», riga «Editor, v44-v47» nella tabella, decisioni 46-55, «Cose aperte» (punto 1 = elenco dei punti 5-11 dell'editor), «Prossimo passo».
3. `README.md`: funzionamento tecnico e collaudo (**40 prove**; la batteria si lancia con le righe `node test/...` del README, con `python3 -m http.server 8765` nella cartella del progetto).
4. `docs/DESIGN.md`: documento di stile.

## Dove siamo
- Online c'è **`idee-v47`** (`35060bc` su `main`). Verificato oggi: `sw.js` online = idee-v47, pagina e file principali rispondono, le 4 prove nuove dell'editor verdi sul sito vero, su GitHub «Sito risponde» e Collaudo verdi. **L'utente l'ha provata sul telefono: ok.**
- v44-v47 = correzioni 1-4 dell'editor (titolo a capo e testo che si allunga; più spazio con la tastiera su Android; «Foto tolta · Annulla»; promemoria bordeaux solo se scaduto). Nessuna modifica a dati, sincronizzazione, server.
- **Non verificato**: VoiceOver/TalkBack sull'editor; tastiere fluttuanti (lì la barra non si stringe).

## Fatto e confermato (da NON richiedere)
- Critica dell'editor fatta (29/40, due assistenti). Correzioni 1-4 approvate una per una (A per la 2 e la 4; per l'allegato «Avviso con Annulla», non la domanda di conferma), pubblicate e provate.
- Telefono dell'utente: **Android, Samsung S25, tema scuro** (screenshot dell'utente del 18/12).

## Lavori aperti e prossima mossa
1. **Punti 5-11 dell'editor**, in **una sola pagina d'anteprima con una sezione per voce** (elenco in `STATO.md` → Cose aperte 1). Il punto 7 (spessore del disegno: `D.size` parte da 5 ma i pulsanti sono 3/6/12/24) è un piccolo errore di codice: la correzione cambia di poco lo spessore iniziale, dirlo. Domande di sostanza, una alla volta: gomma vera nel disegno (oggi il pallino bianco); «Salva» anche in basso; Esc che chiude l'editor.
2. **«Da fare», ancora aperto** (`STATO.md` → Cose aperte 2).
3. Poi passo **9**, **10** e **11 finale** su tutta l'app.

## Strumenti (i file di lavoro di questa chat non ci saranno più)
- Kit delle anteprime: ramo `claude/laughing-darwin-nq8fi8`, cartella `test/design-kit/` (`git fetch origin claude/laughing-darwin-nq8fi8`, poi `git show origin/claude/laughing-darwin-nq8fi8:test/design-kit/kit.js`); copiarlo **fuori dall'archivio**. Il kit usa `devices[...]`: per l'S25 aggiungere al contesto `viewport 384×780, deviceScaleFactor 2.4, isMobile, hasTouch`, `timezoneId: 'Europe/Rome'` e, per la tastiera, `setViewportSize(384×444)` dopo aver toccato il testo.
- Per i server di prova: `python3 -m http.server` si ferma tra un turno e l'altro, riavviarlo. Nelle prove un `evaluate` che chiama `closeComposer()` con modifiche resta appeso alla domanda «Scartare?»: chiamarlo senza aspettare.
- Rilevatore e metodo: `git clone https://github.com/pbakaus/impeccable` in cartella di lavoro (senza hook); rilevatore `crates/live/assets/detect-antipatterns-browser.js`, funzione `impeccableDetectAsync`.

## Solo sul ramo (non su `main`)
- Niente codice: il ramo di questa chat, `claude/loving-cerf-9easyj`, ha lo stesso codice di `main`; dopo questo salvataggio anche la memoria è uguale.

## Cosa richiede il sì dell'utente
- Qualsiasi codice o file su `main` (ogni volta, con elenco in italiano semplice e come si torna indietro in un minuto).
- Ogni modifica grafica: approvazione dell'anteprima.
- Cancellare o scollegare qualsiasi cosa.

## Prima frase da dirgli
«Cambio chat fatto: ho letto PROSSIMA CHAT.md, STATO.md, CLAUDE.md e DESIGN.md. Online c'è la v47 (editor: titolo a capo, più spazio con la tastiera, "Annulla" sulle foto, promemoria rosso solo se scaduto), provata da te: ok. Ripartiamo dai punti 5-11 dell'editor, in una sola pagina d'anteprima?»
