// Passo 10: animazioni interrotte. Uso: node interrompi.js <porta> <prefisso> [ridotto]
const { chromium } = require('playwright'); const { apri } = require('./kit.js');
const [porta, pref, rid] = process.argv.slice(2);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => { const b = await chromium.launch(); const r = {}; const errori = [];
 try {
  const { page, ctx } = await apri(b, { scuro: true, base: `http://localhost:${porta}/`, ctxOpts: { reducedMotion: rid ? 'reduce' : 'no-preference', recordVideo: { dir: __dirname + '/video/', size: { width: 384, height: 780 } } } });
  page.on('pageerror', e => errori.push(e.message));
  await sleep(2000);
  const stato = () => page.evaluate(() => ({ editor: !$('#composer').hidden, uscita: $('#composer').classList.contains('leaving'), testo: $('#cmpText').value }));
  // A) salva e subito «+» per un'altra idea (tocco 150 ms dopo Salva)
  await page.tap('#fab'); await sleep(900);
  await page.fill('#cmpText', 'Prima idea'); await page.tap('#cmpSave'); await sleep(150);
  await page.tap('#fab', { force: true }); await sleep(400);
  r.A_subito = await stato();
  await page.keyboard.type('Seconda idea').catch(() => {}); await sleep(1200);
  r.A_dopo = await stato();
  if (r.A_dopo.editor) { await page.evaluate(() => { $('#cmpText').value = ''; draft && (draft.text = ''); }); page.evaluate(() => closeComposer()).catch(() => {}); await sleep(700); await page.evaluate(() => { const d = $('#dlg'); if (d.open) d.querySelector('[value=ok]').click(); }); await sleep(600); }
  // A2) stesso tocco ma 600 ms dopo Salva (animazione finita)
  await page.tap('#fab'); await sleep(900); await page.fill('#cmpText', 'Terza idea'); await page.tap('#cmpSave'); await sleep(600);
  await page.tap('#fab'); await sleep(1300);
  r.A2 = await stato();
  page.evaluate(() => closeComposer()).catch(() => {}); await sleep(700); await page.evaluate(() => { const d = $('#dlg'); if (d.open) d.querySelector('[value=ok]').click(); }); await sleep(600);
  // B) cinque tocchi di fila sul «+»
  for (let k = 0; k < 5; k++) { await page.tap('#fab', { force: true }).catch(() => {}); await sleep(60); }
  await sleep(1200);
  r.B = await page.evaluate(() => ({ editor: !$('#composer').hidden, aperti: [...document.querySelectorAll('.sheet:not([hidden])')].map(s => s.id), dialoghi: [...document.querySelectorAll('dialog[open]')].map(d => d.id) }));
  page.evaluate(() => closeComposer()).catch(() => {}); await sleep(700); await page.evaluate(() => { const d = $('#dlg'); if (d.open) d.querySelector('[value=ok]').click(); }); await sleep(600);
  // C) apri il Dettaglio e chiudi subito, 5 volte
  for (let k = 0; k < 5; k++) { await page.evaluate(() => openDetail('i1')); await sleep(80); await page.evaluate(() => history.back()); await sleep(80); }
  await sleep(1000);
  r.C = await page.evaluate(() => ({ aperti: [...document.querySelectorAll('.sheet:not([hidden])')].map(s => s.id), inerti: [...document.body.children].filter(e => e.inert).length }));
  // D) «Da fare» apri/chiudi rapido
  for (let k = 0; k < 5; k++) { await page.tap('#btnTodo', { force: true }).catch(() => {}); await sleep(70); await page.evaluate(() => history.back()); await sleep(70); }
  await sleep(1000);
  r.D = await page.evaluate(() => ({ aperti: [...document.querySelectorAll('.sheet:not([hidden])')].map(s => s.id), inerti: [...document.body.children].filter(e => e.inert).length }));
  r.errori = errori;
  const v = page.video(); await ctx.close(); r.video = await v.path();
 } finally { await b.close(); }
 console.log(JSON.stringify(r, null, 1)); })();
