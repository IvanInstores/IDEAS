# Idee — app smartphone per raccogliere idee

PWA (si installa dal browser come un'app, funziona anche offline). Nessun server: i dati restano sul telefono.

## Cosa fa
| Funzione | Come |
|---|---|
| Data e ora | Registrate in automatico all'apertura della nuova idea; se la modifichi resta l'ora originale + "Modificata il…" |
| Categorie e sottocategorie | Livelli illimitati, colore per categoria, filtro a chip in home, ricerca testo |
| Testo | Titolo facoltativo + testo libero |
| Dettatura | Voce → testo (italiano). Chrome Android ok; su iPhone usa il microfono della tastiera |
| Nota audio | Registrazione in-app con timer |
| Disegno | Tela a schermo intero, 7 colori, 4 spessori, annulla |
| Foto / Video | Apre direttamente la fotocamera |
| Galleria | Allega foto, video, audio già presenti sul telefono |
| Modalità miste | Testo + quanti allegati vuoi nella stessa idea |
| Condividi | Invia idea e allegati via WhatsApp, email, Teams… |
| Stato dell'idea | Nuova → In valutazione → In corso → Fatta / Scartata. Ogni cambio è registrato con data e ora. Filtro per stato in home |
| Promemoria | Preset (stasera, domani, lunedì, +1 settimana, +1 mese) o data/ora libera. Banner "da riprendere", notifica all'apertura dell'app, aggiunta a Google Calendar / Outlook / file .ics |
| Sincronizzazione cloud | **Dropbox** o **Google Drive** (cartella `/09 - IDEE`), uno alla volta; si passa dall'uno all'altro da ⚙. OneDrive/SharePoint da attivare |
| Da fare | Pulsante in alto (con pallino rosso se ci sono promemoria scaduti) o scorciatoia "Da fare" sull'icona: idee *In valutazione* e *In corso* divise in Da riprendere ora / Prossimi promemoria / In corso / In valutazione, filtro per categoria principale, e da quanti giorni sono ferme |
| Backup | ⚙ → *Scarica backup*: un file unico con idee, categorie e allegati. ⚙ → *Ripristina backup*: aggiunge solo le idee e le categorie che mancano (non sostituisce quelle esistenti); in un'app nuova toglie prima le categorie di esempio. Dopo 30 giorni senza backup compare un avviso in home (✕ lo rinvia di 7 giorni); la data dell'ultimo backup è sotto «Esporta backup» |
| Esporta in CSV | ⚙ → *Esporta elenco*: un foglio per Excel (separatore «;», accenti corretti) con data, titolo, testo, categoria, stato, promemoria e numero di allegati. Non è un backup |

Scorciatoie: tenendo premuta l'icona dell'app (Android) → Nota vocale, Foto, Disegno.

## Pubblicazione
GitHub Pages in modalità **Deploy from a branch** (`main`, cartella `/ (root)`): ogni modifica su `main` va online da sola in 1–2 minuti.
Indirizzo: quello di GitHub Pages del repository (`https://<utente-github>.github.io/IDEAS/`) — da installare sul telefono (Android: ⋮ → Installa app; iPhone/Safari: Condividi → Aggiungi alla schermata Home).

## Sincronizzazione cloud (Dropbox o Google Drive)
Struttura in `/09 - IDEE`:
- `Elenco idee.md` — elenco leggibile da PC, per categoria, con stato e promemoria (riscritto a ogni sync)
- `Allegati/` — foto, video, audio, disegni con nome `data ora titolo`
- `_app/idee.json` — dati dell'app, **non modificare a mano**

Funzionamento: sincronizza da sola 3 secondi dopo ogni modifica, all'apertura dell'app e al ritorno della rete. Più telefoni con lo stesso Dropbox si uniscono (vince la modifica più recente). Le idee cancellate vengono tolte anche dal cloud.

Collegamento per l'utente: app → ⚙ → *Collega Dropbox* → procedura guidata (scegli cloud → accedi → Consenti → scegli o crea la cartella → prima sincronizzazione).

Sicurezza della sincronizzazione:
- **Sola lettura / recupero**: aprire l'app con `?sololettura=1` (si spegne con `?sololettura=0`). L'app riceve idee e allegati da Dropbox ma non scrive mai niente; resta accesa anche dopo il login. Da usare per le prove su un PC o su copie della cartella.
- **Allegato mancante**: se un allegato elencato non è su Dropbox, la sincronizzazione si ferma senza scrivere e apre una finestra. Prima guardare nella cartella `Allegati`; *Ignora e continua* toglie l'allegato dall'idea.
- Gli allegati si cercano sempre nella cartella `Allegati` della cartella collegata (conta il nome del file); cambiando cartella vengono ricaricati in quella nuova.
- I file su Dropbox si cancellano solo dopo aver aggiornato l'elenco: un'interruzione non lascia allegati «mancanti».
- Se cambia la chiave dell'app Dropbox in `config.js`, l'app chiude il collegamento vecchio e chiede di ricollegarsi da zero.
- Un'app nuova collegata a un Dropbox con dati non vi porta le sue categorie di esempio.
- **Ultime sincronizzazioni**: nel pannello Dropbox (⚙) l'elenco degli ultimi 10 giri (data, automatica o a mano, ✓ con idee ricevute e allegati caricati, ✗ con il motivo breve). Resta solo sul telefono (ultime 20 voci), senza titoli o testi; non va su Dropbox né nel backup. Collaudo: `test/sync-log-test.js`.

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
- **Passare da Dropbox a Google Drive**: ⚙ → *Passa a Google Drive*. L'app fa un ultimo giro con il cloud attuale, poi ricarica idee e allegati dal telefono nel cloud nuovo. Il cloud vecchio resta **messo da parte**: non viene scollegato e i suoi file non vengono toccati; *Torna a …* riporta indietro senza nuovo login.
- Google Drive compare solo se in `config.js` c'è `googleClientId` (identificativo pubblico). Il «client secret» non serve e non va mai inserito.
- Configurazione una tantum nella console Google (account del proprietario): progetto → abilitare *Google Drive API* → Branding (home page = indirizzo dell'app, privacy = `privacy.html` dell'app, dominio autorizzato = dominio di GitHub Pages) → Accesso ai dati: solo `drive.file` → Client di tipo *Applicazione web* con URI di reindirizzamento = indirizzo dell'app con la barra finale → app **In produzione** (in «test» l'accesso scade ogni 7 giorni).

