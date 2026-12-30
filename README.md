# Idee — app smartphone per raccogliere idee

PWA (si installa dal browser come un'app, funziona anche offline). Le idee restano sul telefono e nel cloud collegato. Un piccolo server su Cloudflare serve solo per le notifiche e per l'accesso a Google Drive, e non vede mai il contenuto delle idee.

## Cosa fa
| Funzione | Come |
|---|---|
| Data e ora | Registrate in automatico all'apertura della nuova idea; se la modifichi resta l'ora originale + "Modificata il…" |
| Bozza | Se l'app viene chiusa con l'editor aperto (dal telefono, batteria, app recenti), alla riapertura l'editor torna com'era. La bozza resta solo sul telefono: non va nel cloud né nel backup |
| Categorie e sottocategorie | Livelli illimitati, colore per categoria, filtro a chip in home, ricerca testo (senza badare ad accenti e maiuscole). La ricerca guarda sempre tutte le idee: quando si inizia a scrivere spegne i filtri di categoria e stato (le chip tornano su «Tutte», il pulsante su «Stato»). Un'idea rimasta con una categoria eliminata (per esempio da un altro telefono) compare come «Senza categoria» |
| Testo | Titolo facoltativo + testo libero. Senza titolo, il titolo è la prima riga; se è più lunga di 90 caratteri, la prima frase o le parole intere che ci stanno, con «…», e il resto del testo sotto |
| Dettatura | Voce → testo (italiano). Chrome Android ok; su iPhone usa il microfono della tastiera. Se il microfono non è consentito la dettatura si ferma e lo dice |
| Nota audio | Registrazione in-app con timer |
| Disegno | Tela a schermo intero, 7 colori, 4 spessori, annulla |
| Foto / Video | Apre direttamente la fotocamera |
| Galleria | Allega foto, video, audio già presenti sul telefono |
| Modalità miste | Testo + quanti allegati vuoi nella stessa idea |
| Condividi | Invia idea e allegati via WhatsApp, email, Teams… |
| Stato dell'idea | Nuova → In valutazione → In corso → Fatta / Scartata. Ogni cambio è registrato con data e ora. Filtro per stato in home: pulsante «Stato» a sinistra, nella stessa fila delle categorie (una sola fila di filtri); apre la scelta degli stati, con il numero su ogni stato che conta le idee della categoria e della ricerca scelte. Con uno stato scelto il pulsante dice «Stato: …» e si accende con il suo colore. Un'idea segnata Fatta o Scartata chiude da sola il suo promemoria (come «Togli») |
| Promemoria | Preset (stasera, domani, lunedì, +1 settimana, +1 mese) o data/ora libera. Banner "idee da riprendere" (porta a «Da fare», come il pulsante con il pallino rosso, con lo stesso numero), «✓ Visto» chiude il promemoria scaduto senza cambiare lo stato dell'idea, notifica all'apertura dell'app, pulsante «Aggiungi al calendario» nel dettaglio che chiede quale: Google Calendar / Outlook / file .ics |
| Sincronizzazione cloud | **Google Drive** (in uso dal 15/12/2026) o Dropbox (non più in uso), uno alla volta, cartella `09 - IDEE`; si passa dall'uno all'altro da ⚙. OneDrive/SharePoint da attivare. Con un cloud collegato, in ⚙ si vede solo quello: gli altri (messo da parte, da attivare) stanno sotto «Altri cloud», chiuso; senza cloud collegato si vedono tutte le scelte |
| Da fare | Pulsante in alto (con pallino rosso se ci sono promemoria scaduti), banner "idee da riprendere": idee *In valutazione* e *In corso* e tutti i promemoria scaduti, divise in Da riprendere ora / Prossimi promemoria / In corso / In valutazione, filtro per categoria principale (si apre sempre su «Tutte»), e da quanto sono ferme (giorni; oltre 60 giorni mesi o anni) |
| Backup | ⚙ → *Scarica backup*: un file unico con idee, categorie e allegati. ⚙ → *Ripristina backup*: aggiunge solo le idee e le categorie che mancano (non sostituisce quelle esistenti); in un'app nuova toglie prima le categorie di esempio. Dopo 30 giorni senza backup compare un avviso in home (✕ lo rinvia di 7 giorni); la data dell'ultimo backup è sotto «Esporta backup» |
| Esporta in CSV | ⚙ → *Esporta elenco*: un foglio per Excel (separatore «;», accenti corretti) con data, titolo, testo, categoria, stato, promemoria e numero di allegati. Non è un backup |
| Dado (pulsante «Nuova idea») | Cubo 3D che gira: le sei facce sono immagini fatte con Blender (`icons/dado-*.webp`, 192×192, 20 KB in tutto): cubo arrotondato ocra con lampadina, microfono, penna, fotocamera, video e onde audio incisi e riempiti di blu notte. L'animazione è quella di prima (solo CSS); la luce delle immagini è fissa. Le immagini sono nel guscio di `sw.js` |
| Colori | (stile completo in `docs/DESIGN.md`) Palette campione (blu notte, ocra, verde bosco, bordeaux…) in tema chiaro e scuro. Le categorie fatte con i colori di prima si mostrano con quelli nuovi corrispondenti (i dati salvati non cambiano; cambiano se si modifica la categoria); le nuove usano gli 8 colori della palette |
| Leggibilità e accessibilità | Colori degli stati e corallo con contrasto sufficiente (testi almeno 4,5:1, icone 3:1) nel tema chiaro e scuro; anello scuro attorno a ciò che si sceglie con la tastiera; con un pannello aperto, ciò che sta dietro non si raggiunge (tastiera e lettori di schermo); card lette con un nome breve (titolo, categoria, stato, ora); con lo zoom al 200% Salva ed Elimina restano sullo schermo |

Scorciatoie: tenendo premuta l'icona dell'app (Android) → Nota vocale, Foto, Disegno, Detta, in quest'ordine (Chrome di solito ne mostra solo le prime 3; «Da fare» si apre dal pulsante in alto nell'app). «Foto» e «Detta» aprono l'editor con quel pulsante in risalto e l'invito a toccarlo: fotocamera e dettatura partono solo dopo un tocco.

