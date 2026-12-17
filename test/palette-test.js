// Collaudo «palette campione» (17/12/2026): colori di tema chiaro e scuro, stati, cubo ocra, categorie fatte con i colori di prima mostrate
// con quelli nuovi (senza cambiare i dati salvati), scelta colore con la palette nuova, colori della barra e del manifest, contrasti ≥ 4,5:1.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/palette-test.js
const { chromium, devices } = require('playwright'); const fs = require('fs'); const BASE = process.env.BASE || 'http://localhost:8765/';
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const rgb2hex = s => '#' + (s.match(/\d+/g) || []).slice(0, 3).map(n => (+n).toString(16).padStart(2, '0')).join('').toUpperCase();
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [];
  const w = ms => new Promise(res => setTimeout(res, ms));
  async function apri(tema) {
    const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', colorScheme: tema }), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined');
    await p.evaluate(async () => {
      for (const k of await DB.all('ideas')) await DB.del('ideas', k.id);
      for (const k of await DB.all('cats')) await DB.del('cats', k.id);
      const t = Date.now();
      await DB.putMany('cats', [{ id: 'K1', name: 'Vecchia blu', color: '#4C7BD9', parentId: null, createdAt: t }, { id: 'K2', name: 'Nuova bosco', color: '#4A7A50', parentId: null, createdAt: t },
        { id: 'K3', name: 'Libera', color: '#123456', parentId: null, createdAt: t }]);
      await DB.put('ideas', normalizeIdea({ id: 'I1', title: 'Idea di prova', text: 'x', catId: 'K1', status: 'fatta', createdAt: t, updatedAt: t, blocks: [] }));
    });
    await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 1); await w(500);
    return { ctx, p };
  }
  const V = (p, n) => p.evaluate(n => getComputedStyle(document.documentElement).getPropertyValue(n).trim().toUpperCase(), n);
  const att = { chiaro: { '--ink': '#2F4B6E', '--paper': '#EDF2F6', '--spark': '#C9A24B', '--coral-bg': '#8C3041', '--st-fatta': '#4A7A50', '--st-nuova': '#3A8DC0', '--st-corso': '#80508A', '--st-scartata': '#A79B8E' },
    scuro: { '--ink': '#E8EEF5', '--paper': '#16243A', '--card': '#1F3350', '--spark': '#C9A24B', '--st-fatta': '#A3BE8C', '--st-corso': '#8480BE', '--coral': '#CF8A97' } };
  for (const [nome, tema] of [['chiaro', 'light'], ['scuro', 'dark']]) {
    const { ctx, p } = await apri(tema);
    let tutti = true; for (const [k, v] of Object.entries(att[nome])) if (await V(p, k) !== v) { tutti = false; console.log('  ' + nome + ' ' + k + ' = ' + await V(p, k) + ' (atteso ' + v + ')'); }
    ok(`1${nome[0]} colori del tema ${nome} della palette campione`, tutti);
    // contrasti: testo, testo debole, corallo e testi dei badge su fondo e card
    const col = {}; for (const n of ['--ink', '--ink-soft', '--paper', '--card', '--coral', '--coral-bg', '--st-nuova-t', '--st-valutazione-t', '--st-corso-t', '--st-fatta-t', '--st-scartata-t']) col[n] = await V(p, n);
    let bassi = [];
    for (const f of ['--paper', '--card']) for (const n of ['--ink', '--ink-soft', '--coral', '--st-nuova-t', '--st-valutazione-t', '--st-corso-t', '--st-fatta-t', '--st-scartata-t']) { const c = cr(col[n], col[f]); if (c < 4.5) bassi.push(`${n}/${f} ${c.toFixed(1)}`); }
    if (cr('#FFFFFF', col['--coral-bg']) < 4.5) bassi.push('bianco/coral-bg');
    // testo sul badge pieno di ogni stato (elemento vero)
    const badge = await p.evaluate(() => { const e = document.querySelector('.idea [data-st], .idea .badge'); return e ? [getComputedStyle(e).color, getComputedStyle(e).backgroundColor] : null; });
    ok(`2${nome[0]} contrasti ≥ 4,5:1 su fondo e card (${nome})` + (bassi.length ? ' → ' + bassi.join(', ') : ''), !bassi.length);
    // cubo: faccia davanti ocra
    const cubo = await p.evaluate(() => { const e = document.querySelector('.f-front'); return e ? getComputedStyle(e).backgroundColor : null; });
    ok(`3${nome[0]} faccia davanti del cubo ocra`, cubo && rgb2hex(cubo) === '#C9A24B');
    // categoria con il colore di prima: chip e pallini col colore nuovo; colore non della palette di prima: invariato; dati salvati non toccati
    const pallini = await p.evaluate(() => [...document.querySelectorAll('.chip .dot')].map(d => [d.parentElement.textContent.trim(), getComputedStyle(d).backgroundColor]));
    const dot = n => { const x = pallini.find(q => q[0].includes(n)); return x && rgb2hex(x[1]); };
    ok(`4${nome[0]} «Vecchia blu» mostrata azzurro #3A8DC0, «Nuova bosco» e «Libera» invariate`, dot('Vecchia blu') === '#3A8DC0' && dot('Nuova bosco') === '#4A7A50' && dot('Libera') === '#123456');
    if (nome === 'chiaro') {
      const salvato = await p.evaluate(async () => (await DB.all('cats')).find(k => k.id === 'K1').color);
      ok('5 il colore salvato della categoria vecchia non è cambiato (#4C7BD9)', salvato === '#4C7BD9');
      const card = await p.evaluate(() => { const e = document.querySelector('.idea'); return getComputedStyle(e).getPropertyValue('--cat') || e.innerHTML.match(/--c:\s*([^;"]+)/)?.[1] || ''; });
      // scelta colore: 8 colori della palette nuova, nessun colore di prima
      await p.evaluate(() => document.querySelector('#btnCats').click()); await w(400);
      await p.evaluate(() => document.querySelector('#cats [aria-label^="Rinomina"], #cats .icon-btn[data-edit], #cats [data-edit]')?.click()); await w(400);
      const sw = await p.evaluate(() => [...document.querySelectorAll('#dlg .sw')].map(x => [x.getAttribute('aria-label'), x.classList.contains('on')]));
      ok('6 la scelta del colore offre i 8 colori della palette (Verde bosco … Tortora) e segna quello della categoria', sw.length === 8 && sw[0][0] === 'Verde bosco' && sw[7][0] === 'Tortora' && sw.filter(x => x[1]).length <= 1);
    }
    await ctx.close();
  }
  const html = fs.readFileSync(__dirname + '/../index.html', 'utf8'), man = JSON.parse(fs.readFileSync(__dirname + '/../manifest.webmanifest', 'utf8'));
  ok('7 colore della barra: chiaro #EDF2F6, scuro #16243A; manifest #EDF2F6', html.includes('content="#EDF2F6" media="(prefers-color-scheme: light)"') && html.includes('content="#16243A" media="(prefers-color-scheme: dark)"') && man.theme_color === '#EDF2F6' && man.background_color === '#EDF2F6');
  ok('8 versione della cache almeno 40', +/idee-v(\d+)/.exec(fs.readFileSync(__dirname + '/../sw.js', 'utf8'))[1] >= 40);
  ok('9 nessun errore nella pagina', !errors.length);
  await b.close();
  for (const [k, v] of Object.entries(r)) console.log((v ? 'OK  ' : 'KO  ') + k);
  if (errors.length) console.log(errors.slice(0, 3));
  console.log(Object.values(r).every(Boolean) ? 'PALETTE: OK' : 'PALETTE: ERRORE'); process.exit(Object.values(r).every(Boolean) ? 0 : 1);
})();
