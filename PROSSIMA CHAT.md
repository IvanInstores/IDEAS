# Messaggio per la chat nuova di IDEAS

**Scritto il 19/12/2026 alle 06:26 (ora italiana).** Ogni cosa qui era vera a quest'ora, ma può essere cambiata: prima di agire su un file, un dato o un servizio, controlla che sia ancora così.

## Compiti della chat nuova
a. Leggere il messaggio e i file indicati, e verificare di avere tutto. Guardare data e ora del messaggio: ciò che è segnato «non verificato», o che può essere cambiato da allora, si controlla prima di usarlo.
b. Non avvisare le altre chat del cambio.
c. Dire all'utente in due righe com'è andato il cambio, poi il punto della situazione. **Non iniziare lavori nuovi**: aspettare che l'utente dica da dove ripartire.

## Cosa leggere (e nient'altro)
1. `CLAUDE.md`: regole fisse; in particolare «Dove si salva» (prove nei tre posti, «Lezioni di collaudo», «Lezioni del 19/12», telefono Android S25 tema scuro, **solo telefono**) e «Modifiche grafiche dell'app».
2. `STATO.md`: «Dove siamo», decisioni **72-89** (passo 11 finale), «Cose aperte», «Prossimo passo».
3. `README.md`: funzionamento tecnico e Collaudo (**50 prove**, lanciate con le righe `node test/...` e `python3 -m http.server 8765` nella cartella del progetto).

## Dove siamo
- Online c'è **`idee-v57`** (codice `ff1593a`). Verificato il 19/12: `sw.js` online = idee-v57, 10/10 file principali 200, prove nuove verdi sul sito vero, «Sito risponde» e Collaudo verdi su GitHub. **L'utente l'ha provata sul telefono: ok.**
- In questa chat: **passo 11 finale** su tutta l'app (30/40), correzioni pubblicate come v51-v57 (Cerca con una sola ×, data del Dettaglio su una riga, pulsanti di Categorie a 44 px, titoli delle testate al centro, avviso dei promemoria tolto aprendo l'editor, pulsante letto «Backup e dati», lettore audio con i colori dell'app, anello sul campo Cerca). **Sequenza delle 11 skill chiusa.**

## Fatto e confermato (da NON richiedere né riproporre)
- Promemoria scaduto: riquadro lasciato com'è (decisione 80). Banner «idea da riprendere» anche in Cerca (86). Nome «Backup e dati» (84).
- Non difetti, non riproporre: livelli dei titoli dentro le card, riquadri in Backup e dati, OneDrive «In arrivo» sbiadito (87); cestino rosso in Categorie (regola di DESIGN.md, 78).

## Lavori aperti e prossima mossa
- **Nessun lavoro in corso.** Idee di funzioni nuove su «Da fare» (`STATO.md` → Cose aperte 2): solo se l'utente lo chiede.
- **Non verificato**: lettori di schermo veri (TalkBack); app installata con poco campo sul telefono vero (solo simulato).

## Strumenti (i file temporanei di questa chat non ci saranno più)
- Kit delle anteprime **solo sul ramo** `claude/festive-fermat-j56g61`, cartella `test/design-kit/` (`kit.js`, `anteprima.js`, `salti.js`, `interrompi.js`, `LEGGIMI.md`): `git fetch origin claude/festive-fermat-j56g61`, poi `git show origin/claude/festive-fermat-j56g61:test/design-kit/<file>`, e copiarlo **fuori dall'archivio**. Nota: `kit.js` è della v50, ma funziona con la v57 (usato così il 19/12).
- Rilevatore di impeccable: `git clone https://github.com/pbakaus/impeccable` in cartella di lavoro (senza hook); `crates/live/assets/detect-antipatterns-browser.js`, funzione `impeccableDetectAsync`.

## Solo sul ramo (non su `main`)
- Ramo `claude/festive-fermat-j56g61`: solo `test/design-kit/` (strumenti di prova, non fanno parte dell'app); il codice dell'app lì è vecchio (v50).
- Ramo di questa chat `claude/beautiful-carson-c1leo0`: uguale a `main` (codice v57 e file di memoria).

## Cosa richiede il sì dell'utente
- Qualsiasi codice o file su `main` (ogni volta, con elenco in italiano semplice e come si torna indietro in un minuto).
- Ogni modifica grafica: approvazione dell'anteprima.
- Cancellare o scollegare qualsiasi cosa.

## Prima frase da dirgli
«Cambio chat fatto: ho letto PROSSIMA CHAT.md, STATO.md e CLAUDE.md. Online c'è la v57, provata da te: ok. La sequenza delle 11 skill è chiusa e non ci sono lavori in corso: da dove ripartiamo?»
