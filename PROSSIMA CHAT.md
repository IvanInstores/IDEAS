# Messaggio per la chat nuova di IDEAS

**Scritto il 19/12/2026 alle 03:00 (ora italiana).** Ogni cosa qui era vera a quest'ora, ma può essere cambiata: prima di agire su un file, un dato o un servizio, controlla che sia ancora così.

## Compiti della chat nuova
a. Leggere il messaggio e i file indicati, e verificare di avere tutto. Guardare data e ora del messaggio: ciò che è segnato «non verificato», o che può essere cambiato da allora, si controlla prima di usarlo.
b. Non avvisare le altre chat del cambio.
c. Dire all'utente in due righe com'è andato il cambio, poi il punto della situazione. **Non iniziare lavori nuovi**: aspettare che l'utente dica da dove ripartire (proposta: passo 11 finale su tutta l'app).

## Cosa leggere (e nient'altro)
1. `CLAUDE.md`: regole fisse; in particolare «Sequenza di 11 skill e metodo di lavoro», «Applicazione a IDEAS», e in «Dove si salva» le righe «Lezioni di collaudo», «Telefono dell'utente» (Android S25, tema scuro, **solo telefono**) e «Ogni prova nuova va in tre posti».
2. `STATO.md`: «Dove siamo», decisioni **56-71**, «Cose aperte», «Prossimo passo».
3. `README.md`: funzionamento tecnico e Collaudo (**43 prove**, lanciate con le righe `node test/...` e `python3 -m http.server 8765` nella cartella del progetto).
4. `docs/DESIGN.md`: documento di stile.

## Dove siamo
- Online c'è **`idee-v50`** (codice `839a1ac`). Verificato il 19/12: `sw.js` online = idee-v50, file principali 200, prove nuove verdi sul sito vero, «Sito risponde» e Collaudo verdi su GitHub. **L'utente l'ha provata sul telefono: ok.**
- In questa chat: v48 (editor punti 5-11), v49 («creata» in «Da fare»), passo 9 misurato senza correzioni (indice di salto 0,005), v50 (passo 10: «Salva» e subito «+» al primo tocco). Tutte provate dall'utente: ok.
- **Non verificato**: lettori di schermo veri (TalkBack) sulle schermate; il comportamento dell'app installata con poco campo sul telefono vero (solo simulato).

## Fatto e confermato (da NON richiedere)
- Decisioni dell'utente: «Salva» solo in alto (60); niente Esc, l'app si usa solo dal telefono (61); data «creata» in «Da fare», versione B (62); 4 dettagli piccoli di «Da fare» chiusi senza modifiche (66).
- Gomma del disegno = pallino bianco con icona «Gomma» (56).

## Lavori aperti e prossima mossa
1. **Passo 11 finale** (impeccable critique) su tutta l'app: prima chiedere il via all'utente, poi due assistenti separati (design + rilevatore/misure, S25 384 px, tema scuro), un responso unico con i difetti in ordine di gravità e le domande di sostanza a parte; dire apertamente cosa **non** è un difetto.
2. Idee di funzioni nuove su «Da fare» (`STATO.md` → Cose aperte 2): solo se l'utente lo chiede.

## Strumenti (i file temporanei di questa chat non ci saranno più)
- Kit delle anteprime aggiornato **solo sul ramo** `claude/festive-fermat-j56g61`, cartella `test/design-kit/` (commit `edc90d6`): `kit.js` (S25 predefinito, opzioni `base`, `ctxOpts`), `anteprima.js`, `salti.js` (passo 9), `interrompi.js` (passo 10), `LEGGIMI.md`. Prenderlo con `git fetch origin claude/festive-fermat-j56g61`, poi `git show origin/claude/festive-fermat-j56g61:test/design-kit/<file>`, e copiarlo **fuori dall'archivio**.
- Rilevatore di impeccable: `git clone https://github.com/pbakaus/impeccable` in cartella di lavoro (senza hook); `crates/live/assets/detect-antipatterns-browser.js`, funzione `impeccableDetectAsync`. La skill `fix-layout-shift` nel cloud non c'era: il passo 9 è stato misurato con il «layout shift» del browser.

## Solo sul ramo (non su `main`)
- Ramo `claude/festive-fermat-j56g61`: il codice dell'app è uguale a `main` (v50). In più c'è solo `test/design-kit/` (strumenti di prova, non fanno parte dell'app).

## Cosa richiede il sì dell'utente
- Qualsiasi codice o file su `main` (ogni volta, con elenco in italiano semplice e come si torna indietro in un minuto).
- Ogni modifica grafica: approvazione dell'anteprima.
- Cancellare o scollegare qualsiasi cosa.

## Prima frase da dirgli
«Cambio chat fatto: ho letto PROSSIMA CHAT.md, STATO.md, CLAUDE.md e DESIGN.md. Online c'è la v50 (passi 9 e 10 chiusi), provata da te: ok. Resta la critica finale su tutta l'app: parto?»
