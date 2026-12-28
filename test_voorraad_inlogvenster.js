// Proef in een nabootsing: het venster "Wie ben jij vandaag?" met "Nog geen medewerkers"
// na een verlopen sessie (gemeld door Gian op 27-12 en 28-12-2026).
//
// Gebruik:  node test_voorraad_inlogvenster.js <pad naar voorraad-app_2.html>
// Nodig:    npm i jsdom
//
// De nabootsing speelt de inlogdienst en de database na:
//   - een geldig toegangsbewijs  -> 200 met gegevens
//   - de openbare sleutel als bewijs (niet ingelogd) -> 200 met een LEGE lijst
//     (zo antwoordt het echte project: recht om te lezen, maar geen rijen; gemeten 28-12-2026)
//   - een verlopen bewijs -> 401
//   - een ingetrokken verversbewijs -> 400
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const file = process.argv[2];
if (!file) { console.error('Geef het pad naar voorraad-app_2.html mee.'); process.exit(2); }
const html = fs.readFileSync(path.resolve(file), 'utf8');
const SUPA_KEY = (html.match(/const SUPA_KEY\s*=\s*'([^']+)'/) || [])[1];
if (!SUPA_KEY) { console.error('SUPA_KEY niet gevonden in het bestand.'); process.exit(2); }

const EMPLOYEES = [
  { id: 1, name: 'Gian', active: true, is_owner: true },
  { id: 2, name: 'Max', active: true, is_owner: true },
  { id: 3, name: 'Bjorn', active: true, is_owner: false },
  { id: 4, name: 'Jens', active: true, is_owner: false },
];
const DATA = {
  employees: EMPLOYEES,
  categories: [{ name: 'Verf' }],
  suppliers: [{ id: 1, name: 'Bock' }],
  products: [{ id: 1, name: 'Maskeerpapier 30 cm rol', stock: 10, min_stock: 12, unit: 'rol', category: 'Verf', active: true }],
  projects: [], history: [], buses: [], bus_stock: [], bus_targets: [],
};

const wacht = (ms) => new Promise((r) => setTimeout(r, ms));
let goed = 0, fout = 0;
function check(naam, voorwaarde, extra) {
  if (voorwaarde) { goed++; console.log('  goed  ' + naam); }
  else { fout++; console.log('  FOUT  ' + naam + (extra ? '  [' + extra + ']' : '')); }
}

// Eén nagebootste telefoon. opties: { auth, owner, netwerkStuk }
function maakTelefoon(opties) {
  const log = { anoniemeLeesvragen: 0, leesvragen: 0, verversingen: 0, inlogs: 0 };
  const server = { geldigeBewijzen: new Set(['AT-geldig']), geldigeVerversbewijzen: new Set(['RT-geldig']), netwerkStuk: !!opties.netwerkStuk, teller: 0 };
  const antwoord = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) });

  async function fetchNa(url, o) {
    o = o || {};
    url = String(url);
    if (server.netwerkStuk) throw new TypeError('Load failed');
    const h = o.headers || {};
    const bewijs = String(h.Authorization || h.authorization || '').replace(/^Bearer /, '');
    if (url.includes('/auth/v1/token?grant_type=refresh_token')) {
      log.verversingen++;
      const b = JSON.parse(o.body || '{}');
      if (!server.geldigeVerversbewijzen.has(b.refresh_token)) return antwoord(400, { error_code: 'refresh_token_not_found' });
      server.teller++;
      const at = 'AT-ververst-' + server.teller; server.geldigeBewijzen.add(at);
      return antwoord(200, { access_token: at, refresh_token: b.refresh_token, expires_in: 3600, user: { email: 'administratie@ernes.nl' } });
    }
    if (url.includes('/auth/v1/token?grant_type=password')) {
      log.inlogs++;
      const b = JSON.parse(o.body || '{}');
      if (b.password !== 'goed-wachtwoord') return antwoord(400, { error_code: 'invalid_credentials' });
      server.teller++;
      const at = 'AT-inlog-' + server.teller, rt = 'RT-inlog-' + server.teller;
      server.geldigeBewijzen.add(at); server.geldigeVerversbewijzen.add(rt);
      return antwoord(200, { access_token: at, refresh_token: rt, expires_in: 3600, user: { email: b.email } });
    }
    if (url.includes('/auth/v1/')) return antwoord(204, {});
    if (url.includes('/rest/v1/')) {
      if ((o.method || 'GET') !== 'GET') return antwoord(server.geldigeBewijzen.has(bewijs) ? 201 : 401, []);
      log.leesvragen++;
      const tabel = url.split('/rest/v1/')[1].split('?')[0];
      if (bewijs === SUPA_KEY) { log.anoniemeLeesvragen++; return antwoord(200, []); }
      if (!server.geldigeBewijzen.has(bewijs)) return antwoord(401, { message: 'JWT expired' });
      return antwoord(200, DATA[tabel] || []);
    }
    return antwoord(404, {});
  }

  const vc = new VirtualConsole(); // slikt console-uitvoer van de app
  const dom = new JSDOM(html, {
    url: 'https://gianernes.github.io/voorraad-app/voorraad-app_2.html',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(w) {
      w.fetch = fetchNa;
      w.confirm = () => true;
      w.alert = () => {};
      w.scrollTo = () => {};
      if (opties.auth === 'verlopen') w.localStorage.setItem('voorraad_auth_v1', JSON.stringify({ access_token: 'AT-oud', refresh_token: 'RT-ingetrokken', expires_at: Math.floor(Date.now() / 1000) - 86400 }));
      if (opties.auth === 'geldig') w.localStorage.setItem('voorraad_auth_v1', JSON.stringify({ access_token: 'AT-geldig', refresh_token: 'RT-geldig', expires_at: Math.floor(Date.now() / 1000) + 3000 }));
      // Bewijs dat nog niet verlopen lijkt, maar op de server al is ingetrokken en niet te verversen is.
      if (opties.auth === 'ingetrokken') w.localStorage.setItem('voorraad_auth_v1', JSON.stringify({ access_token: 'AT-ingetrokken', refresh_token: 'RT-ingetrokken', expires_at: Math.floor(Date.now() / 1000) + 3000 }));
      if (opties.owner) w.localStorage.setItem('ernes_owner_remember_v1', JSON.stringify({ id: 1, name: 'Gian' }));
    },
  });
  const w = dom.window, d = w.document;
  const t = {
    w, d, log, server,
    vensterOpen: () => d.getElementById('modal-employee').classList.contains('open'),
    vensterTekst: () => d.getElementById('emp-list').textContent,
    vensterNamen: () => Array.from(d.querySelectorAll('#emp-list button')).map((b) => b.textContent.replace('👤', '').trim()),
    inlogschermOpen: () => d.getElementById('login-screen').classList.contains('show'),
    inlogMelding: () => d.getElementById('login-error').textContent,
    huidige: () => w.sessionStorage.getItem('ernes_employee') || '',
    laadschermTekst: () => d.getElementById('loading-screen').textContent,
    laadschermZichtbaar: () => d.getElementById('loading-screen').style.display !== 'none',
    async login() {
      d.getElementById('login-email').value = 'administratie@ernes.nl';
      d.getElementById('login-password').value = 'goed-wachtwoord';
      await w.loginSubmit();
      await wacht(300);
    },
    sluit: () => w.close(),
  };
  return t;
}

