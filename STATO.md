# STATO del progetto IDEAS

Ultimo aggiornamento: **02/12/2026** («salva tutto»). Regole fisse in `CLAUDE.md`, funzionamento tecnico in `README.md`.

## Dove siamo
App per smartphone (web app installabile) per raccogliere idee: testo, dettatura, audio, disegni, foto, video; categorie, stati, promemoria con notifiche, vista «Da fare», copia su Dropbox. In uso ogni giorno sul telefono dell'utente.
**Punto 2 (salvataggio e recupero) chiuso.** Prima del punto 1 (nuova cartella Dropbox) va corretto un difetto scoperto durante la prova: i percorsi degli allegati.

## Fatto e come è stato verificato
| Cosa | Verifica |
|---|---|
| App pubblicata con GitHub Pages da `main` | Pagina e file principali rispondono (02/12, dopo la pubblicazione del codice nuovo) |
| **Codice nuovo su `main`** (commit `cd3ba15`, un solo commit, versione cache `idee-v10`), 5 modifiche: 1) un'app nuova collegata a un Dropbox con dati non vi porta le categorie di esempio mai usate; 2) modalità **sola lettura** (`?sololettura=1` / `?sololettura=0`, resta accesa anche dopo il login Dropbox); 3) **allegato mancante**: la sincronizzazione si ferma e apre la finestra «Ignora e continua» (che toglie l'allegato dall'idea); 4) i file su Dropbox si cancellano **solo dopo** aver aggiornato l'elenco (prima un'interruzione poteva creare allegati «mancanti» finti: difetto vecchio, corretto); 5) aggiornamento automatico sul telefono | 9 prove automatiche con Dropbox finto tutte OK (`test/sync-test.js`, sul ramo di lavoro); la versione precedente falliva le prove A, B, C, G. Online: versione nuova pubblicata, app aperta senza errori (browser di prova). Utente: telefono aggiornato, idee e categorie uguali a prima, ↻ senza avvisi |
| **Prova di recupero dal PC** (Chrome, sola lettura, collegato alla copia `09 - IDEE prova`) | Utente: 4 idee, foto e audio ok. Dopo la prova: nessun file cambiato su Dropbox in nessuna delle due cartelle (date e dimensioni controllate) |
| Copia di prova `09 - IDEE prova` (fatta dall'utente) | Identica all'originale: `idee.json` letto e confrontato, altri file stesse dimensioni e date |
| Idea di prova con foto e audio (punto 1d) | Allegati presenti in `09 - IDEE/Allegati` e citati nell'elenco |
| Backup da telefono (⚙ → Scarica backup) | Utente l'ha fatto il 01/12. Dal codice: contiene anche foto, audio, video, disegni; «Ripristina backup» aggiunge solo le idee mancanti e non sostituisce quelle esistenti. **Ripristino non provato dal vivo**. Supposto: con video lunghi il file può essere troppo pesante |
| «Scollega» | Dal codice: revoca solo l'accesso di quel browser; non tocca file su Dropbox; le idee restano nel browser (si tolgono cancellando i dati del sito in Chrome) |
| Server promemoria su Cloudflare, notifiche, ricorrenze, vista Da fare | Provate dall'utente il 25/11 |

## Decisioni
1. (01/12) Cartella Dropbox futura: **`/Applicazioni/Idee`** (nuova app Dropbox «Cartella dell'app»).
2. (01/12) Archivio: **strada A** = archivio privato + app pubblicata sul Cloudflare dell'utente, a costo zero. L'archivio diventa privato **per ultimo**.
3. (01/12) Dal codice pubblicato su Cloudflare togliere nome, azienda, categorie reali, descrizione account; indirizzo neutro. All'utente si chiede solo la «App key» di Dropbox.
4. (02/12) Su `main` con «salva tutto» vanno **solo** `STATO.md` e `CLAUDE.md`; il codice dell'app solo con sì esplicito ogni volta, in commit separati dalla memoria.
5. (02/12) Prove sulla copia della cartella Dropbox **solo in sola lettura** (vedi difetto sotto).
6. (02/12) La copia `09 - IDEE prova` e l'idea «Prova allegati» si tengono fino al collaudo della correzione dei percorsi; si cancellano solo con un sì.

## Cose aperte, in ordine
1. **Percorsi degli allegati (nuovo, prima del punto 1).** In `idee.json` ogni allegato ha il percorso completo della cartella originale (`/09 - IDEE/Allegati/…`). Conseguenze verificate: un'app collegata a una copia legge gli allegati dall'originale; in modalità normale cancellerebbe file nell'originale; spostando la cartella (punto 1) ogni allegato risulterebbe «mancante» e la sincronizzazione si fermerebbe. Correzione proposta (da fare, collaudare col Dropbox finto e portare su `main` con sì): cercare l'allegato nella cartella `Allegati` della cartella collegata, usando il nome del file, e salvare i percorsi in modo relativo.
2. **Punto 1 — nuova app Dropbox «Cartella dell'app»** (`/Applicazioni/Idee`): l'utente la crea e manda solo la App key; si copiano i file nella nuova cartella; si ricollega il telefono; prova dal PC in sola lettura; la cartella attuale resta finché l'utente non dice sì alla cancellazione; poi si cancella la vecchia app Dropbox (con sì).
3. **Punto 3 — app su Cloudflare con indirizzo neutro** e codice pubblicato senza nomi, azienda, categorie reali, descrizione account. Il nuovo indirizzo riparte vuoto: idee recuperate da Dropbox, poi si riattivano le notifiche e si aggiunge il nuovo indirizzo nella console Dropbox. Il server promemoria ha un riferimento aziendale nell'indirizzo: proposta (supposta, da verificare su Cloudflare) cambiare il sottodominio con uno neutro; le iscrizioni alle notifiche restano valide. Decide l'utente.
4. **Archivio privato — per ultimo** (con sì), dopo il controllo di tutte le idee nell'app nuova.
5. **Pulizia finale** (ognuna con sì): `09 - IDEE prova`, idea «Prova allegati», cartella Dropbox vecchia, vecchia app Dropbox, app al vecchio indirizzo sul telefono, pulizia di `README.md` e `docs/` (contengono ancora nomi e descrivono l'accesso «Dropbox completo»).
6. Da valutare: portare su `main` lo script di collaudo `test/sync-test.js` (oggi solo sul ramo di lavoro `claude/gifted-euler-cx4r98`), con sì.
7. Dettaglio estetico lasciato apposta: in sola lettura la finestra di collegamento scrive comunque «Sincronizzazione completata ✓».

## Prossimo passo
Nella chat nuova: correggere i percorsi degli allegati (cosa aperta 1), collaudare col Dropbox finto (riprendere `test/sync-test.js` dal ramo `claude/gifted-euler-cx4r98`), mostrare l'elenco delle modifiche e come tornare indietro, aspettare il sì, poi pubblicare e far provare all'utente.

## Cosa deve fare l'utente
1. Se non l'ha già fatto, pulire il PC della prova: ⚙ → Scollega; aprire l'app con `?sololettura=0`; Chrome → Impostazioni → Privacy e sicurezza → Impostazioni sito → dati del sito dell'app → Elimina dati.
2. Confermare che sul PC le categorie erano 7, senza doppioni (non ancora confermato).
3. Non cancellare `09 - IDEE prova` né l'idea «Prova allegati».
4. Aprire la chat nuova con il messaggio preparato.
