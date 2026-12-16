// Crea una pagina HTML autonoma (immagini incorporate) per confrontare «Oggi» e «Modificata».
// Uso: node anteprima.js <config.json> <uscita.html>
// config: { "titolo": "...", "nota": "...", "voci": [ { "nome": "Home", "spiega": "cosa cambia", "prima": "file.png", "dopo": "file.png" } ] }
const fs = require('fs'), path = require('path');
const [cfgPath, out] = process.argv.slice(2);
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')); const base = path.dirname(cfgPath);
const img = f => 'data:image/png;base64,' + fs.readFileSync(path.resolve(base, f)).toString('base64');
const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const voci = cfg.voci.map((v, k) => `
  <section class="voce">
    <h2>${k + 1}. ${esc(v.nome)}</h2>
    ${v.spiega ? `<p class="spiega">${esc(v.spiega)}</p>` : ''}
    <div class="switch" role="group" aria-label="Versione">
      <button class="on" data-v="prima">Oggi</button><button data-v="dopo">Modificata</button><button data-v="affianca">Affiancate</button>
    </div>
    <div class="vista" data-mostra="prima">
      <figure class="prima"><img src="${img(v.prima)}" alt="${esc(v.nome)}: oggi"><figcaption>Oggi</figcaption></figure>
      <figure class="dopo"><img src="${img(v.dopo)}" alt="${esc(v.nome)}: modificata"><figcaption>Modificata</figcaption></figure>
    </div>
  </section>`).join('');
fs.writeFileSync(out, `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(cfg.titolo)}</title><meta name="claude:search" content="Confronto prima e dopo di una modifica grafica di un'app per telefono: per ogni schermata pulsanti Oggi, Modificata e Affiancate per passare da una versione all'altra. Schermate di un telefono simulato con dati di prova."><style>
:root{--ink:#1b2333;--soft:#5b6478;--bg:#eef1f6;--card:#fff;--acc:#1b2333}
@media (prefers-color-scheme:dark){:root{--ink:#e8ebf2;--soft:#a2aabb;--bg:#141821;--card:#1e2430;--acc:#e8ebf2}}
*{box-sizing:border-box}body{margin:0;font:16px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;background:var(--bg);color:var(--ink)}
header{padding:20px 16px 4px;max-width:980px;margin:auto}h1{font-size:22px;margin:0 0 6px}header p{margin:0;color:var(--soft)}
.tutte{margin:14px 0 0;display:flex;gap:8px;flex-wrap:wrap}
main{max-width:980px;margin:auto;padding:8px 16px 40px}.voce{background:var(--card);border-radius:16px;padding:16px;margin:16px 0}
h2{font-size:18px;margin:0 0 4px}.spiega{margin:0 0 12px;color:var(--soft)}
.switch{display:inline-flex;background:var(--bg);border-radius:999px;padding:4px;gap:4px;margin-bottom:12px}
button{border:0;background:transparent;color:var(--ink);font:inherit;font-weight:600;padding:8px 14px;border-radius:999px;cursor:pointer;min-height:40px}
button.on{background:var(--acc);color:var(--card)}
.vista{display:flex;gap:16px;justify-content:center}figure{margin:0;text-align:center}
img{max-width:100%;width:360px;border-radius:12px;box-shadow:0 2px 12px rgba(0,0,0,.15)}figcaption{color:var(--soft);font-size:14px;margin-top:6px}
.vista[data-mostra=prima] .dopo,.vista[data-mostra=dopo] .prima{display:none}
.vista[data-mostra=affianca] img{width:300px}
</style></head><body><header><h1>${esc(cfg.titolo)}</h1>${cfg.nota ? `<p>${esc(cfg.nota)}</p>` : ''}
<div class="tutte switch" role="group" aria-label="Tutte le schermate"><button data-tutte="prima">Tutte: oggi</button><button data-tutte="dopo">Tutte: modificata</button></div></header>
<main>${voci}</main><script>
const set=(sec,v)=>{sec.querySelector('.vista').dataset.mostra=v;sec.querySelectorAll('.switch button').forEach(b=>b.classList.toggle('on',b.dataset.v===v))};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
if(b.dataset.v)set(b.closest('.voce'),b.dataset.v);if(b.dataset.tutte)document.querySelectorAll('.voce').forEach(s=>set(s,b.dataset.tutte))});
</script></body></html>`);
console.log('Anteprima scritta:', out, Math.round(fs.statSync(out).size / 1024) + ' KB');