## Pubblicazione
GitHub Pages in modalità **Deploy from a branch** (`main`, cartella `/ (root)`): ogni modifica su `main` va online da sola in 1–2 minuti.
Indirizzo: quello di GitHub Pages del repository (`https://<utente-github>.github.io/IDEAS/`) — da installare sul telefono (Android: ⋮ → Installa app; iPhone/Safari: Condividi → Aggiungi alla schermata Home).

## Sincronizzazione cloud (Google Drive; Dropbox non più in uso)
Cloud in uso: **Google Drive** dal 15/12/2026. Dropbox resta nel codice ma non è più usato. Struttura della cartella `09 - IDEE`, uguale per i due cloud:
- `Elenco idee.md` — elenco leggibile da PC, per categoria, con stato e promemoria (riscritto a ogni sync)
- `Allegati/` — foto, video, audio, disegni con nome `data ora titolo`
- `_app/idee.json` — dati dell'app, **non modificare a mano**

Funzionamento: sincronizza da sola 3 secondi dopo ogni modifica, all'apertura dell'app e al ritorno della rete. Più telefoni collegati allo stesso account del cloud si uniscono (vince la modifica più recente). Le idee cancellate vengono tolte anche dal cloud.

Collegamento per l'utente: app → ⚙ → *Sincronizzazione cloud* → *Collega Google Drive* → procedura guidata (scegli il cloud → accedi → *Continua* → scegli o crea la cartella → prima sincronizzazione).

