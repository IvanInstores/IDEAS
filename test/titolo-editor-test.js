// Collaudo «editor: titolo e testo che si vedono tutti»: il titolo va a capo invece di essere tagliato (anche una parola lunghissima,
// senza allargare la pagina), Invio nel titolo porta al testo, un a-capo incollato diventa spazio; il testo si allunga con il contenuto
// (nessuno scorrimento dentro il riquadro); idea nuova vuota con titolo alto come prima (50 px); si salva come sempre. iPhone 13 (390 px).
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/titolo-editor-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [], dett = {};
  const w = ms => new Promise(res => setTimeout(res, ms));
  try {
    const ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' }), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined');
    const LUNGO = 'Titolo lunghissimo per vedere cosa succede quando qualcuno detta una frase intera come titolo', PAROLA = 'Precisazione'.repeat(8);
    await p.evaluate(async ([LUNGO, PAROLA]) => {
      for (const x of await DB.all('ideas')) await DB.del('ideas', x.id);
      const t = Date.now(), mk = (id, extra) => DB.put('ideas', normalizeIdea({ id, text: 'x', catId: null, createdAt: t - 1e3, updatedAt: t, blocks: [], status: 'corso', ...extra }));
      await mk('L', { title: LUNGO, text: 'Riga di testo abbastanza lunga da occupare tutta la larghezza. '.repeat(30) }); await mk('P', { title: PAROLA }); await mk('C', { title: 'Corto' });
    }, [LUNGO, PAROLA]);
    await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 3); await w(600);
    const misura = () => p.evaluate(() => { const t = $('#cmpTitle'), x = $('#cmpText'); return { tS: t.scrollWidth, tC: t.clientWidth, tSH: t.scrollHeight, tH: t.clientHeight, xSH: x.scrollHeight, xH: x.clientHeight, pagina: document.documentElement.scrollWidth, tag: t.tagName }; });
    const apri = async id => { await p.evaluate(id => openComposer(S.ideas.find(i => i.id === id)), id); await w(700); };
    const chiudi = async () => { await p.evaluate(() => closeSheet('composer')); await w(400); };
    await apri('L'); let m = await misura(); dett.lungo = m;
    ok('1 titolo lungo: si legge tutto (va a capo, niente nascosto)', m.tS <= m.tC + 1 && m.tSH <= m.tH + 1 && m.tH > 80);
    ok('2 testo lungo: il riquadro si allunga (niente scorrimento dentro)', m.xSH <= m.xH + 1 && m.xH > 400);
    await chiudi(); await apri('P'); m = await misura(); dett.parola = m;
    ok('3 parola lunghissima: va a capo, la pagina non si allarga', m.tS <= m.tC + 1 && m.tSH <= m.tH + 1 && m.pagina <= 390);
    await chiudi(); await apri('C'); m = await misura(); dett.corto = m;
    ok('4 titolo corto: una riga sola', m.tH < 60);
    await chiudi(); await p.evaluate(() => document.querySelector('#fab').click()); await w(900); m = await misura(); dett.nuova = m;
    ok('5 idea nuova vuota: titolo alto come prima (50 px)', Math.abs(m.tH - 50) <= 1 && m.xH >= 140 && m.xH < 170);
    await p.click('#cmpTitle'); await p.keyboard.type('Titolo nuovo'); await p.keyboard.press('Enter');
    ok('6 Invio nel titolo porta al testo, senza a-capo nel titolo', await p.evaluate(() => document.activeElement.id === 'cmpText' && !$('#cmpTitle').value.includes('\n')));
    await p.keyboard.type('riga\n'.repeat(10) + 'fine'); m = await misura();
    ok('7 scrivendo, il testo cresce con le righe', m.xSH <= m.xH + 1 && m.xH > 250);
    await p.evaluate(() => { const t = $('#cmpTitle'); t.value = 'Prima riga\nseconda riga'; t.dispatchEvent(new Event('input', { bubbles: true })); });
    ok('8 a-capo incollato nel titolo diventa spazio', await p.evaluate(() => $('#cmpTitle').value === 'Prima riga seconda riga'));
    await p.click('#cmpSave'); await w(800);
    ok('9 salvata con titolo e testo interi', await p.evaluate(() => { const i = S.ideas.find(x => x.title === 'Prima riga seconda riga'); return i && i.text.split('\n').length === 11 && i.text.endsWith('fine'); }));
    ok('10 nessun errore', errors.length === 0);
    await ctx.close();
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'TITOLO-EDITOR: FALLITO ' + fail.map(x => x[0]).join(', ') : 'TITOLO-EDITOR: OK'); process.exit(fail.length ? 1 : 0);
})();
