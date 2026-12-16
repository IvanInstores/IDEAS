# Messaggio per la chat nuova di IDEAS

**Scritto il 16/12/2026 alle 14:40, ricontrollato alle 18:07 (ora italiana).** Ogni cosa qui era vera a quest'ora, ma può essere cambiata: prima di agire su un file, un dato o un servizio, controlla che sia ancora così.

## Compiti della chat nuova
a. Leggere questo messaggio e i file indicati, e verificare di avere tutto. Guardare data e ora del messaggio: ciò che è segnato «non verificato», o che può essere cambiato da allora, si controlla prima di usarlo.
b. Non avvisare le altre chat del cambio.
c. Dire all'utente in due righe com'è andato il cambio, poi il punto della situazione. Non iniziare lavori nuovi.

## Cosa leggere (e nient'altro)
1. `CLAUDE.md`: regole fisse, comprese quelle nuove sulle modifiche grafiche.
2. `STATO.md`: dove siamo, decisioni (fino alla 23), cose aperte, prossimo passo.
3. `README.md`: funzionamento tecnico e collaudo.
4. Dal ramo della chat vecchia, solo se si lavora al design: `docs/analisi-design-2026-12-16.md` (risultati dell'analisi e ordine delle modifiche) e `test/design-kit/` (kit con idee finte e strumento per le anteprime).

## Dove siamo
- Online c'è **`idee-v26`** (pubblicata da `main`). Controllato alle 18:07: sito e file principali rispondono con la v26; collaudo, «Sito risponde» e pubblicazione verdi sull'ultimo invio a `main`.
- **Analisi del design fatta** con 4 skill: critique 25/40, audit 12/20, break-ui 22 rotture, mobile-native 10 punti. I passi falliti sono stati rifatti; i punti che si possono provare solo sul telefono vero restano «supposti».
- **Modifica 1 «testi lunghi»**: anteprima approvata dall'utente, poi collaudata come **`idee-v27`**. Ci sono 8 prove finte OK più una prova nuova, che fallisce con la v26 e passa con la v27; collaudo su GitHub verde sul ramo. **Non è su `main`**: l'utente ha detto «non ancora».

## Fatto e confermato (da NON richiedere)
- Analisi del design completa; skill scelte e scartate: decisione 20 in `STATO.md`.
- Regole dell'utente (in `CLAUDE.md`): una skill alla volta; una modifica alla volta; per ogni modifica anteprima prima/dopo pubblicata come **pagina privata che si apre a fianco** («Oggi / Modificata / Affiancate»); approvazione prima di andare avanti; prove fallite dei sotto-agenti sempre rifatte.
- Skill «salva tutto e nuova chat» salvata su `main` (`.claude/skills/salva-tutto-e-nuova-chat/SKILL.md`).

## Solo sul ramo (non su `main`)
Ramo `claude/confident-pasteur-1l3fn9`:

| Commit | Cosa contiene |
|---|---|
| `55d3b6d` | Codice della v27: `styles.css` (colonna delle card `minmax(0,1fr)`, `overflow-wrap:anywhere` su titoli e testi), `sw.js` a `idee-v27`, `test/testi-lunghi-test.js`, passo nuovo nel collaudo, una riga nel README |
| `fe7950c`, `2d120e0` | `docs/analisi-design-2026-12-16.md` e `test/design-kit/` (kit e anteprime; non fanno parte dell'app) |

Per prenderli:
```
git fetch origin claude/confident-pasteur-1l3fn9
git checkout FETCH_HEAD -- docs/analisi-design-2026-12-16.md test/design-kit
```
Per pubblicare la v27, solo dopo il sì dell'utente: `git cherry-pick 55d3b6d` su un ramo che parte da `main` aggiornato. Prima rilanciare tutte le prove.

## Lavori aperti e prossima mossa
1. v27 pronta, in attesa del sì dell'utente per `main`.
2. Modifica 2 proposta, non ancora preparata: **conferma prima di chiudere una modifica cambiata**. Oggi, con la X o il gesto indietro, le modifiche a un'idea già salvata si perdono senza avviso: in `app.js`, `closeComposer` chiede conferma solo per le idee nuove (visto nel codice). Si presenta con l'anteprima a fianco, come la modifica 1.
3. Le modifiche successive, una alla volta, nell'ordine del documento di analisi.

**Per lavorare al design** servono, nella sessione nuova:
- **Le skill da reinstallare.** Sono impeccable, make-interfaces-feel-better, better-icons e le skill di animazione e rifinitura (break-ui, mobile-native…). Vanno messe solo in `~/.claude/skills`, senza i loro hook. Si scaricano con `git clone --depth 1`: le API di GitHub erano bloccate, git funzionava (controllato alle 18:07; **non verificato per la sessione nuova**). Gli indirizzi degli archivi non li scrivo qui perché contengono nomi di persone: cercarli per nome della skill oppure chiederli all'utente.
- **Una copia dell'app fuori dall'archivio** (`git archive HEAD | tar -x -C <cartella>`), servita con `python3 -m http.server 8790` e usata con il kit.

## Cosa richiede il sì dell'utente
- Portare la v27 (o qualsiasi codice) su `main`.
- Ogni modifica grafica: approvazione dell'anteprima prima di applicarla.
- Cancellare o scollegare qualsiasi cosa.

## Non verificato
- Sul telefono vero: se la tastiera copre la barra Detta/Audio, se la scorciatoia «Foto» apre la fotocamera, se la lista scorre sotto i pannelli. Sono stati visti solo nel telefono simulato o nel codice.
- Che nella sessione nuova `git clone` degli archivi pubblici funzioni come oggi.

## Prima frase da dire all'utente
«Cambio chat fatto: ho letto PROSSIMA CHAT.md, STATO.md e CLAUDE.md. Online c'è la v26, la v27 (testi lunghi) è pronta sul ramo e aspetta il tuo sì; la prossima modifica proposta è la conferma prima di perdere una modifica. Da cosa partiamo?»
