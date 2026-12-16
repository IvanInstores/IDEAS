# Messaggio per la chat nuova di IDEAS

**Scritto il 16/12/2026 alle 23:50 (ora italiana).** Ogni cosa qui era vera a quest'ora, ma può essere cambiata: prima di agire su un file, un dato o un servizio, controlla che sia ancora così.

## Compiti della chat nuova
a. Leggere il messaggio e i file indicati, e verificare di avere tutto. Guardare data e ora del messaggio: ciò che è segnato «non verificato», o che può essere cambiato da allora, si controlla prima di usarlo.
b. Non avvisare le altre chat del cambio.
c. Dire all'utente in due righe com'è andato il cambio, poi il punto della situazione. Non iniziare lavori nuovi.

## Cosa leggere (e nient'altro)
1. `CLAUDE.md`: regole fisse (c'è una regola nuova sulle prove: mai `waitForFunction` con funzioni asincrone).
2. `STATO.md`: dove siamo, decisioni (fino alla 26), cose aperte, prossimo passo, cosa deve fare l'utente.
3. `README.md`: funzionamento tecnico e collaudo (14 prove).
4. Solo se si lavora al design, dal ramo `claude/laughing-darwin-nq8fi8`: `docs/analisi-design-2026-12-16.md` (pacchetti e ordine) e `test/design-kit/` (kit con idee finte e strumento per le anteprime).

## Dove siamo
- Online c'è **`idee-v31`** (pubblicata da `main` alle 23:43, con il sì dell'utente). Controllato tra le 23:44 e le 23:48: sito e file principali rispondono con la v31; Collaudo, «Sito risponde» e pubblicazione verdi su `main` (`e6070a3`); le 5 prove nuove passano anche sul sito vero (telefono simulato, browser pulito, senza cloud).
- La v31 contiene le **modifiche 1-5** del design, tutte approvate dall'utente con anteprima: testi lunghi che vanno a capo; conferma prima di perdere una modifica (e gesto indietro su una domanda = «Annulla»); bozza sul telefono se l'app viene chiusa; conferma per disegno e registrazione; «Annulla» per 6 secondi dopo Elimina.
- **Modifica 6 «apertura con poco campo» = `idee-v32`**: approvata dall'utente, collaudata, **solo sul ramo**. Si pubblica dopo che l'utente ha provato la v31 sul telefono e ha detto sì (decisione 26).

## Fatto e confermato (da NON richiedere)
- Modifiche 1-6: anteprime approvate dall'utente; per ognuna una prova nuova che fallisce con la versione prima e passa con quella dopo; collaudo su GitHub verde. Dettagli e verifiche nella tabella di `STATO.md`.
- Pubblicazione della v31 su `main` con il sì dell'utente («pubblica»).

## Solo sul ramo (non su `main`)
Ramo `claude/laughing-darwin-nq8fi8` (`git fetch origin claude/laughing-darwin-nq8fi8`):

| Commit | Cosa contiene |
|---|---|
| `042b327` | Codice della **v32**: solo `sw.js` (pagina dalla rete al massimo 2,5 s, poi la copia sul telefono; caratteri in una cache che resta tra le versioni), prova `test/apertura-test.js`, passo nuovo nel collaudo, due righe nel README |
| `958ec44`, `7d66386` | `docs/analisi-design-2026-12-16.md` e `test/design-kit/` (non fanno parte dell'app, non vanno su `main`) |

Sul ramo ci sono anche i commit delle modifiche 1-5: su `main` hanno numeri diversi (`fc04eb6`, `5c8a5fa`, `12dd174`, `f888b32`, `e6070a3`), ma il contenuto è lo stesso.

Per pubblicare la v32, **solo dopo il sì dell'utente**: ramo da `main` aggiornato → `git cherry-pick 042b327` → rilanciare tutte le prove del README (compresa `test/apertura-test.js`) → invio a `main` → `ASPETTA_VERSIONE=1 bash test/sito-risponde.sh`. Alle 23:47 ho verificato che `042b327` si applica su `main` senza conflitti, con file identici a quelli collaudati.

## Lavori aperti e prossima mossa
1. Esito delle prove dell'utente sulla v31 (le tre prove sono in `STATO.md` → «Cosa deve fare l'utente»). Se qualcosa non va: correggere, oppure tornare indietro con un invio che rimette il codice della v26 e un numero di versione più alto di quello online.
2. Poi, con il sì: pubblicare la v32.
3. Poi il **pacchetto 4 «testi e date giusti»**, una modifica alla volta con anteprima a fianco (strumento `test/design-kit/anteprima.js`, pagina privata «Oggi / Modificata / Affiancate») e approvazione.
4. Da chiedere all'utente (segnalato, nessuna risposta): sostituire il nome di persona rimasto in `CLAUDE.md` e `STATO.md` con «l'utente».

## Cosa richiede il sì dell'utente
- Pubblicare la v32 (o qualsiasi codice) su `main`.
- Ogni modifica grafica: approvazione dell'anteprima prima di applicarla.
- Cancellare o scollegare qualsiasi cosa; cambiare i nomi nei file di memoria.

## Non verificato
- Le modifiche 1-5 sul telefono vero: provate solo nel telefono simulato e sul sito vero con browser pulito.
- Sul telefono vero: che la registrazione continui mentre la domanda «Scartare la registrazione?» è aperta; i tempi di apertura della v32 con il campo vero (la soglia di 2,5 s è una mia scelta).
- Le skill di design (impeccable e le altre) in questa sessione **non sono state reinstallate**: le modifiche 1-6 venivano dall'analisi già fatta. Se servono di nuovo, si reinstallano come dice `CLAUDE.md`; che `git clone` degli archivi pubblici funzioni nella sessione nuova non è verificato.

## Prima frase da dire all'utente
«Cambio chat fatto: ho letto PROSSIMA CHAT.md, STATO.md e CLAUDE.md. Online c'è la v31 (modifiche 1-5, niente idee perse); la v32 (apertura con poco campo) è pronta sul ramo e aspetta che tu provi la v31 sul telefono e mi dica sì. Com'è andata la prova?»
