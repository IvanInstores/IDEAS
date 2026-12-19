/* Idee — raccolta idee multimediale, tutto salvato in locale (IndexedDB). */
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icons = () => window.lucide && lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
const COLORS = ['#4A7A50', '#3A8DC0', '#BF6448', '#C9A24B', '#80508A', '#1F7A85', '#CF8A97', '#A79B8E']; // palette campione (17/12/2026)
// colori delle categorie fatte con la palette di prima: si mostrano con il colore nuovo corrispondente (i dati salvati non cambiano)
const LEGACY_COLORS = { '#5E9A84': '#4A7A50', '#4C7BD9': '#3A8DC0', '#EE5D6C': '#BF6448', '#E9A21B': '#C9A24B', '#8C63D6': '#80508A', '#2FA7B8': '#1F7A85', '#D86AA8': '#CF8A97', '#6B7590': '#A79B8E' };
const nc = c => LEGACY_COLORS[String(c).toUpperCase()] || c;
// nomi dei colori per i lettori di schermo (scelta del colore delle categorie e del disegno)
const COLOR_NAMES = { '#4A7A50': 'Verde bosco', '#3A8DC0': 'Azzurro', '#BF6448': 'Terracotta', '#C9A24B': 'Ocra', '#80508A': 'Prugna',
  '#1F7A85': 'Petrolio', '#CF8A97': 'Rosa antico', '#A79B8E': 'Tortora',
  '#5E9A84': 'Verde', '#4C7BD9': 'Blu', '#EE5D6C': 'Corallo', '#E9A21B': 'Giallo ocra', '#8C63D6': 'Viola',
  '#2FA7B8': 'Turchese', '#D86AA8': 'Rosa', '#6B7590': 'Grigio', '#18233F': 'Blu notte', '#2F4B6E': 'Blu notte', '#FFFFFF': 'Gomma' };
const colorName = c => COLOR_NAMES[String(c).toUpperCase()] || 'Colore ' + c;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- DB ---------------- */
const DB = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('idee-db', 2);
      r.onupgradeneeded = () => {
        const d = r.result;
        for (const n of ['ideas', 'cats']) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: 'id' });
        if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta');
      };
      r.onsuccess = () => { this.db = r.result; res(); };
      r.onerror = () => rej(r.error);
    });
  },
  all(store) {
    return new Promise((res, rej) => {
      const r = this.db.transaction(store).objectStore(store).getAll();
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
  },
  write(store, fn) {
    return new Promise((res, rej) => {
      const t = this.db.transaction(store, 'readwrite');
      fn(t.objectStore(store));
      t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  },
  put(store, v) { return this.write(store, s => s.put(v)); },
  putMany(store, arr) { return this.write(store, s => arr.forEach(v => s.put(v))); },
  del(store, id) { return this.write(store, s => s.delete(id)); },
  getMeta(k) {
    return new Promise(res => {
      const r = this.db.transaction('meta').objectStore('meta').get(k);
      r.onsuccess = () => res(r.result); r.onerror = () => res(undefined);
    });
  },
  setMeta(k, v) { return this.write('meta', s => s.put(v, k)); },
};

/* ---------------- stati ---------------- */
const STATUSES = [
  { id: 'nuova', label: 'Nuova', icon: 'sparkles', color: '#4C7BD9' },
  { id: 'valutazione', label: 'In valutazione', icon: 'scale', color: '#E9A21B' },
  { id: 'corso', label: 'In corso', icon: 'hammer', color: '#8C63D6' },
  { id: 'fatta', label: 'Fatta', icon: 'circle-check', color: '#5E9A84' },
  { id: 'scartata', label: 'Scartata', icon: 'circle-x', color: '#8A93A8' },
];
const statusOf = id => STATUSES.find(x => x.id === id) || STATUSES[0];
const isDue = i => RC.isDue(i);
function normalizeIdea(i) {
  i.status ||= 'nuova';
  i.statusHistory ||= [{ status: i.status, at: i.createdAt }];
  i.updatedAt ||= i.createdAt;
  i.remindAt ??= null;
  i.remindRepeat ??= null;
  return i;
}
// called after every local change: bump sync clock + schedule cloud sync
function touched(i) { i.updatedAt = Date.now(); window.Sync?.schedule(); window.Push?.schedule(); }

/* ---------------- state ---------------- */
const S = { ideas: [], cats: [], filter: null, status: null, q: '', urls: [] };

const catById = id => S.cats.find(c => c.id === id);
// categoria dell'idea; se è stata eliminata (per esempio da un altro telefono) l'idea vale «Senza categoria»
const ideaCat = i => i.catId && catById(i.catId) ? i.catId : null;
const children = id => S.cats.filter(c => (c.parentId || null) === (id || null)).sort((a, b) => a.name.localeCompare(b.name, 'it'));
function descendants(id) {
  const out = new Set([id]);
  let grew = true;
  while (grew) { grew = false; for (const c of S.cats) if (c.parentId && out.has(c.parentId) && !out.has(c.id)) { out.add(c.id); grew = true; } }
  return out;
}
function catPath(id) {
  const parts = []; let c = catById(id), guard = 0;
  while (c && guard++ < 20) { parts.unshift(c.name); c = catById(c.parentId); }
  return parts.join(' › ');
}
const catColor = id => { const c = catById(id)?.color; return c ? nc(c) : null; };
function flatTree(parentId = null, depth = 0, out = []) {
  for (const c of children(parentId)) { out.push({ c, depth }); flatTree(c.id, depth + 1, out); }
  return out;
}

/* ---------------- date helpers ---------------- */
const fmtTime = ts => new Date(ts).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
const fmtFull = ts => new Date(ts).toLocaleString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
function dayLabel(ts) {
  const d = new Date(ts), t = new Date(); t.setHours(0, 0, 0, 0);
  const dd = new Date(d); dd.setHours(0, 0, 0, 0);
  const diff = Math.round((t - dd) / 864e5);
  const long = d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', ...(d.getFullYear() !== t.getFullYear() ? { year: 'numeric' } : {}) });
  if (diff === 0) return ['Oggi', long];
  if (diff === 1) return ['Ieri', long];
  return [long.charAt(0).toUpperCase() + long.slice(1), ''];
}
const dayKey = ts => new Date(ts).toDateString();
// l'anno si scrive solo se non è quello in corso
const yearIf = ts => new Date(ts).getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {};
// «1 idea», «2 idee»
const plur = (n, uno, tanti) => n + ' ' + (n === 1 ? uno : tanti);
// «3 giorni»; oltre i 60 giorni «3 mesi», «1 anno», «2 anni»
const durata = g => g <= 60 ? plur(g, 'giorno', 'giorni') : g < 365 ? plur(Math.floor(g / 30.42), 'mese', 'mesi') : plur(Math.floor(g / 365), 'anno', 'anni');
// confronto della ricerca senza accenti né maiuscole: «perche» trova «perché» (e viceversa), «l'idea» trova «l’idea»
const fold = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’]/g, "'").toLowerCase();

/* ---------------- ui helpers ---------------- */
let toastT;
function toast(msg, action = null, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; rmUndo = false; t.dataset.tipo = '';
  if (action) { // avviso con un tasto (es. «Annulla» dopo Elimina)
    const b = document.createElement('button'); b.type = 'button'; b.className = 'toast-act'; b.textContent = action.label;
    b.onclick = () => { clearTimeout(toastT); t.classList.remove('show', 'act'); action.run(); };
    t.append(' ', b);
  }
  t.classList.toggle('act', !!action); t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show', 'act'), ms);
}
// riaperto mentre si stava chiudendo (dopo «Salva»): la chiusura in corso si annulla, vince l'ultimo tocco
function openSheet(id) { const el = $('#' + id); if (el._fine) { el.removeEventListener('animationend', el._fine); el._fine = null; } el.hidden = false; el.classList.remove('leaving'); }
// pannello aperto (schermata, disegno, registrazione): tutto ciò che sta dietro diventa irraggiungibile (inert) per tastiera e
// lettori di schermo; alla chiusura torna raggiungibile e il focus torna dove era. I dialoghi lo fanno già da soli (showModal).
const OVERLAYS = '.sheet, .draw, .recorder', openers = new Map();
function syncInert() {
  const chiuso = el => el.hidden || el.classList.contains('leaving');   // un pannello che sta uscendo conta già come chiuso: la pagina sotto risponde subito
  const open = [...document.querySelectorAll(OVERLAYS)].filter(el => !chiuso(el));
  const z = el => parseInt(getComputedStyle(el).zIndex) || 0;
  const top = open.reduce((a, el) => !a || z(el) >= z(a) ? el : a, null); // a parità di livello vince l'ultimo nella pagina
  const act = document.activeElement;   // letto prima di bloccare la pagina sotto (dopo, il pulsante che ha aperto il pannello perde il focus)
  for (const el of document.body.children) {
    if (el.tagName === 'SCRIPT' || el.tagName === 'DIALOG' || el.id === 'toast') continue;
    el.inert = !!top && el !== top;
  }
  // prima si restituisce il focus dei pannelli chiusi, poi (se serve) lo prende il pannello in cima
  for (const [el, prev] of openers) if (chiuso(el)) {
    openers.delete(el);
    const a = document.activeElement; // focus perso (sul pannello appena chiuso o sulla pagina): torna dove era
    if ((!a || a === document.body || el.contains(a)) && prev?.isConnected && !prev.closest('[inert]')) prev.focus({ preventScroll: true });
  }
  if (top && !top.contains(document.activeElement)) {
    if (!openers.has(top)) openers.set(top, act);
    if (!document.querySelector('dialog[open]')) top.focus({ preventScroll: true });
  }
}
// chi usa la tastiera (tasto Tab) vede l'anello anche sui campi di testo; al primo tocco col dito torna l'aspetto di sempre
document.addEventListener('keydown', e => { if (e.key === 'Tab') document.documentElement.classList.add('kbd'); }, true);
document.addEventListener('pointerdown', () => document.documentElement.classList.remove('kbd'), true);
function watchOverlays() {
  const mo = new MutationObserver(syncInert);
  document.querySelectorAll(OVERLAYS).forEach(el => mo.observe(el, { attributes: true, attributeFilter: ['hidden', 'class'] }));
  syncInert();
}
let rmUndo = false;
function closeSheet(id, fancy = false) {
  const el = $('#' + id);
  if (id === 'composer' && rmUndo) { rmUndo = false; clearTimeout(toastT); $('#toast').classList.remove('show', 'act'); }
  if (fancy && !reduceMotion) {
    el.classList.add('leaving');
    el._fine = () => { el._fine = null; el.hidden = true; el.classList.remove('leaving'); };
    el.addEventListener('animationend', el._fine, { once: true });
  } else el.hidden = true;
}
function track(url) { S.urls.push(url); return url; }
function freeUrls() { S.urls.forEach(u => URL.revokeObjectURL(u)); S.urls = []; }

function ask({ title, value = '', color = null, msg = '', okText = 'OK', cancelText = 'Annulla', input = true }) {
  const d = $('#dlg');
  $('#dlgTitle').textContent = title;
  $('#dlgMsg').textContent = msg;
  $('#dlgOk').textContent = okText; $('#dlg button[value=cancel]').textContent = cancelText;
  const inp = $('#dlgInput'); inp.hidden = !input; inp.value = value;
  const cw = $('#dlgColors'); cw.innerHTML = ''; cw.hidden = !color;
  let chosen = color;
  if (color) COLORS.forEach(c => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sw' + (c === chosen ? ' on' : '');
    b.style.setProperty('--c', c); b.setAttribute('aria-label', colorName(c)); b.setAttribute('aria-pressed', c === chosen);
    b.onclick = () => { chosen = c; cw.querySelectorAll('.sw').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); };
    cw.appendChild(b);
  });
  inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); d.close('ok'); } };
  d.returnValue = ''; // a close without an answer (back gesture) must never reuse the previous «OK»
  d.showModal();
  if (input) setTimeout(() => inp.focus(), 50);
  return new Promise(res => {
    d.onclose = () => {
      if (d.returnValue !== 'ok') return res(null);
      if (input && !inp.value.trim()) return res(null);
      res({ value: inp.value.trim(), color: chosen });
    };
  });
}

