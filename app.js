/* Noi: l'app di Antonella e Andrea */
(function () {
  'use strict';

  // ---------- utilità ----------
  var MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  var MSHORT = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
  var DAYS = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  var NAME = { antonella: 'Antonella', andrea: 'Andrea' };
  var DAY_MS = 86400000;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function keyOf(dt) { return dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate()); }
  function parse(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function today() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
  function todayKey() { return keyOf(today()); }
  function addDays(dt, n) { return new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + n); }
  function daysBetween(a, b) { return Math.round((b - a) / DAY_MS); }
  function num(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function fmtDay(s) { var d = parse(s); return d.getDate() + ' ' + MONTHS[d.getMonth()]; }
  function fmtRange(a, b) {
    var x = parse(a), y = parse(b);
    if (a === b) return x.getDate() + ' ' + MSHORT[x.getMonth()];
    if (x.getMonth() === y.getMonth() && x.getFullYear() === y.getFullYear()) return x.getDate() + '–' + y.getDate() + ' ' + MSHORT[x.getMonth()];
    return x.getDate() + ' ' + MSHORT[x.getMonth()] + ' – ' + y.getDate() + ' ' + MSHORT[y.getMonth()];
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function uid() { return (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2)); }
  function haversine(a, b) {
    var R = 6371, toR = Math.PI / 180;
    var dLat = (b.lat - a.lat) * toR, dLon = (b.lon - a.lon) * toR;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  function geocode(q) {
    var url = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=it&q=' + encodeURIComponent(q);
    return fetch(url, { headers: { 'Accept': 'application/json' } }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.length) return null;
      return { lat: +j[0].lat, lon: +j[0].lon };
    }).catch(function () { return null; });
  }
  function shrinkImage(file) {
    return new Promise(function (resolve) {
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        var max = 1600, w = img.naturalWidth, h = img.naturalHeight;
        var k = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas');
        c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { resolve(b || file); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }

  // ---------- icone ----------
  function ic(path, size) { return '<svg aria-hidden="true" width="' + (size || 22) + '" height="' + (size || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg>'; }
  var I = {
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
    pin: '<path d="M12 21s-6-5.3-6-11a6 6 0 0 1 12 0c0 5.7-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    left: '<path d="M15 6l-6 6 6 6"/>',
    right: '<path d="M9 6l6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    photo: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 8"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/>'
  };

  // ---------- dati: Supabase o modalità prova ----------
  var cfg = window.NOI_CONFIG || {};
  var DEMO = /[?&]demo\b/.test(location.search) || !cfg.supabaseUrl || !cfg.supabaseKey;
  var sb = (!DEMO && window.supabase) ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null;

  var Demo = (function () {
    var me = { id: 'u-anto', email: 'antonella@esempio.it' };
    var t = today();
    function k(n) { return keyOf(addDays(t, n)); }
    var data = {
      profiles: [{ id: 'u-anto', name: 'Antonella' }, { id: 'u-andrea', name: 'Andrea' }],
      settings: { met: '2025-06-28', engaged: '2025-12-28', homeA: { city: 'Roma', lat: 41.9028, lon: 12.4964 }, homeB: { city: 'Milano', lat: 45.4642, lon: 9.19 } },
      meetings: [
        { id: uid(), title: 'Weekend a Firenze', date_from: k(-88), date_to: k(-86), host: 'trip', place: 'Firenze', lat: 43.7696, lon: 11.2558, km: 560, memory: 'Gelato sul Ponte Vecchio e tramonto da Piazzale Michelangelo.', photos: [] },
        { id: uid(), title: 'Weekend da Andrea', date_from: k(-67), date_to: k(-65), host: 'andrea', km: 1150, memory: 'Navigli al tramonto e una pizza sul divano.', photos: [] },
        { id: uid(), title: 'Napoli', date_from: k(-18), date_to: k(-16), host: 'trip', place: 'Napoli', lat: 40.8518, lon: 14.2681, km: 1640, memory: '', photos: [] },
        { id: uid(), title: 'Weekend insieme', date_from: k(-10), date_to: k(-7), host: 'antonella', km: 1150, memory: 'Abbiamo fatto l’albero insieme.', photos: [] },
        { id: uid(), title: 'Natale insieme', date_from: k(9), date_to: k(13), host: 'andrea', km: 1150, memory: '', photos: [] }
      ],
      busy: [
        { id: uid(), who: 'andrea', title: 'Riunione', day: k(0), time: '18:00' },
        { id: uid(), who: 'antonella', title: 'Cena con le amiche', day: k(2), time: '20:30' }
      ],
      todos: [
        { id: uid(), text: 'Weekend a Parigi', cat: 'Viaggi', done: false },
        { id: uid(), text: 'Serata film horror', cat: 'Film', done: true }
      ],
      scratch: [
        { id: uid(), day: k(-9), game: 'Miliardario', price: 5, win: 10, who: 'antonella' },
        { id: uid(), day: k(-9), game: 'Turista per sempre', price: 5, win: 0, who: 'andrea' },
        { id: uid(), day: k(-17), game: 'Miliardario', price: 5, win: 0, who: 'andrea' },
        { id: uid(), day: k(-17), game: 'Turista per sempre', price: 5, win: 5, who: 'antonella' }
      ],
      notes: [
        { id: uid(), author: 'u-andrea', unlock_date: k(0), body: 'Buongiorno amore, manca sempre meno!' },
        { id: uid(), author: 'u-andrea', unlock_date: k(-1), body: 'Ti penso.' },
        { id: uid(), author: 'u-andrea', unlock_date: k(3), body: 'segreto' },
        { id: uid(), author: 'u-anto', unlock_date: k(1), body: 'Domani è un giorno in meno.' }
      ]
    };
    function clone(x) { return JSON.parse(JSON.stringify(x)); }
    return {
      session: function () { return Promise.resolve(me); },
      onAuth: function () {},
      signIn: function () { return Promise.resolve({}); },
      signUp: function () { return Promise.resolve({}); },
      signOut: function () { toast('Nella prova non si esce'); return Promise.resolve(); },
      takenNames: function () { return Promise.resolve(data.profiles.map(function (p) { return p.name; })); },
      join: function () { return Promise.resolve(); },
      loadAll: function () {
        var tk = todayKey();
        return Promise.resolve({
          profiles: clone(data.profiles), settings: clone(data.settings),
          meetings: clone(data.meetings), busy: clone(data.busy), todos: clone(data.todos), scratch: clone(data.scratch),
          notes: clone(data.notes.filter(function (n) { return n.author === me.id || n.unlock_date <= tk; })),
          locked: data.notes.filter(function (n) { return n.author !== me.id && n.unlock_date > tk; }).map(function (n) { return { id: n.id, unlock_date: n.unlock_date }; })
        });
      },
      save: function (table, row) {
        var list = data[table];
        if (!row.id) { row.id = uid(); if (table === 'notes') row.author = me.id; list.push(row); }
        else { var i = list.findIndex(function (r) { return r.id === row.id; }); if (i >= 0) list[i] = Object.assign(list[i], row); else list.push(row); }
        return Promise.resolve(clone(row));
      },
      remove: function (table, id) { data[table] = data[table].filter(function (r) { return r.id !== id; }); return Promise.resolve(); },
      saveSettings: function (v) { data.settings = clone(v); return Promise.resolve(); },
      upload: function (blob) { return Promise.resolve('demo:' + URL.createObjectURL(blob)); },
      photoUrls: function (paths) { var m = {}; paths.forEach(function (p) { m[p] = p.slice(5); }); return Promise.resolve(m); },
      removePhotos: function () { return Promise.resolve(); }
    };
  })();

  var Live = {
    session: function () { return sb.auth.getSession().then(function (r) { return r.data.session ? r.data.session.user : null; }); },
    onAuth: function (fn) { sb.auth.onAuthStateChange(function (ev, s) { fn(ev, s ? s.user : null); }); },
    signIn: function (email, pw) { return sb.auth.signInWithPassword({ email: email, password: pw }).then(function (r) { if (r.error) throw r.error; return r.data; }); },
    signUp: function (email, pw) {
      return sb.auth.signUp({ email: email, password: pw, options: { emailRedirectTo: location.origin + location.pathname } })
        .then(function (r) { if (r.error) throw r.error; return r.data; });
    },
    signOut: function () { return sb.auth.signOut(); },
    takenNames: function () { return sb.rpc('taken_names').then(function (r) { if (r.error) throw r.error; return (r.data || []).map(function (x) { return typeof x === 'string' ? x : x.taken_names; }); }); },
    join: function (userId, name) { return sb.from('profiles').insert({ id: userId, name: name }).then(function (r) { if (r.error) throw r.error; }); },
    loadAll: function () {
      function q(p) { return p.then(function (r) { if (r.error) throw r.error; return r.data; }); }
      return Promise.all([
        q(sb.from('profiles').select('id,name')),
        q(sb.from('settings').select('value').eq('key', 'coppia').maybeSingle()),
        q(sb.from('meetings').select('*').order('date_from')),
        q(sb.from('busy').select('*').order('day')),
        q(sb.from('todos').select('*').order('created_at')),
        q(sb.from('notes').select('*').order('unlock_date')),
        q(sb.rpc('locked_notes')),
        sb.from('scratch').select('*').order('day', { ascending: false }).order('created_at').then(function (r) { return r.error ? null : r.data; })
      ]).then(function (r) {
        return { profiles: r[0] || [], settings: (r[1] && r[1].value) || {}, meetings: r[2] || [], busy: r[3] || [], todos: r[4] || [], notes: r[5] || [], locked: r[6] || [], scratch: r[7] || [], scratchMissing: r[7] === null };
      });
    },
    save: function (table, row) {
      var p = row.id ? sb.from(table).update(row).eq('id', row.id).select().single() : sb.from(table).insert(row).select().single();
      return p.then(function (r) { if (r.error) throw r.error; return r.data; });
    },
    remove: function (table, id) { return sb.from(table).delete().eq('id', id).then(function (r) { if (r.error) throw r.error; }); },
    saveSettings: function (v) { return sb.from('settings').upsert({ key: 'coppia', value: v, updated_at: new Date().toISOString() }).then(function (r) { if (r.error) throw r.error; }); },
    upload: function (blob) {
      var path = uid() + '.jpg';
      return sb.storage.from('ricordi').upload(path, blob, { contentType: 'image/jpeg' }).then(function (r) { if (r.error) throw r.error; return path; });
    },
    photoUrls: function (paths) {
      if (!paths.length) return Promise.resolve({});
      return sb.storage.from('ricordi').createSignedUrls(paths, 60 * 60 * 24).then(function (r) {
        var m = {}; (r.data || []).forEach(function (x) { if (x.signedUrl) m[x.path] = x.signedUrl; }); return m;
      });
    },
    removePhotos: function (paths) { return paths.length ? sb.storage.from('ricordi').remove(paths) : Promise.resolve(); }
  };
  var DB = DEMO ? Demo : Live;

  // ---------- stato ----------
  var S = {
    user: null, me: null, data: null, urls: {},
    tab: 'home', month: null, sel: todayKey(),
    trips: 'map', cat: 'Tutto', list: 'todo', openNote: null, place: null,
    authMode: 'in', authErr: '', authInfo: '', busyUI: false
  };
  function meKey() { return S.me ? S.me.name.toLowerCase() : 'antonella'; }
  function other() { return meKey() === 'antonella' ? 'andrea' : 'antonella'; }
  var seenNotes = JSON.parse(localStorage.getItem('noi-letti') || '[]');
  function markSeen(id) { if (seenNotes.indexOf(id) < 0) { seenNotes.push(id); localStorage.setItem('noi-letti', JSON.stringify(seenNotes)); } }

  // ---------- calcoli ----------
  function meetings() { return (S.data.meetings || []).slice().sort(function (a, b) { return a.date_from < b.date_from ? -1 : 1; }); }
  function homes() { var s = S.data.settings || {}; return { antonella: s.homeA, andrea: s.homeB }; }
  function placeName(m) { var h = homes(); if (m.host === 'trip') return m.place || 'In viaggio'; var c = h[m.host]; return c && c.city ? c.city : 'da ' + NAME[m.host]; }
  function whereText(m) { return m.host === 'trip' ? 'in viaggio' + (m.place ? ' a ' + m.place : '') : 'da ' + NAME[m.host]; }
  function suggestKm(host) {
    var h = homes();
    if (host === 'trip' || !h.antonella || !h.andrea || h.antonella.lat == null || h.andrea.lat == null) return 0;
    return Math.round(haversine(h.antonella, h.andrea) * 1.25) * 2;
  }
  function kmOfMonth(y, mo) {
    var tk = todayKey();
    return meetings().filter(function (m) { var d = parse(m.date_from); return d.getFullYear() === y && d.getMonth() === mo && m.date_from <= tk; })
      .reduce(function (t, m) { return t + (+m.km || 0); }, 0);
  }
  function received() { var myId = S.user && S.user.id; return (S.data.notes || []).filter(function (n) { return n.author !== myId; }); }
  function written() { var myId = S.user && S.user.id; return (S.data.notes || []).filter(function (n) { return n.author === myId; }); }

  // ---------- rendering ----------
  var app = document.getElementById('app');
  var map = null;

  function render() {
    if (map) { map.remove(); map = null; }
    if (!S.user) return renderAuth();
    if (!S.me) return renderJoin();
    if (!S.data) { app.innerHTML = '<div class="splash"><div class="logo">Noi</div></div>'; return; }
    var body = { home: vHome, cal: vCal, trips: vTrips, notes: vNotes, list: vList }[S.tab]();
    var tabs = [['home', 'Noi', I.heart], ['cal', 'Calendario', I.cal], ['trips', 'Viaggi', I.pin], ['notes', 'Bigliettini', I.mail], ['list', 'Insieme', I.list]];
    var scroll = app.querySelector('main') ? app.querySelector('main').scrollTop : 0;
    var keepScroll = render._tab === S.tab;
    render._tab = S.tab;
    app.innerHTML = '<div class="screen"><main>' + body + '</main><nav class="tabs">' + tabs.map(function (t) {
      return '<button data-a="tab" data-v="' + t[0] + '" class="' + (S.tab === t[0] ? 'on' : '') + '"' + (S.tab === t[0] ? ' aria-current="page"' : '') + '>' + ic(t[2], 24) + t[1] + '</button>';
    }).join('') + '</nav></div>';
    if (keepScroll) app.querySelector('main').scrollTop = scroll;
    if (S.tab === 'trips' && S.trips === 'map') initMap();
  }

  function renderAuth() {
    var up = S.authMode === 'up';
    app.innerHTML = '<div class="auth">' +
      '<div class="logo">Noi</div>' +
      '<p class="muted" style="text-align:center;margin:0">Lo spazio di Antonella e Andrea</p>' +
      '<div class="seg"><button data-a="authmode" data-v="in" class="' + (!up ? 'on' : '') + '">Entra</button><button data-a="authmode" data-v="up" class="' + (up ? 'on' : '') + '">Crea account</button></div>' +
      '<form id="authform" class="stack">' +
      '<label class="field">Email<input type="email" name="email" autocomplete="email" required></label>' +
      '<label class="field">Password<input type="password" name="pw" minlength="6" autocomplete="' + (up ? 'new-password' : 'current-password') + '" required>' + (up ? '<span class="hint">Almeno 6 caratteri.</span>' : '') + '</label>' +
      (S.authErr ? '<div class="err">' + esc(S.authErr) + '</div>' : '') +
      (S.authInfo ? '<div class="card pad small">' + esc(S.authInfo) + '</div>' : '') +
      '<button class="btn primary block" type="submit"' + (S.busyUI ? ' disabled' : '') + '>' + (up ? 'Crea account' : 'Entra') + '</button>' +
      '</form></div>';
  }

  function renderJoin() {
    app.innerHTML = '<div class="auth"><div class="logo">Noi</div><div class="splash" style="height:auto"><p class="muted">Un attimo…</p></div></div>';
    DB.takenNames().then(function (taken) {
      var both = taken.length >= 2;
      app.innerHTML = '<div class="auth"><div class="logo">Noi</div>' +
        (both ? '<p style="text-align:center">Questa app è già di Antonella e Andrea.</p><button class="btn ghost block" data-a="logout">Esci</button>' :
          '<h1 style="text-align:center">Chi sei?</h1><div class="choices" style="grid-template-columns:1fr 1fr">' +
          ['Antonella', 'Andrea'].map(function (n) { return '<button data-a="join" data-v="' + n + '"' + (taken.indexOf(n) >= 0 ? ' disabled' : '') + ' style="min-height:64px;font-size:17px">' + n + '</button>'; }).join('') +
          '</div><p class="muted small" style="text-align:center">Si sceglie una volta sola.</p><button class="btn ghost block" data-a="logout">Esci</button>') + '</div>';
    }).catch(function (e) { app.innerHTML = '<div class="auth"><p class="err">Errore: ' + esc(e.message) + '</p><button class="btn ghost" data-a="logout">Esci</button></div>'; });
  }

  function vHome() {
    var t = today(), tk = todayKey(), now = new Date();
    var ms = meetings();
    var current = ms.find(function (m) { return m.date_from <= tk && m.date_to >= tk; });
    var next = ms.find(function (m) { return m.date_from > tk; });
    var past = ms.filter(function (m) { return m.date_from <= tk; });
    var st = S.data.settings || {};
    var hero;
    if (current) {
      var left = daysBetween(t, parse(current.date_to));
      hero = '<div class="hero"><div class="lbl">Siete insieme!</div>' +
        (left === 0 ? '<div class="unit" style="font-size:34px;margin:4px 0">Ultimo giorno insieme</div>' : '<div class="row" style="align-items:baseline;gap:10px"><span class="big">' + (left + 1) + '</span><span class="unit">giorni ancora</span></div>') +
        '<hr><div class="between"><div><div style="font-weight:600;font-size:16px">' + esc(current.title) + '</div><div class="small" style="color:#C9D6F0;margin-top:2px">' + fmtRange(current.date_from, current.date_to) + '</div></div><span class="pill">' + cap(whereText(current)) + '</span></div></div>';
    } else if (next) {
      var diff = Math.max(0, parse(next.date_from) - now);
      var dd = Math.floor(diff / DAY_MS), hh = Math.floor(diff / 3600000) % 24;
      hero = '<div class="hero"><div class="lbl">Ci vediamo tra</div>' +
        '<div class="row" style="align-items:baseline;gap:10px"><span class="big">' + dd + '</span><span class="unit">' + (dd === 1 ? 'giorno' : 'giorni') + '</span></div>' +
        '<div class="small" style="color:#C9D6F0">e ' + plural(hh, 'ora', 'ore') + '</div>' +
        '<hr><div class="between"><div><div style="font-weight:600;font-size:16px">' + esc(next.title) + '</div><div class="small" style="color:#C9D6F0;margin-top:2px">' + fmtRange(next.date_from, next.date_to) + '</div></div><span class="pill">' + cap(whereText(next)) + '</span></div></div>';
    } else {
      hero = '<div class="hero"><div class="lbl">Quando vi rivedete?</div><div class="unit" style="margin:6px 0 10px">Segnate il prossimo incontro</div><button class="btn rose" data-a="newmeet" style="align-self:flex-start">' + ic(I.plus, 18) + 'Aggiungi</button></div>';
    }
    var engaged = st.engaged ? parse(st.engaged) : null;
    var met = st.met ? parse(st.met) : null;
    var daysEng = engaged && engaged <= t ? daysBetween(engaged, t) : 0;
    var annivCard = '', metCard = '';
    if (engaged) {
      var na = new Date(t.getFullYear(), engaged.getMonth(), engaged.getDate());
      if (na < t) na = new Date(t.getFullYear() + 1, engaged.getMonth(), engaged.getDate());
      var yrs = na.getFullYear() - engaged.getFullYear(), inD = daysBetween(t, na);
      var txt = yrs <= 0 ? 'tra ' + plural(daysBetween(t, engaged), 'giorno', 'giorni') : inD === 0 ? 'Oggi! ' + plural(yrs, 'anno', 'anni') + ' insieme' : plural(yrs, 'anno', 'anni') + ' tra ' + plural(inD, 'giorno', 'giorni');
      annivCard = '<div style="background:#FCE3E1;border-radius:18px;padding:14px"><div class="tiny" style="color:#8A2238;font-weight:500">Fidanzati dal</div><div class="serif" style="font-size:21px;font-weight:600;margin-top:4px;color:#3A1220">' + fmtDay(st.engaged) + '</div><div class="tiny" style="color:#8A2238;margin-top:2px">' + txt + '</div></div>';
    }
    if (met) {
      metCard = '<div class="card" style="padding:14px"><div class="tiny muted" style="font-weight:500">Ci siamo conosciuti</div><div class="serif" style="font-size:21px;font-weight:600;margin-top:4px">' + fmtDay(st.met) + '</div><div class="tiny muted" style="margin-top:2px">' + met.getFullYear() + ' · ' + num(Math.max(0, daysBetween(met, t))) + ' giorni fa</div></div>';
    }
    // bigliettino
    var rec = received();
    var todayNote = rec.filter(function (n) { return n.unlock_date === tk; })[0];
    var unread = rec.filter(function (n) { return seenNotes.indexOf(n.id) < 0; });
    var locked = S.data.locked || [];
    var noteCard;
    if (todayNote || unread.length) {
      var n0 = todayNote || unread[unread.length - 1];
      noteCard = cardNote(seenNotes.indexOf(n0.id) < 0 ? 'Un bigliettino per te' : 'Il bigliettino di oggi', 'Da ' + nameOf(n0.author), 'Apri', 'opennote', n0.id);
    } else if (locked.length) {
      noteCard = cardNote(plural(locked.length, 'bigliettino ti aspetta', 'bigliettini ti aspettano'), 'Il prossimo si apre il ' + fmtDay(locked[0].unlock_date), 'Vedi', 'tab', 'notes');
    } else {
      noteCard = cardNote('Scrivi un bigliettino', 'Per ' + NAME[other()] + ', da aprire il giorno che scegli tu', 'Scrivi', 'newnote', '');
    }
    return '<div class="stack">' +
      '<div class="between"><div><div class="small muted" style="font-weight:500">Oggi, ' + DAYS[t.getDay()] + ' ' + t.getDate() + ' ' + MONTHS[t.getMonth()] + '</div><h1 style="font-size:30px;margin-top:4px">Antonella &amp; Andrea</h1></div>' +
      '<button class="icon-btn" data-a="settings" aria-label="Impostazioni">' + ic(I.gear, 20) + '</button></div>' +
      hero +
      '<div class="grid3">' +
      '<div class="stat"><div class="v">' + num(daysEng) + '</div><div class="l">giorni da fidanzati</div></div>' +
      '<div class="stat"><div class="v">' + past.length + '</div><div class="l">volte insieme</div></div>' +
      '<button class="stat" data-a="gocal"><div class="v">' + num(kmOfMonth(t.getFullYear(), t.getMonth())) + '</div><div class="l">km a ' + MONTHS[t.getMonth()] + '</div></button>' +
      '</div>' + noteCard +
      (annivCard || metCard ? '<div class="grid2">' + annivCard + metCard + '</div>' : '') +
      (DEMO ? '<div class="empty">Questa è una prova con dati di esempio: le modifiche non vengono salvate.</div>' : '') +
      '</div>';
  }
  function cardNote(title, sub, btn, action, v) {
    return '<div class="card pad row"><div style="width:48px;height:48px;border-radius:14px;background:#FCE3E1;color:#B3304A;display:flex;align-items:center;justify-content:center;flex-shrink:0">' + ic(I.mail, 24) + '</div>' +
      '<div class="grow"><div style="font-weight:600">' + esc(title) + '</div><div class="small muted" style="margin-top:2px">' + esc(sub) + '</div></div>' +
      '<button class="btn rose small" data-a="' + action + '" data-v="' + esc(v) + '">' + btn + '</button></div>';
  }
  function nameOf(userId) { var p = (S.data.profiles || []).find(function (x) { return x.id === userId; }); return p ? p.name : NAME[other()]; }

  function vCal() {
    var t = today(), tk = todayKey();
    if (!S.month) S.month = new Date(t.getFullYear(), t.getMonth(), 1);
    var y = S.month.getFullYear(), mo = S.month.getMonth();
    var mStart = keyOf(new Date(y, mo, 1)), mEndD = new Date(y, mo + 1, 0), mEnd = keyOf(mEndD);
    var ms = meetings();
    var inMonth = ms.filter(function (m) { return m.date_from <= mEnd && m.date_to >= mStart; });
    var mDays = 0;
    inMonth.forEach(function (m) { var a = m.date_from < mStart ? mStart : m.date_from, b = m.date_to > mEnd ? mEnd : m.date_to; mDays += daysBetween(parse(a), parse(b)) + 1; });
    var lead = (new Date(y, mo, 1).getDay() + 6) % 7;
    var cells = '';
    for (var i = 0; i < lead; i++) cells += '<div></div>';
    for (var d = 1; d <= mEndD.getDate(); d++) {
      var k = keyOf(new Date(y, mo, d));
      var hit = ms.find(function (m) { return k >= m.date_from && k <= m.date_to; });
      var dots = (S.data.busy || []).filter(function (b) { return b.day === k; }).slice(0, 3).map(function (b) { return '<i class="b-' + b.who.replace('antonella', 'anto') + '"></i>'; }).join('');
      var cls = 'day' + (hit ? ' m-' + hit.host.replace('antonella', 'anto') : '') + (k === S.sel ? ' sel' : k === tk ? ' today' : '');
      cells += '<button class="' + cls + '" data-a="sel" data-v="' + k + '" aria-label="' + d + ' ' + MONTHS[mo] + '"><span>' + d + '</span><span class="dots">' + dots + '</span></button>';
    }
    var selItems = '';
    ms.filter(function (m) { return S.sel >= m.date_from && S.sel <= m.date_to; }).forEach(function (m) {
      selItems += '<button class="item" data-a="editmeet" data-v="' + m.id + '"><div class="bar c-' + m.host.replace('antonella', 'anto') + '"></div><div class="grow"><div class="t">' + esc(m.title) + '</div><div class="s">' + fmtRange(m.date_from, m.date_to) + ' · ' + esc(whereText(m)) + '</div></div></button>';
    });
    (S.data.busy || []).filter(function (b) { return b.day === S.sel; }).sort(function (a, b) { return (a.time || '') < (b.time || '') ? -1 : 1; }).forEach(function (b) {
      selItems += '<button class="item" data-a="editbusy" data-v="' + b.id + '"><div class="dotk b-' + b.who.replace('antonella', 'anto') + '"></div><div class="grow"><div class="t">' + esc(b.title) + '</div><div class="s">Impegno di ' + NAME[b.who] + (b.time ? ' · ' + esc(b.time) : '') + '</div></div></button>';
    });
    var sd = parse(S.sel);
    var selLabel = (S.sel === tk ? 'Oggi, ' : cap(DAYS[sd.getDay()]) + ' ') + sd.getDate() + ' ' + MONTHS[sd.getMonth()];
    return '<div class="stack">' +
      '<div class="between"><h1>' + cap(MONTHS[mo]) + ' ' + y + '</h1><div class="row" style="gap:6px">' +
      '<button class="icon-btn" data-a="month" data-v="-1" aria-label="Mese precedente">' + ic(I.left, 18) + '</button>' +
      '<button class="icon-btn" data-a="month" data-v="1" aria-label="Mese successivo">' + ic(I.right, 18) + '</button></div></div>' +
      '<div class="grid3"><div class="stat dark"><div class="v">' + num(kmOfMonth(y, mo)) + '</div><div class="l">km nel mese</div></div>' +
      '<div class="stat"><div class="v">' + mDays + '</div><div class="l">giorni insieme</div></div>' +
      '<div class="stat"><div class="v">' + inMonth.length + '</div><div class="l">incontri</div></div></div>' +
      '<div class="cal"><div class="wd"><div>L</div><div>M</div><div>M</div><div>G</div><div>V</div><div>S</div><div>D</div></div><div class="days">' + cells + '</div></div>' +
      '<div class="legend"><span><i class="c-anto"></i>Da Antonella</span><span><i class="c-andrea"></i>Da Andrea</span><span><i class="c-trip"></i>In viaggio</span><span><i class="b-anto" style="width:8px;height:8px"></i>Impegno Antonella</span><span><i class="b-andrea" style="width:8px;height:8px"></i>Impegno Andrea</span></div>' +
      '<div class="between" style="margin-top:2px"><h2>' + selLabel + '</h2><button class="btn primary small" data-a="newmeet">' + ic(I.plus, 16) + 'Aggiungi</button></div>' +
      (selItems || '<div class="empty">Niente segnato in questo giorno.</div>') +
      '<h2 style="margin-top:8px">Incontri di ' + MONTHS[mo] + '</h2>' +
      (inMonth.length ? inMonth.map(function (m) {
        return '<button class="item" data-a="editmeet" data-v="' + m.id + '"><div class="bar c-' + m.host.replace('antonella', 'anto') + '"></div><div class="grow"><div class="t">' + esc(m.title) + '</div><div class="s">' + fmtRange(m.date_from, m.date_to) + ' · ' + esc(whereText(m)) + '</div></div><div class="small" style="font-weight:600;color:#23407A;white-space:nowrap">' + num(+m.km || 0) + ' km</div></button>';
      }).join('') : '<div class="small muted">Nessun incontro in questo mese.</div>') +
      '</div>';
  }

  function placesList() {
    var tk = todayKey(), h = homes(), P = {};
    function add(name, lat, lon, m, home) {
      if (lat == null || lon == null) return;
      var key = name.toLowerCase();
      if (!P[key]) P[key] = { name: name, lat: lat, lon: lon, visits: [], home: home || null };
      if (home) P[key].home = home;
      if (m) P[key].visits.push(m);
    }
    if (h.antonella && h.antonella.lat != null) add(h.antonella.city, h.antonella.lat, h.antonella.lon, null, 'antonella');
    if (h.andrea && h.andrea.lat != null) add(h.andrea.city, h.andrea.lat, h.andrea.lon, null, 'andrea');
    meetings().filter(function (m) { return m.date_from <= tk; }).forEach(function (m) {
      if (m.host === 'trip') add(m.place || 'Viaggio', m.lat, m.lon, m);
      else { var c = h[m.host]; if (c) add(c.city, c.lat, c.lon, m, m.host); }
    });
    return Object.keys(P).map(function (k) { return P[k]; });
  }

  function vTrips() {
    var tk = todayKey();
    var past = meetings().filter(function (m) { return m.date_from <= tk; });
    var seg = '<div class="seg"><button data-a="trips" data-v="map" class="' + (S.trips === 'map' ? 'on' : '') + '">Mappa</button><button data-a="trips" data-v="mem" class="' + (S.trips === 'mem' ? 'on' : '') + '">Ricordi</button></div>';
    var body;
    if (S.trips === 'map') {
      var pl = placesList();
      body = '<div class="grid3"><div class="stat"><div class="v">' + pl.length + '</div><div class="l">posti visti</div></div>' +
        '<div class="stat"><div class="v">' + past.filter(function (m) { return m.host === 'trip'; }).length + '</div><div class="l">viaggi fatti</div></div>' +
        '<div class="stat"><div class="v">' + num(past.reduce(function (t, m) { return t + (+m.km || 0); }, 0)) + '</div><div class="l">km in tutto</div></div></div>' +
        '<div id="map" role="img" aria-label="Mappa dei posti visti insieme"></div>' +
        (pl.length ? '' : '<div class="empty">Aggiungi le vostre città nelle impostazioni (la rotella nella scheda Noi) e i viaggi nel calendario: qui compariranno tutti i posti visti insieme.</div>');
    } else {
      var list = past.slice().reverse();
      body = list.length ? list.map(function (m) {
        var photos = (m.photos || []).filter(function (p) { return S.urls[p]; });
        var cls = m.host.replace('antonella', 'anto');
        var top = photos.length ? '<div class="strip" data-strip="' + m.id + '">' + photos.map(function (p, i) {
            return '<button class="shot" data-a="viewphoto" data-v="' + m.id + ':' + i + '" aria-label="Apri foto ' + (i + 1) + ' di ' + photos.length + '" style="background-image:url(\'' + esc(S.urls[p]) + '\')"></button>';
          }).join('') + '</div>' + (photos.length > 1 ? '<span class="count">' + photos.length + ' foto</span>' : '')
          : '<button class="ph ' + cls + '" data-a="editmeet" data-v="' + m.id + '" aria-label="Aggiungi foto">' + ic(I.photo, 34) + '</button>';
        return '<div class="mem"><div class="memtop">' + top + '</div>' +
          '<button class="bd" data-a="editmeet" data-v="' + m.id + '"><div class="between tiny muted" style="font-weight:500"><span>' + fmtRange(m.date_from, m.date_to) + '</span><span>' + esc(placeName(m)) + '</span></div>' +
          '<div style="font-weight:600;font-size:16px;margin-top:4px">' + esc(m.title) + '</div>' +
          '<div class="small" style="color:#4A3A44;margin-top:4px;line-height:1.45">' + (m.memory ? esc(m.memory) : '<span class="muted">Tocca per aggiungere foto e due righe di ricordo.</span>') + '</div>' +
          '<div class="tiny" style="margin-top:8px;color:#23407A;font-weight:600">' + (photos.length ? 'Modifica o aggiungi foto' : 'Aggiungi foto e ricordo') + '</div></button></div>';
      }).join('') : '<div class="empty">I ricordi compaiono qui dopo ogni incontro.</div>';
    }
    return '<div class="stack"><h1>I nostri viaggi</h1>' + seg + body + '</div>';
  }

  function initMap() {
    var el = document.getElementById('map');
    if (!el || !window.L) return;
    map = L.map(el, { zoomControl: true, attributionControl: true });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(map);
    var pl = placesList(), pts = [];
    pl.forEach(function (p) {
      var color = p.home === 'antonella' ? '#B3304A' : p.home === 'andrea' ? '#23407A' : '#C98A12';
      var mk = L.circleMarker([p.lat, p.lon], { radius: 9, color: '#fff', weight: 3, fillColor: color, fillOpacity: 1 }).addTo(map);
      var sub = (p.home ? 'Casa di ' + NAME[p.home] + '<br>' : '') + (p.visits.length ? plural(p.visits.length, 'volta insieme', 'volte insieme') + ', l’ultima ' + fmtRange(p.visits[p.visits.length - 1].date_from, p.visits[p.visits.length - 1].date_to) : 'Ancora nessun incontro qui');
      mk.bindPopup('<b>' + esc(p.name) + '</b><br>' + sub);
      pts.push([p.lat, p.lon]);
    });
    if (pts.length > 1) map.fitBounds(pts, { padding: [40, 40], maxZoom: 9 });
    else if (pts.length === 1) map.setView(pts[0], 8);
    else map.setView([42.5, 12.5], 5);
  }

  function vNotes() {
    var rec = received().slice().sort(function (a, b) { return a.unlock_date < b.unlock_date ? 1 : -1; });
    var locked = S.data.locked || [];
    var mine = written().slice().sort(function (a, b) { return a.unlock_date < b.unlock_date ? -1 : 1; });
    var tk = todayKey();
    var open = S.openNote && rec.find(function (n) { return n.id === S.openNote; });
    var envs = locked.map(function (n) {
      var d = parse(n.unlock_date);
      return '<button class="env locked" disabled aria-label="Bigliettino chiuso fino al ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + '">' + ic(I.lock, 20) + '<span class="d">' + d.getDate() + '</span><span class="m">' + MSHORT[d.getMonth()] + '</span></button>';
    }).reverse().concat(rec.map(function (n) {
      var d = parse(n.unlock_date), isNew = seenNotes.indexOf(n.id) < 0;
      return '<button class="env' + (isNew ? ' new' : '') + '" data-a="opennote" data-v="' + n.id + '" aria-label="Apri il bigliettino del ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + '">' + ic(I.mail, 22) + '<span class="d">' + d.getDate() + '</span><span class="m">' + MSHORT[d.getMonth()] + (isNew ? ' · nuovo' : '') + '</span></button>';
    })).reverse();
    return '<div class="stack">' +
      '<div class="between"><h1>Bigliettini</h1><button class="btn rose small" data-a="newnote">' + ic(I.pen, 16) + 'Scrivi</button></div>' +
      '<div class="small muted" style="margin-top:-6px">Si aprono solo dal giorno scelto da chi li scrive. Prima si vede solo la busta chiusa.</div>' +
      (open ? '<div class="letter"><div class="when">' + fmtDay(open.unlock_date) + '</div><div class="body">' + esc(open.body) + '</div><div class="from">con amore, ' + esc(nameOf(open.author)) + '</div></div>' : '') +
      '<h2>Per te</h2>' +
      (envs.length ? '<div class="envs">' + envs.join('') + '</div>' : '<div class="empty">Ancora nessun bigliettino per te.</div>') +
      '<h2 style="margin-top:6px">Scritti da te per ' + NAME[other()] + '</h2>' +
      (mine.length ? mine.map(function (n) {
        var isOpen = n.unlock_date <= tk;
        return '<button class="item" data-a="editnote" data-v="' + n.id + '"><div class="dotk" style="background:' + (isOpen ? '#B3304A' : '#C9B8B0') + '"></div><div class="grow"><div class="t" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(n.body) + '</div><div class="s">' + (isOpen ? 'Aperto dal ' : 'Si apre il ') + fmtDay(n.unlock_date) + '</div></div></button>';
      }).join('') : '<div class="empty">Scrivine uno: ' + NAME[other()] + ' lo potrà leggere solo dal giorno che scegli.</div>') +
      '</div>';
  }

  function vList() {
    var seg = '<div class="seg"><button data-a="listseg" data-v="todo" class="' + (S.list === 'todo' ? 'on' : '') + '">Da fare</button><button data-a="listseg" data-v="gratta" class="' + (S.list === 'gratta' ? 'on' : '') + '">Gratta e vinci</button></div>';
    return S.list === 'gratta' ? vGratta(seg) : vTodo(seg);
  }
  function eur(n) { n = +n || 0; var neg = n < 0; n = Math.abs(n); var s = (Math.round(n * 100) % 100) ? n.toFixed(2).replace('.', ',') : num(n); return (neg ? '−' : '') + s + ' €'; }
  function vGratta(seg) {
    if (S.data.scratchMissing) return '<div class="stack"><h1>Insieme</h1>' + seg + '<div class="empty">Manca ancora la tabella dei gratta e vinci nel database: incolla il file gratta.sql nel SQL Editor di Supabase e ricarica.</div></div>';
    var all = S.data.scratch || [];
    var scratched = all.filter(function (t) { return t.win != null; });
    var spent = all.reduce(function (a, t) { return a + (+t.price || 0); }, 0);
    var won = scratched.reduce(function (a, t) { return a + (+t.win || 0); }, 0);
    var wins = scratched.filter(function (t) { return +t.win > 0; });
    var best = wins.reduce(function (b, t) { return !b || +t.win > +b.win ? t : b; }, null);
    var bal = won - spent;
    var games = {};
    all.forEach(function (t) { var g = games[t.game] || (games[t.game] = { n: 0, spent: 0, won: 0, wins: 0 }); g.n++; g.spent += +t.price || 0; g.won += +t.win || 0; if (+t.win > 0) g.wins++; });
    var days = {};
    all.forEach(function (t) { (days[t.day] = days[t.day] || []).push(t); });
    var dayKeys = Object.keys(days).sort().reverse();
    var ms = meetings();
    var hist = dayKeys.map(function (d) {
      var m = ms.find(function (x) { return d >= x.date_from && d <= x.date_to; });
      var tot = days[d].reduce(function (a, t) { return a + (+t.win || 0); }, 0);
      return '<div class="between" style="margin-top:4px"><h2 style="font-size:15px">' + cap(fmtDay(d)) + ' ' + parse(d).getFullYear() + (m ? ' <span class="muted" style="font-weight:500">· ' + esc(m.title) + '</span>' : '') + '</h2>' + (tot > 0 ? '<span class="small" style="font-weight:600;color:#1F6B3A">+' + eur(tot) + '</span>' : '') + '</div>' +
        days[d].map(function (t) {
          var res = t.win == null ? '<span class="pill" style="background:#F3E8E3;color:#4A3A44">Da grattare</span>' : +t.win > 0 ? '<span class="pill" style="background:#DCF1E2;color:#1F6B3A">Vinto ' + eur(t.win) + '</span>' : '<span class="small muted" style="font-weight:600">Niente</span>';
          return '<button class="item" data-a="editticket" data-v="' + t.id + '"><div class="dotk" style="background:' + (t.game === 'Miliardario' ? '#C98A12' : t.game === 'Turista per sempre' ? '#2E8A6B' : '#8A7480') + '"></div><div class="grow"><div class="t">' + esc(t.game) + '</div><div class="s">' + eur(t.price) + (t.who ? ' · grattato da ' + NAME[t.who] : '') + '</div></div>' + res + '</button>';
        }).join('');
    }).join('');
    return '<div class="stack"><h1>Insieme</h1>' + seg +
      '<div class="hero" style="gap:4px"><div class="lbl">' + (bal >= 0 ? 'Siamo in attivo di' : 'Il nostro bilancio') + '</div><div class="serif" style="font-size:44px;font-weight:600;line-height:1.1">' + (bal > 0 ? '+' : '') + eur(bal) + '</div>' +
      '<div class="small" style="color:#C9D6F0">Spesi ' + eur(spent) + ' · vinti ' + eur(won) + '</div></div>' +
      '<div class="grid3"><div class="stat"><div class="v">' + all.length + '</div><div class="l">biglietti</div></div><div class="stat"><div class="v">' + wins.length + '</div><div class="l">vincenti</div></div><div class="stat"><div class="v">' + (best ? eur(best.win) : '–') + '</div><div class="l">vincita più alta</div></div></div>' +
      '<button class="btn rose block" data-a="newscratch">' + ic(I.plus, 18) + 'Aggiungi i nostri gratta e vinci</button>' +
      (Object.keys(games).length ? '<div class="card" style="overflow:hidden">' + Object.keys(games).sort(function (a, b) { return games[b].n - games[a].n; }).map(function (g) {
        var x = games[g];
        return '<div class="todo" style="padding-right:16px"><div class="grow"><div style="font-weight:600">' + esc(g) + '</div><div class="tiny muted" style="margin-top:2px">' + plural(x.n, 'biglietto', 'biglietti') + ' · ' + plural(x.wins, 'vincente', 'vincenti') + '</div></div><div style="text-align:right"><div class="small" style="font-weight:600">' + eur(x.won - x.spent) + '</div><div class="tiny muted">vinti ' + eur(x.won) + '</div></div></div>';
      }).join('') + '</div>' : '') +
      (hist || '<div class="empty">Ogni volta che vi vedete segnate qui i vostri due gratta e vinci, e poi quanto avete vinto.</div>') +
      '</div>';
  }
  function vTodo(seg) {
    var cats = ['Tutto', 'Film', 'Viaggi', 'Ristoranti', 'Altro'];
    var all = S.data.todos || [];
    var list = all.filter(function (t) { return S.cat === 'Tutto' || t.cat === S.cat; }).sort(function (a, b) { return (a.done === b.done) ? 0 : a.done ? 1 : -1; });
    return '<div class="stack"><h1>Insieme</h1>' + seg +
      '<div class="chips">' + cats.map(function (c) { return '<button class="chip' + (S.cat === c ? ' on' : '') + '" data-a="cat" data-v="' + c + '">' + c + '</button>'; }).join('') + '</div>' +
      '<form id="todoform" class="row" style="gap:8px"><label class="field grow"><span class="sr" style="position:absolute;left:-9999px">Nuova cosa da fare</span><input name="text" placeholder="Aggiungi qualcosa…" autocomplete="off" required></label>' +
      '<label class="field" style="width:118px"><span style="position:absolute;left:-9999px">Categoria</span><select name="cat">' + cats.slice(1).map(function (c) { return '<option' + ((S.cat === c || (S.cat === 'Tutto' && c === 'Altro')) ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></label>' +
      '<button class="icon-btn" type="submit" aria-label="Aggiungi" style="background:#23407A;color:#fff;border-color:#23407A">' + ic(I.plus, 20) + '</button></form>' +
      (list.length ? '<div class="card" style="overflow:hidden">' + list.map(function (t) {
        return '<div class="todo"><input type="checkbox" data-a="toggle" data-v="' + t.id + '"' + (t.done ? ' checked' : '') + ' aria-label="' + esc(t.text) + '"><div class="grow"><div class="' + (t.done ? 'done' : '') + '">' + esc(t.text) + '</div><div class="tiny muted" style="margin-top:2px">' + esc(t.cat) + '</div></div><button class="x" data-a="deltodo" data-v="' + t.id + '" aria-label="Elimina">' + ic(I.x, 18) + '</button></div>';
      }).join('') + '</div>' : '<div class="empty">Film da vedere, viaggi da fare, ristoranti da provare: scriveteli qui.</div>') +
      '<div class="small muted">' + all.filter(function (t) { return t.done; }).length + ' fatte su ' + all.length + '</div></div>';
  }

  // ---------- foto a tutto schermo ----------
  function openViewer(mid, idx) {
    var m = S.data.meetings.find(function (x) { return x.id === mid; }); if (!m) return;
    var photos = (m.photos || []).filter(function (p) { return S.urls[p]; });
    if (!photos.length) return;
    var root = document.getElementById('viewer') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'viewer' }));
    root.innerHTML = '<div class="lb" role="dialog" aria-modal="true" aria-label="Foto di ' + esc(m.title) + '">' +
      '<div class="lbhead"><div><div style="font-weight:600">' + esc(m.title) + '</div><div class="tiny" style="opacity:.75">' + fmtRange(m.date_from, m.date_to) + ' · <span id="lbn">' + (idx + 1) + '</span> di ' + photos.length + '</div></div>' +
      '<button class="lbx" data-a="closeviewer" aria-label="Chiudi">' + ic(I.x, 22) + '</button></div>' +
      '<div class="lbstrip" id="lbstrip">' + photos.map(function (p) { return '<div class="lbslide"><img src="' + esc(S.urls[p]) + '" alt=""></div>'; }).join('') + '</div>' +
      (photos.length > 1 ? '<button class="lbnav l" data-a="lbstep" data-v="-1" aria-label="Foto precedente">' + ic(I.left, 22) + '</button><button class="lbnav r" data-a="lbstep" data-v="1" aria-label="Foto successiva">' + ic(I.right, 22) + '</button>' : '') +
      '</div>';
    var st = document.getElementById('lbstrip');
    st.scrollLeft = idx * st.clientWidth;
    st.addEventListener('scroll', function () { var n = document.getElementById('lbn'); if (n) n.textContent = Math.round(st.scrollLeft / st.clientWidth) + 1; });
  }
  function closeViewer() { var r = document.getElementById('viewer'); if (r) r.innerHTML = ''; }
  document.addEventListener('keydown', function (e) {
    var st = document.getElementById('lbstrip'); if (!st) return;
    if (e.key === 'Escape') closeViewer();
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') st.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * st.clientWidth, behavior: 'smooth' });
  });

  // ---------- fogli (sheet) ----------
  var sheetRoot = document.getElementById('sheet-root');
  var F = null; // stato del foglio aperto
  function closeSheet() { sheetRoot.innerHTML = ''; F = null; }
  function openSheet(f) { F = f; drawSheet(); }
  function drawSheet() {
    if (!F) return;
    var h = ({ meet: shMeet, busy: shBusy, note: shNote, settings: shSettings, scratch: shScratch })[F.kind]();
    sheetRoot.innerHTML = '<div class="overlay" data-a="overlay"><div class="sheet" role="dialog" aria-modal="true">' + h + '</div></div>';
  }
  function kindSeg() {
    if (F.id) return '';
    return '<div class="seg"><button type="button" data-a="fkind" data-v="meet" class="' + (F.kind === 'meet' ? 'on' : '') + '">Incontro</button><button type="button" data-a="fkind" data-v="busy" class="' + (F.kind === 'busy' ? 'on' : '') + '">Impegno</button></div>' +
      '<div class="hint" style="margin-top:-6px">Puoi segnare anche date passate.</div>';
  }
  function shMeet() {
    var sug = suggestKm(F.host);
    return '<h2>' + (F.id ? 'Incontro' : 'Aggiungi al calendario') + '</h2>' + kindSeg() +
      '<form id="sheetform" class="stack" style="gap:12px">' +
      '<label class="field">Nome<input name="title" value="' + esc(F.title) + '" placeholder="Es. Capodanno"></label>' +
      '<div class="grid2"><label class="field">Dal<input type="date" name="date_from" value="' + esc(F.date_from) + '" required></label><label class="field">Al<input type="date" name="date_to" value="' + esc(F.date_to) + '" required></label></div>' +
      '<div class="field">Dove</div><div class="choices" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-top:-6px">' +
      [['antonella', 'Da Antonella'], ['andrea', 'Da Andrea'], ['trip', 'In viaggio']].map(function (o) { return '<button type="button" data-a="fhost" data-v="' + o[0] + '" class="' + (F.host === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>' +
      (F.host === 'trip' ? '<label class="field">Città o posto<input name="place" value="' + esc(F.place) + '" placeholder="Es. Parigi" required><span class="hint">Lo mettiamo sulla mappa da soli.</span></label>' : '') +
      '<label class="field">Km percorsi (andata e ritorno)<input type="number" inputmode="numeric" name="km" value="' + esc(F.km) + '" placeholder="' + (sug ? 'Circa ' + num(sug) : 'Es. 1150') + '">' + (sug ? '<span class="hint">Se lo lasci vuoto usiamo circa ' + num(sug) + ' km.</span>' : '') + '</label>' +
      '<label class="field">Il ricordo<textarea name="memory" placeholder="Due righe su cosa avete fatto">' + esc(F.memory) + '</textarea></label>' +
      '<div class="field">Foto</div><div class="thumbs" style="margin-top:-6px">' +
      F.photos.map(function (p, i) { var u = S.urls[p] || F.previews[p] || ''; return '<div class="thumb" style="background-image:url(\'' + esc(u) + '\')"><button type="button" data-a="fdelphoto" data-v="' + i + '" aria-label="Togli foto">×</button></div>'; }).join('') +
      '<label class="addphoto" aria-label="Aggiungi foto">' + (F.uploading ? '…' : ic(I.plus, 22)) + '<input type="file" accept="image/*" multiple data-a="fphotos"></label></div>' +
      '<div class="row" style="margin-top:6px">' + (F.id ? '<button type="button" class="btn danger" data-a="fdelete">Elimina</button>' : '') +
      '<button type="button" class="btn ghost grow" data-a="close">Annulla</button><button type="submit" class="btn primary grow"' + (F.saving || F.uploading ? ' disabled' : '') + '>Salva</button></div>' +
      '</form>';
  }
  function shBusy() {
    return '<h2>' + (F.id ? 'Impegno' : 'Aggiungi al calendario') + '</h2>' + kindSeg() +
      '<form id="sheetform" class="stack" style="gap:12px">' +
      '<div class="field">Di chi</div><div class="choices" style="grid-template-columns:1fr 1fr;margin-top:-6px">' +
      ['antonella', 'andrea'].map(function (w) { return '<button type="button" data-a="fwho" data-v="' + w + '" class="' + (F.who === w ? 'on' : '') + '">' + NAME[w] + '</button>'; }).join('') + '</div>' +
      '<label class="field">Cosa<input name="title" value="' + esc(F.title) + '" placeholder="Es. Cena di lavoro" required></label>' +
      '<div class="grid2"><label class="field">Giorno<input type="date" name="day" value="' + esc(F.day) + '" required></label><label class="field">Ora (facoltativa)<input type="time" name="time" value="' + esc(F.time) + '"></label></div>' +
      '<div class="row" style="margin-top:6px">' + (F.id ? '<button type="button" class="btn danger" data-a="fdelete">Elimina</button>' : '') +
      '<button type="button" class="btn ghost grow" data-a="close">Annulla</button><button type="submit" class="btn primary grow"' + (F.saving ? ' disabled' : '') + '>Salva</button></div></form>';
  }
  function shNote() {
    return '<h2>Bigliettino per ' + NAME[other()] + '</h2>' +
      '<form id="sheetform" class="stack" style="gap:12px">' +
      '<label class="field">Il messaggio<textarea name="body" required placeholder="Scrivi qui…" style="min-height:140px">' + esc(F.body) + '</textarea></label>' +
      '<label class="field">Si apre il<input type="date" name="unlock_date" value="' + esc(F.unlock_date) + '" required><span class="hint">Prima di quel giorno ' + NAME[other()] + ' vede solo la busta chiusa.</span></label>' +
      '<div class="row" style="margin-top:6px">' + (F.id ? '<button type="button" class="btn danger" data-a="fdelete">Elimina</button>' : '') +
      '<button type="button" class="btn ghost grow" data-a="close">Annulla</button><button type="submit" class="btn rose grow"' + (F.saving ? ' disabled' : '') + '>Salva</button></div></form>';
  }
  function shSettings() {
    return '<h2>Impostazioni</h2><form id="sheetform" class="stack" style="gap:12px">' +
      '<h3 style="margin:0;font-size:15px">Le nostre date</h3>' +
      '<div class="grid2"><label class="field">Conosciuti il<input type="date" name="met" value="' + esc(F.met) + '"></label><label class="field">Fidanzati dal<input type="date" name="engaged" value="' + esc(F.engaged) + '"></label></div>' +
      '<h3 style="margin:6px 0 0;font-size:15px">Le nostre città</h3>' +
      '<label class="field">Casa di Antonella<input name="homeA" value="' + esc(F.homeA) + '" placeholder="Es. Roma"></label>' +
      '<label class="field">Casa di Andrea<input name="homeB" value="' + esc(F.homeB) + '" placeholder="Es. Milano"><span class="hint">Servono per la mappa e per calcolare i km.</span></label>' +
      '<div class="row" style="margin-top:6px"><button type="button" class="btn ghost grow" data-a="close">Annulla</button><button type="submit" class="btn primary grow"' + (F.saving ? ' disabled' : '') + '>Salva</button></div>' +
      '<div class="card pad small muted" style="margin-top:8px">Sei entrata come <b>' + esc(S.me ? S.me.name : '') + '</b>' + (S.user && S.user.email ? ' (' + esc(S.user.email) + ')' : '') + '.</div>' +
      '<button type="button" class="btn ghost block" data-a="logout">Esci</button></form>';
  }
  var GAMES = ['Miliardario', 'Turista per sempre'];
  function lastPrice(game) {
    var t = (S.data.scratch || []).filter(function (x) { return x.game === game; })[0];
    return t ? String(+t.price) : '5';
  }
  function shScratch() {
    var opts = GAMES.slice();
    (S.data.scratch || []).forEach(function (t) { if (opts.indexOf(t.game) < 0) opts.push(t.game); });
    return '<h2>' + (F.id ? 'Gratta e vinci' : 'I nostri gratta e vinci') + '</h2><form id="sheetform" class="stack" style="gap:12px">' +
      '<label class="field">Giorno<input type="date" name="day" value="' + esc(F.day) + '" required></label>' +
      F.rows.map(function (r, i) {
        return '<div class="card pad stack" style="gap:10px">' +
          '<div class="between"><b>' + (F.id ? 'Biglietto' : 'Biglietto ' + (i + 1)) + '</b>' + (!F.id && F.rows.length > 1 ? '<button type="button" class="x" style="width:36px;height:36px" data-a="sdelrow" data-v="' + i + '" aria-label="Togli biglietto">' + ic(I.x, 16) + '</button>' : '') + '</div>' +
          '<label class="field">Quale<input name="game_' + i + '" value="' + esc(r.game) + '" list="games" required></label>' +
          '<div class="grid2"><label class="field">Costo (€)<input type="number" inputmode="decimal" step="0.5" min="0" name="price_' + i + '" value="' + esc(r.price) + '" required></label>' +
          '<label class="field">Vinto (€)<input type="number" inputmode="decimal" step="0.5" min="0" name="win_' + i + '" value="' + esc(r.win) + '" placeholder="Da grattare"></label></div>' +
          '<div class="choices" style="grid-template-columns:1fr 1fr">' + ['antonella', 'andrea'].map(function (w) { return '<button type="button" data-a="swho" data-v="' + i + ':' + w + '" class="' + (r.who === w ? 'on' : '') + '">Gratta ' + NAME[w] + '</button>'; }).join('') + '</div>' +
          '</div>';
      }).join('') +
      '<datalist id="games">' + opts.map(function (g) { return '<option value="' + esc(g) + '">'; }).join('') + '</datalist>' +
      '<div class="hint">Lascia "Vinto" vuoto se non l’avete ancora grattato, e 0 se non avete vinto niente.</div>' +
      (!F.id ? '<button type="button" class="btn ghost" data-a="saddrow">' + ic(I.plus, 16) + 'Un altro biglietto</button>' : '') +
      '<div class="row" style="margin-top:6px">' + (F.id ? '<button type="button" class="btn danger" data-a="fdelete">Elimina</button>' : '') +
      '<button type="button" class="btn ghost grow" data-a="close">Annulla</button><button type="submit" class="btn rose grow"' + (F.saving ? ' disabled' : '') + '>Salva</button></div></form>';
  }
  function readForm() {
    var f = document.getElementById('sheetform'); if (!f) return;
    Array.prototype.forEach.call(f.elements, function (el) {
      if (!el.name) return;
      var m = el.name.match(/^(game|price|win)_(\d+)$/);
      if (m && F.rows) F.rows[+m[2]][m[1]] = el.value; else F[el.name] = el.value;
    });
  }

  function newMeetForm(day) {
    var d = day || S.sel || todayKey();
    return { kind: 'meet', id: null, title: '', date_from: d, date_to: d, host: other(), place: '', km: '', memory: '', photos: [], previews: {}, removed: [], who: meKey(), day: d, time: '' };
  }

  // ---------- azioni ----------
  function reload() {
    return DB.loadAll().then(function (d) {
      S.data = d;
      var paths = [];
      (d.meetings || []).forEach(function (m) { (m.photos || []).forEach(function (p) { if (!S.urls[p]) paths.push(p); }); });
      return DB.photoUrls(paths).then(function (m) { Object.assign(S.urls, m); });
    }).then(render).catch(function (e) { console.error(e); toast('Non riesco a caricare i dati: ' + (e.message || e)); });
  }
  function boot() {
    DB.session().then(function (u) {
      S.user = u;
      if (!u) return render();
      return loadProfile();
    });
    DB.onAuth(function (ev, u) {
      if (ev === 'SIGNED_OUT') { S.user = null; S.me = null; S.data = null; render(); }
      else if (u && (!S.user || S.user.id !== u.id)) { S.user = u; loadProfile(); }
    });
  }
  function loadProfile() {
    if (DEMO) { S.me = { name: 'Antonella' }; return reload(); }
    return sb.from('profiles').select('id,name').eq('id', S.user.id).maybeSingle().then(function (r) {
      if (r.error) { toast(r.error.message); }
      S.me = r.data || null;
      if (!S.me) return render();
      return reload();
    });
  }

  function saveSheet() {
    readForm();
    F.saving = true; drawSheet();
    var done = function (msg) { closeSheet(); toast(msg); return reload(); };
    var fail = function (e) { F.saving = false; drawSheet(); toast('Errore: ' + (e.message || e)); };
    if (F.kind === 'meet') {
      if (F.date_to < F.date_from) F.date_to = F.date_from;
      var row = { title: F.title.trim() || (F.host === 'trip' && F.place ? F.place : 'Insieme'), date_from: F.date_from, date_to: F.date_to, host: F.host, km: F.km === '' ? suggestKm(F.host) : Math.max(0, parseInt(F.km, 10) || 0), memory: F.memory.trim(), photos: F.photos };
      var geo = Promise.resolve(null);
      if (F.host === 'trip') {
        row.place = F.place.trim();
        geo = (F.orig && F.orig.place === row.place && F.orig.lat != null) ? Promise.resolve({ lat: F.orig.lat, lon: F.orig.lon }) : geocode(row.place);
      } else { row.place = null; row.lat = null; row.lon = null; }
      return geo.then(function (g) {
        if (F.host === 'trip') { row.lat = g ? g.lat : null; row.lon = g ? g.lon : null; }
        if (F.id) row.id = F.id;
        return DB.save('meetings', row);
      }).then(function () {
        DB.removePhotos(F.removed || []);
        var d = parse(row.date_from); S.sel = row.date_from; S.month = new Date(d.getFullYear(), d.getMonth(), 1);
        return done(F.host === 'trip' && row.lat == null ? 'Salvato (non ho trovato il posto sulla mappa)' : 'Salvato');
      }).catch(fail);
    }
    if (F.kind === 'busy') {
      var b = { who: F.who, title: F.title.trim(), day: F.day, time: F.time || null };
      if (F.id) b.id = F.id;
      return DB.save('busy', b).then(function () { var d = parse(b.day); S.sel = b.day; S.month = new Date(d.getFullYear(), d.getMonth(), 1); return done('Salvato'); }).catch(fail);
    }
    if (F.kind === 'note') {
      var n = { body: F.body.trim(), unlock_date: F.unlock_date };
      if (F.id) n.id = F.id;
      return DB.save('notes', n).then(function () { return done('Bigliettino salvato'); }).catch(fail);
    }
    if (F.kind === 'scratch') {
      var rows = F.rows.map(function (r) {
        var o = { day: F.day, game: (r.game || '').trim() || 'Gratta e vinci', price: Math.max(0, parseFloat(String(r.price).replace(',', '.')) || 0), win: r.win === '' || r.win == null ? null : Math.max(0, parseFloat(String(r.win).replace(',', '.')) || 0), who: r.who || null };
        if (r.id) o.id = r.id;
        return o;
      });
      return rows.reduce(function (p, o) { return p.then(function () { return DB.save('scratch', o); }); }, Promise.resolve())
        .then(function () { return done(rows.some(function (o) { return o.win > 0; }) ? 'Salvato. Complimenti!' : 'Salvato'); }).catch(fail);
    }
    if (F.kind === 'settings') {
      var cur = S.data.settings || {};
      var next = Object.assign({}, cur, { met: F.met || null, engaged: F.engaged || null });
      function city(name, old) {
        name = (name || '').trim();
        if (!name) return Promise.resolve(null);
        if (old && old.city === name && old.lat != null) return Promise.resolve(old);
        return geocode(name).then(function (g) { return { city: name, lat: g ? g.lat : null, lon: g ? g.lon : null }; });
      }
      return Promise.all([city(F.homeA, cur.homeA), city(F.homeB, cur.homeB)]).then(function (r) {
        next.homeA = r[0]; next.homeB = r[1];
        return DB.saveSettings(next);
      }).then(function () { return done('Impostazioni salvate'); }).catch(fail);
    }
  }

  function addPhotos(files) {
    readForm();
    F.uploading = true; drawSheet();
    var list = Array.prototype.slice.call(files || []);
    var chain = Promise.resolve();
    list.forEach(function (file) {
      chain = chain.then(function () { return shrinkImage(file); }).then(function (blob) {
        var preview = URL.createObjectURL(blob);
        return DB.upload(blob).then(function (path) { F.photos.push(path); F.previews[path] = preview; });
      });
    });
    chain.then(function () { F.uploading = false; drawSheet(); }).catch(function (e) { F.uploading = false; drawSheet(); toast('Foto non caricata: ' + (e.message || e)); });
  }

  function confirmDelete() {
    if (!F || !F.id) return;
    if (!F.confirm) { F.confirm = true; readForm(); drawSheet(); var b = sheetRoot.querySelector('[data-a="fdelete"]'); if (b) b.textContent = 'Conferma'; return; }
    var table = { meet: 'meetings', busy: 'busy', note: 'notes', scratch: 'scratch' }[F.kind];
    var photos = F.kind === 'meet' ? (F.orig.photos || []) : [];
    DB.remove(table, F.id).then(function () { DB.removePhotos(photos); closeSheet(); toast('Eliminato'); return reload(); }).catch(function (e) { toast('Errore: ' + (e.message || e)); });
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-a]');
    if (!el) return;
    var a = el.getAttribute('data-a'), v = el.getAttribute('data-v');
    if (a === 'overlay') { if (e.target === el) closeSheet(); return; }
    if (el.tagName === 'INPUT') return;
    switch (a) {
      case 'tab': S.tab = v; if (v !== 'notes') S.openNote = null; render(); break;
      case 'authmode': S.authMode = v; S.authErr = ''; S.authInfo = ''; render(); break;
      case 'join':
        DB.join(S.user.id, v).then(loadProfile).catch(function (er) { toast('Errore: ' + er.message); render(); });
        break;
      case 'logout': closeSheet(); DB.signOut(); break;
      case 'gocal': S.tab = 'cal'; S.month = null; S.sel = todayKey(); render(); break;
      case 'month': S.month = new Date(S.month.getFullYear(), S.month.getMonth() + (+v), 1); render(); break;
      case 'sel': S.sel = v; render(); break;
      case 'trips': S.trips = v; render(); break;
      case 'cat': S.cat = v; render(); break;
      case 'opennote': S.tab = 'notes'; S.openNote = v; markSeen(v); render(); app.querySelector('main').scrollTop = 0; break;
      case 'newmeet': openSheet(newMeetForm()); break;
      case 'editmeet':
        var m = S.data.meetings.find(function (x) { return x.id === v; }); if (!m) return;
        openSheet(Object.assign(newMeetForm(), { id: m.id, title: m.title, date_from: m.date_from, date_to: m.date_to, host: m.host, place: m.place || '', km: m.km != null ? String(m.km) : '', memory: m.memory || '', photos: (m.photos || []).slice(), orig: m }));
        break;
      case 'editbusy':
        var b = S.data.busy.find(function (x) { return x.id === v; }); if (!b) return;
        openSheet(Object.assign(newMeetForm(), { kind: 'busy', id: b.id, who: b.who, title: b.title, day: b.day, time: b.time || '' }));
        break;
      case 'newnote': openSheet({ kind: 'note', id: null, body: '', unlock_date: keyOf(addDays(today(), 1)) }); break;
      case 'editnote':
        var n = written().find(function (x) { return x.id === v; }); if (!n) return;
        openSheet({ kind: 'note', id: n.id, body: n.body, unlock_date: n.unlock_date });
        break;
      case 'settings':
        var st = S.data.settings || {};
        openSheet({ kind: 'settings', met: st.met || '', engaged: st.engaged || '', homeA: st.homeA ? st.homeA.city : '', homeB: st.homeB ? st.homeB.city : '' });
        break;
      case 'close': closeSheet(); break;
      case 'fkind': readForm(); F.kind = v; if (v === 'busy' && !F.day) F.day = F.date_from; drawSheet(); break;
      case 'fhost': readForm(); F.host = v; drawSheet(); break;
      case 'fwho': readForm(); F.who = v; drawSheet(); break;
      case 'fdelphoto': readForm(); var p = F.photos.splice(+v, 1)[0]; if (p) F.removed.push(p); drawSheet(); break;
      case 'fdelete': confirmDelete(); break;
      case 'deltodo': DB.remove('todos', v).then(reload); break;
      case 'listseg': S.list = v; render(); break;
      case 'viewphoto': var vp = v.split(':'); openViewer(vp[0], +vp[1]); break;
      case 'closeviewer': closeViewer(); break;
      case 'lbstep': var ls = document.getElementById('lbstrip'); if (ls) ls.scrollBy({ left: (+v) * ls.clientWidth, behavior: 'smooth' }); break;
      case 'newscratch':
        var mw = meKey(), ow = other();
        openSheet({ kind: 'scratch', id: null, day: todayKey(), rows: [
          { game: GAMES[0], price: lastPrice(GAMES[0]), win: '', who: mw },
          { game: GAMES[1], price: lastPrice(GAMES[1]), win: '', who: ow }] });
        break;
      case 'editticket':
        var tk0 = (S.data.scratch || []).find(function (x) { return x.id === v; }); if (!tk0) return;
        openSheet({ kind: 'scratch', id: tk0.id, day: tk0.day, rows: [{ id: tk0.id, game: tk0.game, price: String(+tk0.price), win: tk0.win == null ? '' : String(+tk0.win), who: tk0.who }] });
        break;
      case 'saddrow': readForm(); F.rows.push({ game: '', price: '5', win: '', who: meKey() }); drawSheet(); break;
      case 'sdelrow': readForm(); F.rows.splice(+v, 1); drawSheet(); break;
      case 'swho': readForm(); var pp = v.split(':'); F.rows[+pp[0]].who = pp[1]; drawSheet(); break;
    }
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    var a = el.getAttribute && el.getAttribute('data-a');
    if (a === 'toggle') {
      var t = S.data.todos.find(function (x) { return x.id === el.getAttribute('data-v'); });
      if (t) { t.done = el.checked; render(); DB.save('todos', { id: t.id, done: t.done }).catch(function (er) { toast('Errore: ' + er.message); reload(); }); }
    } else if (a === 'fphotos') { addPhotos(el.files); }
  });
  document.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    if (f.id === 'sheetform') return saveSheet();
    if (f.id === 'todoform') {
      var text = f.elements.text.value.trim(); if (!text) return;
      DB.save('todos', { text: text, cat: f.elements.cat.value, done: false }).then(reload).catch(function (er) { toast('Errore: ' + er.message); });
      return;
    }
    if (f.id === 'authform') {
      var email = f.elements.email.value.trim(), pw = f.elements.pw.value;
      S.busyUI = true; S.authErr = ''; S.authInfo = '';
      var up = S.authMode === 'up';
      (up ? DB.signUp(email, pw) : DB.signIn(email, pw)).then(function (d) {
        S.busyUI = false;
        if (up && !(d && d.session)) { S.authMode = 'in'; S.authInfo = 'Ti abbiamo mandato un’email: apri il link per confermare, poi torna qui ed entra con email e password.'; render(); }
      }).catch(function (er) {
        S.busyUI = false;
        var msg = er.message || String(er);
        if (/invalid login/i.test(msg)) msg = 'Email o password sbagliate.';
        else if (/not confirmed/i.test(msg)) msg = 'Devi ancora confermare l’email: cerca il messaggio di Supabase nella posta.';
        else if (/already registered/i.test(msg)) msg = 'Questa email ha già un account: scegli Entra.';
        S.authErr = msg; render();
      });
      render();
    }
  });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && S.me && !F) reload(); });

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
  boot();
})();
