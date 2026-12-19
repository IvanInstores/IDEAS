// Kit di prova per l'analisi del design: apre l'app (copia locale) su un telefono simulato con idee FINTE.
// Nessun cloud collegato, service worker bloccato, nessun dato vero.
// Uso: const { apri } = require('./kit.js');  (copiare la cartella fuori dall'archivio prima di usarla)
//      const { page } = await apri(browser, { dati: 'normali' | 'estremi' | 'vuoto', scuro: false });
const { devices } = require('playwright');
const BASE = process.env.KIT_BASE || 'http://localhost:8790/';

async function apri(browser, { dati = 'normali', scuro = false, device = 'S25', base, ctxOpts = {} } = {}) {
  const dev = device === 'S25' ? { viewport: { width: 384, height: 780 }, deviceScaleFactor: 2.4, isMobile: true, hasTouch: true, userAgent: devices['Pixel 7'].userAgent } : devices[device];
  const ctx = await browser.newContext({ ...dev, timezoneId: 'Europe/Rome', ...ctxOpts, serviceWorkers: 'block', colorScheme: scuro ? 'dark' : 'light', locale: 'it-IT' });
  const page = await ctx.newPage();
  await page.goto(base || BASE); await page.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined');
  await page.evaluate(async (dati) => {
    for (const k of await DB.all('cats')) await DB.del('cats', k.id);
    for (const k of await DB.all('ideas')) await DB.del('ideas', k.id);
    if (dati === 'vuoto') return;
    const H = 36e5, D = 24 * H, now = Date.now();
    const png = (color) => new Promise(r => { const c = document.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, 320, 240); g.fillStyle = '#fff'; g.fillRect(40, 60, 240, 20); c.toBlob(r, 'image/png'); });
    const blk = async (type, color) => { const blob = type === 'audio' ? new Blob([new Uint8Array(200)], { type: 'audio/webm' }) : await png(color || '#4C7BD9'); return { id: 'b' + Math.random().toString(36).slice(2), type, blob, mime: blob.type, addedAt: now }; };
    const cats = [
      { id: 'c1', name: 'Lavoro', color: '#4C7BD9', parentId: null },
      { id: 'c11', name: 'Negozi', color: '#4C7BD9', parentId: 'c1' },
      { id: 'c12', name: 'Fornitori', color: '#4C7BD9', parentId: 'c1' },
      { id: 'c2', name: 'Clienti', color: '#D9734C', parentId: null },
      { id: 'c3', name: 'Marketing', color: '#8C63D6', parentId: null },
      { id: 'c4', name: 'Organizzazione', color: '#E9A21B', parentId: null },
      { id: 'c5', name: 'Personale', color: '#5E9A84', parentId: null },
    ].map(c => ({ ...c, createdAt: now - 60 * D }));
    let ideas = [
      { id: 'i1', title: 'Vetrina invernale con luci calde', text: 'Provare luci a 2700K sulle composizioni del lato strada, chiedere preventivo.', catId: 'c11', status: 'valutazione', createdAt: now - 2 * H, remindAt: now - H, blocks: [await blk('image', '#C98B4C')] },
      { id: 'i2', title: '', text: 'Promemoria vocale: richiamare per i tempi di consegna dei pensili.', catId: 'c12', status: 'nuova', createdAt: now - 5 * H, blocks: [await blk('audio')] },
      { id: 'i3', title: 'Scheda prodotto più chiara', text: 'Una pagina sola con misure, finiture e tempi. Meno testo, più disegni.', catId: 'c3', status: 'corso', createdAt: now - 1 * D, remindAt: now + 2 * D, blocks: [await blk('drawing', '#ffffff')] },
      { id: 'i4', title: 'Giro settimanale: checklist unica', text: 'Stessa lista per tutti i negozi, da compilare dal telefono.', catId: 'c4', status: 'corso', createdAt: now - 3 * D, remindAt: now + 3 * H, remindRepeat: 'weekly', blocks: [] },
      { id: 'i5', title: 'Questionario dopo il montaggio', text: 'Tre domande, non di più. Inviarlo una settimana dopo.', catId: 'c2', status: 'nuova', createdAt: now - 4 * D, blocks: [] },
      { id: 'i6', title: 'Corso di disegno a mano libera', text: '', catId: 'c5', status: 'scartata', createdAt: now - 9 * D, blocks: [] },
      { id: 'i7', title: 'Foto dei montaggi finiti', text: 'Archivio comune con le foto migliori per i social.', catId: 'c3', status: 'fatta', createdAt: now - 12 * D, blocks: [await blk('image', '#5E9A84'), await blk('image', '#8C63D6')] },
      { id: 'i8', title: 'Ordine campioni ante opache', text: 'Verificare disponibilità colori nuovi.', catId: 'c12', status: 'valutazione', createdAt: now - 20 * D, blocks: [] },
    ];
    if (dati === 'estremi') {
      const lungo = 'Precisazione'.repeat(12);
      ideas.push(
        { id: 'x1', title: 'Titolo lunghissimo per vedere cosa succede quando qualcuno detta una frase intera come titolo senza mai fermarsi né mettere punti', text: 'Testo. '.repeat(400), catId: 'c11', status: 'corso', createdAt: now - 30 * D, remindAt: now - 3 * D, blocks: await Promise.all(Array.from({ length: 14 }, (_, k) => blk(k % 3 ? 'image' : 'audio', '#' + (k * 123456 % 0xffffff).toString(16).padStart(6, '0')))) },
        { id: 'x2', title: lungo, text: 'https://www.esempio-di-indirizzo-molto-lungo-senza-spazi.it/percorso/ancora/piu/lungo/che/non/va/a/capo?parametro=valore&altro=valore', catId: 'c2', status: 'nuova', createdAt: now - 31 * D, blocks: [] },
        { id: 'x3', title: 'A', text: '', catId: null, status: 'nuova', createdAt: now - 32 * D, blocks: [] },
        { id: 'x4', title: '🎨🚀✨ Emoji ovunque 🎯🔥💡', text: 'Ελληνικά · Русский · 中文 · العربية', catId: 'c5', status: 'valutazione', createdAt: now - 33 * D, blocks: [] },
      );
      for (let k = 0; k < 150; k++) ideas.push({ id: 'm' + k, title: 'Idea numero ' + (k + 1), text: 'Nota breve.', catId: ['c1', 'c2', 'c3', 'c4', 'c5'][k % 5], status: ['nuova', 'valutazione', 'corso', 'fatta', 'scartata'][k % 5], createdAt: now - (40 + k) * D, blocks: [] });
      cats.push({ id: 'c6', name: 'Categoria con un nome davvero molto lungo che non sta in una riga', color: '#A14CD9', parentId: null, createdAt: now - 60 * D });
      let parent = 'c6'; for (let k = 1; k <= 5; k++) { cats.push({ id: 'd' + k, name: 'Livello ' + k, color: '#A14CD9', parentId: parent, createdAt: now - 60 * D }); parent = 'd' + k; }
    }
    await DB.putMany('cats', cats);
    for (const i of ideas) await DB.put('ideas', normalizeIdea({ updatedAt: i.createdAt, ...i }));
    try { localStorage.setItem('idee-seeded', '1'); } catch {}
  }, dati);
  await page.reload(); await page.waitForFunction(() => typeof S !== 'undefined'); await page.waitForTimeout(600);
  return { ctx, page };
}

// Apre una schermata. nome: home | dafare | dettaglio | nuova | impostazioni | categorie | cerca | collega
async function schermata(page, nome, id = 'i1') {
  await page.evaluate(() => document.querySelectorAll('.sheet:not([hidden])').forEach(s => s.id && window.closeSheet && closeSheet(s.id)));
  await page.waitForTimeout(300);
  const tap = s => page.tap(s, { timeout: 3000 });
  if (nome === 'dafare') await tap('#btnTodo');
  if (nome === 'dettaglio') await tap(`.idea[data-id="${id}"]`);
  if (nome === 'nuova') await tap('#fab');
  if (nome === 'impostazioni') await tap('#btnSettings');
  if (nome === 'categorie') await tap('#btnCats');
  if (nome === 'cerca') await tap('#btnSearch');
  if (nome === 'collega') { await tap('#btnSettings'); await page.waitForTimeout(300); await page.evaluate(() => Sync.connect()); }
  await page.waitForTimeout(600);
}

module.exports = { apri, schermata, BASE };
