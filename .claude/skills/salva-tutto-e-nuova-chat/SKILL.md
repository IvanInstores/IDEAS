---
name: salva-tutto-e-nuova-chat
description: Quando l'utente scrive «salva tutto e nuova chat», «salva tutto e cambia chat» o /salva-tutto-e-nuova-chat: salva tutto nell'archivio e prepara il messaggio per la chat cloud nuova. Mai di propria iniziativa.
---
# Salva tutto e nuova chat (versione per le chat nel cloud)

Italiano, linguaggio semplice.
- Parte solo quando lo scrive l'utente.
- Una chat non cambia da sola nemmeno quando la sua memoria è quasi piena: avvisa l'utente e aspetta che lo scriva lui.
- Nel cloud quello che non è salvato con commit e push nell'archivio si perde quando la chat si chiude.
- L'archivio è pubblico: nei file niente dati personali, nomi, password, chiavi o codici.
- Le chat nuove partono da `main`: quello che la chat nuova deve leggere va su `main`.

## A. La chat vecchia, in quest'ordine
1. Niente lavori a metà. Se c'è un lavoro in corso, finirlo o dire all'utente cosa manca.
2. Salvare tutto:
   - ripercorrere la chat: decisioni dell'utente, lavori fatti, lavori a metà, cose in attesa, file cambiati;
   - aggiornare i file di memoria del progetto: `STATO.md` (dove siamo, fatto e verificato, decisioni, cose aperte, prossimo passo, cosa deve fare l'utente) e `CLAUDE.md` (regole fisse, senza doppioni). Le cose che l'utente ha confermato come fatte si tolgono da tutte le liste aperte;
   - non scrivere come decisione dell'utente una cosa che l'utente non ha detto.
3. Scrivere il messaggio per la chat nuova in `PROSSIMA CHAT.md`, nella cartella principale dell'archivio. Contiene:
   - in testa, data e ora (ora italiana), con l'avviso: «Ogni cosa qui era vera a quest'ora, ma può essere cambiata: prima di agire su un file, un dato o un servizio, controlla che sia ancora così.»;
   - i «Compiti della chat nuova» (parte B);
   - cosa leggere, e nient'altro (quello che è già nei file si indica, non si ricopia);
   - dove siamo, cosa è fatto e confermato (da NON richiedere), lavori aperti, prossima mossa;
   - i lavori che restano **solo sul ramo** e non sono su `main`: nome del ramo, commit, cosa contengono e come prenderli (`git fetch origin <ramo>`);
   - cosa richiede il sì dell'utente;
   - la prima frase da dirgli.
   Prima di consegnare, rileggere il messaggio e segnare «non verificato» ogni cosa che questa chat crede ma non ha controllato. Come fatto si scrive solo ciò che è stato visto nei file, negli strumenti o confermato dall'utente.
4. Commit e push:
   - `STATO.md`, `CLAUDE.md` e `PROSSIMA CHAT.md` vanno sul ramo di lavoro della chat **e su `main`**; su `main` vanno **solo** questi tre file (il codice resta sul ramo finché l'utente non dice sì);
   - memoria e codice sempre in commit separati;
   - poi rileggere da GitHub (`main`) i file toccati e controllare che il push sia arrivato;
   - ogni invio a `main` ripubblica l'app: controllare che risponda ancora (pagina e file principali, versione in `sw.js`).
5. Tabella finale: file, cosa è cambiato, salvato sì/no. Se qualcosa non si è salvato, dirlo chiaramente: mai scrivere «tutto salvato» se non è vero.
6. Dire all'utente cosa fare, in tre righe:
   - aprire una chat cloud nuova sullo stesso archivio e ambiente, con lo stesso nome;
   - incollare come primo messaggio: «Leggi PROSSIMA CHAT.md nell'archivio e segui i Compiti della chat nuova.»;
   - quando la nuova è partita, archiviare la vecchia a mano.
   Poi fermarsi: da qui in avanti la vecchia non lavora più.

## B. Compiti della chat nuova (da copiare in testa al messaggio)
a. Leggere il messaggio e i file indicati, e verificare di avere tutto. Guardare data e ora del messaggio: ciò che è segnato «non verificato», o che può essere cambiato da allora, si controlla prima di usarlo.
b. Non avvisare le altre chat del cambio.
c. Dire all'utente in due righe com'è andato il cambio, poi il punto della situazione. Non iniziare lavori nuovi.

## Limiti
- Niente cancellazioni o pubblicazioni dell'app oltre al salvataggio dei file di memoria, se l'utente non lo chiede.
- Mai password, chiavi o codici.
