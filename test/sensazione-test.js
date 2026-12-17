// Collaudo «sensazione d'app»: lo sfondo non scorre sotto pannelli e dialoghi, reazione alla pressione, scorciatoie «Foto» e «Detta»
// dell'icona con l'invito a un tocco, «tira per aggiornare» spento sulla pagina intera, gesto indietro che chiude «Collega» e la ricerca,
// niente menu della pressione lunga né zoom col doppio tocco sui controlli, colore della barra di stato che segue il tema,
// margini per l'iPhone in orizzontale, barra dell'editor sopra la tastiera, un dito solo sulla tela del disegno.
// Telefono simulato (Pixel 7), nessun cloud. Le parti solo di iPhone o della tastiera vera si controllano per quanto si può simulare.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/sensazione-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [];
  const w = ms => new Promise(res => setTimeout(res, ms));
  // apre l'app con 40 idee finte (abbastanza per far scorrere la lista)
  async function apri(extra = {}, query = '') {
    const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', ...extra }), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg);
    await p.evaluate(async () => {
      for (const k of await DB.all('ideas')) await DB.del('ideas', k.id);
      const t = Date.now() - 36e5;
      for (let k = 0; k < 40; k++) await DB.put('ideas', normalizeIdea({ id: 'I' + k, title: 'Idea di prova ' + k, text: 'Testo di prova', catId: null, createdAt: t - k * 864e5, updatedAt: t - k * 864e5, blocks: [] }));
    });
    if (query) await p.goto(BASE + query); else await p.reload();
    await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 40); await w(query ? 900 : 500);
    const cdp = await ctx.newCDPSession(p);
    // trascinamento vero con un dito (eventi touch del telefono)
    const trascina = async (x, y, dy) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let k = 1; k <= 10; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + k * dy / 10 }] }); await w(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await w(500);
    };
    return { ctx, p, cdp, trascina };
  }
  const y = p => p.evaluate(() => Math.round(scrollY));

  // ---- M1: lo sfondo resta fermo sotto pannelli e dialoghi ----
  {
    const { ctx, p, trascina } = await apri();
    await p.evaluate(() => scrollTo(0, 400)); await w(200);
    const y0 = await y(p);
    await p.tap('#btnSettings'); await w(500);
    await trascina(200, 60, -300); // dito sulla testata del pannello
    ok('M1a pannello aperto: trascinando la testata la lista sotto non scorre', await y(p) === y0);
    await trascina(200, 500, -300); // dito sul contenuto del pannello
    ok('M1b dentro il pannello il contenuto scorre ancora', await p.evaluate(() => $('#settings .sheet-body').scrollTop) > 100 && await y(p) === y0);
    await p.tap('#setClose'); await w(500);
    ok('M1c chiuso il pannello la lista è dove era', await y(p) === y0);
    await p.evaluate(() => $('#btnStato').click()); await w(400); // (senza p.tap, che riporterebbe la lista in cima per mostrare il pulsante)
    await trascina(200, 790, -300); // dito sul fondo scuro del dialogo
    ok('M1d dialogo aperto: trascinando il fondo la lista sotto non scorre', await y(p) === y0);
    await p.evaluate(() => $('#statusDlg').close()); await w(200);
    await trascina(200, 600, -300);
    ok('M1e chiuso tutto la lista scorre di nuovo', await y(p) > y0);
    await ctx.close();
  }

  // ---- M2: reazione alla pressione (scala), con «riduci movimento» solo opacità ----
  const premuto = async (p, sel) => {
    await p.locator(sel).first().scrollIntoViewIfNeeded(); const box = await p.locator(sel).first().boundingBox();
    await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down(); await w(250);
    const s = await p.evaluate(sel => { const el = document.querySelector(sel), t = el.matches('.fab') ? el.querySelector('.cube-scene') : el, c = getComputedStyle(t); return { scale: c.scale, op: +c.opacity }; }, sel);
    await p.mouse.move(box.x + box.width / 2, box.y + box.height + 150, { steps: 3 }); await p.mouse.up(); await w(250); // dito tolto fuori: niente tocco
    const dopo = await p.evaluate(sel => { const el = document.querySelector(sel), t = el.matches('.fab') ? el.querySelector('.cube-scene') : el; return getComputedStyle(t).scale; }, sel);
    return { ...s, dopo };
  };
  {
    const { ctx, p } = await apri();
    await p.evaluate(() => $('#fab').classList.remove('burst'));
    const chip = await premuto(p, '#btnStato'), cat = await premuto(p, '#chips .chip');
    ok('M2a chip premuta: si abbassa un poco, poi torna com\'era', chip.scale !== 'none' && +chip.scale < 1 && chip.dopo === 'none' && cat.scale !== 'none');
    await p.evaluate(() => { $('#fab').onclick = null; }); // il cubo qui non deve aprire l'editor
    const cubo = await premuto(p, '#fab');
    ok('M2b cubo premuto: si abbassa un poco', cubo.scale !== 'none' && +cubo.scale < 1 && cubo.dopo === 'none');
    await p.tap('#btnSettings'); await w(500);
    const btn = await premuto(p, '#btnExport');
    ok('M2c pulsante premuto: si abbassa un poco', btn.scale !== 'none' && +btn.scale < 1);
    await ctx.close();
    const rm = await apri({ reducedMotion: 'reduce' });
    const c2 = await premuto(rm.p, '#btnStato');
    ok('M2d con «riduci movimento»: nessun movimento, solo più chiaro', c2.scale === 'none' && c2.op < 1);
    await rm.ctx.close();
  }

  // ---- M4 e F28: scorciatoie «Foto» e «Detta» dell'icona ----
  {
    const { ctx, p } = await apri({}, '?a=foto');
    const s = await p.evaluate(() => ({ ed: !$('#composer').hidden, inv: $('#tPhoto').classList.contains('invite'), h: $('#cmpInvite') && !$('#cmpInvite').hidden ? $('#cmpInvite').textContent : '' }));
    ok('M4a scorciatoia «Foto»: si apre l\'editor con il pulsante Foto in risalto e l\'invito a toccarlo', s.ed && s.inv && /Foto/.test(s.h) && /scattare/.test(s.h));
    const fc = p.waitForEvent('filechooser', { timeout: 3000 }).then(() => true).catch(() => false);
    await p.tap('#tPhoto');
    const scelta = await fc;
    ok('M4b un tocco su Foto apre la fotocamera e l\'invito sparisce', scelta && await p.evaluate(() => !$('#tPhoto').classList.contains('invite') && $('#cmpInvite')?.hidden));
    await ctx.close();
  }
  {
    const man = await (await fetch(BASE + 'manifest.webmanifest')).json();
    const d = (man.shortcuts || []).find(x => x.name === 'Detta'), f = man.shortcuts.find(x => x.name === 'Foto');
    ok('F28a scorciatoia «Detta» nell\'icona, nello stesso formato delle altre', d && d.url === './?a=detta' && JSON.stringify(d.icons) === JSON.stringify(f.icons));
    // riconoscimento vocale finto: conta quando parte
    const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' });
    await ctx.addInitScript(() => { window.__avvii = 0; window.webkitSpeechRecognition = window.SpeechRecognition = class { start() { window.__avvii++; } stop() {} }; });
    const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
    await p.goto(BASE + '?a=detta'); await p.waitForFunction(() => typeof S !== 'undefined' && !$('#composer').hidden); await w(600);
    const s = await p.evaluate(() => ({ inv: $('#tDictate').classList.contains('invite'), h: $('#cmpInvite') && !$('#cmpInvite').hidden ? $('#cmpInvite').textContent : '', avvii: window.__avvii }));
    ok('F28b scorciatoia «Detta»: editor aperto con il pulsante Detta in risalto e l\'invito a toccarlo', s.inv && /Detta/.test(s.h) && s.avvii === 0);
    await p.tap('#tDictate'); await w(300);
    ok('F28c un tocco su Detta fa partire la dettatura e l\'invito sparisce', await p.evaluate(() => window.__avvii === 1 && dictating && !$('#tDictate').classList.contains('invite') && $('#cmpInvite')?.hidden));
    await ctx.close();
  }

  // ---- M5, M7, M8, M9, F7 (regole e meta), M6 (gesto indietro) ----
  {
    const { ctx, p } = await apri();
    ok('M5 «tira per aggiornare» spento sulla pagina intera (html), non solo su body', await p.evaluate(() => getComputedStyle(document.documentElement).overscrollBehaviorY) === 'contain');
    const css = await (await fetch(BASE + 'styles.css')).text();
    const callout = [...css.matchAll(/([^{}]+)\{[^}]*-webkit-touch-callout:\s*none[^}]*\}/g)].map(m => m[1]).join(' ');
    const s = await p.evaluate(() => ({ chip: getComputedStyle($('#btnStato')).userSelect, card: getComputedStyle($('.idea')).userSelect, txt: getComputedStyle($('#cmpText')).userSelect,
      ta: getComputedStyle($('#btnStato')).touchAction, tc: getComputedStyle($('.idea')).touchAction, html: getComputedStyle(document.documentElement).touchAction,
      vp: document.querySelector('meta[name=viewport]').content }));
    ok('M7a pressione lunga: niente menu su pulsanti e miniature (regola per iPhone presente)', /button/.test(callout) && /\.thumb/.test(callout));
    ok('M7b pulsanti e card non selezionano il testo; il testo dell\'editor sì', s.chip === 'none' && s.card === 'none' && s.txt !== 'none');
    ok('M8 niente zoom col doppio tocco sui controlli, lo zoom della pagina resta', s.ta === 'manipulation' && s.tc === 'manipulation' && s.html === 'auto' && !/user-scalable\s*=\s*(no|0)|maximum-scale/.test(s.vp));
    ok('F7a tastiera su Android: la pagina si accorcia (interactive-widget=resizes-content)', /interactive-widget\s*=\s*resizes-content/.test(s.vp));
    const metas = await p.evaluate(() => [...document.querySelectorAll('meta[name=theme-color]')].map(m => ({ c: m.content.toUpperCase(), m: m.media })));
    const bar = await p.evaluate(() => document.querySelector('meta[name=apple-mobile-web-app-status-bar-style]')?.content);
    const man = await (await fetch(BASE + 'manifest.webmanifest')).json();
    ok('M9a colore della barra di stato: chiaro col tema chiaro, scuro col tema scuro', metas.length === 2 && metas.some(x => x.c === '#EAEEF4' && /light/.test(x.m)) && metas.some(x => x.c === '#10182B' && /dark/.test(x.m)) && man.theme_color.toUpperCase() === '#EAEEF4');
    ok('M9b iPhone: scritte della barra di stato leggibili sul fondo chiaro (stile «default»)', bar === 'default');

    // M6: gesto indietro con la ricerca aperta
    const indietro = async () => { await p.evaluate(() => history.back()); await w(700); };
    const inApp = async () => p.url().startsWith(BASE) && await p.evaluate(() => typeof S !== 'undefined' && !!document.querySelector('#list')).catch(() => false);
    await p.tap('#btnSearch'); await p.fill('#q', 'prova'); await w(200);
    await indietro();
    ok('M6a gesto indietro con la ricerca aperta: si chiude la ricerca, l\'app resta aperta', await inApp() && await p.evaluate(() => $('#searchbar').hidden && !S.q));
    if (!await inApp()) { await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg); await w(400); }
    await p.tap('#btnSettings'); await w(400);
    await p.tap('[data-sync="connect"][data-p="gdrive"]'); await w(500);
    const wiz = await p.evaluate(() => !$('#wizard').hidden);
    await indietro();
    ok('M6b gesto indietro con «Collega» aperto: si chiude «Collega», l\'app resta aperta', wiz && await inApp() && await p.evaluate(() => $('#wizard').hidden));
    await ctx.close();
  }
  {
    const { ctx, p } = await apri({ colorScheme: 'dark' });
    const s = await p.evaluate(() => { const m = [...document.querySelectorAll('meta[name=theme-color]')].find(x => !x.media || matchMedia(x.media).matches); return { c: m?.content, bg: getComputedStyle(document.body).backgroundColor }; });
    ok('M9c tema scuro: vale il colore scuro, uguale allo sfondo dell\'app', s.c && s.c.toUpperCase() === '#10182B' && s.bg === 'rgb(16, 24, 43)');
    await ctx.close();
  }

  // ---- M10: iPhone in orizzontale (margini della tacca simulati), in verticale niente cambia ----
  {
    const misura = p => p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), f = r('#fab');
      return { brand: Math.round(r('.brand').left), card: Math.round(r('.idea').left), cardR: Math.round(innerWidth - r('.idea').right), fab: Math.round(f.left + f.width / 2), W: innerWidth }; });
    const v = await apri();
    const vert = await misura(v.p);
    ok('M10a in verticale (nessun margine del telefono) barra in alto, lista e cubo come prima', vert.brand === 16 && vert.card === 16 && vert.cardR === 16 && vert.fab === Math.round(vert.W / 2));
    await v.ctx.close();
    const o = await apri({ viewport: { width: 839, height: 412 }, screen: { width: 839, height: 412 } });
    await o.cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: 47, right: 47, top: 0, bottom: 21 } }); await w(300);
    const oriz = await misura(o.p);
    ok('M10b in orizzontale barra in alto e lista restano fuori dalla tacca', oriz.brand >= 63 && oriz.card >= 63 && oriz.cardR >= 63);
    await o.cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: 47, right: 0, top: 0, bottom: 21 } }); await w(300);
    const asim = await misura(o.p);
    ok('M10c cubo «Nuova idea» al centro della parte libera dello schermo', Math.abs(asim.fab - Math.round(47 + (asim.W - 47) / 2)) <= 1);
    await o.ctx.close();
  }

  // ---- F7: tastiera che copre la pagina senza accorciarla (come su iPhone): la barra dell'editor resta sopra ----
  {
    const { ctx, p } = await apri();
    await p.evaluate(() => openComposer()); await w(500);
    const tastiera = (h, scale = 1) => p.evaluate(([h, scale]) => {
      const vv = window.visualViewport;
      Object.defineProperty(vv, 'height', { configurable: true, get: () => h });
      Object.defineProperty(vv, 'offsetTop', { configurable: true, get: () => 0 });
      Object.defineProperty(vv, 'scale', { configurable: true, get: () => scale });
      vv.dispatchEvent(new Event('resize'));
    }, [h, scale]);
    const fondo = () => p.evaluate(() => Math.round($('#composer .toolbar').getBoundingClientRect().bottom));
    const H = await p.evaluate(() => innerHeight);
    await tastiera(H - 320); await w(200);
    ok('F7b tastiera aperta: la barra Detta/Audio/… sta sopra la tastiera', await fondo() <= H - 320 + 1);
    await tastiera(H); await w(200);
    ok('F7c tastiera chiusa: la barra torna in fondo', await fondo() === H);
    await tastiera(H / 2, 2); await w(200);
    ok('F7d zoom con due dita (non è la tastiera): la barra resta in fondo', await fondo() === H);
    await ctx.close();
  }

  // ---- A12: due dita sulla tela: disegna solo il primo ----
  {
    const { ctx, p, cdp } = await apri();
    await p.evaluate(() => { openComposer(); openDraw(); }); await w(400);
    const t = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    await t('touchStart', [{ x: 100, y: 300, id: 1 }]); await w(30);
    await t('touchStart', [{ x: 100, y: 300, id: 1 }, { x: 300, y: 500, id: 2 }]); await w(30);
    for (let k = 1; k <= 8; k++) { await t('touchMove', [{ x: 100 + k * 5, y: 300 + k * 10, id: 1 }, { x: 300 - k * 5, y: 500 + k * 5, id: 2 }]); await w(20); }
    await t('touchEnd', [{ x: 140, y: 380, id: 1 }]); await w(30); await t('touchEnd', []); await w(200);
    // inchiostro in un quadratino attorno al punto (x, y) in pixel della pagina
    const ink = (x, yy) => p.evaluate(([x, yy]) => { const cv = $('#canvas'), k = cv.width / innerWidth, d = D.ctx.getImageData(Math.round((x - 3) * k), Math.round((yy - 3) * k), Math.round(6 * k), Math.round(6 * k)).data;
      let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 600) n++; return n; }, [x, yy]);
    const primo = await ink(120, 340), secondo = await ink(300, 500), mezzo = await ink(210, 430);
    ok('A12 due dita sulla tela: disegna solo il primo dito, niente zig-zag verso il secondo', primo > 0 && secondo === 0 && mezzo === 0);
    await ctx.close();
  }

  ok('nessun errore nella pagina', errors.length === 0);
  console.log(JSON.stringify(r, null, 1)); if (errors.length) console.log('Errori:', errors);
  const all = Object.values(r).every(Boolean); console.log(all ? 'SENSAZIONE: OK' : 'SENSAZIONE: ERRORI');
  await b.close(); process.exit(all ? 0 : 1);
})();
