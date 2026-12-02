# STATO del progetto IDEAS

Ultimo aggiornamento: **02/12/2026** («salva tutto»). Regole fisse in `CLAUDE.md`, funzionamento tecnico in `README.md`.

## Dove siamo
App per smartphone (web app installabile) per raccogliere idee: testo, dettatura, audio, disegni, foto, video; categorie, stati, promemoria con notifiche, vista «Da fare», copia su Dropbox. In uso ogni giorno sul telefono dell'utente.
**Versione online: `idee-v21`**, collegata alla app Dropbox ad accesso completo, cartella **`09 - IDEE`** (scelta definitiva dell'utente). Sincronizzazione resa più sicura, prove di recupero fatte, pulizia fatta, nomi tolti da `README.md`, `docs/` e dalle categorie di esempio, backup verificato dal vivo, `README.md` aggiornato, promemoria del backup (v20). **In corso**: «Esporta in CSV» (v22) è pronto e collaudato sul ramo, **non pubblicato**: serve il sì dell'utente.

## Fatto e come è stato verificato
| Cosa | Verifica |
|---|---|
| **Versione 10** (`cd3ba15`): niente categorie di esempio su un Dropbox con dati; modalità **sola lettura** (`?sololettura=1` / `?sololettura=0`, resta accesa dopo il login); **allegato mancante** → la sincronizzazione si ferma e propone «Ignora e continua» (toglie l'allegato dall'idea); i file su Dropbox si cancellano **solo dopo** aver aggiornato l'elenco | Prove col Dropbox finto; utente: telefono ok |
| **Versione 11** (`830579c`): allegati cercati e cancellati sempre nella cartella `Allegati` di quella collegata (nome del file), formato dati invariato | Prove I, J; utente: telefono ok |
| **Versione 12** (`db925a5`): cambiando cartella, gli allegati vengono ricaricati nella cartella nuova | Prova K; utente: telefono ok |
| **Versione 13** (`fcb16ac`): protezione «chiave Dropbox cambiata» → l'app chiude il collegamento vecchio e fa ricollegare da zero con scelta della cartella; l'app ricorda con quale chiave è collegata | Prova M; usata dal vivo due volte (andata e ritorno) |
| **Versione 14** (`d0e071f`): ritorno alla chiave della vecchia app Dropbox (cartella `09 - IDEE`) | Prova N (ritorno a una cartella con solo una parte delle idee: nessun avviso, niente perso, niente doppioni) |
| **Versione 15** (`07ef5fd`): **difetto trovato** — una versione nuova installata entro 10 minuti dall'ultima apertura si riempiva di file vecchi dalla memoria del browser (la 14 è arrivata con la chiave sbagliata). Correzione: all'installazione i file si scaricano sempre dalla rete | Difetto riprodotto e correzione provata con un server di prova che imita GitHub Pages; dal vivo: dopo la 15 il telefono si è collegato a `09 - IDEE` |
| **Versione 16** (`253e904`): categorie di esempio neutre (Lavoro, Clienti, Marketing, Organizzazione, Personale) per le app installate da zero; le categorie dell'utente non cambiano | 14 prove col Dropbox finto OK; online: app nuova crea le categorie neutre, nessun errore. Utente: telefono ok, categorie di sempre |
| **Versione 17** (`cf1b5ac`): «Ripristina backup» in un'app nuova toglie prima le categorie di esempio mai usate (prima si mescolavano a quelle del backup: doppioni) | Prova `test/backup-test.js`: fallisce con la 16, passa con la 17; anche sul sito vero |
| **Versione 18** (`41873f7`): la sincronizzazione parte anche se `sync.js` arriva dopo l'app (rete lenta). Prima, in quel caso, non partiva affatto (niente sincronizzazione, niente pannello Dropbox). Difetto vecchio, trovato provando il sito vero | Server di prova con rete lenta: fallisce con la 17, passa con la 18; online: avvio corretto in un browser nuovo. Utente: telefono ok con la 18 |
| **Versione 19** (`43af8c0`): in sola lettura la finestra di collegamento scrive «Sola lettura: le idee vengono lette da…» e «Idee ricevute ✓ · sola lettura: niente scritto su Dropbox» (prima diceva «Sincronizzazione completata ✓») | Prova H controlla anche i testi; tutte le prove OK; online ok |
| **Versione 20** (`df30d50`): **promemoria del backup** — avviso in home dopo 30 giorni senza backup (✕ = rinvio di 7 giorni, tocco = apre le impostazioni), data dell'ultimo backup sotto «Esporta backup»; il conteggio parte dal primo avvio; nessun avviso senza idee; data salvata solo sul telefono (non sincronizzata, non nei backup). Limite: su Android il backup passa da «Condividi», se si annulla dopo il menu l'app lo conta comunque fatto | Nuova prova `test/promemoria-backup-test.js` (11 controlli) OK in locale e sul sito vero; `sync-test.js` e `backup-test.js` OK; online: pagine e file 200, `sw.js` = v20 |
| **Versione 21** (`28aca7c`): **elenco delle ultime sincronizzazioni** nel pannello Dropbox (ultimi 10 giri: data, automatica/a mano, ✓ idee ricevute e allegati caricati o «nessuna novità», ✗ con motivo breve). Registrato alla fine di ogni giro in `Sync.run()`, la logica di sincronizzazione non cambia; solo sul telefono (ultime 20 voci), senza titoli, non su Dropbox né nel backup. Aggiunta anche la prova al collaudo automatico. Limiti supposti: un giro interrotto a metà può non lasciare riga; un giro fallito non mostra il conteggio parziale | Nuova prova `test/sync-log-test.js` (11 controlli) OK; 14 prove di sincronizzazione, backup e promemoria OK; su GitHub: Collaudo e «Sito risponde» success su `main`; sito 200, `sw.js` = v21. Da verificare dall'utente sul telefono |
| **Versione 22 — NON pubblicata** (`07b3eaa`, solo sul ramo di lavoro): «Esporta in CSV» nelle impostazioni (9 colonne, separatore «;», UTF-8 con BOM, date GG/MM/AAAA hh:mm, allegati solo contati; testi che iniziano con = + - @ con apostrofo davanti; non conta come backup). Aggiunta anche la prova al collaudo automatico | Nuova prova `test/csv-test.js` (13 controlli) OK; 14 prove di sincronizzazione, backup, promemoria, elenco sincronizzazioni OK; Collaudo su GitHub success sul ramo. **Non verificato**: apertura vera in Excel |
| **Uso Cloudflare verificato (02/12)**: server promemoria, 1 solo cron (`* * * * *`) su 5 consentiti dal piano gratuito; ~1.440 richieste/giorno su 100.000 (circa 1,4%), 0 errori negli ultimi 7 giorni; database D1: ~1.440 righe lette/giorno su 5 milioni, ~0 scritte su 100.000, dimensione ~24 KB su 5 GB totali; CPU per invocazione non misurata (limite 10 ms, query leggera: supposto ampio margine) | Statistiche di Cloudflare in sola lettura; limiti del piano dalla documentazione ufficiale |
| **Collaudo automatico su GitHub** (`adeee90`): `.github/workflows/collaudo.yml` lancia sync-test, backup-test, promemoria-backup-test e il controllo di `sw.js` a ogni invio. Non blocca la pubblicazione, avvisa dopo. Non toccata l'app (resta v20) | Eseguito sul ramo e su `main`: esito success. Mai visto fallire dal vivo (supposto: email di GitHub in caso di errore) |
| **Controllo «il sito risponde»** (`c81c654`): `.github/workflows/sito.yml` + `test/sito-risponde.sh`. Dopo ogni invio su `main` aspetta la versione giusta online e controlla pagina, 13 file e server promemoria; ogni giorno alle 07:17 circa. Solo lettura, avvisa e non blocca. Aggiunta mia: controllo del server promemoria | Prove in locale: sito vero OK; indirizzo sbagliato → ERRORE; versione diversa → ERRORE. Su GitHub: success sul ramo e su `main` (insieme al collaudo); sito 200, `sw.js` = v20. Supposti: email di GitHub in caso di errore; spegnimento dei controlli giornalieri dopo 60 giorni senza attività |
| **Backup verificato dal vivo** | Utente: backup del telefono ripristinato su PC in incognito (senza Dropbox), tutto ok. Prova automatica completa anche sul sito vero |
| **`README.md` aggiornato** (`061a638`): sicurezza della sincronizzazione (sola lettura, allegato mancante, cambio cartella/chiave), backup, come lanciare il collaudo, regola del numero di versione in `sw.js` | — |
| **Collaudo su `main`** (`a8e322e`, `061a638`): `test/sync-test.js` (14 prove) e `test/backup-test.js` | Tutte OK sul codice di `main` |
| **`README.md` e `docs/` ripuliti** (`1f274e4`): tolti nomi di persone e azienda, nome utente negli indirizzi, descrizione degli account, categorie reali; `docs/` ora rimanda a `STATO.md` per le decisioni aggiornate | Ricerca dei nomi nei due file: nessuno rimasto. Online ok |
| **Ritorno a `09 - IDEE`** | Controllo dei file da Dropbox: tutte le idee, categorie senza doppioni, allegati presenti, percorsi giusti. Utente: telefono ok |
| Prove di recupero dal PC in sola lettura (con la 10 sulla copia di prova, con la 13 sulla cartella della nuova app) | Utente: idee, foto e audio ok; da Dropbox: nessun file cambiato |
| **Pulizia** (con sì dell'utente per ogni voce): cartella `09 - IDEE prova`, cartella `Applicazioni/Idee` (nel cestino di Dropbox, recuperabili per un periodo), idee di prova cancellate dall'app, nuova app Dropbox cancellata dall'utente | Da Dropbox: in `09 - IDEE` restano le 3 idee vere, allegati di prova spariti. La cancellazione dell'app nella console non è verificabile da qui (fatta dall'utente) |
| «Scollega» | Dal codice: revoca solo l'accesso di quel browser; non tocca Dropbox; le idee restano nel browser |
| Server promemoria (Cloudflare), notifiche, ricorrenze, vista Da fare | Provate dall'utente il 25/11; non toccati |

## Decisioni
1. (02/12) **Cartella Dropbox: `09 - IDEE`**, app Dropbox ad accesso completo. Scelta consapevole dell'utente: **non riproporre** la cartella dedicata (`Applicazioni`), nemmeno per sicurezza. (Sostituisce la decisione del 01/12.)
2. (02/12) **Archivio GitHub: resta pubblico**, app su GitHub Pages (strada A, scelta dell'utente dopo il confronto con «privato + GitHub a pagamento» e «privato + Cloudflare Pages»). Nomi nel nome utente, negli indirizzi e nello storico: accettati. Non riproporre.
3. (01/12) All'utente si chiede solo la «App key» di Dropbox.
4. (02/12) Su `main` con «salva tutto» vanno solo `STATO.md` e `CLAUDE.md`; il codice solo con sì esplicito ogni volta, in commit separati.
5. (02/12) Prove su copie della cartella Dropbox solo in sola lettura.
6. (02/12) Promemoria del backup a 30 giorni, rinvio 7 giorni (scelta mia, approvata con la pubblicazione).
7. (02/12) **Jam session tra le chat (chiusa)**: regole di coordinamento in `CLAUDE.md` → «Coordinamento con le altre chat». Priorità a Hub, MENTAT, BankIA; `09 - IDEE` solo mia in scrittura (MENTAT legge); cancellazione delle attività inutili solo dall'utente.
8. (02/12) Collaudo automatico su GitHub attivo (avvisa, non blocca; protezioni del ramo `main` non proposte).
9. (02/12) Controllo automatico «il sito risponde» attivo (avvisa, non blocca).
10. (02/12) Elenco delle ultime sincronizzazioni nel pannello Dropbox (v21).
11. (02/12) Regola «salva tutto» uguale per tutte le chat (tabella: file, cosa è cambiato, salvato sì/no; messaggio per la chat nuova se richiesto o intorno al 40% di contesto, da controllare alla fine di ogni lavoro): in `CLAUDE.md`.
12. (02/12) Si continua nella stessa chat finché c'è contesto; messaggio per la chat nuova solo se richiesto.

## Cose aperte, in ordine
1. **«Esporta in CSV» (v22)**: pronto sul ramo; per pubblicarlo serve il sì esplicito dell'utente (poi: portare su `main`, controllare collaudo, «sito risponde» e sito, aggiornare `README.md` e memoria). Come tornare indietro: `git revert 07b3eaa` dopo la pubblicazione.
(Archivio GitHub deciso il 02/12: resta pubblico.)

## Prossimo passo
Aspettare il sì dell'utente per «Esporta in CSV» (v22). Idee proposte, non decise: condividi idea ai soci. Se un'idea contrasta con Hub, MENTAT o BankIA: decidono loro (vedi `CLAUDE.md`). Prima di ogni pubblicazione che tocca sincronizzazione o backup: lanciare il collaudo (inclusa `test/promemoria-backup-test.js`) (`README.md` → Collaudo) e aumentare il numero di versione in `sw.js`.

## Cosa deve fare l'utente
1. Usare l'app normalmente e segnalare qualsiasi avviso strano (non toccare «Ignora e continua» senza aver guardato nella cartella `Allegati`).
2. Dire se pubblicare «Esporta in CSV» (v22); dopo la pubblicazione: riaprire l'app due volte, ⚙ → «Esporta elenco» e controllare in Excel accenti, colonne e date.
3. Dopo l'aggiornamento alla v21: riaprire l'app due volte, in ⚙ → Dropbox toccare «Sincronizza ora» e controllare che compaia «Ultime sincronizzazioni» con la riga «a mano». Dopo la v20: riaprire l'app due volte e fare subito ⚙ → Scarica backup (poi l'app ricorda ogni 30 giorni).
