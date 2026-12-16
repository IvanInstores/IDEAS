// Collaudo dell'apertura con poco campo (service worker ATTIVO, come l'app installata).
// Usa un proprio server di prova (porta 8766) che serve questa cartella e può rispondere lento o non rispondere.
// I caratteri di Google sono finti (intercettati). Nessun accesso a Dropbox, Drive, Google o al server dei promemoria.
// Uso: dalla cartella del progetto  node test/apertura-test.js   (non serve il server su 8765)
const { chromium, devices } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), PORT = 8766, BASE = `http://localhost:${PORT}/`;
const srv = { ritardo: 0, giu: false, nuova: false, n: 0 };
const tipi = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = http.createServer((q, res) => {
  const rel = q.url.split('?')[0] === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0].slice(1)), f = path.join(ROOT, rel);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; return res.end('no'); }
  res.setHeader('Content-Type', tipi[path.extname(f)] || 'application/octet-stream'); res.setHeader('Cache-Control', 'no-cache');
  if (rel === 'index.html') {
    if (srv.giu) return res.destroy(); // rete assente
    const n = ++srv.n, body = fs.readFileSync(f, 'utf8').replace('<head>', `<head><meta name="prova-pagina" content="${n}">`);
    return srv.ritardo ? setTimeout(() => res.end(body), srv.ritardo) : res.end(body);
  }
  if (rel === 'sw.js' && srv.nuova) return res.end(fs.readFileSync(f, 'utf8').replace(/const V = '([^']+)'/, "const V = '$1-nuova'")); // versione nuova pubblicata
  fs.createReadStream(f).pipe(res);
});
(async () => {
  await new Promise(r => server.listen(PORT, r));
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = v; };
  const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'allow' });
  const errors = [], net = [];
  let fontLento = 0; await ctx.route(/fonts\.(googleapis|gstatic)\.com/, async route => { if (fontLento) await new Promise(res => setTimeout(res, fontLento)); route.fulfill({ status: 200, contentType: 'text/css', body: '/* caratteri finti */' }).catch(() => {}); });
  ctx.on('request', q => { if (/dropbox|www\.googleapis\.com|oauth2\.googleapis|workers\.dev/.test(q.url())) net.push(q.url()); });
  const nuova = async () => { const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message)); return p; };
  // apre l'app come dalla schermata Home: tempo fino alle idee visibili e numero della pagina mostrata
  const apri = async () => { const p = await nuova(), t0 = Date.now(); const nav = p.goto(BASE, { timeout: 60000 }).catch(() => {});
    await p.waitForSelector('.idea', { timeout: 60000 }); const s = (Date.now() - t0) / 1000; await nav;
    const pagina = +(await p.evaluate(() => document.querySelector('meta[name=prova-pagina]')?.content || 0)); await p.close(); return { s, pagina }; };
  const cache = async () => { const p = await nuova(); await p.goto(BASE); const c = await p.evaluate(async () => { const o = {}; for (const k of await caches.keys()) o[k] = (await (await caches.open(k)).keys()).filter(q => /fonts\./.test(q.url)).length; return o; }); await p.close(); return c; };

  // installazione: service worker attivo e due idee finte
  let p = await nuova(); await p.goto(BASE); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload();
  await p.waitForFunction(() => window.appReady && navigator.serviceWorker.controller);
  await p.evaluate(async () => { const t = Date.now(); for (const id of ['i1', 'i2']) await DB.put('ideas', normalizeIdea({ id, title: 'Idea ' + id, text: '', createdAt: t, updatedAt: t, status: 'nuova', blocks: [] })); localStorage.setItem('idee-seeded', '1'); });
  const V = await p.evaluate(async () => (await caches.keys()).find(k => /^idee-v\d+$/.test(k))); await p.close();

  let a = await apri();
  ok('1 rete normale: si apre subito con la pagina appena arrivata dalla rete', a.s < 1.5 && a.pagina === srv.n);

  srv.ritardo = 12000; const attesa = srv.n + 1; a = await apri();
  ok('2 campo debole (rete a 12 s): idee visibili in meno di 5 s, dalla copia sul telefono', a.s < 5 && a.pagina < attesa);
  await new Promise(res => setTimeout(res, 11000)); // la rete finisce in sottofondo
  a = await apri();
  ok('3 la pagina arrivata in sottofondo ha aggiornato la copia: all\'apertura dopo si vede quella', a.s < 5 && a.pagina >= attesa);
  srv.ritardo = 0;

  srv.giu = true; a = await apri(); srv.giu = false;
  ok('4 senza rete: si apre subito dalla copia sul telefono', a.s < 2);

  // versione vecchia simulata: caratteri nella cache di una versione precedente, cache dei caratteri assente
  p = await nuova(); await p.goto(BASE); await p.evaluate(async () => {
    const old = await caches.open('idee-v1'), font = document.querySelector('link[href*="fonts.googleapis"]').href;
    await old.put(font, new Response('/* vecchio */', { headers: { 'Content-Type': 'text/css' } }));
    await caches.delete('idee-caratteri'); for (const k of await caches.keys()) { const c = await caches.open(k); for (const q of await c.keys()) if (/fonts\./.test(q.url) && k !== 'idee-v1') await c.delete(q); }
  }); await p.close();
  srv.nuova = true; p = await nuova(); await p.goto(BASE); await p.evaluate(() => navigator.serviceWorker.getRegistration().then(reg => reg.update()));
  // la versione nuova subentra appena la vecchia finisce il lavoro in sottofondo (qui: la pagina lenta del passo 3)
  let subentrata = false; for (let k = 0; k < 60 && !subentrata; k++) { subentrata = !(await p.evaluate(() => caches.keys())).includes(V); if (!subentrata) await p.waitForTimeout(500); } await p.close();
  const c = await cache();
  ok('5 aggiornamento: la versione nuova sostituisce la vecchia, i caratteri passano nella cache che resta', subentrata && !(V in c) && !('idee-v1' in c) && (V + '-nuova') in c && c['idee-caratteri'] >= 1);

  fontLento = 12000; a = await apri();
  ok('6 dopo l\'aggiornamento, con caratteri lenti: si apre subito (caratteri già sul telefono)', a.s < 1.5);

  p = await nuova(); await p.goto(BASE); await p.evaluate(async () => { for (const k of await caches.keys()) { const c = await caches.open(k); for (const q of await c.keys()) if (/fonts\./.test(q.url)) await c.delete(q); } }); await p.close();
  a = await apri();
  ok('7 caratteri mai scaricati e rete lenta: dopo 2,5 s parte con i caratteri del telefono', a.s >= 2 && a.s < 5);
  fontLento = 0;

  ok('8 nessun errore nella pagina, nessuna richiesta a cloud o server', errors.length === 0 && net.length === 0);
  console.log(JSON.stringify(r, null, 1)); if (errors.length) console.log('Errori:', errors); if (net.length) console.log('Rete:', net);
  const all = Object.values(r).every(Boolean); console.log(all ? 'APERTURA: OK' : 'APERTURA: ERRORI');
  await b.close(); server.close(); process.exit(all ? 0 : 1);
})();