/* ---------------- HOME ---------------- */
function renderChips() {
  if (S.filter && !catById(S.filter)) S.filter = null; // categoria scelta eliminata da un altro telefono (arriva con la sincronizzazione)
  const top = children(null);
  const active = S.filter ? (catById(S.filter)?.parentId ? rootOf(S.filter) : S.filter) : null;
  const chips = $('#chips');
  chips.innerHTML = `<button class="chip ${!S.filter ? 'on' : ''}" data-f="" aria-pressed="${!S.filter}">Tutte</button>` +
    top.map(c => `<button class="chip ${active === c.id ? 'on' : ''}" data-f="${c.id}" aria-pressed="${active === c.id}"><span class="dot" style="--c:${nc(c.color)}"></span>${esc(c.name)}</button>`).join('') +
    `<button class="chip" data-new="1" aria-label="Nuova categoria">+ Categoria</button>`;
  const sub = $('#subchips');
  if (active) {
    // show the whole subtree of the active root (flattened, with path)
    const items = flatTree(active);
    sub.hidden = !items.length;
    sub.innerHTML = `<button class="chip ${S.filter === active ? 'on' : ''}" data-f="${active}" aria-pressed="${S.filter === active}">Tutta «${esc(catById(active).name)}»</button>` +
      items.map(({ c, depth }) => `<button class="chip ${S.filter === c.id ? 'on' : ''}" data-f="${c.id}" aria-pressed="${S.filter === c.id}">${depth ? '· '.repeat(depth) : ''}${esc(c.name)}</button>`).join('');
  } else sub.hidden = true;
  // pulsante «Stato» nella stessa fila delle categorie: mostra lo stato scelto e si accende con il suo colore
  const cur = S.status ? statusOf(S.status) : null, bs = $('#btnStato');
  bs.classList.toggle('on', !!cur);
  if (cur) bs.dataset.st = cur.id; else delete bs.dataset.st; // colori dello stato (chiaro e scuro) da styles.css
  bs.innerHTML = `<i data-lucide="${cur ? cur.icon : 'flag'}"></i>${cur ? 'Stato: ' + cur.label : 'Stato'}<i data-lucide="chevron-down" class="chev"></i>`;
  const base = baseIdeas(); // i numeri degli stati contano le idee della categoria e della ricerca scelte, come la lista
  $('#statuschips').innerHTML = `<button type="button" class="chip ${!S.status ? 'on' : ''}" data-s="" aria-pressed="${!S.status}"><i data-lucide="list"></i>Tutti gli stati <b>${base.length}</b></button>` +
    STATUSES.map(st => {
      const n = base.filter(i => i.status === st.id).length;
      return `<button type="button" class="chip st ${S.status === st.id ? 'on' : ''}" data-s="${st.id}" data-st="${st.id}" aria-pressed="${S.status === st.id}"><i data-lucide="${st.icon}"></i>${st.label} <b>${n}</b></button>`;
    }).join('');
  const due = S.ideas.filter(isDue).length;
  const tb = $('#todoBadge'); if (tb) tb.textContent = due || '';
  $('#btnTodo').setAttribute('aria-label', due ? `Da fare, ${due} da riprendere` : 'Da fare'); // il numero del pallino rosso si sente anche col lettore di schermo
  // banner e pallino rosso dicono lo stesso numero e portano nello stesso posto: «Da fare» → «Da riprendere ora»
  const bn = $('#dueBanner');
  bn.hidden = !due;
  bn.innerHTML = `<i data-lucide="bell-ring"></i><span><b>${due} ${due === 1 ? 'idea da riprendere' : 'idee da riprendere'}</b></span><span class="bn-act">Vedi</span>`;
  try { navigator.setAppBadge?.(due || undefined).catch(() => {}); if (!due) navigator.clearAppBadge?.().catch(() => {}); } catch {}
  renderBackupBanner();
}
function rootOf(id) { let c = catById(id), g = 0; while (c?.parentId && g++ < 20) c = catById(c.parentId); return c?.id; }

// idee della categoria e della ricerca scelte (lo stato a parte: serve anche per i numeri degli stati)
function baseIdeas() {
  let list = S.ideas;
  if (S.filter) { const set = descendants(S.filter); list = list.filter(i => set.has(i.catId)); }
  if (S.q) {
    const q = fold(S.q);
    list = list.filter(i => fold(i.title + ' ' + i.text + ' ' + catPath(i.catId)).includes(q));
  }
  return list;
}
function filteredIdeas() {
  let list = baseIdeas();
  if (S.status) list = list.filter(i => i.status === S.status);
  return [...list].sort((a, b) => b.createdAt - a.createdAt);
}

function renderList(enterId) {
  freeUrls();
  renderChips();
  { // il numero accanto a «Idee» conta tutte le idee (non quelle del filtro): ora lo dice anche a voce e al passaggio del mouse
    const c = $('#count'), tot = S.ideas.length;
    c.textContent = tot || '';
    if (tot) { const t = `${tot} ${tot === 1 ? 'idea' : 'idee'} in tutto`; c.setAttribute('role', 'img'); c.setAttribute('aria-label', t); c.title = t; }
    else { c.removeAttribute('role'); c.removeAttribute('aria-label'); c.removeAttribute('title'); }
  }
  const list = filteredIdeas();
  const main = $('#list');
  if (!list.length) {
    const none = !S.ideas.length;
    main.innerHTML = `<div class="empty"><div class="bulb"><i data-lucide="${none ? 'lightbulb' : 'search-x'}"></i></div>
      <h2>${none ? 'La prima idea ti aspetta' : 'Nessuna idea qui'}</h2>
      <p>${none ? 'Tocca il cubo giallo e scrivi, detta, disegna, fotografa o registra.' : tryOther()}</p></div>`;
    icons(); return;
  }
  let html = '', last = '';
  for (const i of list) {
    const k = dayKey(i.createdAt);
    if (k !== last) {
      const [a, b] = dayLabel(i.createdAt);
      const n = list.filter(x => dayKey(x.createdAt) === k).length;
      html += `<h2 class="day">${esc(a)} <small>${esc(b)}${b ? ' — ' : ''}${n} ${n === 1 ? 'idea' : 'idee'}</small></h2>`;
      last = k;
    }
    html += cardHtml(i, enterId);
  }
  main.innerHTML = html;
  icons();
  if (!$('#todo').hidden) renderTodo();
}
// lista vuota: consiglia solo i filtri davvero accesi
function tryOther() {
  const a = [S.filter && 'un’altra categoria', S.status && 'un altro stato', S.q && 'un’altra parola'].filter(Boolean);
  return a.length ? 'Prova ' + (a.length > 1 ? a.slice(0, -1).join(', ') + ' o ' + a[a.length - 1] : a[0]) + '.' : '';
}
function cardHtml(i, enterId, timeLabel, note, timeTag = '') {   // timeTag: parolina sopra la data (es. «creata» in Da fare)
  const cat = ideaCat(i), col = catColor(cat);
  const sp = splitText(i.text);
  const title = i.title || sp.head || mediaTitle(i);
  const body = i.title ? i.text : sp.rest;
  const imgs = i.blocks.filter(b => b.type === 'image' || b.type === 'drawing').slice(0, 3);
  const counts = countBlocks(i);
  // nome breve per i lettori di schermo (senza, la card veniva letta per intero, fino a ~3000 caratteri)
  const short = [...title].length > 80 ? [...title].slice(0, 80).join('').trimEnd() + '…' : title;
  const name = [short, cat ? catPath(cat) : 'Senza categoria', statusOf(i.status).label, isDue(i) ? 'da riprendere' : '', RC.active(i) ? 'promemoria ' + remindText(i) : '', (timeTag ? timeTag + ' ' : '') + (timeLabel || fmtTime(i.createdAt))].filter(Boolean).join(', ');
  return `<button class="idea ${i.id === enterId ? 'enter' : ''}" data-id="${i.id}" aria-label="${esc(name)}" ${col ? `style="--c:${col}"` : ''}>
      <span class="time">${timeTag ? `<small>${esc(timeTag)}</small>` : ''}${esc(timeLabel || fmtTime(i.createdAt))}</span>
      <span class="catline"><span class="cl">${cat ? `<span class="dot" style="--c:${col}"></span>${esc(catPath(cat))}` : 'Senza categoria'}</span>${statusBadge(i)}</span>
      <h4>${esc(title)}</h4>
      ${body ? `<p>${esc(body)}</p>` : ''}
      ${remindChip(i)}
      ${note ? `<span class="stale">${esc(note)}</span>` : ''}
      ${imgs.length || counts.length ? `<span class="media-strip">
        ${imgs.map(b => `<img class="thumb" alt="" src="${track(URL.createObjectURL(b.blob))}">`).join('')}
        ${counts.map(([ic, n]) => `<span class="mtag"><i data-lucide="${ic}"></i>${n}</span>`).join('')}
      </span>` : ''}
    </button>`;
}