OneDrive/SharePoint: richiede la registrazione dell'app (Microsoft Entra ID).

## Notifiche promemoria (anche ad app chiusa)
Server gratuito su **Cloudflare Workers + D1** (`server/`); indirizzo in `config.js` (`pushServer`).
- Ogni minuto invia le notifiche dei promemoria scaduti (Web Push, VAPID).
- Sul server ci sono solo: id casuale del dispositivo, id idea, ora, indirizzo push. **Nessun testo delle idee**: la notifica arriva vuota e il telefono la completa con i propri dati.
- Attivazione: app → ⚙ → *Notifiche promemoria* → **Attiva notifiche** (o al primo promemoria). *Invia prova* per verificare.
- Pulsanti nella notifica: **⏰ Rimanda** (1 ora; dopo le 18 → domani alle 9) e **✓ Fatto**, senza aprire l'app.
- Promemoria ricorrenti: ogni giorno, giorni feriali, ogni settimana, ogni 2 settimane, ogni mese. Allo scatto la serie passa alla data successiva e l'idea resta "da riprendere" finché non tocchi Fatto. "Rimanda" su un ricorrente aggiunge un avviso extra senza spostare la serie. Google Calendar e file .ics ricevono anche la ripetizione.
- iPhone: solo con l'app installata sulla schermata Home (iOS 16.4+). I pulsanti nella notifica ci sono su Android; su iPhone si tocca la notifica e si usa Fatto/Rimanda nell'idea.
- Chiave privata VAPID: solo come segreto del Worker (`VAPID_PRIVATE_JWK`), mai nel repository. Chiave pubblica in `config.js`.
- Ripubblicare: `cd server && npx wrangler deploy` (token Cloudflare con permessi Workers + D1 Modifica, salvato nell'ambiente di lavoro).
- Piano gratuito Cloudflare: 100.000 richieste/giorno, cron ogni minuto, D1 500 MB.

## Regole e decisioni
- **Dove si salva il progetto Idee: SOLO su GitHub (questo repository).** Mai su SharePoint, OneDrive o archivi aziendali (decisione 25/11/2026). Stato e decisioni aggiornate: `STATO.md`; regole fisse: `CLAUDE.md`; decisioni iniziali: `docs/Decisioni_App_Idee_2026-11-25.md`.
- OneDrive e Google Drive: si attivano solo quando un utente li chiederà (decisione 25/11/2026).
- Nessun riepilogo email settimanale (decisione 25/11/2026).
- Dati sul telefono (IndexedDB) + copia automatica su Dropbox `/09 - IDEE` quando collegato.
- Eliminare una categoria non cancella idee: passano alla categoria superiore; le sottocategorie salgono di livello.
- Categorie iniziali di esempio (funzione `seed()` in `app.js`): create solo in un'app nuova, modificabili; non vengono portate su un Dropbox che contiene già idee.

## Collaudo
Prove automatiche con un Dropbox finto (nessun accesso a Dropbox vero né al server), da lanciare prima di ogni pubblicazione che tocca sincronizzazione o backup:
```
python3 -m http.server 8765        # dalla cartella del progetto
node test/sync-test.js             # 14 prove di sincronizzazione (ONLY=<lettera> per una sola)
node test/backup-test.js           # scarica e ripristina backup
node test/promemoria-backup-test.js # avviso dei 30 giorni
node test/sync-log-test.js         # elenco delle ultime sincronizzazioni
node test/csv-test.js              # esporta in CSV
node test/gdrive-test.js           # Google Drive (Drive finto) e passaggio da Dropbox
```
Richiedono Node.js e Playwright con Chromium.

**Collaudo automatico**: `.github/workflows/collaudo.yml` lancia queste prove su GitHub a ogni invio (su `main` e sui rami) e si può lanciare a mano da Actions. Segnala l'errore dopo l'invio, non blocca la pubblicazione.

**Controllo «il sito risponde»**: `.github/workflows/sito.yml` + `test/sito-risponde.sh` (solo lettura). Dopo ogni invio su `main` aspetta che online ci sia la versione di `sw.js` del repository e controlla pagina e file dell'app (200) e il server promemoria; lo rifà ogni giorno. Si può lanciare a mano: `bash test/sito-risponde.sh`.

## Aggiornamenti sul telefono
Ogni pubblicazione che cambia i file dell'app deve aumentare il numero di versione in `sw.js` (`const V = 'idee-vNN'`): così il telefono scarica la versione nuova (sempre dalla rete, mai dalla memoria del browser). Il telefono la usa alla riapertura successiva dell'app.

## File
`index.html` interfaccia · `styles.css` grafica · `app.js` logica · `sync.js` sincronizzazione cloud · `config.js` chiavi pubbliche · `reminder-core.js` logica promemoria (app + service worker) · `push.js` notifiche · `sw.js` offline · `manifest.webmanifest` installazione · `vendor/lucide.min.js` icone Lucide 0.468 · `privacy.html` informativa privacy (richiesta da Google)
