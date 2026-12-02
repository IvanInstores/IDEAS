// Collaudo del promemoria del backup (nessun accesso a Dropbox o al server).
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/promemoria-backup-test.js
const { chromium } = require('playwright'); const BASE = 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = v; };
  const ctx = await b.newContext({ serviceWorkers: 'block', acceptDownloads: true }), p = await ctx.newPage();
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && S.backup);
  const banner = () => p.evaluate(() => !$('#backupBanner').hidden);
  const idea = () => p.evaluate(async () => { const t = Date.now(); const i = normalizeIdea({ id: 'p1', title: 'Prova', text: 'x', catId: S.cats[0]?.id, createdAt: t, updatedAt: t, blocks: [], status: 'nuova' }); await DB.put('ideas', i); S.ideas.push(i); renderList(); });
  const set = (o) => p.evaluate(async o => { S.backup = o; await DB.setMeta('backup', o); renderList(); }, o);
  const D = 864e5, now = () => Date.now();

  ok('1 primo avvio: parte a contare, nessun avviso', !(await banner()) && await p.evaluate(() => !!S.backup.since && !S.backup.last));
  await set({ since: now() - 40 * D }); ok('2 senza idee: nessun avviso anche dopo 40 giorni', !(await banner()));
  await idea();
  ok('3 con idee e 40 giorni senza backup: avviso', await banner());
  await set({ since: now() - 40 * D, last: now() - 10 * D }); ok('4 backup di 10 giorni fa: nessun avviso', !(await banner()));
  await set({ since: now() - 90 * D, last: now() - 31 * D }); ok('5 backup di 31 giorni fa: avviso', await banner());
  await p.click('#backupBanner .bn-x'); await p.waitForTimeout(200);
  ok('6 ✕: avviso nascosto per una settimana', !(await banner()) && await p.evaluate(async () => (await DB.getMeta('backup')).snooze > Date.now() + 6 * 864e5));
  await set({ since: now() - 90 * D, last: now() - 31 * D, snooze: now() - 1000 }); ok('7 rinvio scaduto: avviso di nuovo', await banner());
  await p.click('#backupBanner .bn-act'); await p.waitForTimeout(300);
  ok('8 tocco sull\'avviso: apre le impostazioni', await p.evaluate(() => !$('#settings').hidden));
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#btnExport')]); await p.waitForTimeout(600);
  ok('9 dopo «Scarica backup»: file scaricato, avviso sparito, data aggiornata', !!dl.suggestedFilename() && !(await banner()) && await p.evaluate(() => Date.now() - S.backup.last < 5000 && /Ultimo backup: .*\(0 giorni fa\)/.test($('#backupInfo').textContent)));
  await p.reload(); await p.waitForFunction(() => S.backup && S.backup.last);
  ok('10 dopo riavvio: data del backup ricordata, nessun avviso', !(await banner()));
  ok('11 nessun errore nella pagina', errors.length === 0);
  const fail = Object.entries(r).filter(([, v]) => v !== true);
  console.log(JSON.stringify(r, null, 1)); if (errors.length) console.log(errors);
  console.log(fail.length ? 'PROMEMORIA BACKUP: FALLITO ' + fail.map(f => f[0]).join('; ') : 'PROMEMORIA BACKUP: OK'); await b.close();
})();