Sicurezza della sincronizzazione (vale per tutti e due i cloud):
- **Sola lettura / recupero**: aprire l'app con `?sololettura=1` (si spegne con `?sololettura=0`). L'app riceve idee e allegati dal cloud ma non scrive mai niente; resta accesa anche dopo il login. Da usare per le prove su un PC o su copie della cartella.
- **Allegato mancante**: se un allegato elencato non è nel cloud, la sincronizzazione si ferma senza scrivere e apre una finestra. Prima guardare nella cartella `Allegati`; *Ignora e continua* toglie l'allegato dall'idea.
- Gli allegati si cercano sempre nella cartella `Allegati` della cartella collegata (conta il nome del file); cambiando cartella vengono ricaricati in quella nuova.
- I file nel cloud si cancellano solo dopo aver aggiornato l'elenco: un'interruzione non lascia allegati «mancanti».
- Se cambia la chiave del cloud in `config.js` (App key di Dropbox o Client ID di Google), l'app chiude il collegamento vecchio e chiede di ricollegarsi da zero.
- Un'app nuova collegata a un cloud che contiene già idee non vi porta le sue categorie di esempio.
- **Ultime sincronizzazioni**: in ⚙ → *Sincronizzazione cloud*, sotto il cloud attivo, l'elenco degli ultimi 10 giri (data, automatica o a mano, ✓ con idee ricevute e allegati caricati, ✗ con il motivo breve). Resta solo sul telefono (ultime 20 voci), senza titoli o testi; non va nel cloud né nel backup. Collaudo: `test/sync-log-test.js`.

### Dropbox (non più in uso)
Dal 15/12/2026 la cartella è stata tolta da Dropbox e l'accesso dell'app revocato. Le istruzioni restano per un eventuale ritorno.

Configurazione una tantum del proprietario dell'app (vale per tutti gli utenti): creare l'app su https://www.dropbox.com/developers/apps
1. *Create app* → **Scoped access** → **Full Dropbox** → nome a scelta
2. *Permissions*: `files.content.write`, `files.content.read`, `files.metadata.read` → **Submit**
3. *Settings → Redirect URIs*: l'indirizzo dell'app, con la barra finale (`https://<utente-github>.github.io/IDEAS/`) → **Add**
4. Copiare l'**App key** in `config.js` (`dropboxAppKey`). L'App secret non serve e non va mai inserito.
5. Fino a 500 utenti l'app può restare in stato *Development*; oltre serve *Apply for production*.

### Google Drive
- Permesso **`drive.file`**: l'app vede e modifica **solo** le cartelle e i file creati da lei, mai il resto del Drive. File copiati a mano nella stessa cartella non vengono visti: non copiare niente dentro la cartella dell'app.
- Struttura uguale a Dropbox (`_app/idee.json`, `Elenco idee.md`, `Allegati/`). Le cancellazioni vanno nel **Cestino** di Drive (recuperabili), solo dopo aver aggiornato l'elenco.
- La cartella creata dall'app si può **spostare a mano** in un'altra cartella del Drive: l'app la ritrova.
- **Passare da Dropbox a Google Drive**: ⚙ → *Altri cloud* → *Passa a Google Drive*. L'app fa un ultimo giro con il cloud attuale, poi ricarica idee e allegati dal telefono nel cloud nuovo. Il cloud vecchio resta **messo da parte**: non viene scollegato e i suoi file non vengono toccati; *Torna a …* (sotto *Altri cloud*) riporta indietro senza nuovo login (se nel frattempo l'accesso a quel cloud è stato revocato, l'app scrive «Accesso scaduto»: si rimedia con *Torna a* il cloud di prima).
- **Scollega** vale solo per il cloud **attivo**. L'accesso a un cloud messo da parte si toglie dal sito del cloud (Dropbox: Impostazioni → *App connesse*; Google: Account Google → *Sicurezza* → collegamenti ad app e servizi di terze parti, `myaccount.google.com/connections`).
- Google Drive compare solo se in `config.js` c'è `googleClientId` (identificativo pubblico). `googleTokenUrl` indica il passaggio `/gtoken` del server (vedi sotto).
- Configurazione una tantum nella console Google (account del proprietario): progetto → abilitare *Google Drive API* → Branding (home page = indirizzo dell'app, privacy = `privacy.html` dell'app, dominio autorizzato = dominio di GitHub Pages) → Accesso ai dati: solo `drive.file` → Client di tipo *Applicazione web* con URI di reindirizzamento = indirizzo dell'app con la barra finale → app **In produzione** (in «test» l'accesso scade ogni 7 giorni). Poi: Client ID in `config.js` e in `server/wrangler.toml`, «client secret» **solo su Cloudflare** (vedi sotto).

