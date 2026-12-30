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
- **Lezioni di collaudo (18/12)**: il Collaudo su GitHub usa i caratteri di riserva (più larghi): una prova che misura **righe o larghezze di testo** deve tollerarli (la prova della testata del Dettaglio era rossa su GitHub e verde in locale). Nel kit delle anteprime **non usare `page.tap` sulle card** (apre il dettaglio solo a volte): `click()` da `evaluate` e attesa di 1,2 s. I server di prova locali (`http.server`) si fermano tra un turno e l'altro: riavviarli prima di ogni misura.
- **Telefono dell'utente: Android (Samsung S25), tema scuro** (18/12). Le prove della tastiera vanno simulate **come Android**: pagina che si accorcia (es. 384×780 → 384×444), non con `--kb` alla iPhone (errore del 18/12: la simulazione iPhone diceva «nessun guadagno»). L'app si usa **solo dal telefono** (18/12): niente funzioni per tastiera fisica o computer (es. Esc) salvo richiesta.
- **Ogni prova nuova va in tre posti**: file in `test/`, riga nel `README.md` (Collaudo) **e** passo in `.github/workflows/collaudo.yml` (errore scoperto il 18/12: le 4 prove dell'editor v44-v47 mancavano nel Collaudo di GitHub).
- **Lezioni del 19/12**: nelle prove nuove non usare come valore atteso una misura presa con le idee finte del kit (con dati diversi cambia: errore del 19/12); se «Sito risponde» è rosso subito dopo una pubblicazione con un 503 passeggero, controllare il file a mano e rilanciare il controllo (`rerun-failed-jobs`). I difetti trovati dalla critica vanno **provati a schermo** prima di proporli: il 19/12 4 su 10 non erano difetti (es. un titolo dentro un pulsante non conta per i lettori di schermo; i riquadri visti solo senza cloud collegato).
- Mai collegare l'app in modalità normale a una **copia** della cartella delle idee (Dropbox o Drive): prove su copie solo in **sola lettura** (`?sololettura=1`).
- Finché l'app è pubblicata da `main`, ogni invio a `main` ripubblica il sito: dopo l'invio controlla che l'app risponda ancora (pagina e file principali).

## Decisioni dell'utente da non rimettere in discussione
- **Cartella Dropbox: `09 - IDEE`** (vale se Dropbox tornasse in uso), con l'app Dropbox ad accesso completo. Scelta consapevole dell'utente (02/12/2026): **non riproporre** la cartella dedicata («Cartella dell'app», `Applicazioni`), nemmeno per motivi di sicurezza.
- **Dal 15/12/2026 il cloud è Google Drive personale**, cartella `Il mio Drive/00 - ARCHIVIO/09 - IDEE` (passaggio fatto e verificato). L'app usa solo il permesso `drive.file`: crea lei le sue cartelle e ne ricorda gli id; per metterle altrove le sposta l'utente a mano. Dropbox **non è più in uso**: la cartella `09 - IDEE` è stata tolta da Dropbox dall'utente il 15/12/2026. Nell'app «Scollega» vale solo per il cloud **attivo** (oggi Google Drive): l'accesso a un cloud messo da parte si toglie dal sito del cloud (Dropbox → Impostazioni → «App connesse»).
- Il **client secret di Google** sta solo su Cloudflare (segreto `GOOGLE_CLIENT_SECRET` del server dei promemoria, passaggio `/gtoken`). Mai nell'app, nell'archivio o in chat: lo inserisce l'utente nel pannello di Cloudflare. La chiave Cloudflare di questo ambiente scade il 15/12/2027 e serve solo per ripubblicare il server (se scade, il server continua a funzionare).
- **Archivio GitHub: resta pubblico** e l'app resta su GitHub Pages (scelta dell'utente, 02/12/2026). Nomi rimasti nel nome utente e negli indirizzi: accettati. **Storico ripulito il 29/12/2026** su richiesta dell'utente («File e storico»: livelli 1 e 2; il cambio del nome dell'account, livello 3, sconsigliato e non fatto). Non riproporre archivio privato, Cloudflare Pages o cambio dell'account, salvo richiesta dell'utente. Dopo la riscrittura le sigle dei salvataggi sono cambiate: quelle vecchie non valgono più.
- **Niente funzione «condividi un'idea ai soci»** con messaggio già composto: scartata dall'utente il 15/12/2026, non riproporre.

