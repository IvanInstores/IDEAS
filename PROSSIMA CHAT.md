# Messaggio per la chat nuova di IDEAS

**Scritto il 17/12/2026 alle 23:47 (ora italiana).** Ogni cosa qui era vera a quest'ora, ma può essere cambiata: prima di agire su un file, un dato o un servizio, controlla che sia ancora così.

## Compiti della chat nuova
a. Leggere il messaggio e i file indicati, e verificare di avere tutto. Guardare data e ora del messaggio: ciò che è segnato «non verificato», o che può essere cambiato da allora, si controlla prima di usarlo.
b. Non avvisare le altre chat del cambio.
c. Dire all'utente in due righe com'è andato il cambio, poi il punto della situazione. **Eccezione chiesta dall'utente il 17/12** («proseguiamo direttamente con i prossimi passi uno alla volta»): dopo il punto della situazione si parte **subito con il passo 11**, senza aspettare un altro via.

## Cosa leggere (e nient'altro)
1. `CLAUDE.md`: regole fisse; sezione «Sequenza di 11 skill di design e metodo di lavoro» (regole, metodo dell'anteprima, i 11 passi, errori da non ripetere) e «Applicazione a IDEAS».
2. `STATO.md`: dove siamo, decisioni (fino alla 40), cose aperte, prossimo passo.
3. `README.md`: funzionamento tecnico e collaudo (**23 prove**).
4. `docs/DESIGN.md`: documento di stile (passo 2), stella polare «Il taccuino tattile».

## Dove siamo
- Online c'è **`idee-v42`** (`ac1e739` su `main`): v39 scorciatoie senza «Da fare», v40 palette campione (ipotesi A), v41 dado fatto con Blender (6 immagini sulle facce, sorgenti in `blender/`), v42 colori rimasti allineati (ombre, disegno, anello registrazione, categorie di esempio). Verificato: `sito-risponde` = idee-v42, Collaudo su GitHub success, prove OK anche sul sito vero.
- **Non verificato**: v39-v42 sul telefono vero, tranne «Detta» nelle scorciatoie (l'utente: compare). Disegno, registrazione, dado, colori: da provare.

## Fatto e confermato (da NON richiedere)
- Scelte dell'utente: palette = ipotesi A; scorciatoia «Detta» al posto di «Da fare»; nome di persona tolto dai file di memoria; dado = opzione B (sei immagini sulle facce); stella polare = «Il taccuino tattile»; `docs/DESIGN.md` nell'archivio; sì alla pubblicazione di v39-v42.
- Passi della sequenza già fatti: 1 (25/40 il 16/12, da rifare), 2, 3, 4, 5, 6. Saltati: 7 e 8.

## Lavori aperti e prossima mossa
**Si parte subito, uno alla volta (decisione 40): passo 11 → 9 → 10.**
1. **Passo 11** (`impeccable` critique finale), sulla **Home** e poi Dettaglio, «Da fare», editor: metodo del passo 1 (due assistenti separati: uno giudica il design, l'altro fa girare il rilevatore e guarda nel browser; poi si uniscono i giudizi; difetti in ordine di gravità). Solo **una skill alla volta**. Le skill di design nel cloud non ci sono: il metodo e il codice di impeccable si prendono dall'archivio pubblico (`git clone` di `pbakaus/impeccable` in cartella di lavoro, **senza hook, fuori dall'archivio**); l'ultima volta il clone ha funzionato. Su una copia dell'app fuori dall'archivio con idee finte (kit: `test/design-kit/` sul ramo `claude/laughing-darwin-nq8fi8`). Poi correggere i ritocchi d'aspetto **approvati**, uno alla volta, ognuno con anteprima prima/dopo come pagina privata, prova nuova, versione nuova in `sw.js`, sì per `main`.
2. **Passo 9** (fix-layout-shift: rete lenta «Slow 4G», cache spenta, 390 e 1440 px, video prima/dopo; si corregge la causa, mai nascondendo) e **passo 10** (interrupt-ui: cinque clic di fila, apri e chiudi subito, anche con «riduci movimento»).
3. Una sola domanda alla volta all'utente, con esempi di cosa cambia; problemi di sostanza (testi, regole, numeri) come domanda a parte, mai corretti da soli.
4. Dettagli non decisi: «ogni mese» dal 31 resta sul 28 dopo febbraio (proposta: lasciare così); pallini ocra/rosa antico/tortora sotto 3:1 sul bianco (non toccati).
5. Strumenti: Blender come modulo Python (`bpy`) è nella cartella di lavoro della vecchia chat e **potrebbe non esserci più**: per rifare il dado si reinstalla con `pip install bpy numpy` in un ambiente a parte (vedi `blender/LEGGIMI.md`).

## Solo sul ramo (non su `main`)
- Niente di codice dell'app. Il ramo di questa chat era `claude/confident-carson-1osc02` (= `main` più, eventualmente, i soli file di memoria di questo salvataggio).
- Il kit per le anteprime (`test/design-kit/`) e l'analisi (`docs/analisi-design-2026-12-16.md`) stanno sul ramo `claude/laughing-darwin-nq8fi8` (non vanno su `main`).

## Cosa richiede il sì dell'utente
- Qualsiasi codice o file su `main` (ogni volta, con elenco in italiano semplice e come si torna indietro).
- Ogni modifica grafica: approvazione dell'anteprima.
- Cancellare o scollegare qualsiasi cosa.

## Non verificato
- v39-v42 sul telefono vero (disegno, registrazione, dado, colori); iPhone (pacchetto 5, Google Calendar/Outlook); lettori di schermo veri; messaggio «spazio pieno?» con un rifiuto vero di Drive.

## Prima frase da dire all'utente
«Cambio chat fatto: ho letto PROSSIMA CHAT.md, STATO.md, CLAUDE.md e DESIGN.md. Online c'è la v42 (colori, dado, scorciatoie). Parto subito con il passo 11, il giro finale di critica sul design, partendo dalla Home.»
