// Collaudo del passaggio /gtoken del server dei promemoria (server/worker.js), senza rete:
// Google è finto. Controlla che il segreto venga aggiunto solo per l'app giusta e non esca mai verso l'app.
// Uso: node test/worker-gtoken-test.js
const fs = require('fs'), os = require('os'), path = require('path');
(async () => {
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'w-')), 'worker.mjs');
  fs.copyFileSync(path.join(__dirname, '..', 'server', 'worker.js'), tmp);
  const W = (await import(tmp)).default;
  const ID = '751496170280-bsnrvt47q58ngq1mh2uldlcek1ncsqg6.apps.googleusercontent.com';
  const env = { GOOGLE_CLIENT_ID: ID, GOOGLE_CLIENT_SECRET: 'SEGRETO-FINTO', VAPID_PUBLIC: 'x' };
  const sent = []; const realFetch = global.fetch;
  global.fetch = async (url, init) => { sent.push({ url: String(url), body: new URLSearchParams(String(init.body)) }); return new Response(JSON.stringify({ access_token: 'A', refresh_token: 'R', expires_in: 3600 }), { status: 200 }); };
  const call = (body, { origin = 'https://ivaninstores.github.io', e = env, method = 'POST', p = '/gtoken' } = {}) =>
    W.fetch(new Request('https://idee-promemoria.example/' + p.replace(/^\//, ''), { method, headers: { Origin: origin, 'Content-Type': 'application/x-www-form-urlencoded' }, body: method === 'POST' ? new URLSearchParams(body).toString() : undefined }), e);
  const r = {}, ok = (k, v) => { r[k] = v; };
  let res = await call({ grant_type: 'authorization_code', client_id: ID, code: 'C', code_verifier: 'V', redirect_uri: 'https://ivaninstores.github.io/IDEAS/', client_secret: 'DALL-APP', altro: 'x' });
  const f = sent[0]?.body;
  ok('1 codice → Google: segreto del server aggiunto, campi giusti, niente campi estranei', res.status === 200 && sent[0].url === 'https://oauth2.googleapis.com/token'
    && f.get('client_secret') === 'SEGRETO-FINTO' && f.get('code') === 'C' && f.get('code_verifier') === 'V' && !f.has('altro') && f.get('client_id') === ID);
  const txt = await res.text();
  ok('2 la risposta all\'app non contiene il segreto e ha i permessi CORS per l\'app', !txt.includes('SEGRETO') && res.headers.get('Access-Control-Allow-Origin') === 'https://ivaninstores.github.io' && res.headers.get('Cache-Control') === 'no-store');
  sent.length = 0; res = await call({ grant_type: 'refresh_token', client_id: ID, refresh_token: 'RT' });
  ok('3 rinnovo dell\'accesso: inoltrato con il segreto', res.status === 200 && sent[0]?.body.get('refresh_token') === 'RT' && sent[0].body.get('client_secret') === 'SEGRETO-FINTO');
  sent.length = 0;
  ok('4 da un altro sito: rifiutato (403), niente a Google', (await call({ grant_type: 'refresh_token', client_id: ID, refresh_token: 'RT' }, { origin: 'https://altro.example' })).status === 403 && sent.length === 0);
  ok('5 Client ID diverso: rifiutato (400)', (await call({ grant_type: 'refresh_token', client_id: 'altro', refresh_token: 'RT' })).status === 400 && sent.length === 0);
  ok('6 tipo di richiesta non previsto: rifiutato (400)', (await call({ grant_type: 'password', client_id: ID, username: 'u' })).status === 400 && sent.length === 0);
  ok('7 dati mancanti: rifiutato (400)', (await call({ grant_type: 'authorization_code', client_id: ID, code: 'C' })).status === 400 && sent.length === 0);
  ok('8 segreto non ancora inserito su Cloudflare: 503, niente a Google', (await call({ grant_type: 'refresh_token', client_id: ID, refresh_token: 'RT' }, { e: { GOOGLE_CLIENT_ID: ID } })).status === 503 && sent.length === 0);
  global.fetch = realFetch;
  const home = await W.fetch(new Request('https://idee-promemoria.example/', { method: 'GET' }), env);
  ok('9 il resto del server non cambia (pagina di stato)', home.status === 200 && (await home.json()).app === 'idee-promemoria');
  const fail = Object.entries(r).filter(([, v]) => v !== true);
  console.log(JSON.stringify(r, null, 1));
  console.log(fail.length ? 'SERVER GTOKEN: FALLITO ' + fail.map(x => x[0]).join('; ') : 'SERVER GTOKEN: OK');
})();
