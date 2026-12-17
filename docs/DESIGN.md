---
name: Idee
description: App per telefono per catturare idee al volo (testo, voce, foto, disegno) e riprenderle al momento giusto.
colors:
  blu-notte: "#2F4B6E"
  blu-notte-soft: "#566B89"
  carta: "#EDF2F6"
  scheda: "#FFFFFF"
  filo: "#D5DFEA"
  ocra: "#C9A24B"
  ocra-ink: "#2F2410"
  verde-bosco: "#4A7A50"
  bordeaux: "#8C3041"
  azzurro: "#3A8DC0"
  prugna: "#80508A"
  tortora: "#A79B8E"
  scuro-carta: "#16243A"
  scuro-scheda: "#1F3350"
  scuro-filo: "#2F4668"
  scuro-ink: "#E8EEF5"
  scuro-ink-soft: "#8DB0CC"
  scuro-rosa: "#CF8A97"
  scuro-salvia: "#A3BE8C"
  scuro-lavanda: "#8480BE"
typography:
  display-xl:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "38px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.035em"
  display-l:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 800
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    letterSpacing: "-0.02em"
  card-title:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "16.5px"
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 700
rounded:
  sm: "9px"
  md: "14px"
  lg: "22px"
  pill: "99px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "16px"
components:
  button-primary:
    backgroundColor: "{colors.blu-notte}"
    textColor: "{colors.carta}"
    rounded: "{rounded.pill}"
    padding: "10px 16px"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.scheda}"
    textColor: "{colors.blu-notte}"
    rounded: "{rounded.pill}"
    padding: "10px 16px"
    height: "44px"
  chip:
    backgroundColor: "{colors.scheda}"
    textColor: "{colors.blu-notte}"
    rounded: "{rounded.pill}"
    padding: "8px 14px"
  idea-card:
    backgroundColor: "{colors.scheda}"
    textColor: "{colors.blu-notte}"
    rounded: "{rounded.lg}"
    padding: "14px 16px 14px 12px"
  banner-promemoria:
    backgroundColor: "{colors.bordeaux}"
    textColor: "{colors.scheda}"
    rounded: "{rounded.md}"
    padding: "12px 14px"
---

# Design System: Idee