/* ---------------- DA FARE ---------------- */
const TODO_STATUSES = ['valutazione', 'corso'];
let todoCat = null;
// In valutazione, In corso e tutti i promemoria da riprendere (anche di un'idea Fatta o Scartata a cui è stato messo
// un promemoria dopo): «Da riprendere ora» ha lo stesso numero del pallino rosso e del banner
function todoIdeas() {
  return S.ideas.filter(i => TODO_STATUSES.includes(i.status) || isDue(i));
}
function sinceStatus(i) {
  const h = (i.statusHistory || []).filter(x => x.status === i.status).pop();
  const days = Math.floor((Date.now() - (h?.at || i.createdAt)) / 864e5);
  return days;
}
function renderTodo() {
  let list = todoIdeas();
  const all = list.length;
  const roots = children(null).map(c => ({ c, n: list.filter(i => ideaCat(i) && rootOf(i.catId) === c.id).length })).filter(x => x.n);
  const none = list.filter(i => !ideaCat(i)).length;
  if (todoCat && !(todoCat === '_none' ? none : roots.some(x => x.c.id === todoCat))) todoCat = null; // categoria rimasta vuota
  if (todoCat === '_none') list = list.filter(i => !ideaCat(i));
  else if (todoCat) list = list.filter(i => ideaCat(i) && rootOf(i.catId) === todoCat);
  $('#todoCount').textContent = all || '';
  $('#todoChips').hidden = !all; // niente «Tutte 0» quando non c'è niente da fare
  $('#todoChips').innerHTML = `<button class="chip ${!todoCat ? 'on' : ''}" data-t="" aria-pressed="${!todoCat}">Tutte <b>${all}</b></button>` +
    roots.map(({ c, n }) => `<button class="chip ${todoCat === c.id ? 'on' : ''}" data-t="${c.id}" aria-pressed="${todoCat === c.id}"><span class="dot" style="--c:${nc(c.color)}"></span>${esc(c.name)} <b>${n}</b></button>`).join('') +
    (none ? `<button class="chip ${todoCat === '_none' ? 'on' : ''}" data-t="_none" aria-pressed="${todoCat === '_none'}">Senza categoria <b>${none}</b></button>` : '');
  const due = list.filter(isDue).sort((a, b) => (a.remindAt || 0) - (b.remindAt || 0));
  const dueIds = new Set(due.map(i => i.id));
  const next = list.filter(i => !dueIds.has(i.id) && RC.active(i)).sort((a, b) => a.remindAt - b.remindAt);
  const nextIds = new Set(next.map(i => i.id));
  const rest = st => list.filter(i => i.status === st && !dueIds.has(i.id) && !nextIds.has(i.id)).sort((a, b) => sinceStatus(b) - sinceStatus(a));
  const short = ts => new Date(ts).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', ...yearIf(ts) });
  const note = i => { const d = sinceStatus(i); return d >= 1 ? `${statusOf(i.status).label} da ${durata(d)}` : ''; };
  const sections = [
    ['bell-ring', 'Da riprendere ora', due, 'due'],
    ['calendar-clock', 'Prossimi promemoria', next, ''],
    ['hammer', 'In corso', rest('corso'), ''],
    ['scale', 'In valutazione', rest('valutazione'), ''],
  ].filter(x => x[2].length);
  $('#todoBody').innerHTML = sections.length ? sections.map(([ic, t, items, cls]) =>
    `<div class="todo-sec ${cls}"><h3><i data-lucide="${ic}"></i>${t}<span class="sr">, </span><span class="n">${items.length}</span></h3>
     ${items.map(i => cardHtml(i, null, short(i.createdAt), cls === 'due' || nextIds.has(i.id) ? '' : note(i), 'creata')).join('')}</div>`).join('')
    : `<div class="empty"><div class="bulb"><i data-lucide="list-checks"></i></div><h2>Niente da fare</h2>
       <p>Qui compaiono le idee In valutazione e In corso e i promemoria da riprendere.</p></div>`;
  icons();
}
// dal pulsante in alto e dal banner «idee da riprendere»: sempre tutte le idee (filtro della categoria su «Tutte»)
function openTodo() { todoCat = null; renderTodo(); openSheet('todo'); $('#todoBody').scrollTop = 0; }

function remindText(i) {
  if (!RC.active(i)) return '';
  return i.remindRepeat ? RC.repeatLabel(i.remindRepeat) + ' · prossimo ' + fmtRemind(i.remindAt, true) : fmtRemind(i.remindAt);
}
function remindChip(i) {
  if (!RC.active(i) && !i.remindPending) return '';
  const due = isDue(i); // scaduto e non ancora ripreso: «Da riprendere» anche per il promemoria singolo
  return `<span class="remind ${due ? 'due' : ''}"><i data-lucide="${due ? 'bell-ring' : i.remindRepeat ? 'repeat' : 'bell'}"></i>${due ? 'Da riprendere · ' : ''}${esc(remindText(i))}${i.snoozeUntil ? ' · rimandato a ' + esc(fmtRemind(i.snoozeUntil, true)) : ''}</span>`;
}
function statusBadge(i) {
  const st = statusOf(i.status);
  return `<span class="sbadge" data-st="${st.id}"><i data-lucide="${st.icon}"></i>${st.label}</span>`;
}
// mid = a metà frase («prossimo domani 09:00»): oggi/domani/ieri in minuscolo
function fmtRemind(ts, mid = false) {
  const d = new Date(ts), t = new Date(), tm = new Date(), ie = new Date(); tm.setDate(t.getDate() + 1); ie.setDate(t.getDate() - 1);
  const hm = d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  const rel = { [t.toDateString()]: 'Oggi', [tm.toDateString()]: 'Domani', [ie.toDateString()]: 'Ieri' }[d.toDateString()];
  if (rel) return (mid ? rel.toLowerCase() : rel) + ' ' + hm;
  return d.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', ...yearIf(ts) }) + ' ' + hm;
}
const firstLine = t => (t || '').trim().split('\n')[0].slice(0, 90);
// Idee senza titolo: titolo = prima riga; se supera 90 caratteri, la prima frase (se finisce entro 90)
// oppure le parole intere che ci stanno, con «…». rest = tutto il resto del testo: niente si perde.
const graphemes = s => window.Intl?.Segmenter ? Array.from(new Intl.Segmenter('it', { granularity: 'grapheme' }).segment(s), x => x.segment) : Array.from(s);
function splitText(t) {
  t = (t || '').trim();
  const nl = t.indexOf('\n'), first = (nl < 0 ? t : t.slice(0, nl)).trim(), after = nl < 0 ? '' : t.slice(nl + 1).trim();
  const g = graphemes(first);
  if (g.length <= 90) return { head: first, rest: after };
  const win = g.slice(0, 90).join('');
  let cut = -1, cutWord = true;
  for (const m of win.matchAll(/[.!?…](?=\s)/g)) if (m.index >= 19) { cut = m.index + 1; cutWord = false; break; }
  if (cut < 0) { const sp = win.search(/\s\S*$/); cut = sp >= 30 ? sp : win.length; }
  const head = win.slice(0, cut).trim(), tail = first.slice(cut).trim();
  return { head: cutWord ? head + '…' : head, rest: [cutWord ? '…' + tail : tail, after].filter(Boolean).join('\n') };
}
function mediaTitle(i) {
  const t = i.blocks[0]?.type;
  return ({ image: 'Foto', video: 'Video', audio: 'Nota vocale', drawing: 'Disegno' })[t] || 'Idea';
}
function countBlocks(i) {
  const out = [];
  const vis = i.blocks.filter(b => b.type === 'image' || b.type === 'drawing').length;
  if (vis > 3) out.push(['images', '+' + (vis - 3)]);
  for (const [t, ic] of [['video', 'video'], ['audio', 'audio-lines']]) {
    const n = i.blocks.filter(b => b.type === t).length;
    if (n) out.push([ic, n]);
  }
  return out;
}

/* ---------------- COMPOSER ---------------- */
let draft = null, editingId = null, cmpStart = '';

function catOptions(sel) {
  return `<option value="">Senza categoria</option>` + flatTree().map(({ c, depth }) =>
    `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${' '.repeat(depth)}${depth ? '↳ ' : ''}${esc(c.name)}</option>`).join('');
}
// titolo e testo dell'editor crescono con il contenuto: la pagina scorre una volta sola
function fitCmp() { for (const el of [$('#cmpTitle'), $('#cmpText')]) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; } }
// pillole Categoria e Stato larghe quanto la voce scelta (il menu del telefono resta uguale)
function fitSel() { const c = fitSel.c || (fitSel.c = document.createElement('canvas').getContext('2d'));
  for (const s of [$('#cmpCat'), $('#cmpStatus')]) { const o = s.options[s.selectedIndex]; s.style.width = ''; s.style.maxWidth = 'none'; if (!o || !s.offsetWidth) { s.style.maxWidth = ''; continue; }
    const cs = getComputedStyle(s); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const tw = t => c.measureText(t).width;
    const extra = s.getBoundingClientRect().width - Math.max(...[...s.options].map(x => tw(x.text)));
    s.style.maxWidth = ''; s.style.width = Math.ceil(tw(o.text) + Math.max(extra, 24)) + 'px'; } }
