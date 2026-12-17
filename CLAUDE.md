# Regole fisse del progetto IDEAS (per Claude Code)

## All'inizio di ogni chat
1. Leggi **`STATO.md`**: dove siamo, decisioni, cose aperte, prossimo passo.
2. Leggi `README.md` per il funzionamento tecnico.

## Come rispondere
- Italiano semplice, sintetico, elenchi e tabelle. Guida passo passo sulle cose tecniche, con riepilogo finale.
- Distingui sempre ciò che è **verificato** da ciò che è **supposto**.

## Dove si salva
- Il progetto si salva **solo su GitHub** (questo archivio). Mai su SharePoint, OneDrive o archivi aziendali.
- Ogni chat lavora sul **proprio ramo**; le chat nuove partono da `main`.
- Cosa può andare su `main`:
  - **file di memoria** (`STATO.md`, `CLAUDE.md`): sì, con il comando «salva tutto»;
  - **codice dell'app e ogni altro file**: solo con un **sì esplicito dell'utente ogni volta**. Prima del sì: elenco delle modifiche in italiano semplice + come si torna indietro in un minuto.
- L'app è in uso ogni giorno: modifiche minime, collaudate prima sul ramo con le **prove finte** (Dropbox, Drive e Google finti: tutte quelle in `README.md` → Collaudo, compresa `test/worker-gtoken-test.js` se si tocca il server); ogni pubblicazione del codice aumenta il numero di versione in `sw.js`. Ogni modifica ha una **prova nuova che fallisce con la versione prima e passa con quella dopo**. Nelle prove con Playwright mai `waitForFunction` con una funzione asincrona (passa subito senza aspettare: errore del 16/12): usare un ciclo. La prova del service worker (`test/apertura-test.js`) usa un proprio server sulla porta 8766. Codice e file di memoria sempre in **commit separati**, così «torna indietro» annulla solo il codice.
- Mai collegare l'app in modalità normale a una **copia** della cartella delle idee (Dropbox o Drive): prove su copie solo in **sola lettura** (`?sololettura=1`).
- Finché l'app è pubblicata da `main`, ogni invio a `main` ripubblica il sito: dopo l'invio controlla che l'app risponda ancora (pagina e file principali).

## Decisioni dell'utente da non rimettere in discussione
- **Cartella Dropbox: `09 - IDEE`** (vale se Dropbox tornasse in uso), con l'app Dropbox ad accesso completo. Scelta consapevole dell'utente (02/12/2026): **non riproporre** la cartella dedicata («Cartella dell'app», `Applicazioni`), nemmeno per motivi di sicurezza.
- **Dal 15/12/2026 il cloud è Google Drive personale**, cartella `Il mio Drive/00 - ARCHIVIO/09 - IDEE` (passaggio fatto e verificato). L'app usa solo il permesso `drive.file`: crea lei le sue cartelle e ne ricorda gli id; per metterle altrove le sposta l'utente a mano. Dropbox **non è più in uso**: la cartella `09 - IDEE` è stata tolta da Dropbox dall'utente il 15/12/2026. Nell'app «Scollega» vale solo per il cloud **attivo** (oggi Google Drive): l'accesso a un cloud messo da parte si toglie dal sito del cloud (Dropbox → Impostazioni → «App connesse»).
- Il **client secret di Google** sta solo su Cloudflare (segreto `GOOGLE_CLIENT_SECRET` del server dei promemoria, passaggio `/gtoken`). Mai nell'app, nell'archivio o in chat: lo inserisce l'utente nel pannello di Cloudflare. La chiave Cloudflare di questo ambiente scade il 15/12/2027 e serve solo per ripubblicare il server (se scade, il server continua a funzionare).
- **Archivio GitHub: resta pubblico** e l'app resta su GitHub Pages (scelta dell'utente, 02/12/2026). Nomi rimasti nel nome utente, negli indirizzi e nello storico: accettati. Non riproporre archivio privato, Cloudflare Pages o riscrittura dello storico, salvo richiesta dell'utente.
- **Niente funzione «condividi un'idea ai soci»** con messaggio già composto: scartata dall'utente il 15/12/2026, non riproporre.

