# APP «IDEE» — decisioni iniziali (25/11/2026)

Decisioni dell'utente alla nascita dell'app. **Le decisioni successive e lo stato aggiornato sono in `STATO.md`; le regole fisse in `CLAUDE.md`.** Dove questo file e `STATO.md` non coincidono, vale `STATO.md`.

## 1. Cos'è
App per smartphone (PWA installabile, nessuno store) per raccogliere idee con testo, dettatura, audio, disegni, foto, video, anche mescolati nella stessa idea. Ogni idea registra data e ora di creazione.
- Indirizzo: quello di GitHub Pages del repository (installata sul telefono dell'utente).
- Codice: questo repository (dentro c'è solo il codice, nessuna idea). Ogni modifica caricata su `main` va online da sola in 1-2 minuti (GitHub Pages «Deploy from a branch», `main`, `/ (root)`).
- Documentazione tecnica: `README.md`.

## 2. Funzioni (collaudate dall'utente sul telefono il 25/11)
| Funzione | Dettaglio |
|---|---|
| Categorie e sottocategorie | Livelli illimitati, colore, filtri in home. Eliminare una categoria non cancella idee: passano alla categoria superiore |
| Stati dell'idea | Nuova → In valutazione → In corso → Fatta / Scartata. Ogni cambio con data e ora |
| Promemoria | Preset o data libera; ricorrenti (ogni giorno, feriali, settimana, 2 settimane, mese); banner «da riprendere»; Google Calendar / Outlook / file .ics |
| Notifiche ad app chiusa | Arrivano sul telefono all'ora del promemoria, con pulsanti **⏰ Rimanda** (1 ora; dopo le 18 → domani alle 9) e **✓ Fatto** |
| Vista «Da fare» | Idee In valutazione e In corso: Da riprendere ora / Prossimi promemoria / In corso / In valutazione, filtro per categoria principale, giorni di fermo |
| Sincronizzazione cloud | Dropbox attivo; OneDrive e Google Drive predisposti |
| Backup | Esporta/importa un file unico |

## 3. Decisioni (25/11/2026)
0. **Il progetto si salva SOLO su GitHub** (questo repository), mai su SharePoint, OneDrive o archivi aziendali.
1. **Dropbox, cartella `/09 - IDEE`**. Dentro: `Elenco idee.md` (leggibile da PC), `Allegati/`, `_app/` (dati dell'app, **non toccare**). Collegamento guidato dentro l'app (⚙ → Collega Dropbox). App Dropbox con accesso **Dropbox completo** (confermato come scelta definitiva il 02/12, vedi `STATO.md`).
2. **OneDrive e Google Drive**: si attivano **solo quando qualcuno li chiederà**.
3. **Notifiche**: scelto **Cloudflare Workers + D1, piano gratuito** (alternativa a pagamento scartata). Controllo ogni minuto. Sul server **nessun testo delle idee**: solo id casuale del telefono, id idea, ora, indirizzo di notifica.
4. **Token Cloudflare** con permessi solo Workers + D1, salvato nell'ambiente di lavoro (mai in chat né nel codice). Si revoca da Cloudflare → Profilo → Token API quando non serve più.
5. **Niente riepilogo email settimanale**.
6. Miglioramenti proposti, **non decisi**: «Condividi → Idee» da altre app (solo Android); PDF di una categoria per le riunioni.

## 4. Servizi usati (nessuna credenziale qui)
| Servizio | Uso | Costo |
|---|---|---|
| GitHub Pages | Ospita l'app | 0 € |
| Dropbox | Copia delle idee in `/09 - IDEE` (chiave app pubblica nel codice) | 0 € |
| Cloudflare | Server notifiche + database D1 | 0 € (piano gratuito) |

## 5. Limiti da ricordare
- iPhone: notifiche solo con l'app installata sulla schermata Home (iOS 16.4+), senza pulsanti nella notifica.
- La copia principale delle idee è sul telefono; Dropbox è la copia di sicurezza e il modo per averle su un altro dispositivo.
- Su alcuni telefoni Android il risparmio energetico può ritardare le notifiche (Batteria → Limiti utilizzo in background).