function openComposer(idea = null, preset = null) {
  stopDictation(); uninvite();
  { const t = $('#toast'); if (t.dataset.tipo === 'promemoria') { clearTimeout(toastT); t.classList.remove('show', 'act'); } } // l'avviso dei promemoria non resta sopra l'editor
  editingId = idea?.id || null;
  draft = idea ? { ...idea, blocks: idea.blocks.map(b => ({ ...b })) }
    : normalizeIdea({ id: uid(), createdAt: Date.now(), title: '', text: '', catId: S.filter || null, blocks: [] });
  $('#cmpTitle').value = draft.title;
  $('#cmpStatus').innerHTML = STATUSES.map(st => `<option value="${st.id}" ${st.id === draft.status ? 'selected' : ''}>${st.label}</option>`).join('');
  renderCmpRemind();
  $('#cmpText').value = draft.text;
  $('#cmpCat').innerHTML = catOptions(draft.catId);
  updateStamp();
  renderBlocks();
  cmpStart = cmpState();
  openSheet('composer'); fitCmp(); fitSel();
  if (preset) preset();
  else if (!idea) setTimeout(() => $('#cmpText').focus(), 350);
}
// scorciatoie «Foto» e «Detta» dell'icona: fotocamera e dettatura partono solo dopo un tocco (il telefono lo chiede),
// quindi l'editor si apre con il pulsante giusto in risalto e l'invito a toccarlo; sparisce al primo tocco sulla barra o appena si scrive
function invite(id, text) { $('#' + id).classList.add('invite'); const h = $('#cmpInvite'); h.textContent = text; h.hidden = false; }
function uninvite() { $('#cmpInvite').hidden = true; document.querySelectorAll('.tool.invite').forEach(t => t.classList.remove('invite')); }
function updateStamp() {
  const d = new Date(draft.createdAt);
  $('#cmpStamp').innerHTML = `<b>${fmtTime(draft.createdAt)}</b>${d.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}${editingId ? ' · modifica' : ''}`;
}
function blockKind(t) {
  return ({ image: ['image', 'Foto'], video: ['video', 'Video'], audio: ['audio-lines', 'Audio'], drawing: ['pen-tool', 'Disegno'] })[t];
}
function renderBlocks() {
  const wrap = $('#cmpBlocks');
  wrap.querySelectorAll('[data-url]').forEach(el => URL.revokeObjectURL(el.dataset.url));
  wrap.innerHTML = draft.blocks.map((b, idx) => {
    const url = URL.createObjectURL(b.blob);
    const [ic, label] = blockKind(b.type);
    const media = b.type === 'video' ? `<video src="${url}" data-url="${url}" playsinline muted preload="metadata"></video>`
      : b.type === 'audio' ? `<audio src="${url}" data-url="${url}" controls preload="metadata"></audio>`
      : `<img src="${url}" data-url="${url}" alt="${label}">`;
    return `<div class="block ${b.type}">${media}
      <span class="kind"><i data-lucide="${ic}"></i>${label}</span>
      <button class="rm" data-rm="${idx}" aria-label="Rimuovi ${label}"><i data-lucide="x"></i></button></div>`;
  }).join('');
  icons(); keepDraft();
}
function addBlock(type, blob) {
  draft.blocks.push({ id: uid(), type, blob, mime: blob.type, addedAt: Date.now() });
  renderBlocks();
  $('#cmpBlocks').lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
async function saveDraft() {
  stopDictation();
  draft.title = $('#cmpTitle').value.trim();
  draft.text = $('#cmpText').value.trim();
  draft.catId = $('#cmpCat').value || null;
  if (!draft.title && !draft.text && !draft.blocks.length) { toast('Aggiungi almeno un testo o un contenuto'); return; }
  const closed = setStatus(draft, $('#cmpStatus').value) && closeReminder(draft);
  if (editingId) {
    draft.editedAt = Date.now();
    const old = S.ideas.find(x => x.id === editingId);
    const keep = new Set(draft.blocks.map(b => b.id));
    const gone = (old?.blocks || []).filter(b => !keep.has(b.id) && b.remotePath).map(b => b.remotePath);
    if (gone.length) window.Sync?.forget(gone);
  }
  touched(draft);
  try {
    await DB.put('ideas', draft);
  } catch (e) {
    toast('Salvataggio non riuscito: memoria piena?'); console.error(e); return;
  }
  const i = S.ideas.findIndex(x => x.id === draft.id);
  if (i >= 0) S.ideas[i] = draft; else S.ideas.push(draft);
  const id = draft.id, wasEdit = !!editingId;
  draft = null; clearDraft();
  $('#cmpBlocks').innerHTML = '';
  closeSheet('composer', true);
  if (wasEdit) { closeSheet('detail'); }
  renderList(id);
  toast((wasEdit ? 'Idea aggiornata' : 'Idea salvata') + (closed ? ' · promemoria tolto' : ''));
}
// what the editor shows now: compared with the state at opening to spot unsaved changes to a saved idea
function cmpState() {
  return JSON.stringify([$('#cmpTitle').value.trim(), $('#cmpText').value.trim(), $('#cmpCat').value, $('#cmpStatus').value,
    draft.remindAt || null, draft.remindRepeat || null, !!draft.remindDone, draft.blocks.map(b => b.id)]);
}
const cmpDirty = () => !!draft && (editingId ? cmpState() !== cmpStart
  : !!($('#cmpTitle').value.trim() || $('#cmpText').value.trim() || draft.blocks.length));
async function closeComposer() {
  stopDictation();
  if (cmpDirty()) {
    const r = await ask(editingId
      ? { title: 'Scartare le modifiche?', msg: 'Le modifiche a questa idea non sono salvate e andranno perse.', okText: 'Scarta', input: false }
      : { title: 'Scartare questa idea?', msg: 'Testo e allegati non salvati andranno persi.', okText: 'Scarta', input: false });
    if (!r) return;
  }
  draft = null; clearDraft(); closeSheet('composer');
}

/* ---- bozza sul telefono: se l'app viene chiusa con l'editor aperto, alla riapertura l'editor torna com'era ----
   Solo sul telefono (archivio «meta»): non va nel cloud né nel backup. Gli allegati già salvati nell'idea non si copiano. */
let draftTimer = null, draftBlocksKey = '';
function keepDraft() { clearTimeout(draftTimer); if (draft) draftTimer = setTimeout(storeDraft, 800); }
function storeDraft() {
  clearTimeout(draftTimer);
  if (!draft) return;
  if (!cmpDirty()) return clearDraft();
  const own = new Set((S.ideas.find(x => x.id === editingId)?.blocks || []).map(b => b.id));
  const key = draft.blocks.map(b => b.id).join(), blocksChanged = key !== draftBlocksKey;
  const rec = { at: Date.now(), editingId, blocks: key, idea: { ...draft, blocks: [] },
    form: { title: $('#cmpTitle').value, text: $('#cmpText').value, catId: $('#cmpCat').value || null, status: $('#cmpStatus').value } };
  draftBlocksKey = key;
  DB.write('meta', st => { st.put(rec, 'draft'); if (blocksChanged) st.put(draft.blocks.map(b => own.has(b.id) ? { id: b.id, own: 1 } : b), 'draftBlocks'); })
    .catch(() => { draftBlocksKey = ''; });
}
function clearDraft() {
  clearTimeout(draftTimer); draftBlocksKey = '';
  DB.write('meta', st => { st.delete('draft'); st.delete('draftBlocks'); }).catch(() => {});
}
async function resumeDraft() {
  const s = S.resume; S.resume = null;
  if (!s?.idea || !s.form) return;
  const orig = s.editingId ? S.ideas.find(x => x.id === s.editingId) : null;
  let blocks = ((await DB.getMeta('draftBlocks')) || []).map(b => b.own ? orig?.blocks.find(x => x.id === b.id) : b).filter(Boolean);
  if (blocks.map(b => b.id).join() !== s.blocks) blocks = orig ? orig.blocks : blocks; // allegati incompleti: si tengono quelli dell'idea
  openComposer(orig || null);
  draft = { ...s.idea, blocks: blocks.map(b => ({ ...b })) };
  if (!orig && s.editingId) draft.id = uid(); // idea eliminata nel frattempo: torna come idea nuova
  $('#cmpTitle').value = s.form.title; $('#cmpText').value = s.form.text; fitCmp();
  $('#cmpCat').innerHTML = catOptions(s.form.catId); $('#cmpStatus').value = s.form.status; fitSel();
  updateStamp(); renderCmpRemind(); renderBlocks(); storeDraft();
  toast(orig ? 'Riprese le modifiche che non avevi salvato' : 'Ripresa l’idea che non avevi salvato');
}

/* ---- dictation (speech-to-text) ---- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, dictating = false;
function startDictation() {
  if (!SR) { toast('Dettatura non supportata qui: usa il microfono della tastiera'); $('#cmpText').focus(); return; }
  rec = new SR(); rec.lang = 'it-IT'; rec.continuous = true; rec.interimResults = true;
  rec.onresult = e => {
    let interim = '';
    for (let k = e.resultIndex; k < e.results.length; k++) {
      const r = e.results[k];
      if (r.isFinal) {
        const ta = $('#cmpText'), t = r[0].transcript.trim();
        ta.value = (ta.value ? ta.value.replace(/\s*$/, ' ') : '') + t.charAt(0).toUpperCase() + t.slice(1); fitCmp(); keepDraft();
      } else interim += r[0].transcript;
    }
    $('#interim').textContent = interim;
  };
  // microfono negato: la dettatura si ferma (prima ripartiva all'infinito da onend) e lo dice
  rec.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { stopDictation(); toast('Microfono non consentito: permettilo nelle impostazioni per dettare'); } };
  rec.onend = () => { if (dictating) { try { rec.start(); } catch { stopDictation(); } } };
  try { rec.start(); dictating = true; $('#tDictate').classList.add('live'); $('#tDictate span').textContent = 'Stop'; $('#tDictate').setAttribute('aria-pressed', 'true'); $('#cmpText').parentElement.classList.add('listening'); }
  catch { toast('Microfono non disponibile'); }
}
function stopDictation() {
  dictating = false;
  if (rec) { try { rec.stop(); } catch {} rec = null; }
  $('#interim').textContent = '';
  $('#tDictate').classList.remove('live'); $('#tDictate span').textContent = 'Detta'; $('#tDictate').removeAttribute('aria-pressed'); $('#cmpText').parentElement.classList.remove('listening');
}

/* ---- audio recorder ---- */
// «Annulla» o gesto indietro: dopo 3 secondi di registrazione chiede prima di buttarla (la registrazione intanto continua)
async function cancelRecording() {
  const s = Math.floor((Date.now() - recStart) / 1000);
  if (s >= 3 && !await ask({ title: 'Scartare la registrazione?', msg: `Hai registrato ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}. Se scarti, la nota vocale non viene aggiunta all’idea.`, okText: 'Scarta', cancelText: 'Continua a registrare', input: false })) return;
  if ($('#recorder').hidden) return;
  recCancelled = true; mr?.state !== 'inactive' && mr.stop();
}
let mr = null, recChunks = [], recStart = 0, recTimer, recStream, recCancelled = false, audioCtx, raf;
async function startAudio() {
  stopDictation();
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    toast('Registrazione non supportata: scegli un audio dalla galleria'); $('#inFile').click(); return;
  }
  try { recStream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch { toast('Consenti l’uso del microfono per registrare'); return; }
  const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac'].find(m => MediaRecorder.isTypeSupported?.(m));
  mr = new MediaRecorder(recStream, mime ? { mimeType: mime } : undefined);
  recChunks = []; recCancelled = false;
  mr.ondataavailable = e => e.data.size && recChunks.push(e.data);
  mr.onstop = () => {
    recStream.getTracks().forEach(t => t.stop());
    cancelAnimationFrame(raf); audioCtx?.close().catch(() => {});
    $('#recorder').hidden = true; clearInterval(recTimer);
    if (!recCancelled && recChunks.length) addBlock('audio', new Blob(recChunks, { type: mr.mimeType || 'audio/webm' }));
  };
  mr.start(250); recStart = Date.now();
  $('#recTime').textContent = '0:00'; $('#recorder').hidden = false;
  recTimer = setInterval(() => {
    const s = Math.floor((Date.now() - recStart) / 1000);
    $('#recTime').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }, 250);
  // level meter -> orb scale
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const an = audioCtx.createAnalyser(); an.fftSize = 256;
    audioCtx.createMediaStreamSource(recStream).connect(an);
    const buf = new Uint8Array(an.frequencyBinCount);
    const loop = () => { an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128));
      $('#recOrb').style.setProperty('--lvl', (1 + m / 160).toFixed(3)); raf = requestAnimationFrame(loop); };
    loop();
  } catch {}
}

/* ---- drawing ---- */
const D = { ctx: null, color: '#2F4B6E', size: 6, drawing: false, undo: [], last: null };
const DRAW_COLORS = ['#2F4B6E', '#BF6448', '#3A8DC0', '#4A7A50', '#C9A24B', '#80508A', '#FFFFFF'];   // palette campione (blu notte, terracotta, azzurro, verde bosco, ocra, prugna, bianco = gomma)
const DRAW_SIZES = [3, 6, 12, 24];
function openDraw() {
  stopDictation();
  const el = $('#draw'); el.hidden = false;
  const cv = $('#canvas'), dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  D.ctx = cv.getContext('2d'); D.ctx.scale(dpr, dpr);
  D.ctx.fillStyle = '#fff'; D.ctx.fillRect(0, 0, innerWidth, innerHeight);
  D.ctx.lineCap = 'round'; D.ctx.lineJoin = 'round';
  D.undo = [];
  $('#swatches').innerHTML = DRAW_COLORS.map(c => `<button class="sw ${c === D.color ? 'on' : ''}" style="--c:${c}" data-c="${c}" aria-label="${colorName(c)}" aria-pressed="${c === D.color}">${c === '#FFFFFF' ? '<i data-lucide="eraser"></i>' : ''}</button>`).join('');
  $('#sizes').innerHTML = DRAW_SIZES.map(s => `<button class="sz ${s === D.size ? 'on' : ''}" data-s="${s}" aria-label="Spessore ${s}" aria-pressed="${s === D.size}"><span style="width:${Math.min(s, 22)}px;height:${Math.min(s, 22)}px"></span></button>`).join('');
  icons();
}
// X o gesto indietro: se c'è qualcosa disegnato, chiede prima di buttarlo
async function closeDraw() {
  if (D.undo.length && !await ask({ title: 'Scartare il disegno?', msg: 'Il disegno non è ancora stato aggiunto all’idea.', okText: 'Scarta', cancelText: 'Continua a disegnare', input: false })) return;
  $('#draw').hidden = true;
}
function snapshot() { const cv = $('#canvas'); D.undo.push(D.ctx.getImageData(0, 0, cv.width, cv.height)); if (D.undo.length > 25) D.undo.shift(); }
function drawPoint(e, start) {
  const p = { x: e.clientX, y: e.clientY };
  const w = D.size * (e.pressure && e.pointerType === 'pen' ? 0.4 + e.pressure : 1);
  D.ctx.strokeStyle = D.color; D.ctx.lineWidth = w;
  D.ctx.beginPath();
  const from = start || !D.last ? p : D.last;
  D.ctx.moveTo(from.x, from.y); D.ctx.lineTo(p.x + (start ? .01 : 0), p.y); D.ctx.stroke();
  D.last = p;
}