## Modifiche grafiche dell'app (regole dell'utente, 16/12/2026)
- Prima un'analisi completa, **una skill alla volta**: mai due skill in parallelo, nemmeno il rifacimento di una mentre parte la successiva (errore del 16/12, segnalato dall'utente). Poi il responso all'utente.
- Le modifiche si presentano **una alla volta**, ognuna già pronta con la sua anteprima: mai un elenco di pacchetti da approvare in blocco (segnalato dall'utente il 16/12). In base alla complessità **propongo io** se fare una modifica alla volta o più modifiche insieme.
  - Eccezione chiesta dall'utente il 17/12: le proposte rimaste (pacchetti 4-8) si elaborano **tutte insieme**, ma con **una sezione d'anteprima per ogni modifica** nella stessa pagina (Oggi / Modificata), approvabili anche voce per voce; un commit e una versione per pacchetto.
- Per ogni modifica: **anteprima del prima e dopo** con pulsanti per passare dalla versione di oggi a quella modificata, **pubblicata come pagina privata che si apre a fianco della chat** (non come file allegato; strumento `test/design-kit/anteprima.js`, sul ramo); si va avanti **solo con l'approvazione dell'utente**. Poi valgono le regole di sempre (prove finte, versione in `sw.js`, sì per `main`).
- Le skill di design (impeccable, make-interfaces-feel-better, better-icons, le skill di animazione e rifinitura) nel cloud non ci sono: si installano a ogni sessione dai loro archivi pubblici, **solo** nella cartella delle skill della sessione e **senza i loro hook** (controlli automatici). Mai nell'archivio del progetto.
- Prima del responso controllo che **ogni analisi sia completa**: le prove che un sotto-agente non ha portato a termine le faccio **rifare** (regola dell'utente, 16/12/2026).
- Le analisi girano su una **copia dell'app fuori dall'archivio** con idee finte: i file di lavoro delle skill (per esempio `.impeccable/`) non devono finire nell'archivio.

## Coordinamento con le altre chat dell'utente (Hub, MENTAT, BankIA, PillolAPP) — decisioni dell'utente, 02/12/2026
- Ognuna fa il proprio lavoro, anche se è un doppione.
- Nessuna mia attività deve compromettere quella di un'altra chat (mai toccare posta, file o attività altrui).
- Meglio attività che girano a PC spento, quando si può.
- Le attività inutili le elimina **solo l'utente**, dopo aver sentito tutte le chat. Io non ne elimino né ne spengo senza il suo sì.
- **Priorità**: Hub, MENTAT e BankIA vengono prima di IDEAS e PillolAPP. Se le idee contrastano e non c'è accordo, decidono quelle tre.
- Cartella `09 - IDEE` (su Google Drive; da Dropbox tolta il 15/12/2026): l'Hub non la usa; MENTAT può solo leggerla (su Drive dal PC, in sola lettura; non copia niente dentro la cartella dell'app e non tocca mai `_app/idee.json`). Solo l'app sul telefono ci scrive.
- Da questa sessione nel cloud **non posso scrivere alle chat sul PC** (MENTAT e le altre): i messaggi passano dall'utente, in un **blocco unico** da incollare.
- Cloudflare: nessun'altra chat usa il mio server o il mio token. Non so se un account Cloudflare di un'altra chat coincida con il mio: non dare per scontato niente e non toccare account o servizi che non ho creato io.
- Le mie offerte (collaudo automatico, notifiche) sono annotate nel registro comune: restano solo idee, nessuna decisione.
- Il **registro comune** sta nella cartella della guida (Claude Code). Non scrivo lì senza che l'utente lo chieda.

## Archivio PUBBLICO: cosa non deve mai finire nei file
Niente nomi di persone o aziende, contenuto delle idee, descrizioni di account, chiavi, token o password. Vale per **tutti i file** (`README.md` e `docs/` ripuliti il 02/12). Restano nomi solo negli indirizzi tecnici (`config.js`, `server/worker.js`) e nello storico di GitHub: accettato dall'utente.

## Cosa chiedere e cosa no
- Si può chiedere all'utente **solo la «App key» di Dropbox e il «Client ID» di Google** (identificativi pubblici; eccezione per Google approvata il 15/12/2026). Mai «App secret», «client secret», token o password: le credenziali vanno solo nei moduli sicuri dell'ambiente di lavoro.

## Serve un nuovo «sì» esplicito prima di
- cancellare qualsiasi cosa (file, cartelle Dropbox, app Dropbox, dati, server);
- riscrivere lo storico di GitHub;
- rendere privato l'archivio;
- scollegare qualcosa (Dropbox, notifiche, server).
Un sì vale per quell'azione, non per le successive.

## Comando «salva tutto» (regola uguale per tutte le chat dell'utente, 02/12/2026)
Quando l'utente scrive «salva tutto», nell'ordine:
1. **`STATO.md`**: aggiorna dove siamo, cosa è fatto e come è stato verificato, decisioni, cose aperte in ordine, prossimo passo, cosa deve fare l'utente.
2. **`CLAUDE.md`**: tieni aggiornate le regole fisse, senza doppioni.
3. Porta su `main` **solo `STATO.md` e `CLAUDE.md`** e inviali a GitHub (il codice dell'app resta sul ramo finché l'utente non dice sì). Se non si può, spiega all'utente cosa deve toccare.
4. Rileggi i file da GitHub e conferma con una tabella: **file | cosa è cambiato | salvato sì/no**.
5. **Messaggio per la chat nuova**: lo scrivi solo se l'utente lo chiede. Con «salva tutto e nuova chat» (o «salva tutto e cambia chat») segui la skill `.claude/skills/salva-tutto-e-nuova-chat/SKILL.md`: il messaggio va in `PROSSIMA CHAT.md`, su `main` insieme ai file di memoria. Controlla il contesto **alla fine di ogni lavoro**: intorno al 40% **avvisa** l'utente, ma la chat non cambia da sola.
Se il salvataggio fa ripartire la pubblicazione, controlla che l'app funzioni ancora.
