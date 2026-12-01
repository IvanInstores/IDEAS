# STATO del progetto IDEAS

Ultimo aggiornamento: **01/12/2026** («salva tutto»). Regole fisse in `CLAUDE.md`, funzionamento tecnico in `README.md`.

## Dove siamo
App per smartphone (web app installabile) per raccogliere idee: testo, dettatura, audio, disegni, foto, video; categorie, stati, promemoria con notifiche, vista «Da fare», copia su Dropbox. È in uso sul telefono dell'utente. Ora si sistemano tre punti (permesso Dropbox, prova di salvataggio e recupero, archivio pubblico). **Nessun lavoro sul codice è ancora iniziato per questi tre punti.**

## Fatto e come è stato verificato
| Cosa | Verifica |
|---|---|
| App pubblicata con GitHub Pages da `main` | Pagina e file principali rispondono (controllo del 01/12, dopo questo salvataggio) |
| Copia su Dropbox (cartella alla radice, permesso «Dropbox completo») | Utente ha collegato e usato l'app; ultima copia su Dropbox del **28/11**; 3 idee, **nessun allegato** (per questo manca la cartella `Allegati`) |
| Server promemoria su Cloudflare (Worker + database D1, regione Europa occidentale, piano gratuito) | Attivo, controllo ogni minuto; sul server solo codici e orari, nessun testo |
| Notifiche ad app chiusa, ricorrenze, pulsanti Rimanda/Fatto, vista Da fare | Provate dall'utente sul telefono il 25/11 |
| Backup da telefono (⚙ → Scarica backup) | Dal codice: **contiene anche foto, audio, video e disegni** (dentro il file) e si ricarica con ⚙ → Ripristina backup, che aggiunge solo le idee mancanti. Non ancora provato dall'utente. Supposto: con video molto grandi il file potrebbe essere troppo pesante |

## Decisioni (01/12/2026, utente)
1. Si parte dal **punto 2** (salvataggio e recupero).
2. Cartella Dropbox: **`/Applicazioni/Idee`** (nuova app Dropbox con accesso «Cartella dell'app») al posto della cartella attuale alla radice.
3. Archivio: **strada A** = archivio privato + app pubblicata sul Cloudflare dell'utente, a costo zero.
4. Prima di cancellare, riscrivere lo storico, rendere privato l'archivio o scollegare qualcosa: chiedere di nuovo il sì.
5. Correzioni al piano (dalla guida dell'utente):
   - backup dal telefono **prima** della prova del punto 2;
   - **sincronizzare** dal telefono prima della prova (la copia è ferma al 28/11);
   - la prova da PC **non deve modificare niente**;
   - l'archivio diventa privato **per ultimo**, quando l'app nuova è installata, collegata e con tutte le idee controllate (con GitHub gratuito il sito si spegne appena l'archivio è privato);
   - dal codice pubblicato su Cloudflare togliere nome, azienda, categorie reali e descrizione degli account; usare un indirizzo neutro;
   - all'utente si chiede solo la «App key» di Dropbox.

## Cose aperte, in ordine
1. **Punto 2 — prova di salvataggio e recupero**
   - a. Utente: backup dal telefono e sincronizzazione (tocca ↻).
   - b. Codice (da fare nella chat nuova): un'app appena installata crea 5 categorie di esempio che, collegando Dropbox, si mescolerebbero a quelle vere (doppioni). Va corretto prima della prova.
   - c. Codice: oggi il collegamento a Dropbox **scrive sempre** su Dropbox alla prima sincronizzazione (riscrive dati ed elenco). Per una prova da PC che non modifica niente serve una modalità «solo lettura / recupero».
   - d. Utente: idea di prova con foto e audio sul telefono → controllo che in Dropbox compaiano gli allegati.
   - e. Prova di recupero da Chrome sul PC in sola lettura.
   - Verificato dal codice: **«Scollega» NON cancella i dati da Chrome** (restano nel browser: per toglierli si cancellano i dati del sito dalle impostazioni di Chrome) e **non tocca i file su Dropbox**; revoca solo l'accesso di quel browser.
2. **Punto 1 — nuova app Dropbox «Cartella dell'app»** (`/Applicazioni/Idee`): l'utente la crea e manda solo la App key; si ricollega il telefono; la cartella attuale resta finché l'utente non dice sì alla cancellazione; poi si cancella la vecchia app Dropbox (con sì).
3. **Punto 3 — app su Cloudflare con indirizzo neutro** e codice pubblicato senza nomi, azienda, categorie reali, descrizione account. Il nuovo indirizzo riparte vuoto: le idee si recuperano da Dropbox (punto 2), poi si riattivano le notifiche e si aggiunge il nuovo indirizzo nella console Dropbox.
   - Il server promemoria ha un nome con riferimento aziendale nell'indirizzo: proposta (supposta, da verificare su Cloudflare) cambiare il sottodominio dell'account con uno neutro e aggiornare l'indirizzo nell'app. Le iscrizioni alle notifiche dei telefoni restano valide (dipendono dal browser, non dall'indirizzo del server). Decide l'utente.
4. **Archivio privato — per ultimo** (con sì), solo dopo il controllo di tutte le idee nell'app nuova. Con l'archivio privato lo storico non è più visibile: non serve riscriverlo (supposto: eventuali copie in cache di GitHub).
5. **Pulizia finale** (ognuna con sì): cartella Dropbox vecchia, vecchia app Dropbox, app al vecchio indirizzo sul telefono, pulizia di `README.md` e `docs/`.

## Prossimo passo
Nella chat nuova: correggere i punti 1b e 1c (categorie di esempio, modalità di recupero in sola lettura), collaudarli, poi guidare l'utente nella prova del punto 2.

## Cosa deve fare l'utente
1. Sul telefono: ⚙ → **Scarica backup** e conservare il file.
2. Sul telefono: aprire l'app e toccare **↻** per sincronizzare.
3. Aprire la chat nuova con il messaggio preparato.