#### Accesso tramite il server (`/gtoken`)
Google chiede il «client secret» anche alle app che girano nel browser, ma il segreto non può stare nell'app né in questo repository (che è pubblico). Per questo l'app non chiede l'accesso direttamente a Google: manda la richiesta al passaggio `/gtoken` del server dei promemoria, che aggiunge il segreto e la gira a Google.
- Accetta solo richieste dall'indirizzo dell'app e con il suo Client ID, e solo due tipi: primo accesso e rinnovo dell'accesso. Gli altri campi vengono scartati.
- Non salva niente (né codici né chiavi di accesso) e non restituisce mai il segreto all'app.
- Il segreto si chiama `GOOGLE_CLIENT_SECRET` ed esiste **solo** come segreto del Worker su Cloudflare. Il Client ID (pubblico) sta in `config.js` (`googleClientId`) e in `server/wrangler.toml` (`GOOGLE_CLIENT_ID`): i due devono essere uguali.
- Inserire o cambiare il segreto: pannello di Cloudflare → *Workers & Pages* → `idee-promemoria` → *Impostazioni* → *Variabili e segreti* → tipo **Segreto** (oppure `cd server && npx wrangler secret put GOOGLE_CLIENT_SECRET`). Mai nell'app, nel repository o in chat. L'app non va ripubblicata.
- **Se il server non risponde**: il rinnovo dell'accesso (circa ogni ora) non riesce e la sincronizzazione con Drive si ferma. Le idee restano sul telefono e la sincronizzazione riprova da sola ai giri successivi.
- **Se il segreto è sbagliato o è stato cambiato su Google**: l'app scrive «Accesso scaduto: ricollega». Ricollegarsi non basta: prima va corretto il segreto su Cloudflare.
- Collaudo senza rete (Google finto): `node test/worker-gtoken-test.js`.

OneDrive/SharePoint: richiede la registrazione dell'app (Microsoft Entra ID).

