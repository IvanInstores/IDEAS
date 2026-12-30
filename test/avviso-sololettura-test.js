// Collaudo «avviso della sola lettura» (v58): aprendo l'app con ?sololettura=1 in un browser nuovo (nessun cloud collegato)
// l'avviso non deve nominare Dropbox («niente viene scritto nel cloud»); con un cloud collegato nomina quello (es. Google Drive).
// Telefono simulato come Android (384×780). Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/avviso-sololettura-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
const ANDROID = { viewport: { width: 384, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices['Pixel 7'].userAgent };
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [], testi = {};
  const avviso = async (p, url) => {
    await p.goto(url);
    for (let i = 0; i < 40; i++) { // ciclo, non waitForFunction asincrona (lezione del 16/12)
      const t = await p.evaluate(() => { const e = document.querySelector('#toast'); return e && e.classList.contains('show') ? e.textContent : ''; });
      if (/sola lettura/i.test(t)) return t; await p.waitForTimeout(100);
    }
    return '';
  };
  try {
    const ctx = await b.newContext({ ...ANDROID, serviceWorkers: 'block', colorScheme: 'dark', locale: 'it-IT' }), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    testi.nuovo = await avviso(p, BASE + '?sololettura=1');
    ok('1 browser nuovo: l\'avviso non nomina Dropbox', testi.nuovo && !/Dropbox/.test(testi.nuovo));
    ok('2 browser nuovo: l\'avviso dice «nel cloud»', /niente viene scritto nel cloud/.test(testi.nuovo));
    // cloud collegato (Google Drive, senza cartella: nessun giro di sincronizzazione)
    await p.evaluate(async () => { Sync.cfg = { provider: 'gdrive', auth: { refresh: 'finto' }, appKey: PROVIDERS.gdrive.appKey(), folder: null }; await Sync.saveAuth(); });
    testi.drive = await avviso(p, BASE + '?sololettura=1');
    ok('3 con Google Drive collegato: l\'avviso dice «su Google Drive»', /niente viene scritto su Google Drive/.test(testi.drive));
    testi.spenta = await avviso(p, BASE + '?sololettura=0');
    ok('4 ?sololettura=0: «Modalità sola lettura disattivata»', /sola lettura disattivata/.test(testi.spenta));
    ok('5 nessun errore', errors.length === 0);
    await ctx.close();
  } finally { await b.close(); }
  console.log(JSON.stringify(testi)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'AVVISO-SOLOLETTURA: FALLITO ' + fail.map(x => x[0]).join(', ') : 'AVVISO-SOLOLETTURA: OK'); process.exit(fail.length ? 1 : 0);
})();
