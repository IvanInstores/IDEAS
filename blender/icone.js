const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent('<body><i data-lucide="lightbulb"></i><i data-lucide="mic"></i><i data-lucide="pen-tool"></i><i data-lucide="camera"></i><i data-lucide="video"></i><i data-lucide="audio-lines"></i></body>');
  await p.addScriptTag({ path: '/home/user/IDEAS/vendor/lucide.min.js' });
  const out = await p.evaluate(() => { lucide.createIcons(); return [...document.querySelectorAll('svg')].map(s => [s.getAttribute('class'), s.innerHTML]); });
  const nomi = ['lightbulb', 'mic', 'pen-tool', 'camera', 'video', 'audio-lines'];
  out.forEach(([c, inner], i) => fs.writeFileSync(`svg/${nomi[i]}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`));
  await b.close(); console.log(out.length);
})();
