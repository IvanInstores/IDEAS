// Collaudo «titoli e testo intero»: un'idea senza titolo (per esempio dettata) mostra un titolo tagliato a fine parola
// (o a fine frase) e tutto il resto del testo nella card, nel dettaglio e nell'«Elenco idee» del cloud. Telefono simulato, nessun cloud.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/titoli-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
const DETTATA = 'Proporre ai venditori una gara mensile sulle vendite delle cucine con premio al migliore e una cena per tutti a fine anno, poi parlarne ai soci';
const FRASE = 'Gara mensile per i venditori dei negozi. Premio al migliore e cena per tutti a fine anno, poi parlarne ai soci alla prossima riunione';
const EMOJI = 'Vetrina🎨' + '🚀'.repeat(100); // nessuno spazio: il taglio cade per forza in mezzo alle emoji
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = v; };
  const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' }), p = await ctx.newPage();
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg);
  await p.evaluate(async ([DETTATA, FRASE, EMOJI]) => {
    for (const k of await DB.all('cats')) await DB.del('cats', k.id); for (const k of await DB.all('ideas')) await DB.del('ideas', k.id);
    const t = Date.now() - 36e5, idea = (id, title, text, k) => normalizeIdea({ id, title, text, catId: null, createdAt: t - k * 1000, updatedAt: t - k * 1000, blocks: [], status: 'nuova' });
    await DB.put('ideas', idea('D1', '', DETTATA, 0));
    await DB.put('ideas', idea('D2', '', FRASE, 1));
    await DB.put('ideas', idea('D3', '', 'Richiamare il fornitore\nper i tempi di consegna', 2));
    await DB.put('ideas', idea('D4', 'Titolo scritto a mano', DETTATA, 3));
    await DB.put('ideas', idea('D5', '', EMOJI, 4));
  }, [DETTATA, FRASE, EMOJI]);
  await p.reload(); await p.waitForFunction(() => S.ideas.length === 5); await p.waitForTimeout(500);
  const card = id => p.evaluate(id => { const c = document.querySelector(`.idea[data-id="${id}"]`); return { h: c.querySelector('h4').textContent, t: c.querySelector('p')?.textContent || '' }; }, id);
  const detail = async id => { await p.tap(`.idea[data-id="${id}"]`); await p.waitForTimeout(400);
    const d = await p.evaluate(() => ({ h: $('.det-title').textContent, t: $('.det-text')?.textContent || '' }));
    await p.evaluate(() => closeSheet('detail')); await p.waitForTimeout(300); return d; };
  const joined = d => (d.h.replace(/…$/, '') + ' ' + d.t.replace(/^…/, '')).replace(/\s+/g, ' ').trim();

  const c1 = await card('D1');
  ok('1 card dettata: titolo tagliato a fine parola, con «…» (max 90 caratteri)', c1.h.endsWith('migliore…') && [...c1.h].length <= 91);
  ok('2 card dettata: sotto il titolo continua il testo da dove si era fermato', c1.t.startsWith('…e una cena'));
  const d1 = await detail('D1');
  ok('3 dettaglio dettata: si legge tutto il testo, fino all\'ultima parola', d1.t.endsWith('poi parlarne ai soci'));
  ok('4 dettaglio dettata: titolo + testo = testo dettato, niente perso né ripetuto', joined(d1) === DETTATA);
  const c2 = await card('D2'), d2 = await detail('D2');
  ok('5 frase: il titolo è la prima frase, senza «…»', c2.h === 'Gara mensile per i venditori dei negozi.' && d2.h === c2.h);
  ok('6 frase: il dettaglio mostra il resto completo', d2.t === FRASE.slice(c2.h.length + 1));
  const d3 = await detail('D3');
  ok('7 testo su più righe: come prima (prima riga = titolo, resto sotto)', d3.h === 'Richiamare il fornitore' && d3.t === 'per i tempi di consegna');
  const d4 = await detail('D4');
  ok('8 idea con titolo: invariata (titolo e testo intero)', d4.h === 'Titolo scritto a mano' && d4.t === DETTATA);
  const c5 = await card('D5');
  ok('9 emoji: nessun simbolo spezzato nel titolo', !/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(c5.h) && c5.h.endsWith('…'));
  const md = await p.evaluate(() => Sync.markdown());
  const sez = md.split('### ' + c1.h)[1]?.split('###')[0] || '';
  ok('10 «Elenco idee» del cloud: sotto il titolo dell\'idea dettata c\'è anche la fine del testo', sez.includes('poi parlarne ai soci'));
  ok('11 nessun errore nella pagina', errors.length === 0);
  console.log(JSON.stringify(r, null, 1)); if (errors.length) console.log('Errori:', errors);
  const all = Object.values(r).every(Boolean); console.log(all ? 'TITOLI: OK' : 'TITOLI: ERRORI');
  await b.close(); process.exit(all ? 0 : 1);
})();
