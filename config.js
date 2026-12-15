// Configurazione pubblica dell'app (nessun segreto: con OAuth PKCE la "App key" Dropbox può stare qui).
self.IDEE_CONFIG = {
  dropboxAppKey: '55z841l2zpkn5z8',
  // Google Drive: identificativo pubblico «Client ID» (mai il «client secret»). Vuoto = Google Drive non ancora attivo.
  googleClientId: '751496170280-bsnrvt47q58ngq1mh2uldlcek1ncsqg6.apps.googleusercontent.com',
  // Google vuole il «client secret»: l'accesso passa dal server dei promemoria, che lo custodisce (segreto su Cloudflare)
  googleTokenUrl: 'https://idee-promemoria.idee-instores.workers.dev/gtoken',
  // server promemoria (server/worker.js su Cloudflare) e chiave pubblica VAPID
  pushServer: 'https://idee-promemoria.idee-instores.workers.dev',
  vapidPublic: 'BMmie1ejDqQPMUf-NFxOo1U-ekMxr_fe0DtC1LO5uVoCWdpoE55JGDsOWP6hUg2s_z13l6c3Rvp9JPGICkzaDmI',
};
