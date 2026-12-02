# STATO del progetto IDEAS

Ultimo aggiornamento: **02/12/2026** («salva tutto»). Regole fisse in `CLAUDE.md`, funzionamento tecnico in `README.md`.

## Dove siamo
App per smartphone (web app installabile) per raccogliere idee: testo, dettatura, audio, disegni, foto, video; categorie, stati, promemoria con notifiche, vista «Da fare», copia su Dropbox. In uso ogni giorno sul telefono dell'utente.
**Punto 2 chiuso. Percorsi degli allegati corretti (versioni 11 e 12).** Il 02/12 il telefono è passato alla nuova app Dropbox «Cartella dell'app» (`/Applicazioni/Idee/Idee`, versione 13): migrazione riuscita e verificata. **Subito dopo l'utente ha deciso di tornare a `09 - IDEE`** con la vecchia app ad accesso completo (versione 14, in corso). Versione online: **`idee-v13`**.

## Fatto e come è stato verificato
| Cosa | Verifica |
|---|---|
| App pubblicata con GitHub Pages da `main` | Pagina e file principali rispondono (02/12, dopo la pubblicazione della versione 12) |
| **Versione 11** (commit `830579c`): gli allegati si cercano e si cancellano **sempre nella cartella `Allegati` di quella collegata**, usando il nome del file (prima si usava il percorso completo della cartella originale, anche da una copia). Formato dei dati su Dropbox invariato | Prove I (copia isolata) e J (cartella spostata) col Dropbox finto: falliscono con la 10, passano con la 11. Online ok. Utente: telefono ok con la 11 |
| **Versione 12** (commit `db925a5`): se la cartella collegata cambia, gli allegati caricati nella cartella precedente vengono **ricaricati nella nuova** con lo stesso nome; nella stessa cartella nessun caricamento in più. Difetto trovato provando la migrazione: con la 11 la cartella nuova restava senza foto e audio, senza avvisi | Prova K (migrazione a cartella nuova vuota): fallisce con la 11, passa con la 12; nessun avviso, tutto caricato, cartella vecchia non toccata. 12 prove su 12 OK. Online ok. Utente: telefono ok con la 12 |
| Nomi dei file in `Allegati` | Dal codice: data e minuto dell'idea + titolo + posizione + 4 caratteri casuali + estensione. Doppioni praticamente impossibili (circa 1 su 1,7 milioni, solo con stessa idea-minuto e stesso titolo); se capitasse, il secondo file sostituirebbe il primo. Rischio invariato rispetto a prima |
| **Codice nuovo su `main`** (commit `cd3ba15`, un solo commit, versione cache `idee-v10`), 5 modifiche: 1) un'app nuova collegata a un Dropbox con dati non vi porta le categorie di esempio mai usate; 2) modalità **sola lettura** (`?sololettura=1` / `?sololettura=0`, resta accesa anche dopo il login Dropbox); 3) **allegato mancante**: la sincronizzazione si ferma e apre la finestra «Ignora e continua» (che toglie l'allegato dall'idea); 4) i file su Dropbox si cancellano **solo dopo** aver aggiornato l'elenco (prima un'interruzione poteva creare allegati «mancanti» finti: difetto vecchio, corretto); 5) aggiornamento automatico sul telefono | 9 prove automatiche con Dropbox finto tutte OK (`test/sync-test.js`, sul ramo di lavoro); la versione precedente falliva le prove A, B, C, G. Online: versione nuova pubblicata, app aperta senza errori (browser di prova). Utente: telefono aggiornato, idee e categorie uguali a prima, ↻ senza avvisi |
| **Prova di recupero dal PC** con la versione 10 (Chrome, sola lettura, collegato alla copia `09 - IDEE prova`; gli allegati arrivavano ancora dalla cartella originale) | Utente: 4 idee, foto e audio ok, categorie giuste (5 principali + 2 sottocategorie, nessun doppione). Dopo la prova: nessun file cambiato su Dropbox in nessuna delle due cartelle (date e dimensioni controllate) |
| Copia di prova `09 - IDEE prova` (fatta dall'utente) | Identica all'originale: `idee.json` letto e confrontato, altri file stesse dimensioni e date |
| Idea di prova con foto e audio (punto 1d) | Allegati presenti in `09 - IDEE/Allegati` e citati nell'elenco |
| Backup da telefono (⚙ → Scarica backup) | Utente l'ha fatto il 01/12. Dal codice: contiene anche foto, audio, video, disegni; «Ripristina backup» aggiunge solo le idee mancanti e non sostituisce quelle esistenti. **Ripristino non provato dal vivo**. Supposto: con video lunghi il file può essere troppo pesante |
| «Scollega» | Dal codice: revoca solo l'accesso di quel browser; non tocca file su Dropbox; le idee restano nel browser (si tolgono cancellando i dati del sito in Chrome) |
| Server promemoria su Cloudflare, notifiche, ricorrenze, vista Da fare | Provate dall'utente il 25/11 |

## Decisioni
1. ~~(01/12) Cartella Dropbox futura: `/Applicazioni/Idee`~~ → **sostituita il 02/12: la cartella resta `09 - IDEE`** con l'app Dropbox ad accesso completo. Scelta consapevole dell'utente: non riproporre la cartella dedicata (vedi `CLAUDE.md`).
2. (01/12) Archivio: strada A = archivio privato + app su Cloudflare. **Sospesa il 02/12: l'utente decide più avanti, non toccare.**
3. (01/12) Dal codice pubblicato su Cloudflare togliere nome, azienda, categorie reali, descrizione account; indirizzo neutro. All'utente si chiede solo la «App key» di Dropbox.
4. (02/12) Su `main` con «salva tutto» vanno **solo** `STATO.md` e `CLAUDE.md`; il codice dell'app solo con sì esplicito ogni volta, in commit separati dalla memoria.
5. (02/12) Prove su copie della cartella Dropbox **solo in sola lettura** (regola prudente, anche se dalla versione 11 una copia non tocca più l'originale).
6. (02/12) La copia `09 - IDEE prova` e l'idea «Prova allegati» si tengono fino alla fine del punto 1; si cancellano solo con un sì.
7. (02/12) Si continua nella stessa chat finché c'è contesto; il messaggio per una chat nuova si scrive solo se richiesto.
8. (02/12) La prova dal PC con la versione 10 resta valida per il recupero; il comportamento nuovo degli allegati si verifica dal vivo al punto 1 (PC in sola lettura sulla cartella nuova, che non vede la vecchia).

## Cose aperte, in ordine
1. **Ritorno a `09 - IDEE` (versione 14, in corso).** Codice: chiave della vecchia app in `config.js`; la protezione «chiave cambiata» fa ricollegare il telefono da zero. Prova N col Dropbox finto OK (telefono con tutte le idee, anche quelle nate nella cartella nuova, si ricollega alla cartella vecchia che ne ha solo una parte: nessun avviso, niente perso, niente doppioni, cartella nuova non toccata). Poi: backup dal telefono, pubblicazione con sì, ricollegamento a `09 - IDEE`, controllo insieme (idee, categorie, allegati). **Non cancellare `Applicazioni\Idee` né la nuova app Dropbox finché l'utente non lo dice.**
1bis. (Storico) **Punto 1 — nuova app Dropbox «Cartella dell'app»** (`/Applicazioni/Idee`): fatto e verificato il 02/12 (migrazione dal telefono, prova dal PC in sola lettura, idea nuova arrivata solo nella cartella nuova), poi abbandonato per scelta dell'utente. Sequenza prevista: a) l'utente crea la nuova app nella console Dropbox (guidato passo passo) e manda solo la App key; b) nuova chiave in `config.js` → codice su `main` con sì; c) sul telefono: Scollega → Collega Dropbox → cartella nell'app nuova; la prima sincronizzazione carica idee e allegati nella cartella nuova (provato col Dropbox finto, prova K); d) controllo dei file nella cartella nuova; e) prova dal PC in sola lettura sulla cartella nuova (verifica dal vivo degli allegati); f) la cartella `09 - IDEE` resta finché l'utente non dice sì alla cancellazione; poi si cancella la vecchia app Dropbox (con sì). Da chiarire prima di b): cosa succede alle notifiche e all'indirizzo di ritorno (Redirect URI) con la nuova app.
2. **Punto 3 — app su Cloudflare con indirizzo neutro** e codice pubblicato senza nomi, azienda, categorie reali, descrizione account. Il nuovo indirizzo riparte vuoto: idee recuperate da Dropbox, poi si riattivano le notifiche e si aggiunge il nuovo indirizzo nella console Dropbox. Il server promemoria ha un riferimento aziendale nell'indirizzo: proposta (supposta, da verificare su Cloudflare) cambiare il sottodominio con uno neutro; le iscrizioni alle notifiche restano valide. Decide l'utente.
3. **Archivio privato — per ultimo** (con sì), dopo il controllo di tutte le idee nell'app nuova.
4. **Pulizia finale** (ognuna con sì): `09 - IDEE prova`, idea «Prova allegati», cartella Dropbox vecchia, vecchia app Dropbox, app al vecchio indirizzo sul telefono, pulizia di `README.md` e `docs/` (contengono ancora nomi e descrivono l'accesso «Dropbox completo»).
5. Da valutare: portare su `main` lo script di collaudo `test/sync-test.js` (12 prove; oggi solo sul ramo di lavoro `claude/gifted-euler-cx4r98`), con sì.
6. Dettaglio estetico lasciato apposta: in sola lettura la finestra di collegamento scrive comunque «Sincronizzazione completata ✓».

## Prossimo passo
Punto 1, passo a): guidare l'utente nella creazione della nuova app Dropbox «Cartella dell'app» e ricevere solo la App key. Prima, controllare nel codice cosa cambia con la nuova app (chiave, Redirect URI, cartella) e dirlo all'utente.

## Cosa deve fare l'utente
1. Non cancellare `09 - IDEE prova`, la cartella `09 - IDEE` né l'idea «Prova allegati».
2. Dare l'ok per partire col punto 1.