## Modifiche grafiche dell'app (regole dell'utente, 16/12/2026)
- Prima un'analisi completa, **una skill alla volta**: mai due skill in parallelo, nemmeno il rifacimento di una mentre parte la successiva (errore del 16/12, segnalato dall'utente). Poi il responso all'utente.
- Le modifiche si presentano **una alla volta**, ognuna già pronta con la sua anteprima: mai un elenco di pacchetti da approvare in blocco (segnalato dall'utente il 16/12). In base alla complessità **propongo io** se fare una modifica alla volta o più modifiche insieme.
  - Eccezione chiesta dall'utente il 17/12: le proposte rimaste (pacchetti 4-8) si elaborano **tutte insieme**, ma con **una sezione d'anteprima per ogni modifica** nella stessa pagina (Oggi / Modificata), approvabili anche voce per voce; un commit e una versione per pacchetto.
- Per ogni modifica: **anteprima del prima e dopo** con pulsanti per passare dalla versione di oggi a quella modificata, **pubblicata come pagina privata che si apre a fianco della chat** (non come file allegato; strumento `test/design-kit/anteprima.js`, sul ramo `claude/festive-fermat-j56g61` insieme a `kit.js` per l'S25 e alle misure dei passi 9-10: `git fetch origin claude/festive-fermat-j56g61` e copiare la cartella fuori dall'archivio); si va avanti **solo con l'approvazione dell'utente**. Poi valgono le regole di sempre (prove finte, versione in `sw.js`, sì per `main`).
- Le skill di design (impeccable, make-interfaces-feel-better, better-icons, le skill di animazione e rifinitura) nel cloud non ci sono: si installano a ogni sessione dai loro archivi pubblici, **solo** nella cartella delle skill della sessione e **senza i loro hook** (controlli automatici). Mai nell'archivio del progetto.
- Prima del responso controllo che **ogni analisi sia completa**: le prove che un sotto-agente non ha portato a termine le faccio **rifare** (regola dell'utente, 16/12/2026).
- **3D e dado**: si lavora con Blender come modulo Python (`bpy`, in un ambiente virtuale fuori dall'archivio; nel catalogo dei plugin non c'è un plugin per Blender). Sorgenti del dado in `blender/` (v41); nell'app il dado sono 6 immagini `icons/dado-*.webp` sulle facce CSS (scelta dell'utente del 17/12: niente libreria 3D nel telefono).
- Le analisi girano su una **copia dell'app fuori dall'archivio** con idee finte: i file di lavoro delle skill (per esempio `.impeccable/`) non devono finire nell'archivio.

## Sequenza di 11 skill di design e metodo di lavoro (dall'Hub, ricevuta il 16/12/2026, memorizzata il 17/12)
Le chat di IDEAS la usano sull'app **solo con il sì dell'utente**; prima si dice su quale pagina si parte e si aspetta l'ok, poi si va avanti passo per passo senza soste (ci si ferma solo per una scelta dell'utente). Vale insieme alle regole di «Modifiche grafiche dell'app»; se contrastano, vincono quelle di IDEAS.

