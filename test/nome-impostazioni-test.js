// Collaudo «nome del pulsante Backup e dati» (v56): il pulsante con l'icona dei cursori si chiama come il titolo della schermata che apre
// («Backup e dati»), anche per i lettori di schermo; a schermo non cambia niente.
// Telefono simulato come Android (384×780). Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/nome-impostazioni-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
const ANDROID = { viewport: { width: 384, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices['Pixel 7'].userAgent };
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [];
  let dett = {};
  try {
    const ctx = await b.newContext({ ...ANDROID, serviceWorkers: 'block', colorScheme: 'dark', locale: 'it-IT' }), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined'); await p.waitForTimeout(800);
    const nome = (await p.getByRole('button', { name: 'Backup e dati', exact: true }).count());
    await p.evaluate(() => $('#btnSettings').click()); await p.waitForTimeout(900);
    dett = await p.evaluate(() => ({ pulsante: $('#btnSettings').getAttribute('aria-label'), titolo: $('#setTitle').textContent.trim(), aperta: !$('#settings').hidden }));
    ok('1 il pulsante si chiama «Backup e dati» per i lettori di schermo', nome === 1 && dett.pulsante === 'Backup e dati');
    ok('2 il nome è uguale al titolo della schermata che apre', dett.aperta && dett.pulsante === dett.titolo);
    ok('3 nessun errore', errors.length === 0);
    await ctx.close();
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'NOME-IMPOSTAZIONI: FALLITO ' + fail.map(x => x[0]).join(', ') : 'NOME-IMPOSTAZIONI: OK'); process.exit(fail.length ? 1 : 0);
})();