## Overview
**Creative North Star: "Il taccuino tattile"** (scelta dell'utente, 17/12/2026)

Un taccuino di carta chiara e inchiostro blu notte, con l'ocra come evidenziatore. Le idee sono schede fisiche che si inclinano al tocco e atterrano con un piccolo capovolgimento; il dado ocra, con i simboli incisi, è l'oggetto-firma e l'unico elemento davvero tridimensionale. Calmo e concreto per l'uso quotidiano, con un tocco di gioco che non pesa.

**Key Characteristics:**
- Un solo colore forte per volta: blu notte per l'inchiostro, ocra per l'azione e l'attenzione, bordeaux solo per ciò che è scaduto o pericoloso.
- Schede bianche con filo colore della categoria a sinistra, su carta tinta; mai bordi neri.
- Tipo a due voci: Bricolage Grotesque per titoli e ore, Figtree per tutto il resto.
- Movimento breve e fisico (inclinazione, capovolgimento), sempre disattivabile con «riduci movimento».
- Tema scuro con la stessa palette (blu notte profondo, ocra invariata, rosa antico al posto del bordeaux nei testi).

## Colors
Palette campione (14/12/2026), ipotesi A scelta il 17/12 (v40; colori residui allineati nella v42): blu notte e ocra, accenti di verde bosco, azzurro, prugna, tortora. I colori della palette si usano tali e quali per riempimenti e simboli; per i testi si usano tonalità derivate (più scure o più chiare) controllate a 4,5:1.
### Primary
- **Blu notte** (#2F4B6E): inchiostro. Testi, titoli, pulsante principale, anello del focus. Nel tema scuro diventa #E8EEF5.
### Secondary
- **Ocra** (#C9A24B): evidenziatore. Contatore delle idee, dado, pulsanti «in risalto» (Foto, Detta), stato «In valutazione». Testo sopra: #2F2410.
- **Bordeaux** (#8C3041): allarme. Banner «idea da riprendere», pallino del promemoria, cestino, testi «Da riprendere». Mai decorativo. Nel tema scuro i testi usano Rosa antico (#CF8A97), i riempimenti restano bordeaux.
### Tertiary (stati e categorie)
- **Azzurro** #3A8DC0 (Nuova), **Prugna** #80508A (In corso), **Verde bosco** #4A7A50 (Fatta), **Tortora** #A79B8E (Scartata); le stesse tinte (più due: Terracotta #BF6448, Petrolio #1F7A85, Rosa antico #CF8A97) sono i colori scelti per le categorie.
### Neutral
- **Carta** #EDF2F6 (sfondo), **Scheda** #FFFFFF, **Filo** #D5DFEA (bordi), **Blu notte morbido** #566B89 (testo secondario). Scuro: #16243A, #1F3350, #2F4668, #8DB0CC.
### Named Rules
**La regola dell'inchiostro.** Il testo è sempre blu notte (o il suo morbido) su carta o scheda; i colori di stato dicono lo stato e nient'altro.
**La regola del bordeaux.** Il bordeaux compare solo per scadenze, errori ed eliminazioni.

## Typography
**Display:** Bricolage Grotesque (500, 700, 800), caricato da Google Fonts, con riserva di sistema. **Body:** Figtree (400-700).
### Hierarchy
- **Display XL** (800, 38px, 1.0, -0.035em): nome dell'app in testata.
- **Display L** (800, 30px, -0.03em): titolo dell'idea nel dettaglio; schermate guida 26-28px.
- **Title** (700, 19-21px, -0.02em): titoli di pannello, sezioni, finestre.
- **Card title** (700, 16.5px, 1.3): titolo della scheda; l'ora della scheda in Bricolage 17px/700.
- **Body** (400, 16px, 1.45; testo dell'idea 17px/1.55, max 70ch).
- **Label** (700, 11-14px): categoria, stato, tag; testo secondario 12.5-14.5px in blu notte morbido.

## Layout
Una colonna, mobile first. Margini laterali 16px, scheda separata da 10px, gruppi da 6-8px; i pannelli coprono lo schermo e salgono sopra la lista. Dai 700px in su la colonna si ferma a 680px e si centra. Area sicura del telefono (notch, barra) sempre rispettata. Zone da toccare almeno 44px. Ancora a 340px si adatta (badge sotto la categoria).

## Elevation & Depth
Ombra leggera e morbida: `0 1px 0 rgba(47,75,110,.06), 0 8px 24px -12px rgba(47,75,110,.35)` per schede, pannelli, finestre; più profonda e nera nel tema scuro. La profondità vera è del movimento: schede inclinate al tocco (rotateX 6°), capovolgimento d'ingresso, dado in prospettiva. L'ombra segue il blu notte (47,75,110); nel tema scuro è nera.

## Shapes
Raggi generosi: 22px schede e pannelli, 14px campi e banner, 9px miniature, pillola (99px) per pulsanti, chip e badge, cerchi per le icone da 44px. Filo di 5px colorato (categoria) sul bordo sinistro delle schede. Il dado è un cubo arrotondato con simboli incisi.

## Components
**Pulsanti** (pillola, 44px, 15px/700): primario blu notte su carta; secondario scheda con filo; fantasma trasparente; «in risalto» ocra con anello che pulsa.
**Chip** (pillola, 8×14px, 14px/600): filtri di categoria e stato; accesi con il colore dello stato e testo a contrasto.
**Scheda idea:** bianca, raggio 22px, ora a sinistra, categoria e badge di stato in riga, titolo, due righe di testo, miniature degli allegati, riga del promemoria.
**Banner:** bordeaux con testo bianco (promemoria scaduti); nastro del backup.
**Pannelli e finestre:** a tutto schermo con intestazione fissa vetro sfocato; finestre di conferma a 92vw massimo 400px.
**Avviso (toast):** blu notte su carta, pillola, con un tasto («Annulla» dopo Elimina, 6 secondi).
**Disegno e registrazione:** colori della penna della palette (blu notte, terracotta, azzurro, verde bosco, ocra, prugna, bianco = gomma); pulsanti blu notte; l'anello della registrazione è bordeaux.
**Dado:** cubo 3D ocra con sei simboli (lampadina, microfono, penna, fotocamera, video, onde audio): pulsante «Nuova idea».

## Do's and Don'ts
### Do:
- **Do** usare solo i colori della palette per stati e categorie, e le tonalità derivate controllate (≥4,5:1) per i testi.
- **Do** tenere il bordeaux per scadenze, errori e cancellazioni.
- **Do** rispettare «riduci movimento» e le aree sicure del telefono; zone da toccare almeno 44px.
- **Do** dare ai nuovi componenti il raggio dei vicini (22, 14, 9 o pillola).
### Don't:
- **Don't** aggiungere un secondo accento forte accanto all'ocra.
- **Don't** usare bordi neri o filetti più larghi di 5px.
- **Don't** mettere testo sul colore pieno ocra o tortora senza il testo scuro previsto.
- **Don't** introdurre altri oggetti 3D oltre al dado e all'inclinazione delle schede.