### Regole di fondo
1. **Una pagina alla volta, e solo se nella sostanza è finita.** Prima si decidono contenuti, numeri e regole; le skill curano l'aspetto. Un problema di sostanza (un numero, una regola, un testo) **non si corregge**: si scrive all'utente a parte, come domanda.
2. **Mai sulla pagina vera: sempre su copie.** Ogni passo parte dalla copia del passo prima e ne fa una nuova, con nome che dice passo e data (es. `prove/salti_AAAA-MM-GG.html`). La copia nuova la scrive un piccolo programma che: controlla l'impronta (md5; prima di confrontare verificare quale algoritmo usa il progetto) della copia di partenza e si ferma se non è quella attesa; sostituisce ogni pezzo solo se lo trova **una volta sola**, altrimenti si ferma; scrive la copia nuova e stampa l'impronta. Così la copia si rifà identica e si sa cosa portare sulla pagina vera e in che ordine. (Per IDEAS: copia dell'app fuori dall'archivio con idee finte + ramo git.)
3. **Online solo con il sì dell'utente**, dopo un controllo finale: la pagina vera finale si confronta con l'ultima copia.
4. **I numeri non cambiano mai.** Dopo ogni passo si confronta la copia nuova con quella di prima (larghezze 1440, 768 e 375 px; per l'app soprattutto 375-390): testi e posizioni uguali, tranne ciò che si è voluto cambiare; niente fuori dallo schermo; nessun errore nuovo in console.
5. **Ogni scelta dell'utente si scrive subito** nel documento delle regole (qui `STATO.md`/`CLAUDE.md`), con data e le sue parole. Ogni versione nuova di un documento è un file nuovo, mai sovrascritto (cercare la versione più alta e scrivere la successiva nello stesso comando).
6. **Parlare semplice:** una domanda alla volta, con esempi di cosa cambia con ogni risposta; niente termini tecnici. Le proposte tecniche sono mie e ne rispondo io.

### Metodo dell'anteprima (fondamentale)
- Mai descrivere una scelta solo a parole: **farla vedere nella pagina vera, al suo posto, con i dati veri** (per l'app: idee finte).
- **Ipotesi da scegliere con un clic**: copia della pagina intera con una barretta di pulsantini fissa in basso (scura, piccola), una fila per domanda (es. «Versione: A ★ / B / C», «Prima / Dopo»). Ogni pulsante cambia la pagina subito o la ricarica con un parametro (`?ver=B`). La **versione consigliata è segnata ★** e si apre per prima; il pulsante scelto si vede premuto.
- **Prima / dopo** per ogni correzione, nello stesso punto della pagina.
- **Situazioni difficili simulate** (dati che non arrivano, liste vuote, nomi lunghissimi, numeri enormi, data nei primi giorni del mese) con pulsanti nella barretta; la simulazione vive solo nella copia, barretta e simulazioni **mai online**.
- **Video affiancati** per ciò che si muove (salti mentre carica, animazioni): stessa pagina e condizioni, prima a sinistra e dopo a destra. L'ffmpeg di Playwright è ridotto; quello completo con `pip install imageio-ffmpeg`.
- Le anteprime si fanno **subito, senza chiedere se farle**: all'utente si chiede solo quale versione preferisce. Si mostrano come pagina privata a fianco della chat.

### I 11 passi, sempre in quest'ordine
| N. | Skill | Cosa fa | Note di metodo |
|---|---|---|---|
| 1 | `impeccable` → critique | Revisione dell'aspetto, voto su 40 | Due assistenti separati: uno giudica il design, l'altro fa girare il rilevatore e guarda nel browser; poi si uniscono i giudizi. Difetti in ordine di gravità |
| 2 | `impeccable` → document | Scrive i valori di stile (colori, caratteri, misure, raggi, ombre) in `DESIGN.md` | Descrive cosa c'è; le regole della pagina restano nel loro documento, che vince in caso di contrasto |
| 3 | `design:accessibility-review` | Contrasto, zone da toccare, tastiera, lettori di schermo | Ogni correzione con prima/dopo. Attenzione ai grigi troppo chiari |
| 4 | `make-interfaces-feel-better` | Movimenti, tocco, cifre incolonnate, andate a capo | Niente ritocchi di gusto senza anteprima |
| 5 | `break-ui` | Dati peggiori: nomi lunghissimi, zero righe, una riga, numeri enormi, campi vuoti | Banco di prova con pulsanti «peggio / uno / vuoto» e **nomi inventati**, mai dati veri di persone |
| 6 | `mobile-native` | Telefono come app: barra in basso, niente zoom involontari, niente evidenziazioni al tocco, spazi del notch | Prova a 375-390 px; alla fine anche su un telefono vero |
| 7 | `dashboard-design:dashboard-review` | Revisione da cruscotto a 1440, 768, 375 px e senza dati | Un secondo assistente controlla nel documento delle regole cosa è già deciso. La sostanza si passa come domanda |
| 8 | `dataviz` | Colori dei grafici misurati con il programma della skill; segni e scritte accanto ai colori; fumetti ed elenchi | I colori si misurano, non si scelgono a occhio |
| 9 | `fix-layout-shift` | Niente salti della pagina mentre carica | Rete lenta («Slow 4G»), cache spenta, 390 e 1440 px, video prima/dopo. Si corregge la causa (spazio riservato, misure fisse), mai nascondendo o ritardando |
| 10 | `interrupt-ui` | Ogni animazione si può interrompere: vince l'ultimo clic, si riparte da dove si è | Prove: cinque clic di fila, cambio pagina a metà, apri e chiudi subito; vale anche con «movimento ridotto» |
| 11 | `impeccable` → critique finale | Ultimo giro sulla copia finita | Stesso metodo del passo 1; poi si correggono i ritocchi d'aspetto approvati |
Alla fine di ogni passo: tabella breve di cosa è cambiato; cosa non è stato corretto e perché; anteprima prima/dopo; **una sola** domanda per la scelta.

### Errori già fatti nell'Hub, da non ripetere
- **Misure lunghe:** con rete lenta una misura costa ~10 minuti; misurare solo pagine e larghezze necessarie, attese brevi.
- **Server che si ricarica da solo:** `networkidle` di Playwright non finisce mai; usare un'attesa fissa di 4-6 s. `impeccable detect` su un indirizzo va in timeout: usare il rilevatore iniettato nel browser (`detect.js`).
- **Elementi che pulsano** falsano i confronti di posizione: riconoscerli, non «correggerli».
- **Conteggi animati** (requestAnimationFrame): usare un «gettone» per elemento, ogni conteggio nuovo annulla il vecchio e parte dal valore visibile.
- **Regole CSS più forti:** prima di aggiungere una regola, cercare se ce n'è già una più forte con `!important`.
- **Link con «#»:** `href="#"` può cambiare scheda; «Vai al contenuto» come pulsante.
- **`<base href>`:** `impeccable detect` su un file non lo segue, i CSS collegati non vengono letti.
- **Falsi positivi:** le barrette colorate di stato segnalate come «side-tab», se sono una scelta decisa, si pesano e non si tolgono.
- **A-capo su Windows:** in Python scrivere in binario o con `newline='\n'` e controllare.
- **Programmi Playwright:** chiudere sempre il browser, altrimenti restano appesi.
- **Non dedurre dal codice senza provare:** un difetto visto solo leggendo il codice si prova a schermo prima di chiedere di correggerlo.

### Applicazione a IDEAS (sì dell'utente il 17/12/2026)
IDEAS è una sola pagina con più schermate. Già fatti: 1 (25/40 il 16/12, poi Home 30/40), 2 (`docs/DESIGN.md`, v42), 3 (audit e v38), 4 (v37), 5 (22 rotture), 6 (v37), **11 su Home, Dettaglio e «Da fare»** (v43, 18/12) **ed editor completo** (correzioni 1-4 v44-v47, punti 5-11 v48, 18/12); «Da fare»: «creata» sopra la data (v49, 18/12; 4 dettagli piccoli chiusi senza modifiche); **9** misurato senza correzioni (indice 0,005, 18/12); **10** fatto (v50, 19/12). **11 finale su tutta l'app fatto** (19/12, 30/40, correzioni v51-v57): **sequenza chiusa**. **Ordine deciso dall'utente (17-18/12)**: il passo 11 si fa **subito** sulle schermate (Home, Dettaglio, «Da fare», poi editor) **e si rifà alla fine** su tutta l'app; poi 9 → 10. Saltati 7 (l'app non è un cruscotto) e 8 (niente grafici). Per ogni schermata: due assistenti separati (design + rilevatore/misure, a 390 px), poi un responso unico con i difetti in ordine di gravità e le domande di sostanza a parte; **una correzione alla volta**, con anteprima prima/dopo (pagina privata) e prova nuova; per più proposte piccole una sola pagina con una sezione per proposta, approvabili voce per voce. Prima di proporre, **controllo io le affermazioni degli assistenti** (es. «la Home ha già la sfumatura» era falso; «il pulsante si allarga» era solo l'effetto 3D) e dico apertamente quando una cosa **non è un difetto** o va **sconsigliata**. I file di lavoro delle skill restano fuori dall'archivio; `docs/DESIGN.md` è nell'archivio per sì dell'utente. Le modifiche all'app restano sul ramo con anteprima e sì per `main` (prima del sì: elenco in italiano semplice + come si torna indietro in un minuto + batteria completa di prove).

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
Niente nomi di persone o aziende, contenuto delle idee, descrizioni di account, chiavi, token o password. Vale per **tutti i file** (`README.md` e `docs/` ripuliti il 02/12). Storico ripulito il 29/12 (0 nomi in tutti i rami). Restano solo il nome dell'account negli indirizzi tecnici (`config.js`, `server/worker.js`, `privacy.html`, prove) e come autore di 2 salvataggi, e la richiesta di unione n. 1 (non modificabile, contiene una categoria di esempio con un luogo): accettato dall'utente. Prima di salvare, cercare i nomi anche nei commenti del codice e delle prove. Anche quando si citano **le parole dell'utente**, i nomi si tolgono (errore del 30/12: il nome dell'azienda era finito in `STATO.md` dentro una citazione). Prima di ogni invio: `git grep` dei nomi su tutti i file.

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
