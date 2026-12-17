# Messaggio per la chat nuova di IDEAS

**Scritto il 17/12/2026 alle 04:40 (ora italiana).** Ogni cosa qui era vera a quest'ora, ma può essere cambiata: prima di agire su un file, un dato o un servizio, controlla che sia ancora così.

## Compiti della chat nuova
a. Leggere il messaggio e i file indicati, e verificare di avere tutto. Guardare data e ora del messaggio: ciò che è segnato «non verificato», o che può essere cambiato da allora, si controlla prima di usarlo.
b. Non avvisare le altre chat del cambio.
c. Dire all'utente in due righe com'è andato il cambio, poi il punto della situazione. Non iniziare lavori nuovi.

## Cosa leggere (e nient'altro)
1. `CLAUDE.md`: regole fisse (nuova eccezione del 17/12 per le modifiche grafiche «tutte insieme»).
2. `STATO.md`: dove siamo, decisioni (fino alla 32), cose aperte, prossimo passo, cosa deve fare l'utente.
3. `README.md`: funzionamento tecnico e collaudo (**20 prove**).

## Dove siamo
- Online c'è **`idee-v38`** (`74b0b69` su `main`, pubblicata il 17/12 con il sì dell'utente «tutto in un invio»): modifica 7 «titoli e testo intero» e pacchetti 4, 7, 8, 5, 6 dell'analisi del design. Verificato: `sito-risponde` = idee-v38, sul sito vero service worker v38 e apertura senza rete, le 6 prove nuove OK sul sito vero, collaudo su GitHub verde (su `main` al secondo giro: il primo rosso era il caso H di `sync-test`, un controllo di tempo; l'app era corretta).
- **L'utente ha provato la v38 sul telefono: ok** (17/12).

## Fatto e confermato (da NON richiedere)
- Modifiche 1-7 e pacchetti 4-8: anteprime approvate dall'utente (pagina unica con 38 voci, «approvo tutte»), pubblicate, provate sul telefono. Dettagli in `STATO.md` (tabella e decisioni 27-32).
- Scelte dell'utente per i pacchetti 7 e 8 (decisione 29): già realizzate.

## Solo sul ramo (non su `main`)
Ramo `claude/funny-wozniak-arssf4` (`git fetch origin claude/funny-wozniak-arssf4`):

| Commit | Cosa contiene |
|---|---|
| `bb5d316` | Solo la prova `test/sync-test.js`, caso H: aspetta che l'app ripulisca l'indirizzo (falliva a volte sui computer lenti di GitHub). Nessun file dell'app. Va su `main` con il prossimo invio di codice e un sì |

Il kit per le anteprime (`test/design-kit/`) e l'analisi (`docs/analisi-design-2026-12-16.md`) stanno sul ramo `claude/laughing-darwin-nq8fi8` (non vanno su `main`).

## Lavori aperti e prossima mossa
1. Chiedere all'utente **quale scorciatoia dell'icona togliere** per far comparire «Detta» (Nota vocale, Foto, Disegno, Da fare). **Non verificato**: che Chrome su Android ne mostri solo 3 (letto nella documentazione, non provato sul telefono). Poi: modifica piccola con anteprima, prova nuova, versione v39, sì per `main` (insieme a `bb5d316`).
2. Chiedere se sostituire il **nome di persona** nei file di memoria con «l'utente» (chiesto più volte, nessuna risposta).
3. Non decisi: «ogni mese» dal 31 resta sul 28 dopo febbraio (mia proposta: lasciare così); verde `--sage` e colori delle categorie sotto 4,5:1.

## Cosa richiede il sì dell'utente
- Qualsiasi codice su `main` (compreso `bb5d316`).
- Ogni modifica grafica: approvazione dell'anteprima.
- Cancellare o scollegare qualsiasi cosa; cambiare i nomi nei file di memoria.

## Non verificato
- Su iPhone: tutto il pacchetto 5 (pressione lunga, zoom, barra di stato, tastiera), Google Calendar/Outlook dalla nuova scelta.
- Lettori di schermo veri (TalkBack, VoiceOver); messaggio «spazio pieno?» con un rifiuto vero di Drive.

## Prima frase da dire all'utente
«Cambio chat fatto: ho letto PROSSIMA CHAT.md, STATO.md e CLAUDE.md. Online c'è la v38 (tutte le modifiche dell'analisi del design) e sul tuo telefono funziona. Restano due domande: quale scorciatoia dell'icona togliere per far comparire «Detta», e se sostituire il tuo nome nei file di memoria con «l'utente».»