/* ---------------- DETAIL ---------------- */
let currentId = null;
function openDetail(id) {
  const i = S.ideas.find(x => x.id === id); if (!i) return;
  currentId = id;
  // data e ora di creazione: una riga sola in testata (in fondo restano solo le modifiche e la storia degli stati)
  { const d = new Date(i.createdAt), quest = d.getFullYear() === new Date().getFullYear(); // una riga: anno solo se diverso da quello in corso
    $('#detStamp').textContent = d.toLocaleDateString('it-IT', quest ? { weekday: 'short', day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + fmtTime(i.createdAt); }
  const cat = ideaCat(i), col = catColor(cat), sp = splitText(i.text), detText = i.title ? i.text : sp.rest;
  const body = $('#detBody');
  body.querySelectorAll('[data-url]').forEach(el => URL.revokeObjectURL(el.dataset.url));
  body.innerHTML = `
    <span class="det-cat">${cat ? `<span class="dot" style="--c:${col}"></span>${esc(catPath(cat))}` : 'Senza categoria'}</span>
    <h2 class="det-title">${esc(i.title || sp.head || mediaTitle(i))}</h2>
    ${detText ? `<p class="det-text">${esc(detText)}</p>` : ''}
    <div class="det-section">
      <h3>Stato</h3>
      <div class="status-pills" role="group" aria-label="Stato">${STATUSES.map(st => `<button class="spill ${st.id === i.status ? 'on' : ''}" data-status="${st.id}" data-st="${st.id}" aria-pressed="${st.id === i.status}"><i data-lucide="${st.icon}"></i>${st.label}</button>`).join('')}</div>
    </div>
    <div class="det-section">
      <h3>Promemoria</h3>
      ${RC.active(i) || i.remindPending ? `
        ${isDue(i) ? `<div class="rem-due"><i data-lucide="bell-ring"></i><b>Da riprendere</b>
          <span class="row"><button class="btn small primary" data-rem="done"><i data-lucide="check"></i>Visto</button>
          <button class="btn small" data-rem="snooze"><i data-lucide="alarm-clock"></i>${esc(RC.snoozeChoice().label)}</button></span></div>` : ''}
        ${RC.active(i) ? `<p class="rem-line"><i data-lucide="${i.remindRepeat ? 'repeat' : 'bell'}"></i>${i.remindRepeat ? esc(RC.repeatLabel(i.remindRepeat)) + ' · prossimo: ' : ''}${esc(fmtFull(i.remindAt))}</p>` : ''}
        ${i.snoozeUntil ? `<p class="rem-line"><i data-lucide="alarm-clock"></i>Rimandato a ${esc(fmtFull(i.snoozeUntil))}</p>` : ''}
        <div class="rem-actions">
          <button class="btn small" data-calmenu aria-haspopup="dialog"><i data-lucide="calendar-plus"></i>Aggiungi al calendario</button>
        </div>
        <div class="rem-actions">
          <button class="btn small" data-rem="edit"><i data-lucide="clock"></i>Cambia ora</button>
          <button class="btn small" data-rem="clear"><i data-lucide="bell-off"></i>Togli</button>
        </div>`
      : `<button class="btn small" data-rem="edit"><i data-lucide="bell-plus"></i>Imposta promemoria</button>`}
    </div>
    <div class="det-media" style="margin-top:22px">${i.blocks.map(b => {
      const u = URL.createObjectURL(b.blob);
      // nome per i lettori di schermo: «Foto 2 di 3» (senza numero se ce n'è una sola di quel tipo)
      const NOMI = { video: 'Video', audio: 'Registrazione audio', drawing: 'Disegno', image: 'Foto' };
      const stessi = i.blocks.filter(x => x.type === b.type), nome = (NOMI[b.type] || 'Foto') + (stessi.length > 1 ? ` ${stessi.indexOf(b) + 1} di ${stessi.length}` : '');
      return b.type === 'video' ? `<video src="${u}" data-url="${u}" controls playsinline preload="metadata" aria-label="${nome}"></video>`
        : b.type === 'audio' ? `<audio src="${u}" data-url="${u}" controls preload="metadata" aria-label="${nome}"></audio>`
        : `<img src="${u}" data-url="${u}" alt="${nome}">`;
    }).join('')}</div>
    ${(() => { const righe = [...(i.editedAt ? [`Modificata ${esc(fmtFull(i.editedAt))}`] : []), ...(i.statusHistory.length > 1 ? i.statusHistory.slice(1).map(h => `${esc(statusOf(h.status).label)}: ${esc(fmtFull(h.at))}`) : [])]; return righe.length ? `<p class="det-meta">${righe.join('<br>')}</p>` : ''; })()}`;
  // promemoria scaduto: la scelta «Visto / Rimanda» sta subito sotto il testo, prima dello Stato (anche l'ordine con il tasto Tab segue)
  if (isDue(i)) { const sec = body.querySelectorAll('.det-section'); if (sec.length > 1) sec[0].before(sec[1]); }
  $('#toast').classList.remove('show');
  openSheet('detail'); icons();
}
// Elimina: l'idea sparisce subito dalla lista, ma si cancella davvero dopo 6 secondi (o appena si esce dall'app):
// fino ad allora «Annulla» la rimette com'era. Il giro di sincronizzazione già in programma viene rimandato.
const UNDO_MS = 6000;
let pendingDel = null;
async function deleteCurrent() {
  const r = await ask({ title: 'Eliminare questa idea?', msg: 'Verranno eliminati anche foto, video, audio e disegni collegati.', okText: 'Elimina', input: false });
  if (!r) return;
  const dead = S.ideas.find(x => x.id === currentId); if (!dead) return;
  await commitDelete(); // un'eliminazione precedente ancora in attesa diventa definitiva
  window.Sync?.schedule(UNDO_MS + 1000);
  S.ideas = S.ideas.filter(x => x.id !== dead.id);
  pendingDel = { idea: dead, timer: setTimeout(commitDelete, UNDO_MS) };
  closeSheet('detail'); renderList();
  toast('Idea eliminata', { label: 'Annulla', run: undoDelete }, UNDO_MS);
}
async function commitDelete() {
  const p = pendingDel; if (!p) return;
  pendingDel = null; clearTimeout(p.timer);
  window.Sync?.tombstone(p.idea.id, p.idea.blocks.filter(b => b.remotePath).map(b => b.remotePath));
  await DB.del('ideas', p.idea.id);
  if (S.ideas.some(x => x.id === p.idea.id)) { S.ideas = S.ideas.filter(x => x.id !== p.idea.id); renderList(); }
}
function undoDelete() {
  const p = pendingDel; if (!p) return;
  pendingDel = null; clearTimeout(p.timer);
  if (!S.ideas.some(x => x.id === p.idea.id)) S.ideas.push(p.idea);
  renderList(p.idea.id); toast('Idea ripristinata');
}
async function shareCurrent() {
  const i = S.ideas.find(x => x.id === currentId); if (!i) return;
  const text = [i.title, i.text, `— ${fmtFull(i.createdAt)}${i.catId ? ' · ' + catPath(i.catId) : ''}`].filter(Boolean).join('\n\n');
  const files = i.blocks.map((b, k) => new File([b.blob], `idea-${k + 1}.${ext(b.mime || b.blob.type)}`, { type: b.blob.type }));
  try {
    if (files.length && navigator.canShare?.({ files })) await navigator.share({ title: i.title || 'Idea', text, files });
    else if (navigator.share) await navigator.share({ title: i.title || 'Idea', text });
    else { await navigator.clipboard.writeText(text); toast('Testo copiato'); }
  } catch (e) { if (e.name !== 'AbortError') toast('Condivisione non riuscita'); }
}
function ext(m = '') {
  if (m.includes('png')) return 'png'; if (m.includes('jpeg') || m.includes('jpg')) return 'jpg';
  if (m.includes('webm')) return 'webm'; if (m.includes('mp4')) return 'mp4'; if (m.includes('quicktime')) return 'mov';
  if (m.includes('aac')) return 'aac'; if (m.includes('mpeg')) return 'mp3'; return (m.split('/')[1] || 'bin').split(';')[0];
}

/* ---------------- CATEGORIES ---------------- */
function renderTree() {
  const items = flatTree();
  $('#tree').innerHTML = items.length ? items.map(({ c, depth }) => {
    const n = S.ideas.filter(i => descendants(c.id).has(i.catId)).length;
    return `<li style="--d:${Math.min(depth, 4)}">
      <span class="dot" style="--c:${nc(c.color)}"></span>
      <span class="name">${esc(c.name)}</span><span class="n">${n}</span>
      <button class="icon-btn" data-act="sub" data-id="${c.id}" aria-label="Nuova sottocategoria di ${esc(c.name)}"><i data-lucide="corner-down-right"></i></button>
      <button class="icon-btn" data-act="edit" data-id="${c.id}" aria-label="Rinomina ${esc(c.name)}"><i data-lucide="pencil"></i></button>
      <button class="icon-btn danger" data-act="del" data-id="${c.id}" aria-label="Elimina ${esc(c.name)}"><i data-lucide="trash-2"></i></button>
    </li>`;
  }).join('') : `<p class="hint">Nessuna categoria. Creane una con «Nuova».</p>`;
  icons();
}
async function addCat(parentId = null) {
  const parent = catById(parentId);
  const r = await ask({ title: parent ? `Sottocategoria di «${parent.name}»` : 'Nuova categoria', color: (parent && nc(parent.color)) || COLORS[S.cats.length % COLORS.length] });
  if (!r) return null;
  const c = { id: uid(), name: r.value, color: r.color, parentId: parentId || null, createdAt: Date.now(), updatedAt: Date.now() };
  await DB.put('cats', c); S.cats.push(c); window.Sync?.schedule();
  renderTree(); renderList(); return c;
}
async function editCat(id) {
  const c = catById(id);
  const r = await ask({ title: 'Rinomina categoria', value: c.name, color: nc(c.color) });
  if (!r) return;
  c.name = r.value; c.color = r.color; c.updatedAt = Date.now(); await DB.put('cats', c); window.Sync?.schedule();
  renderTree(); renderList();
}
async function delCat(id) {
  const c = catById(id);
  const kids = S.cats.filter(x => x.parentId === id);
  const n = S.ideas.filter(i => i.catId === id).length;
  const to = c.parentId ? `«${catById(c.parentId).name}»` : 'Senza categoria';
  const r = await ask({ title: `Eliminare «${c.name}»?`, input: false, okText: 'Elimina',
    msg: `${n ? `${n} ${n === 1 ? 'idea passa' : 'idee passano'} a ${to}. ` : ''}${kids.length === 1 ? 'La sottocategoria sale di un livello. ' : kids.length ? `Le ${kids.length} sottocategorie salgono di un livello. ` : ''}Nessuna idea viene cancellata.` });
  if (!r) return;
  const movedIdeas = S.ideas.filter(i => i.catId === id); movedIdeas.forEach(i => { i.catId = c.parentId || null; touched(i); });
  kids.forEach(k => { k.parentId = c.parentId || null; k.updatedAt = Date.now(); });
  window.Sync?.tombstoneCat(id);
  if (movedIdeas.length) await DB.putMany('ideas', movedIdeas);
  if (kids.length) await DB.putMany('cats', kids);
  await DB.del('cats', id); S.cats = S.cats.filter(x => x.id !== id);
  if (S.filter && !catById(S.filter)) S.filter = null;
  renderTree(); renderList(); toast('Categoria eliminata');
}

/* ---------------- BACKUP ---------------- */
const blobToB64 = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
async function exportBackup() {
  toast('Preparo il backup…');
  const ideas = [];
  for (const i of S.ideas) ideas.push({ ...i, blocks: await Promise.all(i.blocks.map(async b => ({ ...b, blob: undefined, data: await blobToB64(b.blob) }))) });
  const json = JSON.stringify({ app: 'idee', version: 1, exportedAt: new Date().toISOString(), cats: S.cats, ideas });
  const file = new File([json], `idee-backup-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Backup Idee' }); await markBackup(); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  await markBackup();
}
/* promemoria backup: dati solo su questo telefono (non sincronizzati). Parte a contare dal primo avvio, poi dall'ultimo backup */
const BACKUP_DAYS = 30, SNOOZE_DAYS = 7, DAY = 86400000;
async function markBackup() {
  S.backup = { since: S.backup?.since || Date.now(), last: Date.now() };
  try { await DB.setMeta('backup', S.backup); } catch {}
  renderBackupInfo(); renderBackupBanner();
}
async function loadBackupMeta() {
  S.backup = (await DB.getMeta('backup')) || null;
  if (!S.backup) { S.backup = { since: Date.now() }; try { await DB.setMeta('backup', S.backup); } catch {} }
}
function backupDue() {
  const b = S.backup; if (!b || !S.ideas.length) return false;
  const now = Date.now();
  return now - (b.last || b.since) > BACKUP_DAYS * DAY && now > (b.snooze || 0);
}
function renderBackupBanner() {
  const el = $('#backupBanner'); if (!el) return;
  el.hidden = !backupDue();
  if (el.hidden) return;
  const b = S.backup;
  const giorni = Math.floor((Date.now() - (b.last || b.since)) / DAY);
  // due pulsanti veri (prima la ✕ era dentro il pulsante del banner: non raggiungibile da tastiera né dai lettori di schermo)
  el.innerHTML = `<button type="button" class="bn-main"><i data-lucide="download"></i><span><b>${b.last ? `Ultimo backup ${plur(giorni, 'giorno', 'giorni')} fa` : 'Nessun backup fatto'}</b> — scarica una copia</span><span class="bn-act">Backup</span></button><button type="button" class="bn-x" aria-label="Ricordamelo tra una settimana">✕</button>`;
  icons();
}
function renderBackupInfo() {
  const el = $('#backupInfo'); if (!el) return;
  const b = S.backup;
  const g = b?.last ? Math.floor((Date.now() - b.last) / DAY) : 0;
  el.textContent = b?.last
    ? `Ultimo backup: ${new Date(b.last).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })} (${g ? plur(g, 'giorno', 'giorni') + ' fa' : 'oggi'})`
    : 'Nessun backup fatto su questo telefono.';
}
/* ---------------- ESPORTA IN CSV (per Excel in italiano: separatore «;», UTF-8 con BOM) ---------------- */
const csvCell = v => {
  let t = String(v ?? '').replace(/\r\n?/g, '\n');
  if (/^[=+\-@\t]/.test(t)) t = "'" + t;   // Excel non deve eseguire un testo come formula
  return /[;"\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
};
const csvDate = ts => {
  if (!ts) return '';
  const d = new Date(ts), p = n => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
function ideasCsv() {
  const tipi = { image: 'foto', video: 'video', audio: 'audio', drawing: 'disegno' };
  const rows = [['Creata il', 'Modificata il', 'Titolo', 'Testo', 'Categoria', 'Stato', 'Promemoria', 'Ripetizione', 'Allegati']];
  for (const i of [...S.ideas].sort((x, y) => y.createdAt - x.createdAt)) {
    const cnt = {}; for (const b of i.blocks) cnt[tipi[b.type] || 'file'] = (cnt[tipi[b.type] || 'file'] || 0) + 1;
    const rem = RC.active(i);
    rows.push([csvDate(i.createdAt), csvDate(i.updatedAt), i.title || splitText(i.text).head || mediaTitle(i), i.text || '',
      i.catId ? catPath(i.catId) : '', statusOf(i.status).label, rem ? csvDate(i.remindAt) : '',
      rem && i.remindRepeat ? RC.repeatLabel(i.remindRepeat) : '', Object.entries(cnt).map(([k, n]) => `${n} ${n > 1 && k === 'disegno' ? 'disegni' : k}`).join(', ')]);
  }
  return '\uFEFF' + rows.map(r => r.map(csvCell).join(';')).join('\r\n') + '\r\n';
}
async function exportCsv() {
  if (!S.ideas.length) { toast('Nessuna idea da esportare'); return; }
  const file = new File([ideasCsv()], `idee-elenco-${new Date().toISOString().slice(0, 10)}.csv`, { type: 'text/csv;charset=utf-8' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Elenco idee' }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function importBackup(file) {
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== 'idee') throw new Error('formato');
    // app nuova: togli le categorie di esempio mai usate né modificate, così non si mescolano a quelle del backup
    if (data.cats?.length) {
      const unused = c => c.seed && !c.updatedAt && !S.ideas.some(i => i.catId === c.id);
      const drop = new Set(S.cats.filter(c => unused(c) && S.cats.filter(k => k.parentId === c.id).every(unused)).map(c => c.id));
      for (const c of S.cats) if (unused(c) && drop.has(c.parentId)) drop.add(c.id);
      for (const id of drop) await DB.del('cats', id);
      S.cats = S.cats.filter(c => !drop.has(c.id));
    }
    const known = new Set(S.ideas.map(i => i.id)), knownC = new Set(S.cats.map(c => c.id));
    const cats = data.cats.filter(c => !knownC.has(c.id));
    const ideas = [];
    for (const i of data.ideas) if (!known.has(i.id)) {
      ideas.push({ ...i, blocks: await Promise.all(i.blocks.map(async b => { const blob = await (await fetch(b.data)).blob(); const { data: _, ...rest } = b; return { ...rest, blob }; })) });
    }
    if (cats.length) await DB.putMany('cats', cats);
    if (ideas.length) await DB.putMany('ideas', ideas);
    ideas.forEach(normalizeIdea);
    S.cats.push(...cats); S.ideas.push(...ideas); window.Sync?.schedule();
    renderList(); renderStorage();
    toast(`${ideas.length === 1 ? 'Ripristinata' : 'Ripristinate'} ${plur(ideas.length, 'idea', 'idee')} e ${plur(cats.length, 'categoria', 'categorie')}`);
  } catch (e) { console.error(e); toast('File non valido: scegli un backup di Idee'); }
}
async function renderStorage() {
  const el = $('#storageInfo');
  const est = await navigator.storage?.estimate?.();
  const n = S.ideas.length, m = S.ideas.reduce((a, i) => a + i.blocks.length, 0);
  el.textContent = `${plur(n, 'idea', 'idee')}, ${plur(m, 'allegato', 'allegati')}` + (est ? ` · ${(est.usage / 1048576).toFixed(1)} MB usati su ${(est.quota / 1073741824).toFixed(1)} GB disponibili` : '');
}

/* ---------------- STATO ---------------- */
function setStatus(i, st) {
  if (!st || st === i.status) return false;
  i.status = st;
  i.statusHistory = [...(i.statusHistory || []), { status: st, at: Date.now() }];
  return true;
}
// idea Fatta o Scartata: il promemoria si chiude da solo, come con «Togli» (anche sul server delle notifiche)
const CLOSED = ['fatta', 'scartata'];
function closeReminder(i) {
  if (!CLOSED.includes(i.status) || !(RC.active(i) || i.remindPending || i.snoozeUntil)) return false;
  return applyReminder(i, 0);
}
async function changeStatus(id, st) {
  const i = S.ideas.find(x => x.id === id);
  if (!i || !setStatus(i, st)) return;
  const closed = closeReminder(i);
  touched(i); await DB.put('ideas', i);
  openDetail(id); renderList();
  toast('Stato: ' + statusOf(st).label + (closed ? ' · promemoria tolto' : ''));
}

/* ---------------- PROMEMORIA ---------------- */
function presetTimes() {
  const at = (d, h, m = 0) => { const x = new Date(d); x.setHours(h, m, 0, 0); return x.getTime(); };
  const now = new Date(), tom = new Date(); tom.setDate(now.getDate() + 1);
  const mon = new Date(); mon.setDate(now.getDate() + ((8 - now.getDay()) % 7 || 7));
  const week = new Date(); week.setDate(now.getDate() + 7);
  const month = new Date(RC.step(now.getTime(), 'monthly')); // dal 31 gennaio: 28 (o 29) febbraio, non 3 marzo
  const out = [];
  if (now.getHours() < 17) out.push(['Stasera', at(now, 18)]);
  out.push(['Domani mattina', at(tom, 9)], ['Lunedì', at(mon, 9)], ['Tra una settimana', at(week, 9)], ['Tra un mese', at(month, 9)]);
  return out;
}
const toLocalInput = ts => { const d = new Date(ts - new Date(ts).getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
function pickReminder(current, repeat) {
  const d = $('#remDlg');
  $('#remPresets').innerHTML = presetTimes().map(([l, ts]) =>
    `<button type="button" class="chip" data-ts="${ts}">${l}<small>${esc(fmtRemind(ts))}</small></button>`).join('');
  const inp = $('#remInput');
  inp.value = toLocalInput(current || presetTimes()[0][1]);
  inp.min = toLocalInput(Date.now());
  $('#remClear').hidden = !current;
  $('#remRepeat').innerHTML = RC.REPEATS.map(([v, l]) => `<option value="${v}" ${v === (repeat || '') ? 'selected' : ''}>${l}</option>`).join('');
  d.showModal(); icons();
  const out = ts => ({ ts, repeat: $('#remRepeat').value || null });
  return new Promise(res => {
    $('#remPresets').onclick = e => { const b = e.target.closest('[data-ts]'); if (b) { d.close(); res(out(+b.dataset.ts)); } };
    $('#remClear').onclick = () => { d.close(); res(0); };
    $('#remOk').onclick = () => { const v = new Date(inp.value).getTime(); d.close(); res(isNaN(v) ? undefined : out(v)); };
    $('#remCancel').onclick = () => { d.close(); res(undefined); };
    d.oncancel = () => res(undefined);
  });
}
function renderCmpRemind() {
  const has = RC.active(draft);
  keepDraft();
  const due = has && isDue(draft);
  $('#cmpRemind').innerHTML = `<i data-lucide="${has ? (due ? 'bell-ring' : draft.remindRepeat ? 'repeat' : 'bell') : 'bell-plus'}"></i><span>${has ? esc(fmtRemind(draft.remindAt)) + (draft.remindRepeat ? ' · ' + esc(RC.repeatLabel(draft.remindRepeat).toLowerCase()) : '') : 'Promemoria'}</span>`;
  $('#cmpRemind').classList.toggle('set', !!has); $('#cmpRemind').classList.toggle('due', !!due);
  $('#cmpRemind').setAttribute('aria-label', has ? (due ? 'Promemoria scaduto: ' : 'Promemoria: ') + $('#cmpRemind span').textContent : 'Promemoria');
  icons();
}
function applyReminder(i, r) {
  if (r === undefined) return false;
  Object.assign(i, { remindDone: false, remindNotified: false, remindPending: false, snoozeUntil: null });
  if (r === 0) { i.remindAt = null; i.remindRepeat = null; return true; }
  i.remindAt = r.ts; i.remindRepeat = r.repeat;
  Reminders.askPermission();
  return true;
}
async function editReminderOf(id) {
  const i = S.ideas.find(x => x.id === id); if (!i) return;
  const r = await pickReminder(RC.active(i) ? i.remindAt : null, i.remindRepeat);
  if (!applyReminder(i, r)) return;
  touched(i); await DB.put('ideas', i);
  openDetail(id); renderList();
  toast(r ? 'Promemoria: ' + fmtRemind(r.ts) + (r.repeat ? ' · ' + RC.repeatLabel(r.repeat).toLowerCase() : '') : 'Promemoria tolto');
}
async function reminderAct(id, fn, msg) {
  const i = S.ideas.find(x => x.id === id); if (!i) return;
  fn(i); touched(i); await DB.put('ideas', i);
  openDetail(id); renderList(); toast(msg);
}
const reminderDone = id => reminderAct(id, i => RC.done(i), 'Promemoria visto');
const reminderSnooze = id => { const sn = RC.snoozeChoice(); return reminderAct(id, i => RC.snooze(i, sn.ts), 'Rimandato: ' + fmtRemind(sn.ts)); };
const reminderClear = id => reminderAct(id, i => applyReminder(i, 0), 'Promemoria tolto');
function calendarLink(i, kind) {
  const title = '💡 ' + (i.title || splitText(i.text).head || 'Idea');
  const desc = [i.text, i.catId ? 'Categoria: ' + catPath(i.catId) : '', 'Apri Idee: ' + location.origin + location.pathname].filter(Boolean).join('\n\n');
  const start = new Date(i.remindAt), end = new Date(i.remindAt + 15 * 6e4);
  const z = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const rr = RC.rrule(i.remindRepeat);
  if (kind === 'google') return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${z(start)}/${z(end)}&details=${encodeURIComponent(desc)}${rr ? '&recur=' + encodeURIComponent('RRULE:' + rr) : ''}`;
  if (kind === 'outlook') return `https://outlook.office.com/calendar/0/deeplink/compose?subject=${encodeURIComponent(title)}&startdt=${start.toISOString()}&enddt=${end.toISOString()}&body=${encodeURIComponent(desc)}`;
  const icsEsc = t => String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Idee//IT', 'BEGIN:VEVENT', `UID:${i.id}@idee`, `DTSTAMP:${z(new Date())}`,
    `DTSTART:${z(start)}`, `DTEND:${z(end)}`, ...(rr ? ['RRULE:' + rr] : []), `SUMMARY:${icsEsc(title)}`, `DESCRIPTION:${icsEsc(desc)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
async function addToCalendar(id, kind) {
  const i = S.ideas.find(x => x.id === id); if (!i?.remindAt) return;
  if (kind !== 'ics') { window.open(calendarLink(i, kind), '_blank'); return; }
  const file = new File([calendarLink(i, 'ics')], 'promemoria-idea.ics', { type: 'text/calendar' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
// In-app notifications: only while the app is open or reopened (a web app cannot wake up by itself).
const Reminders = {
  start() { this.check(); setInterval(() => this.check(), 30000); document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && this.check()); },
  async askPermission() {
    // al primo promemoria propone di attivare le notifiche sul telefono
    if (!window.Push?.configured || !Push.supported || Notification.permission !== 'default') return;
    const r = await ask({ title: 'Avvisarti sul telefono?', input: false, okText: 'Sì, attiva',
      msg: 'Ricevi la notifica all’ora del promemoria anche con l’app chiusa. Il telefono ti chiederà il permesso.' });
    if (r) Push.enable();
  },
  async check() {
    const fresh = S.ideas.filter(i => RC.firing(i).length);
    if (!fresh.length) return;
    for (const i of fresh) {
      RC.fire(i); await DB.put('ideas', i);
      try {
        if (Notification?.permission === 'granted') {
          const reg = await navigator.serviceWorker?.getRegistration();
          reg ? reg.showNotification(RC.title(i), RC.notifOptions(i)) : new Notification(RC.title(i), RC.notifOptions(i));
        }
      } catch {}
    }
    window.Sync?.schedule(); window.Push?.schedule();
    if (document.visibilityState === 'visible' && $('#composer').hidden) { toast(fresh.length === 1 ? 'Hai un’idea da riprendere' : `Hai ${fresh.length} idee da riprendere`); $('#toast').dataset.tipo = 'promemoria'; }
    renderList();
  },
};

/* ---------------- events ---------------- */
function bind() {
  // home
  $('#fab').onclick = () => {
    const f = $('#fab'); f.classList.remove('burst'); void f.offsetWidth; f.classList.add('burst');
    setTimeout(() => openComposer(), reduceMotion ? 0 : 220);
  };
  // il cubo gira una volta all'apertura e quando lo si tocca, poi resta fermo
  $('#fab').addEventListener('animationend', () => { $('#fab').classList.remove('burst'); $('#cube').classList.remove('intro'); });
  $('#list').onclick = e => { const b = e.target.closest('.idea'); if (b) openDetail(b.dataset.id); };
  const onChip = async e => {
    const b = e.target.closest('.chip'); if (!b) return;
    if (b.dataset.new) { const c = await addCat(); if (c) { S.filter = c.id; renderList(); } return; }
    S.filter = b.dataset.f || null; renderList();
  };
  $('#chips').onclick = onChip; $('#subchips').onclick = onChip;
  // «Stato» apre la scelta degli stati; toccando uno stato la scelta si chiude e la lista si filtra
  $('#btnStato').onclick = () => { $('#statusDlg').showModal(); icons(); };
  $('#statuschips').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; $('#statusDlg').close(); S.status = b.dataset.s || null; renderList(); };
  // le piccole scelte si chiudono con «Annulla» o toccando fuori
  for (const d of [$('#statusDlg'), $('#calDlg')]) d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  // un solo pulsante «Aggiungi al calendario»: chiede quale (Google Calendar, Outlook, File calendario), stesse azioni di prima
  $('#calDlg').querySelector('.pick-list').onclick = e => { const b = e.target.closest('[data-cal]'); if (!b) return; $('#calDlg').close(); addToCalendar(currentId, b.dataset.cal); };
  $('#dueBanner').onclick = openTodo;
  $('#composer').addEventListener('input', keepDraft); $('#composer').addEventListener('change', keepDraft);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { storeDraft(); commitDelete(); } });
  addEventListener('pagehide', () => { storeDraft(); commitDelete(); });
  $('#cmpRemind').onclick = async () => { const r = await pickReminder(RC.active(draft) ? draft.remindAt : null, draft.remindRepeat); if (applyReminder(draft, r)) renderCmpRemind(); };
  $('#detBody').onclick = e => {
    const st = e.target.closest('[data-status]'); if (st) return changeStatus(currentId, st.dataset.status);
    if (e.target.closest('[data-calmenu]')) return $('#calDlg').showModal();
    const im = e.target.closest('img[data-url]'); if (im) { $('#viewImg').src = im.src; $('#viewImg').alt = im.alt; $('#viewDlg').showModal(); return icons(); }
    const rm = e.target.closest('[data-rem]'); if (rm) return ({ done: reminderDone, snooze: reminderSnooze, clear: reminderClear, edit: editReminderOf })[rm.dataset.rem](currentId);
  };
  for (const d of [$('#viewDlg')]) d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]') || e.target.id === 'viewImg') d.close(); });
  $('#btnSearch').onclick = () => { $('#searchbar').hidden = false; $('#q').focus(); };
  $('#btnSearchClose').onclick = () => { $('#searchbar').hidden = true; $('#q').value = ''; S.q = ''; renderList(); };
  $('#q').oninput = e => {
    const q = e.target.value.trim();
    // la ricerca parte sempre da tutte le idee: all'inizio spegne categoria e stato (le chip tornano su «Tutte»)
    const reset = q && !S.q && (S.filter || S.status);
    if (reset) { S.filter = null; S.status = null; toast('Cerco in tutte le idee: filtri tolti'); }
    S.q = q; renderList();
    if (reset) $('#chips').scrollLeft = 0; // «Tutte» bene in vista (il pulsante «Stato» torna su «Stato»)
  };
  $('#btnCats').onclick = () => { renderTree(); openSheet('cats'); };
  $('#btnTodo').onclick = openTodo;
  $('#todoClose').onclick = () => closeSheet('todo');
  $('#todoChips').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; todoCat = b.dataset.t || null; renderTodo(); };
  $('#todoBody').onclick = e => { const b = e.target.closest('.idea'); if (b) openDetail(b.dataset.id); };
  $('#btnSettings').onclick = () => { renderStorage(); renderBackupInfo(); window.Push?.render(); openSheet('settings'); };
  $('#backupBanner').onclick = async e => {
    if (e.target.closest('.bn-x')) { S.backup.snooze = Date.now() + SNOOZE_DAYS * DAY; try { await DB.setMeta('backup', S.backup); } catch {} renderBackupBanner(); return; }
    $('#btnSettings').click();
  };

  // composer
  $('#cmpClose').onclick = closeComposer;
  $('#cmpSave').onclick = saveDraft;
  // × su un allegato: lo toglie e per 6 secondi «Annulla» lo rimette al suo posto (solo finché l'editor resta aperto sulla stessa idea)
  $('#cmpBlocks').onclick = e => { const b = e.target.closest('[data-rm]'); if (!b) return;
    const k = +b.dataset.rm, [blk] = draft.blocks.splice(k, 1), d = draft; renderBlocks();
    toast(`${blockKind(blk.type)[1]} ${blk.type === 'image' ? 'tolta' : 'tolto'}`, { label: 'Annulla', run: () => { rmUndo = false; if (draft !== d || $('#composer').hidden) return; d.blocks.splice(Math.min(k, d.blocks.length), 0, blk); renderBlocks(); } }, UNDO_MS); rmUndo = true; };
  $('#tDictate').onclick = () => dictating ? stopDictation() : startDictation();
  $('#tAudio').onclick = startAudio;
  $('#tDraw').onclick = openDraw;
  $('#tPhoto').onclick = () => $('#inPhoto').click();
  $('#tVideo').onclick = () => $('#inVideo').click();
  $('#tFile').onclick = () => $('#inFile').click();
  $('#composer .toolbar').addEventListener('click', uninvite); $('#cmpText').addEventListener('input', uninvite);
  $('#cmpText').addEventListener('input', fitCmp);
  for (const s of ['#cmpCat', '#cmpStatus']) $(s).addEventListener('change', fitSel);
  // titolo: niente a-capo (Invio porta al testo; un a-capo incollato diventa spazio)
  $('#cmpTitle').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#cmpText').focus(); } });
  $('#cmpTitle').addEventListener('input', e => { const t = e.target; if (/\n/.test(t.value)) t.value = t.value.replace(/\s*\n\s*/g, ' '); fitCmp(); });
  const onFiles = e => {
    for (const f of e.target.files) {
      const t = f.type.startsWith('video') ? 'video' : f.type.startsWith('audio') ? 'audio' : f.type.startsWith('image') ? 'image' : null;
      if (t) addBlock(t, f); else toast('Formato non supportato: ' + f.name);
    }
    e.target.value = '';
  };
  ['#inPhoto', '#inVideo', '#inFile'].forEach(s => $(s).onchange = onFiles);
  if (!SR) $('#tDictate').title = 'Usa il microfono della tastiera';

  // recorder
  $('#recStop').onclick = () => mr?.state !== 'inactive' && mr.stop();
  $('#recCancel').onclick = cancelRecording;

  // draw
  const cv = $('#canvas');
  // conta solo il primo dito: un secondo dito appoggiato sulla tela non disegna (prima faceva uno zig-zag tra le due dita)
  cv.addEventListener('pointerdown', e => { if (!e.isPrimary) return; snapshot(); D.drawing = true; D.last = null; D.pid = e.pointerId; cv.setPointerCapture(e.pointerId); drawPoint(e, true); });
  cv.addEventListener('pointermove', e => { if (!D.drawing || e.pointerId !== D.pid) return; (e.getCoalescedEvents?.() || [e]).forEach(ev => drawPoint(ev)); });
  const end = e => { if (e.pointerId !== D.pid) return; D.drawing = false; D.last = null; D.pid = null; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  $('#swatches').onclick = e => { const b = e.target.closest('.sw'); if (!b) return; D.color = b.dataset.c; $('#swatches').querySelectorAll('.sw').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); };
  $('#sizes').onclick = e => { const b = e.target.closest('.sz'); if (!b) return; D.size = +b.dataset.s; $('#sizes').querySelectorAll('.sz').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); };
  $('#drwUndo').onclick = () => { const s = D.undo.pop(); if (s) D.ctx.putImageData(s, 0, 0); };
  $('#drwClear').onclick = () => { if (!D.undo.length) return; snapshot(); D.ctx.fillStyle = '#fff'; D.ctx.fillRect(0, 0, innerWidth, innerHeight);
    toast('Disegno cancellato', { label: 'Annulla', run: () => { const s = D.undo.pop(); if (s) D.ctx.putImageData(s, 0, 0); } }, 6000); };
  $('#drwCancel').onclick = closeDraw;
  $('#drwDone').onclick = () => {
    if (!D.undo.length) { $('#draw').hidden = true; return; }
    cv.toBlob(b => { $('#draw').hidden = true; if (b) addBlock('drawing', b); }, 'image/png');
  };

  // detail
  $('#detClose').onclick = () => closeSheet('detail');
  $('#detEdit').onclick = () => { const i = S.ideas.find(x => x.id === currentId); if (i) openComposer(i); };
  $('#detDelete').onclick = deleteCurrent;
  $('#detShare').onclick = shareCurrent;

  // categories
  $('#catClose').onclick = () => closeSheet('cats');
  $('#catAdd').onclick = () => addCat();
  $('#tree').onclick = e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    ({ sub: () => addCat(b.dataset.id), edit: () => editCat(b.dataset.id), del: () => delCat(b.dataset.id) })[b.dataset.act]();
  };

  // settings
  $('#setClose').onclick = () => closeSheet('settings');
  $('#btnExport').onclick = exportBackup;
  $('#btnCsv').onclick = exportCsv;
  $('#btnImport').onclick = () => $('#inImport').click();
  $('#inImport').onchange = e => { const f = e.target.files[0]; if (f) importBackup(f); e.target.value = ''; };

  // iPhone: senza questo Safari non mostra la reazione alla pressione (:active) su pulsanti e card
  document.addEventListener('touchstart', () => {}, { passive: true });
  // tastiera aperta: la barra Detta/Audio/… resta sopra la tastiera. Su Android ci pensa «interactive-widget» (index.html);
  // dove la tastiera copre la pagina senza accorciarla (iPhone) l'editor si accorcia di quanto copre. Con lo zoom a due dita non fa niente.
  const vv = window.visualViewport;
  if (vv) {
    // tastiera aperta: iPhone = la tastiera copre (kb); Android = la pagina si accorcia rispetto all'altezza piena (stessa larghezza)
    let maxH = 0, lastW = innerWidth;
    const fit = () => {
      const kb = Math.abs(vv.scale - 1) < 0.01 ? Math.round(innerHeight - vv.height - vv.offsetTop) : 0;
      document.documentElement.style.setProperty('--kb', (kb > 80 ? kb : 0) + 'px');
      if (innerWidth !== lastW) { lastW = innerWidth; maxH = 0; } maxH = Math.max(maxH, innerHeight);
      document.documentElement.classList.toggle('kb-open', kb > 80 || innerHeight < maxH - 150);
    };
    fit();
    vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); addEventListener('resize', fit);
  }

  // Android back button closes the top layer
  history.replaceState({ home: 1 }, '');
  history.pushState({ app: 1 }, '');
  addEventListener('popstate', () => {
    const close = topLayerCloser();
    if (!close) { history.back(); return; } // nothing open: let the app exit
    history.pushState({ app: 1 }, '');
    close();
  });

  // shortcuts from the home-screen icon (manifest shortcuts)
  if (S.resume) setTimeout(resumeDraft, 300);
  const openId = !S.resume && new URLSearchParams(location.search).get('open');
  if (openId) setTimeout(() => openDetail(openId), 300);
  navigator.serviceWorker?.addEventListener('message', async e => {
    if (e.data?.reload) { S.ideas = (await DB.all('ideas')).map(normalizeIdea); renderList(); if (!$('#detail').hidden && currentId) openDetail(currentId); window.Sync?.schedule(); }
    if (e.data?.open) openDetail(e.data.open);
  });
  const a = !S.resume && new URLSearchParams(location.search).get('a');
  if (a) {
    if (a === 'dafare') return setTimeout(openTodo, 300);
    const presets = { foto: () => invite('tPhoto', 'Tocca «Foto» qui sotto per scattare'), voce: startAudio, disegno: openDraw,
      detta: () => invite('tDictate', 'Tocca «Detta» qui sotto e parla') };
    setTimeout(() => openComposer(null, presets[a]), 300);
  }
}

function topLayerCloser() {
  if ($('#dlg').open) return () => $('#dlg').close('cancel');
  if ($('#remDlg').open) return () => $('#remCancel').click();
  for (const d of ['#viewDlg', '#statusDlg', '#calDlg']) if ($(d).open) return () => $(d).close();
  if (!$('#recorder').hidden) return cancelRecording;
  if (!$('#draw').hidden) return closeDraw;
  if (!$('#composer').hidden) return closeComposer;
  if (!$('#wizard').hidden) return () => $('#wizClose').click(); // «Collega»: come la X
  for (const s of ['detail', 'todo', 'cats', 'settings']) if (!$('#' + s).hidden) return () => closeSheet(s);
  if (!$('#searchbar').hidden) return () => $('#btnSearchClose').click(); // ricerca aperta: si chiude invece di uscire dall'app
  return null;
}

/* ---------------- boot ---------------- */
async function seed() {
  const base = [
    ['Lavoro', '#3A8DC0', ['Progetti', 'Da approfondire']],
    ['Clienti', '#4A7A50', ['Richieste', 'Proposte']],
    ['Marketing', '#BF6448', []],
    ['Organizzazione', '#C9A24B', ['Automazioni']],
    ['Personale', '#80508A', []],
  ];
  const cats = [];
  for (const [name, color, subs] of base) {
    const id = uid(); cats.push({ id, name, color, parentId: null, createdAt: Date.now(), seed: true });
    for (const s of subs) cats.push({ id: uid(), name: s, color, parentId: id, createdAt: Date.now(), seed: true });
  }
  await DB.putMany('cats', cats);
  return cats;
}
(async function boot() {
  icons(); watchOverlays();
  // righe di filtri che scorrono: se a destra c'è ancora qualcosa, l'ultimo chip sfuma sul bordo (classe «more-r»); a fine corsa o senza scorrimento niente sfumatura
  for (const row of [$('#chips'), $('#todoChips'), $('#composer .meta-row')]) {
    const upd = () => row.classList.toggle('more-r', row.scrollWidth > row.clientWidth + 1 && row.scrollLeft + row.clientWidth < row.scrollWidth - 2);
    row.addEventListener('scroll', upd, { passive: true }); new MutationObserver(upd).observe(row, { childList: true });
    if (window.ResizeObserver) new ResizeObserver(upd).observe(row); else addEventListener('resize', upd);
    upd();
  }
  { // la fila dei filtri resta ferma sotto la testata: si legge l'altezza vera della testata (va a capo su schermi stretti)
    const tb = document.querySelector('.topbar'), put = () => document.documentElement.style.setProperty('--topbar-h', tb.getBoundingClientRect().height + 'px');
    put(); if (window.ResizeObserver) new ResizeObserver(put).observe(tb); else addEventListener('resize', put);
  }
  try { await DB.open(); }
  catch { $('#list').innerHTML = '<div class="empty"><h2>Memoria non disponibile</h2><p>Apri l’app fuori dalla navigazione privata.</p></div>'; return; }
  S.cats = await DB.all('cats');
  S.ideas = (await DB.all('ideas')).map(normalizeIdea);
  if (!S.cats.length && !S.ideas.length && !localStorage.getItem('idee-seeded')) { S.cats = await seed(); try { localStorage.setItem('idee-seeded', '1'); } catch {} }
  await loadBackupMeta();
  S.resume = await DB.getMeta('draft');
  bind();
  renderList();
  Reminders.start();
  // sync.js può arrivare dopo (rete lenta): in quel caso parte da solo quando si carica (vedi fondo di sync.js)
  window.appReady = true;
  window.Sync?.init();
  navigator.storage?.persist?.().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
