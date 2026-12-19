// Passo 9: salti della pagina mentre carica. Rete «Slow 4G», processore 4 volte più lento, memoria del browser spenta, 384 px, idee finte.
// Uso: node salti.js <indirizzo> <prefisso> [schermata: home|dafare|dettaglio]
const { chromium } = require('playwright'); const { apri } = require('./kit.js');
const [base, pref, scr = 'home'] = process.argv.slice(2);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => { const b = await chromium.launch(); let out;
 try {
  const { page, ctx } = await apri(b, { scuro: true, base, ctxOpts: { recordVideo: { dir: __dirname + '/video/', size: { width: 384, height: 780 } } } });
  await ctx.addInitScript(() => { window.__salti = []; new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__salti.push({ t: Math.round(e.startTime), v: +e.value.toFixed(4),
    da: e.sources.map(s => { const n = s.node; const d = n && n.nodeType === 1 ? n : n?.parentElement; return d ? (d.id ? '#' + d.id : d.tagName.toLowerCase() + (d.className && typeof d.className === 'string' ? '.' + d.className.trim().split(/\s+/).join('.') : '')) + ' ' + JSON.stringify([Math.round(s.previousRect.y), Math.round(s.currentRect.y), Math.round(s.previousRect.height), Math.round(s.currentRect.height)]) : '?'; }) }); }).observe({ type: 'layout-shift', buffered: true }); });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable'); await cdp.send('Network.clearBrowserCache'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 563, downloadThroughput: 180000, uploadThroughput: 84000 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const t0 = Date.now();
  await page.goto(base + (scr === 'dafare' ? '' : ''), { waitUntil: 'commit' });
  if (scr === 'dafare') { await page.waitForFunction(() => typeof openTodo === 'function', null, { timeout: 60000 }); await page.evaluate(() => openTodo()); }
  await sleep(14000);
  out = await page.evaluate(() => ({ cls: +window.__salti.reduce((a, e) => a + e.v, 0).toFixed(4), salti: window.__salti }));
  out.secondi = ((Date.now() - t0) / 1000).toFixed(1);
  const v = page.video(); await ctx.close(); out.video = await v.path();
 } finally { await b.close(); }
 console.log(JSON.stringify(out, null, 1)); })();