## Notifiche promemoria (anche ad app chiusa)
Server gratuito su **Cloudflare Workers + D1** (`server/`); indirizzo in `config.js` (`pushServer`).
- Ogni minuto invia le notifiche dei promemoria scaduti (Web Push, VAPID).
- Sul server ci sono solo: id casuale del dispositivo, id idea, ora, indirizzo push. **Nessun testo delle idee**: la notifica arriva vuota e il telefono la completa con i propri dati.
- Attivazione: app → ⚙ → *Notifiche promemoria* → **Attiva notifiche** (o al primo promemoria). *Invia prova* per verificare.
- Pulsanti nella notifica: **⏰ Rimanda** (1 ora; dopo le 18 → domani alle 9) e **✓ Visto** (chiude il promemoria, l'idea resta nel suo stato), senza aprire l'app.
- Promemoria ricorrenti: ogni giorno, giorni feriali, ogni settimana, ogni 2 settimane, ogni mese (se il giorno non c'è, per esempio il 31 a febbraio, l'ultimo giorno del mese: la serie non slitta al mese dopo). Allo scatto la serie passa alla data successiva e l'idea resta "da riprendere" finché non tocchi Visto. "Rimanda" su un ricorrente aggiunge un avviso extra senza spostare la serie. Google Calendar e file .ics ricevono anche la ripetizione.
- iPhone: solo con l'app installata sulla schermata Home (iOS 16.4+). I pulsanti nella notifica ci sono su Android; su iPhone si tocca la notifica e si usa Visto/Rimanda nell'idea.
- Lo stesso server fa anche da passaggio per l'accesso a Google Drive (`/gtoken`, vedi *Google Drive*).
- Segreti del Worker, mai nel repository: `VAPID_PRIVATE_JWK` (chiave privata VAPID; la chiave pubblica è in `config.js`) e `GOOGLE_CLIENT_SECRET`.
- Ripubblicare: `cd server && npx wrangler deploy` (token Cloudflare con permessi Workers + D1 Modifica, salvato nell'ambiente di lavoro). Il token serve solo per ripubblicare: se scade, il server continua a funzionare, ma va rinnovato prima di poter pubblicare modifiche.
- Piano gratuito Cloudflare: 100.000 richieste/giorno, cron ogni minuto, D1 500 MB.

## Regole e decisioni
- **Dove si salva il progetto Idee: SOLO su GitHub (questo repository).** Mai su SharePoint, OneDrive o archivi aziendali (decisione 25/11/2026). Stato e decisioni aggiornate: `STATO.md`; regole fisse: `CLAUDE.md`; decisioni iniziali: `docs/Decisioni_App_Idee_2026-11-25.md`.
- OneDrive: si attiva solo quando un utente lo chiederà (decisione 25/11/2026). Google Drive: attivo dal 15/12/2026.
- Nessun riepilogo email settimanale (decisione 25/11/2026).
- Dati sul telefono (IndexedDB) + copia automatica nel cloud collegato (Google Drive dal 15/12/2026; prima Dropbox), cartella `09 - IDEE`.
- Eliminare una categoria non cancella idee: passano alla categoria superiore; le sottocategorie salgono di livello.
- Categorie iniziali di esempio (funzione `seed()` in `app.js`): create solo in un'app nuova, modificabili; non vengono portate su un cloud che contiene già idee.

## Collaudo
Prove automatiche con Dropbox, Drive e Google finti (nessun accesso ai servizi veri né al server), da lanciare prima di ogni pubblicazione che tocca sincronizzazione, backup o server:
```
python3 -m http.server 8765        # dalla cartella del progetto
node test/sync-test.js             # 14 prove di sincronizzazione (ONLY=<lettera> per una sola)
node test/backup-test.js           # scarica e ripristina backup
node test/promemoria-backup-test.js # avviso dei 30 giorni
node test/sync-log-test.js         # elenco delle ultime sincronizzazioni
node test/csv-test.js              # esporta in CSV
node test/gdrive-test.js           # Google Drive (Drive finto) e passaggio da Dropbox
node test/modifica-test.js         # modifica di un'idea dalla matita (telefono simulato)
node test/testi-lunghi-test.js     # link e categorie lunghi non allargano la pagina
node test/conferma-modifica-test.js # conferma prima di perdere una modifica (X o gesto indietro)
node test/bozza-test.js            # bozza sul telefono: app chiusa con l'editor aperto
node test/disegno-registrazione-test.js # disegno e registrazione: conferma prima di buttarli
node test/annulla-elimina-test.js  # «Annulla» per 6 secondi dopo Elimina
node test/colori-residui-test.js   # ombre, disegno e categorie di esempio con la palette; niente colori della palette di prima
node test/dado-test.js             # dado: sei immagini sulle facce del cubo (icons/dado-*.webp), peso, guscio di sw.js, niente icone dentro
node test/palette-test.js          # palette campione: colori chiari e scuri, stati, cubo ocra, categorie con i colori di prima, contrasti
node test/scorciatoie-test.js      # scorciatoie dell'icona: niente «Da fare», «Detta» tra le prime
node test/titoli-test.js           # idee senza titolo: titolo a fine parola o frase, testo intero
node test/testi-date-test.js       # promemoria con l'anno e scaduti, «da 3 anni», singolari, ricerca senza accenti, errori in italiano, «ogni mese» dal 31
node test/conteggi-filtri-test.js  # Fatta/Scartata chiude il promemoria, banner e pallino rosso uguali, ricerca su tutte le idee, numeri degli stati, «Visto»
node test/affollamento-test.js     # una sola fila di filtri («Stato»), un solo pulsante calendario, «Altri cloud», cubo e lampadina fermi
node test/sensazione-test.js       # sfondo fermo sotto pannelli e dialoghi, reazione alla pressione, scorciatoie Foto e Detta, indietro che chiude «Collega» e ricerca, barra di stato, iPhone in orizzontale, tastiera, un dito sulla tela
node test/leggibilita-test.js      # contrasti degli stati e del corallo (chiaro e scuro), focus visibile, pannelli chiusi alla navigazione dietro, nomi per i lettori di schermo, zoom 200%, dettatura col microfono negato
node test/sfumatura-dado-test.js      # sfumatura sotto il dado (chiaro e scuro): fissa in fondo, sotto il dado, non intercetta i tocchi
node test/zone-tocco-test.js          # tutti i pulsanti, filtri e selettori di Home, Da fare, Dettaglio ed editor alti almeno 44 px (390 px); numerini dei filtri con contrasto ≥ 4,5:1
node test/testata-test.js             # testata quasi opaca: un riquadro rosso dietro non si intravede (chiaro e scuro)
node test/numero-testata-test.js     # numero accanto a «Idee»: conta tutte le idee, ha il nome «N idee in tutto» per i lettori di schermo
node test/filtri-fissi-test.js       # fila dei filtri ferma sotto la testata scorrendo (390 e 320 px, chiaro e scuro), toccabile, pagina non più larga
node test/elimina-distante-test.js   # Dettaglio: cestino staccato dalla matita (16 px a 390, 8 px a 320), 44×44, conferma ancora chiesta
node test/promemoria-scaduto-test.js # Dettaglio: promemoria scaduto («Visto / Rimanda») prima dello Stato; con promemoria futuro o assente ordine di sempre
node test/allegati-nomi-test.js      # Dettaglio: nomi degli allegati per i lettori di schermo («Foto 2 di 3», «Registrazione audio», «Video»)
node test/dettaglio-ritocchi-test.js # Dettaglio: data e ora in testata in un solo testo, niente «Creata» in fondo, «Cambia ora», foto a tutto schermo (X, tocco, Esc, gesto indietro)
node test/sfumatura-filtri-test.js   # righe di filtri (Home e Da fare): sfumatura a destra finché c'è altro da scorrere, non a fine corsa né senza scorrimento
node test/numero-sezioni-test.js     # Da fare: numero delle sezioni in pastiglia leggibile (≥ 4,5:1, chiaro e scuro), rosso per «Da riprendere ora», letto «Titolo, N»
node test/titolo-card-test.js       # titolo della card al massimo 3 righe (Home e Da fare), titolo automatico da 90 caratteri letto tutto, titolo intero nel Dettaglio
node test/titolo-editor-test.js     # editor: titolo che va a capo (anche una parola lunghissima), Invio porta al testo, testo che si allunga, idea nuova vuota come prima
node test/spazio-tastiera-test.js   # editor su Android (pagina che si accorcia): pillole su una riga (Categoria, Promemoria, Stato), barra senza scritte con la tastiera aperta (≥ 44 px, nomi letti), spazio per scrivere ≥ 190 px
node test/annulla-allegato-test.js  # editor: × sugli allegati toccabile su 44 px, «Foto tolta · Annulla» rimette l'allegato al suo posto, avviso tolto alla chiusura
node test/promemoria-editor-test.js # editor: pillola del promemoria in inchiostro se futuro (bordo ≥ 3:1), bordeaux con campanella che suona solo se scaduto (chiaro e scuro)
node test/editor-ritocchi-test.js   # editor, punti 5-11: «Cancella tutto» col cestino e Annulla, «Gomma», spessore iniziale scelto, pallini del disegno su 44 px, anello di Ripetizione solo da tastiera, miniatura del disegno intera, segnaposto ≥ 4,5:1, dettatura «Stop» e «In ascolto», niente avviso dei promemoria con l'editor aperto, nomi per i lettori di schermo, focus che torna al pulsante (Android simulato)
node test/dafare-data-test.js       # Da fare: «creata» in piccolo sopra la data delle card (≥ 4,5:1, su una riga), letta «creata …» con il promemoria; in Home data senza «creata»
node test/chiusura-salva-test.js    # «Salva» e subito «+»: la Home risponde mentre l'editor esce, l'editor nuovo resta aperto, nessun tocco sull'editor che esce; pannello riaperto a metà chiusura resta aperto (anche con «movimento ridotto»)
node test/cerca-test.js            # Cerca: una sola × (niente × del browser), × dell'app 44×44 che chiude e svuota, scritta grigia ≥ 4,5:1, barra alta uguale (chiaro e scuro)
node test/dettaglio-data-test.js   # Dettaglio: data in testata su una riga, senza anno se è quello in corso («ven 18 dic · 03:44»), con l'anno e senza giorno se di un altro anno (chiaro e scuro)
node test/categorie-test.js        # Categorie: sottocategoria, rinomina ed elimina toccabili su 44×44, righe alte 52 px, nomi non tagliati fino al 5° livello, cestino bordeaux (chiaro e scuro)
node test/testate-centro-test.js   # titoli delle testate al centro dello schermo (Da fare, Categorie, Backup e dati, Collega), Dettaglio ed editor e zoom 200% come prima (chiaro e scuro)
node test/avviso-editor-test.js    # l'avviso «Hai un'idea da riprendere» sparisce aprendo l'editor; un avviso con «Annulla» resta (chiaro e scuro)
node test/nome-impostazioni-test.js # il pulsante con l'icona dei cursori si chiama «Backup e dati» come il titolo della schermata
node test/avviso-sololettura-test.js # ?sololettura=1 in un browser nuovo: l'avviso dice «nel cloud», non «Dropbox»; con un cloud collegato nomina quello
node test/ritocchi-finali-test.js  # lettore audio del Dettaglio con il fondo delle card, anello ocra sul campo Cerca attivo, barra alta uguale (chiaro e scuro)
node test/apertura-test.js         # apertura con poco campo e aggiornamenti (service worker attivo; server proprio su 8766)
node test/worker-gtoken-test.js    # passaggio /gtoken del server (Google finto)
```
Richiedono Node.js e Playwright con Chromium (`worker-gtoken-test.js` solo Node.js, senza il server locale).

**Collaudo automatico**: `.github/workflows/collaudo.yml` lancia queste prove su GitHub a ogni invio (su `main` e sui rami) e si può lanciare a mano da Actions. Segnala l'errore dopo l'invio, non blocca la pubblicazione.

**Controllo «il sito risponde»**: `.github/workflows/sito.yml` + `test/sito-risponde.sh` (solo lettura). Dopo ogni invio su `main` aspetta che online ci sia la versione di `sw.js` del repository e controlla pagina e file dell'app (200), il server promemoria e l'accesso a Google Drive (`/gtoken`: un codice finto che Google accetta di esaminare solo se il segreto su Cloudflare è giusto; niente salvato); lo rifà ogni giorno. Si può lanciare a mano: `bash test/sito-risponde.sh`.

## Aggiornamenti sul telefono
Ogni pubblicazione che cambia i file dell'app deve aumentare il numero di versione in `sw.js` (`const V = 'idee-vNN'`): così il telefono scarica la versione nuova (sempre dalla rete, mai dalla memoria del browser). Il telefono la usa alla riapertura successiva dell'app. Con campo debole l'app non aspetta la rete più di 2,5 secondi: apre la copia sul telefono e intanto aggiorna la copia per l'apertura successiva. I caratteri restano sul telefono tra una versione e l'altra (cache `idee-caratteri`).

## File
`index.html` interfaccia · `styles.css` grafica · `app.js` logica · `sync.js` sincronizzazione cloud · `config.js` chiavi pubbliche · `reminder-core.js` logica promemoria (app + service worker) · `push.js` notifiche · `sw.js` offline · `manifest.webmanifest` installazione · `vendor/lucide.min.js` icone Lucide 0.468 · `privacy.html` informativa privacy (richiesta da Google) · `server/worker.js` server dei promemoria e passaggio `/gtoken` (`server/wrangler.toml` configurazione pubblica, `server/schema.sql` database)