(async () => {
  console.log('Bestand: ' + file + ' (versie ' + ((html.match(/const APP_VERSION\s*=\s*'([^']+)'/) || [])[1]) + ')');

  // ── A. Het gemelde geval: telefoon van een onthouden eigenaar, sessie op de server ingetrokken ──
  console.log('\nA. Onthouden eigenaar, sessie ingetrokken (het geval van 28-12)');
  let t = maakTelefoon({ auth: 'verlopen', owner: true });
  await wacht(6500); // de vangnet-poll loopt elke 5 seconden
  check('A1 inlogscherm staat open', t.inlogschermOpen());
  check('A2 melding "Je sessie is verlopen"', /sessie is verlopen/i.test(t.inlogMelding()), t.inlogMelding());
  check('A3 geen leesvraag met de openbare sleutel als bewijs', t.log.anoniemeLeesvragen === 0, 'aantal: ' + t.log.anoniemeLeesvragen);
  check('A4 venster "Wie ben jij vandaag?" staat niet open achter het inlogscherm', !t.vensterOpen());
  check('A5 geen paneel "Verbindingsfout" achter het inlogscherm', !/Verbindingsfout/.test(t.laadschermTekst()));
  await t.login();
  check('A6 na inloggen: inlogscherm dicht', !t.inlogschermOpen());
  check('A7 na inloggen: eigenaar Gian herkend', t.huidige() === 'Gian', t.huidige());
  check('A8 na inloggen: venster "Wie ben jij vandaag?" staat NIET open', !t.vensterOpen(), t.vensterTekst());
  check('A9 na inloggen: laadscherm weg', !t.laadschermZichtbaar());
  check('A10 gegevens geladen (4 medewerkers in de app)', t.w.eval('db.employees.length') === 4);
  t.sluit();

  // ── B. Telefoon van een van de mannen: geen onthouden eigenaar, sessie ingetrokken ──
  console.log('\nB. Geen onthouden eigenaar, sessie ingetrokken (telefoon van de mannen)');
  t = maakTelefoon({ auth: 'verlopen', owner: false });
  await wacht(6500);
  check('B1 inlogscherm staat open', t.inlogschermOpen());
  check('B2 geen leesvraag met de openbare sleutel', t.log.anoniemeLeesvragen === 0, 'aantal: ' + t.log.anoniemeLeesvragen);
  check('B3 venster staat niet open achter het inlogscherm', !t.vensterOpen());
  await t.login();
  check('B4 na inloggen: venster open (naam kiezen is hier juist)', t.vensterOpen());
  check('B5 venster toont de vier namen', t.vensterNamen().join(',') === 'Bjorn,Gian,Jens,Max' || t.vensterNamen().length === 4, t.vensterNamen().join(','));
  check('B6 venster toont niet "Nog geen medewerkers"', !/Nog geen medewerkers/.test(t.vensterTekst()));
  t.sluit();

  // ── C. Bewijs lijkt nog geldig, maar is op de server ingetrokken (binnen het uur na de wissel) ──
  console.log('\nC. Bewijs nog niet verlopen op de telefoon, wel ingetrokken op de server');
  t = maakTelefoon({ auth: 'ingetrokken', owner: true });
  await wacht(6500);
  check('C1 inlogscherm staat open', t.inlogschermOpen());
  check('C2 geen leesvraag met de openbare sleutel', t.log.anoniemeLeesvragen === 0, 'aantal: ' + t.log.anoniemeLeesvragen);
  check('C3 venster staat niet open achter het inlogscherm', !t.vensterOpen());
  await t.login();
  check('C4 na inloggen: Gian herkend, venster dicht', t.huidige() === 'Gian' && !t.vensterOpen(), t.huidige() + ' / ' + t.vensterTekst());
  t.sluit();

  // ── D. Gewoon gebruik blijft gelijk ──
  console.log('\nD. Gewoon gebruik: geldige sessie');
  t = maakTelefoon({ auth: 'geldig', owner: true });
  await wacht(800);
  check('D1 eigenaar met geldige sessie: geen inlogscherm, geen venster, Gian herkend', !t.inlogschermOpen() && !t.vensterOpen() && t.huidige() === 'Gian');
  // Vrijwillig wisselen: het venster mag door een laadronde niet dichtklappen.
  t.w.openEmployeePicker(false);
  await t.w.loadAll(); await wacht(100);
  check('D2 venster "Wissel van medewerker" blijft open tijdens een laadronde', t.vensterOpen() && /Wissel/.test(t.d.getElementById('emp-modal-title').textContent));
  t.sluit();
  t = maakTelefoon({ auth: 'geldig', owner: false });
  await wacht(800);
  check('D3 medewerker met geldige sessie: venster open met vier namen', t.vensterOpen() && t.vensterNamen().length === 4, t.vensterTekst());
  t.w.pickEmployee('Bjorn'); await wacht(100);
  check('D4 naam kiezen sluit het venster', !t.vensterOpen() && t.huidige() === 'Bjorn');
  t.sluit();
  t = maakTelefoon({ auth: null, owner: false });
  await wacht(6500);
  check('D5 nooit ingelogd: inlogscherm, geen enkele leesvraag', t.inlogschermOpen() && t.log.leesvragen === 0, 'leesvragen: ' + t.log.leesvragen);
  await t.login();
  check('D6 eerste inlog: venster met vier namen', t.vensterOpen() && t.vensterNamen().length === 4);
  t.sluit();

  // ── E. Een echte verbindingsfout blijft een verbindingsfout ──
  console.log('\nE. Geen verbinding, wel ingelogd');
  t = maakTelefoon({ auth: 'geldig', owner: true, netwerkStuk: true });
  await wacht(800);
  check('E1 paneel "Verbindingsfout" met knop Opnieuw proberen', /Verbindingsfout/.test(t.laadschermTekst()) && /Opnieuw proberen/.test(t.laadschermTekst()));
  check('E2 geen inlogscherm (de sessie is niet het probleem)', !t.inlogschermOpen());
  t.server.netwerkStuk = false;
  await t.w.loadAll(); await wacht(200);
  check('E3 na herstel van de verbinding: geladen, Gian herkend, geen venster', !t.laadschermZichtbaar() && t.huidige() === 'Gian' && !t.vensterOpen());
  t.sluit();

  // ── F. Sessie vervalt terwijl de app open staat ──
  console.log('\nF. Sessie wordt ingetrokken terwijl de app open staat');
  t = maakTelefoon({ auth: 'geldig', owner: true });
  await wacht(800);
  t.server.geldigeBewijzen.clear(); t.server.geldigeVerversbewijzen.clear();
  t.w.eval('lastFullLoad = 1'); // dwingt de poll tot een volledige ronde
  await wacht(11500); // twee pollrondes: de eerste merkt de 401, de tweede mag niet anoniem laden
  check('F1 inlogscherm verschijnt', t.inlogschermOpen());
  check('F2 geen leesvraag met de openbare sleutel', t.log.anoniemeLeesvragen === 0, 'aantal: ' + t.log.anoniemeLeesvragen);
  check('F3 de gegevens in de app zijn niet leeggemaakt', t.w.eval('db.employees.length') === 4, 'aantal: ' + t.w.eval('db.employees.length'));
  check('F4 geen venster "Wie ben jij vandaag?"', !t.vensterOpen());
  await t.login();
  check('F5 na inloggen: Gian herkend, venster dicht, gegevens er', t.huidige() === 'Gian' && !t.vensterOpen() && t.w.eval('db.employees.length') === 4);
  t.sluit();

  console.log('\nUitkomst: ' + goed + ' goed, ' + fout + ' fout.');
  process.exit(fout ? 1 : 0);
})().catch((e) => { console.error('Proef zelf mislukt:', e); process.exit(2); });
