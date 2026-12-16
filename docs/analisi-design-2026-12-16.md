# Analisi del design dell'app — 16/12/2026

Solo analisi, nessuna modifica all'app. Fatta su una copia con idee finte, telefono simulato (Chromium + Playwright). Kit per rifarla: `test/design-kit/` (vedi sotto).

| Skill | Esito |
|---|---|
| impeccable critique | 25/40 (accettabile), 47 punti: 0 P0, 6 P1, 18 P2, 23 P3 |
| impeccable audit | 12/20 (accettabile), 24 punti: 6 P1, 13 P2, 5 P3 |
| break-ui | 22 rotture: 1 P1, 11 P2, 10 P3 |
| mobile-native | 10 punti: 4 P2, 6 P3 |

## Proposta: pacchetti (una versione per pacchetto, anteprima prima/dopo e approvazione dell'utente per ciascuno)
1. **La pagina non si rompe più** (solo CSS): colonna delle card `minmax(0,1fr)`, testi lunghi a capo, barra in alto che va a capo, chip con larghezza massima, categorie a 4 livelli leggibili. Rif.: F5, A10, A11, A13, A24, B10, B13, B15, B19, B20.
2. **Niente idee perse**: conferma se si chiude una modifica cambiata (anche col gesto indietro), bozza salvata sul telefono e «Riprendi bozza», conferma per disegno e registrazione, «Annulla» dopo Elimina. Rif.: F1/M3, F2, F14, F15, F44.
3. **Apertura veloce con campo debole** (service worker): limite di 2-3 s alla rete poi la copia sul telefono; caratteri in locale. Rif.: A1, A5. Da solo, con prove extra.
4. **Testi e date giusti**: testo intero nel dettaglio, titoli tagliati a fine parola con «…», anno nelle date, singolari, errori in italiano, ricerca senza accenti. Rif.: B1-B5, B11, B12/F18, B14, F33, F34, F35, B17.
5. **Sensazione d'app**: lo sfondo non scorre sotto i pannelli, reazione alla pressione, indietro che chiude «Collega» e ricerca, scorciatoie dell'icona (Foto, Detta), piccole correzioni per iPhone e tastiera. Rif.: M1, M2, M4-M10, F7, F28, A12.
6. **Leggibilità e accessibilità**: colori degli stati e corallo più leggibili (anche al buio), focus visibile, pannelli chiusi alla navigazione dietro. Rif.: F4, F21, F22, A8, A14-A21, F6, F23, F24.
7. **Conteggi e filtri coerenti** (servono decisioni dell'utente): badge e «Da riprendere», «Vedi» e filtri, ricerca dentro i filtri, conteggi per categoria. Rif.: B6-B9, B22, F16, F19, F20, F3.
8. **Meno affollamento** (a scelta dell'utente): filtri in home, tasti calendario, cloud non usati, impostazioni, cubo fermo, «Salva» raggiungibile. Rif.: F8-F12, F26, F27, F30, F31, F38, F43, A20.
- **Rinviato**: velocità con centinaia di idee (A2-A4, A6, A7, B16), oggi l'app ha poche idee.

## Risultati per skill

### impeccable critique — app Idee (16/12/2026)
Method: dual-agent (A: revisione design · B: rilevatore + browser). Modalità Operate, affinamento (identità invariata).

## Punteggio: 25/40 (Accettabile)
| # | Euristica | Voto | Punto chiave |
|---|---|---|---|
| 1 | Stato del sistema | 3 | lista riletta tutta ai lettori di schermo, focus invisibile (F6,F22,F23) |
| 2 | Linguaggio reale | 3 | «Fatto» promemoria vs «Fatta» stato (F3) |
| 3 | Controllo e libertà | 2 | niente annulla dopo elimina; ricerca limitata dai filtri (F14,F19) |
| 4 | Coerenza | 3 | banner e badge portano in posti diversi; conteggi stati falsati (F16,F20) |
| 5 | Prevenzione errori | 2 | modifiche perse senza avviso, bozza solo in memoria, link lungo rompe la pagina (F1,F2,F5) |
| 6 | Riconoscere | 2 | icone senza testo, note vocali tutte uguali (F9,F13) |
| 7 | Flessibilità | 3 | barra sotto tastiera (supposto), manca scorciatoia Detta (F7,F28,F8) |
| 8 | Estetica minimale | 2 | 29% del primo schermo ai filtri, 12 pulsanti nel dettaglio, contrasti (F4,F10,F12,F21) |
| 9 | Recupero errori | 3 | errori di sincronizzazione con codici tecnici (F18) |
| 10 | Aiuto | 2 | stati e «Da fare» non spiegati (F37) |

## Specificità
LLM: design autoriale (cubo 3D, giallo, Bricolage, lista per giorni); struttura standard da app di note; il cubo promette 6 modi ma ne apre uno.
Rilevatore: 3 finding CLI (contrasto «Togli», salto di titoli h1→h3, crema su privacy.html), browser 15-22 per schermata soprattutto contrasti e striscia laterale delle card; falsi positivi: elementi coperti dai fogli, «In arrivo» disattivato, stragglers dei testi finti. Trovato solo dal browser: testo senza spazi allarga la pagina a 1244 px (concorda con A, F5).

## Problemi principali
- F1 P1 Modifica di un'idea salvata: X/Indietro buttano le modifiche senza chiedere (verificato in codice app.js:408).
- F2 P1 Bozza solo in memoria: app chiusa/terminata = idea persa.
- F5 P1 Link o parola lunghissima senza spazi allarga tutta l'app (verificato da A e B).
- F4/F21 P1-P2 Contrasti: badge di stato 2,0-3,6:1, corallo 2,4-3,3:1, focus 1,36:1.
- F7 P1 (supposto) Tastiera sopra la barra Detta/Audio su Android.
- F3 P1 «Fatto» del promemoria non chiude l'idea, nome confondibile con lo stato «Fatta».

## Tutti i finding: 47 (P0 0 · P1 6 · P2 18 · P3 23)
F1-F45 come da Assessment A (scratchpad, report agente A); in più F46 P3 ordine dei titoli h1→h3/h4 (B); F47 P3 easing con rimbalzo su .spill (styles.css:410, B).

### impeccable audit — app Idee (16/12/2026): 12/20 Accettabile
Acc 2 · Prestazioni 2 · Temi 3 · Schermi 2 · Integrità 3. Finding nuovi: 6 P1, 12 P2, 5 P3 (A1-A23). Dettaglio in /tmp/claude-0/s/809593748288/scratchpad/audit/.
P1: A1 sw.js:18-21 rete prima della cache senza limite → con campo debole 12 s di schermo bianco (offline vero 0,05 s) · A2 foto originali decodificate intere per le miniature, URL nuove a ogni disegno (30 foto 0,74-1,31 s) · A10 categoria lunga allarga la pagina a 690 px (causa `1fr`, correzione `minmax(0,1fr)` provata) · A11 testo al 200% → 468 px, Salva/Elimina fuori schermo · A14 outline:none locali: i campi non mostrano il focus.
P2: A3 ridisegno completo a ogni tasto/sincronizzazione (165 idee 260-360 ms a CPU ×4) · A4 preserve-3d: 678 livelli grafici con 165 idee · A5 CSS Google Fonts blocca il primo disegno, cache caratteri cancellata a ogni versione · A8 colori stati uguali nei due temi (3,0-4,0:1 al buio) · A12 due dita sulla tela fanno zig-zag · A15 181 elementi raggiungibili dietro ai pannelli · A16 card letta per intero (fino a 2.982 caratteri) · A17 nessun aria-pressed · A18 colori senza nome · A19 ✕ del banner backup non raggiungibile · A20 cubo e lampadina in movimento infinito · A21 con riduci movimento sparisce il segnale di sincronizzazione.
P3: A6 lucide intera 358 KB per ~65 icone · A7 URL Blob non liberate, 220 ms fissi prima dell'editor · A9 theme-color non segue il tema scuro · A13 zoom 200% barra in alto · A22 etichette/nav/aria-labelledby · A23 striscia laterale, easing a rimbalzo, riquadri annidati.
Bene: tema scuro completo, niente sforamenti a 320/390/orizzontale con dati normali, bersagli ≥24 px, pulsanti icona 44 px, disegno con pointer events fatto bene, animazioni su transform/opacity, offline istantaneo, zoom non bloccato.
Misure: apertura 8 idee 32 ms (×4: 170), 165 idee 75-105 ms (×4: ~310); ricerca 165 idee 53-93 ms a tasto (×4: 257-358); scorrimento fluido. Peso app ~507 KB (124 KB gzip), lucide 65% del JS.
Rifacimento (zoom 200% su Impostazioni e Collega, tutti i passi riusciti): A13 corretto a P2 — la home allarga la pagina a 309 px (barra senza a capo + colonna 1fr) e tutti i pannelli fissi diventano larghi 309 px: titoli e pulsanti («Collega Google Drive», «Accedi a Google Drive») tagliati; correzione minmax(0,1fr)+flex-wrap provata (torna a 206). Nuovo A24 P3: pill «Da attivare» sporge di 4 px. Totale audit: 6 P1, 13 P2, 5 P3. Passi non riusciti: nessuno.

### break-ui — app Idee (16/12/2026): 19 rotture nuove (1 P1, 11 P2, 7 P3). Kit e schermate in /tmp/claude-0/s/809593748288/scratchpad/break-ui/
Confermate le note: percorso categoria da ~34 caratteri già allarga la pagina; link allarga anche il dettaglio (589 px).
B1 P1 dettaglio: idea dettata senza titolo mostra solo i primi 90 caratteri, il resto solo nell'editor · B2 P2 titolo ricavato tagliato a metà parola senza «…» · B3 P2 emoji tagliata = simbolo rotto · B4 P2 promemoria senza anno e scaduti non detti tali · B5 P3 «da 1099 giorni», date senza anno in Da fare · B6 P2 badge 4 vs Da riprendere 3 (idea Fatta con promemoria aperto) · B7 P2 «Vedi»: testata «Oggi — 3 idee» doppia · B8 P2 «Vedi» ignora categoria/ricerca/stato con chip accesa · B9 P3 categoria eliminata: nessuna riga, conteggi non tornano · B10 P2 categorie a 4 livelli a 360 px: nomi tagliati illeggibili · B11 P3 singolari/plurali («1 idee», «Le 1 sottocategorie», «1 giorni fa») · B12 P3 errori di sincronizzazione tecnici in inglese, avviso 2,6 s · B13 P2 1284 idee a 360 px: barra in alto sfora · B14 P2 ricerca sensibile agli accenti («perche» 0 risultati) · B15 P3 avviso file non supportato esce dal riquadro · B16 P2 1284 idee CPU×4: home 3,0 s, ricerca 3,0 s alla prima lettera · B17 P3 «ogni mese» dal 31 gennaio slitta al 3 · B18 P3 campo titolo su una riga · B19 P3 chip categoria 60 caratteri più larga dello schermo.
Decisioni utente proposte: B2 a capo 2-3 righe poi «…» · B8 filtri anche in «Vedi» · B6 chiudere il promemoria quando l'idea diventa Fatta · B16 pagine da 100.
Regge: emoji/accenti/<, titoli lunghi a capo, pulsanti a capo, tema scuro, singolari giusti in testate e Da fare, 30 categorie ok.
Rifacimento: 9 passi falliti/saltati rifatti con successo (stati vuoti fotografati, 1284 idee, 320 px, B17 con orologio finto). Non rifacibili qui (restano supposti/simulati): prestazioni 1284 idee su telefono vero, errore di sincronizzazione vero (serve rete esterna), frequenza reale di B9 (servono due telefoni).
Nuove: B20 P3 a 320 px con cloud attivo la barra in alto sfora a 347 px · B21 P3 due X nella ricerca · B22 P3 Da fare vuota con chip «Tutte 0» e messaggio della ricerca che consiglia filtri non attivi. Totale break-ui: 22 (1 P1, 11 P2, 10 P3). Stati vuoti: reggono.

### mobile-native — app Idee (16/12/2026): 10 finding (0 P1, 4 P2, 6 P3). Script in /tmp/claude-0/s/809593748288/scratchpad/mobile-native/
A posto: lampo del tocco, nessun :hover appiccicoso, campi ≥16 px, 100dvh, zone sicure alto/basso, nessun ritardo del tocco su Android.
M1 P2 lo sfondo (lista) scorre sotto pannelli e dialoghi (10 casi su 10, correzione provata in memoria) · M2 P2 nessuna reazione alla pressione su cubo, chip, pulsanti (14 tipi su 17) · M3 P2 = F1 gesto indietro durante una modifica la butta · M4 P2 scorciatoia «Foto» dell'icona non apre la fotocamera (bloccata da Chrome) · M5 P3 overscroll su body e non su html · M6 P3 indietro con «Collega» o ricerca aperti esce dall'app · M7 P3 pressione lunga su pulsanti/miniature (iPhone, supposto) · M8 P3 doppio tocco zoom su iPhone (supposto) · M9 P3 barra di stato iPhone illeggibile in tema chiaro (supposto) · M10 P3 orizzontale su iPhone (supposto).
Non simulabili (restano supposti): tastiera vera, barra di stato, pull-to-refresh vero, Safari. Tutti gli altri passi falliti sono stati rifatti con successo.
Prove sul telefono vero proposte: sfondo che scorre sotto Impostazioni; reazione alla pressione; matita + indietro dal bordo; scorciatoie Foto e Da fare + indietro; pressione lunga su una miniatura.
