# Messaggio per la chat nuova di IDEAS

**Scritto il 18/12/2026 alle 11:35 (ora italiana).** Ogni cosa qui era vera a quest'ora, ma può essere cambiata: prima di agire su un file, un dato o un servizio, controlla che sia ancora così.

## Compiti della chat nuova
a. Leggere il messaggio e i file indicati, e verificare di avere tutto. Guardare data e ora del messaggio: ciò che è segnato «non verificato», o che può essere cambiato da allora, si controlla prima di usarlo.
b. Non avvisare le altre chat del cambio.
c. Dire all'utente in due righe com'è andato il cambio, poi il punto della situazione. **Non iniziare lavori nuovi**: aspettare che l'utente dica com'è andata la prova della v43 sul telefono e da dove ripartire (proposta: critica dell'editor).

## Cosa leggere (e nient'altro)
1. `CLAUDE.md`: regole fisse; sezione «Sequenza di 11 skill di design e metodo di lavoro» (regole, metodo dell'anteprima, i 11 passi, errori da non ripetere) e «Applicazione a IDEAS» (ordine deciso dall'utente il 17-18/12); riga «Lezioni di collaudo (18/12)» in «Dove si salva».
2. `STATO.md`: dove siamo, riga «Passo 11 (critica finale) e v43» nella tabella, decisioni 41-45, cose aperte, prossimo passo.
3. `README.md`: funzionamento tecnico e collaudo (**36 prove** elencate; la batteria completa si lancia con le righe `node test/...` del README; `apertura-test` e `worker-gtoken-test` a parte).
4. `docs/DESIGN.md`: documento di stile (stella polare «Il taccuino tattile»).

## Dove siamo
- Online c'è **`idee-v43`** (`3762fe6` su `main`; il codice è `d3c0093`, poi `01b1e28` = solo una prova corretta, poi `3762fe6` = solo memoria). Verificato oggi: `sw.js` online = idee-v43; su GitHub Collaudo, «Sito risponde» e pubblicazione **verdi** su `3762fe6`; sul sito vero 5 prove di grafica OK.
- La v43 contiene 15 modifiche di grafica e interfaccia di Home, Dettaglio e «Da fare» (elenco nella tabella di `STATO.md`). Nessuna modifica a dati, sincronizzazione, server.
- **Non verificato**: la v43 **sul telefono vero** (l'utente non l'ha ancora provata), tema scuro sul telefono, VoiceOver/TalkBack, il video nel Dettaglio (nei dati finti non c'è), notch dell'iPhone.

## Fatto e confermato (da NON richiedere)
- Scelte dell'utente: ordine dei passi (il passo 11 subito sulle schermate **e di nuovo alla fine**, poi 9 e 10); sfumatura sotto il dado = prima versione proposta (124 px); icone della testata **invariate**; Stato del Dettaglio **resta a 5 pulsanti**; tenute data in testata su una riga, «Cambia ora» e foto a tutto schermo; filtri fissi in Home; pubblicata la v43 in un solo invio.
- Passi della sequenza fatti: 1, 2, 3, 4, 5, 6 e **11 su Home, Dettaglio e «Da fare»**. Saltati: 7 e 8.
- Non erano difetti (verificato): titoli h2→h4 delle card (sono pulsanti con nome pronto), «pulsante di stato che si allarga» (solo l'effetto 3D voluto).

## Lavori aperti e prossima mossa
1. **Aspettare il parere dell'utente sulla v43 provata sul telefono**; se qualcosa non va si può togliere **una modifica sola** (15 commit sul ramo di quella chat, ognuno con la sua prova) o tornare alla v42 annullando l'invio su `main`.
2. **Critica dell'editor** (passo 11, ultima schermata): stesso metodo di oggi — due assistenti separati (uno giudica il design, l'altro misura con il rilevatore e il browser, a **390 px**, iPhone 13 del kit), copia dell'app **fuori dall'archivio** con idee finte, responso unico con difetti in ordine di gravità e domande di sostanza a parte; poi **una correzione alla volta** con anteprima prima/dopo (pagina privata), prova nuova che fallisce prima e passa dopo, versione in `sw.js`, sì per `main` con elenco in italiano semplice e come si torna indietro. Le skill di design nel cloud non ci sono: il metodo e il rilevatore si prendono da `git clone https://github.com/pbakaus/impeccable` in cartella di lavoro (senza hook, fuori dall'archivio); rilevatore iniettato: `crates/live/assets/detect-antipatterns-browser.js`, funzione `impeccableDetectAsync`.
3. **«Da fare», ancora aperto** (con l'utente): la data corta a sinistra della card è la data di creazione senza etichetta → lasciarla / toglierla dalle card con promemoria / scrivere «creata» (domanda posta, **senza risposta**); dettagli piccoli: focus perso dopo un chip da tastiera ed Esc che non chiude, vuoto senza invito, filtro categoria che si azzera in silenzio, toast che può coprire una card, miniature su due righe con 14 allegati. Domande di sostanza senza risposta: ordine di «Prossimi promemoria», «Visto/Rimanda» dalla lista (funzione nuova), idee ferme da molto che salgono di priorità.
4. Poi **passo 9** (fix-layout-shift: rete lenta «Slow 4G», cache spenta, 390 e 1440 px, video prima/dopo; si corregge la causa, mai nascondendo) e **passo 10** (interrupt-ui: cinque clic di fila, apri e chiudi subito, anche con «riduci movimento»), poi **11 finale da rifare** su tutta l'app.
5. Dettagli non decisi: «ogni mese» dal 31 resta sul 28 dopo febbraio (proposta: lasciare così); pallini ocra/rosa antico/tortora sotto 3:1 sul bianco (non toccati).
6. **Strumenti**: nella cartella di lavoro della chat vecchia c'erano il kit delle anteprime e i copioni delle misure; **non ci saranno più**. Il kit (`kit.js`, `anteprima.js`, `LEGGIMI.md`) sta sul ramo `claude/laughing-darwin-nq8fi8` in `test/design-kit/` (`git fetch origin claude/laughing-darwin-nq8fi8`, poi `git show origin/claude/laughing-darwin-nq8fi8:test/design-kit/kit.js`); si copia **fuori dall'archivio**. Dopo ogni cambio di turno i server `python3 -m http.server` si fermano: riavviarli. Nel kit non usare `page.tap` sulle card: `click()` da `evaluate` e attesa di 1,2 s. Un'anteprima si pubblica con `publish_files` come pagina privata (`node anteprima.js config.json uscita.html`).
7. Controlli: **chiave Cloudflare scade il 15/12/2027** (promemoria nel calendario personale dell'utente: 15/11/2027); controlli giornalieri di GitHub da riattivare circa il 13/02/2027 (promemoria 10/02/2027).

## Solo sul ramo (non su `main`)
- Niente di codice dell'app: il ramo di questa chat, `claude/busy-allen-drzr2t`, è uguale a `main` (`3762fe6`).
- Il kit per le anteprime (`test/design-kit/`) e l'analisi (`docs/analisi-design-2026-12-16.md`) stanno sul ramo `claude/laughing-darwin-nq8fi8` (non vanno su `main`).

## Cosa richiede il sì dell'utente
- Qualsiasi codice o file su `main` (ogni volta, con elenco in italiano semplice e come si torna indietro in un minuto).
- Ogni modifica grafica: approvazione dell'anteprima.
- Cancellare o scollegare qualsiasi cosa.

## Prima frase da dirgli
«Cambio chat fatto: ho letto PROSSIMA CHAT.md, STATO.md, CLAUDE.md e DESIGN.md. Online c'è la v43 (filtri fissi, sfumatura del dado, ritocchi a Dettaglio e «Da fare»), con Collaudo e sito verdi. Com'è andata la prova sul telefono? Poi ripartiamo dalla critica dell'editor, se ti va.»
