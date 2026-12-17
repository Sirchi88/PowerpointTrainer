/* Datenmodell, Speicherung (IndexedDB, nur lokal im Browser) und Folien-Aufbau. */
window.SF = window.SF || {};

SF.uid = function () { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); };
SF.clone = function (o) { return JSON.parse(JSON.stringify(o)); };
SF.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

/* ---------- Datum / KW ---------- */
SF.isoWeek = function (dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y0) / 86400000 + 1) / 7);
};
SF.nextFriday = function (from) {
  const d = from ? new Date(from + 'T12:00:00') : new Date();
  const add = (5 - d.getDay() + 7) % 7; d.setDate(d.getDate() + add);
  return SF.ymd(d);
};
SF.ymd = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
SF.fmtDate = function (s) { const [y, m, d] = s.split('-'); return d + '.' + m + '.' + y; };
SF.fmtLong = function (s) {
  const d = new Date(s + 'T12:00:00');
  return d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
};

/* ---------- Vorlagen ---------- */
SF.newPage = function () { return { id: SF.uid(), heading: '', points: [], images: [], callout: '', calloutFmt: 1 }; };
/* Punkte: text/sub sind (bereinigtes) HTML mit fett/unterstrichen/kursiv/Farbe, title ist reiner Text. */
SF.newPoint = function (text, sub, mark, title) { return { id: SF.uid(), title: title || '', text: SF.esc(text || ''), sub: SF.esc(sub || ''), mark: mark || 'none', fmt: 1 }; };

/* ---------- Text-Formatierung ---------- */
SF.TEXT_COLORS = { red: '#ff5a6a', yellow: '#ffc65c', green: '#4fd99a', blue: '#5cc8ff' };
SF.nearestColor = function (c) {
  if (!c) return null;
  const m = String(c).match(/\d+/g); let r, g, b;
  if (String(c)[0] === '#') { const hx = c.length === 4 ? c.slice(1).split('').map(function (x) { return x + x; }).join('') : c.slice(1, 7); r = parseInt(hx.slice(0, 2), 16); g = parseInt(hx.slice(2, 4), 16); b = parseInt(hx.slice(4, 6), 16); }
  else if (m && m.length >= 3) { r = +m[0]; g = +m[1]; b = +m[2]; } else return null;
  let best = null, bd = 1e9;
  Object.keys(SF.TEXT_COLORS).forEach(function (k) {
    const hx = SF.TEXT_COLORS[k].slice(1), d = Math.pow(parseInt(hx.slice(0, 2), 16) - r, 2) + Math.pow(parseInt(hx.slice(2, 4), 16) - g, 2) + Math.pow(parseInt(hx.slice(4, 6), 16) - b, 2);
    if (d < bd) { bd = d; best = k; }
  });
  return best;
};
/* Nur fett, unterstrichen, kursiv, Farbe und Zeilenumbruch zulassen. */
SF.sanitize = function (html) {
  if (!html) return '';
  const t = document.createElement('template'); t.innerHTML = String(html);
  function walk(node) {
    let out = '';
    node.childNodes.forEach(function (n) {
      if (n.nodeType === 3) { out += SF.esc(n.nodeValue); return; }
      if (n.nodeType !== 1) return;
      const tag = n.tagName.toLowerCase(), inner = walk(n);
      if (tag === 'br') { out += '<br>'; return; }
      if (tag === 'div' || tag === 'p') { out += (out && !/<br>$/.test(out) ? '<br>' : '') + inner; return; }
      let wrapped = inner;
      const st = n.getAttribute('style') || '';
      const col = n.getAttribute('data-c') || (n.className && String(n.className).match(/c-(\w+)/) || [])[1] || SF.nearestColor(n.getAttribute('color') || (st.match(/(?:^|;)\s*color:\s*([^;]+)/) || [])[1]);
      if (col && SF.TEXT_COLORS[col] && wrapped) wrapped = '<span class="c-' + col + '">' + wrapped + '</span>';
      if ((tag === 'b' || tag === 'strong' || /font-weight:\s*(bold|[6-9]00)/.test(st)) && wrapped) wrapped = '<b>' + wrapped + '</b>';
      if ((tag === 'u' || /text-decoration[^;]*underline/.test(st)) && wrapped) wrapped = '<u>' + wrapped + '</u>';
      if ((tag === 'i' || tag === 'em' || /font-style:\s*italic/.test(st)) && wrapped) wrapped = '<i>' + wrapped + '</i>';
      out += wrapped;
    });
    return out;
  }
  return walk(t.content).replace(/(<br>)+$/, '');
};
SF.plain = function (html) { const t = document.createElement('template'); t.innerHTML = String(html || '').replace(/<br>/g, '\n'); return t.content.textContent || ''; };
/* HTML -> Textläufe (für PowerPoint) */
SF.runs = function (html) {
  const t = document.createElement('template'); t.innerHTML = SF.sanitize(html);
  const out = [];
  (function walk(node, f) {
    node.childNodes.forEach(function (n) {
      if (n.nodeType === 3) { if (n.nodeValue) out.push({ text: n.nodeValue, b: f.b, u: f.u, i: f.i, c: f.c }); return; }
      if (n.nodeType !== 1) return;
      const tag = n.tagName.toLowerCase();
      if (tag === 'br') { out.push({ br: true }); return; }
      const g = Object.assign({}, f);
      if (tag === 'b') g.b = true; if (tag === 'u') g.u = true; if (tag === 'i') g.i = true;
      const m = String(n.className || '').match(/c-(\w+)/); if (m) g.c = m[1];
      walk(n, g);
    });
  })(t.content, {});
  return out;
};

/* Ältere Daten auf das aktuelle Format bringen. */
SF.migrate = function (app) {
  app.settings = Object.assign(SF.defaultSettings(), app.settings || {});
  const fixSf = function (sf) {
    if (!sf.look) sf.look = app.settings.defaultLook || 'industrie';
    (sf.sections || []).forEach(function (s) {
      s.data = s.data || {};
      (s.pages || []).forEach(function (p) {
        (p.points || []).forEach(function (pt) {
          if (!pt.fmt) { pt.text = SF.esc(pt.text || ''); pt.sub = SF.esc(pt.sub || ''); pt.fmt = 1; }
          if (pt.title == null) pt.title = '';
        });
        if (!p.calloutFmt) { p.callout = SF.esc(p.callout || '').replace(/\n/g, '<br>'); p.calloutFmt = 1; }
      });
      if (s.kind === 'auslastung' && !s.data.chart) {
        const o = s.data, n = SF.defaultData('auslastung');
        n.chart.title = o.chartTitle || 'Auslastung'; n.chart.unit = o.unit === '%' ? '%' : (o.unit || 'Vorgänge');
        n.chart.capacity = o.capacity === 100 && o.unit !== '%' ? '' : (o.capacity || ''); n.chart.weeks = o.weeks || [];
        if (o.summary) n.chart.notes = [SF.newPoint(o.summary)];
        n.prod.show = false;
        s.data = n;
      }
      if (s.kind === 'personal' && Array.isArray(s.data.eigen)) {
        const o = s.data, n = SF.defaultData('personal');
        const conv = function (arr, icon) { return arr.map(function (g) { const x = SF.newGroup(g.label, icon); x.count = g.count === 0 ? '' : g.count; return x; }); };
        if (o.eigen.some(function (g) { return +g.count > 0; })) n.eigen.groups = conv(o.eigen, 'users');
        if (o.extern.length) n.extern.groups = conv(o.extern, 'factory');
        n.extras = o.extras || n.extras; n.note = o.note || ''; n.kpi = false;
        if (o.note) n.extern.notes = SF.esc(o.note);
        s.data = n;
      }
      if (s.tpl === 'projekte' && s.kind === 'standard') { s.kind = 'projekte'; s.data = SF.defaultData('projekte'); }
      if (s.tpl === 'ordnung' && !s.data.audit) s.data.audit = SF.defaultData('standard', 'ordnung').audit;
    });
    SF.normalize(sf, app.settings);
  };
  (app.shopfloors || []).forEach(fixSf);
  (app.templates || []).forEach(function (t) { fixSf(t.sf); });
  if (!app.templates) app.templates = [];
  return app;
};

SF.SECTION_TEMPLATES = {
  deckblatt:    { kind: 'cover', title: 'Deckblatt', icon: 'flag', fixed: true },
  agenda:       { kind: 'agenda', title: 'Agenda', icon: 'list', fixed: true },
  einleitung:   { kind: 'standard', title: 'Einleitung Shopfloor', icon: 'flag' },
  ordnung:      { kind: 'standard', title: 'Ordnung & Sauberkeit', icon: 'broom' },
  arbeit:       { kind: 'standard', title: 'Arbeitssituation', icon: 'clock', subtitle: 'Kurzarbeit · Mehrarbeit · Betriebsurlaub' },
  programm:     { kind: 'auslastung', title: 'Wochenprogramm & Auslastung', icon: 'chart' },
  projekte:     { kind: 'projekte', title: 'Projektübersicht', icon: 'folder' },
  organisation: { kind: 'standard', title: 'Organisation & Arbeitssicherheit', icon: 'helmet' },
  personal:     { kind: 'personal', title: 'Personalstatus', icon: 'users' },
  verbesserung: { kind: 'verbesserung', title: 'Verbesserung der Woche', icon: 'bulb' },
  allgemeines:  { kind: 'standard', title: 'Allgemeines', icon: 'info' },
  jahr:         { kind: 'standard', title: 'Jahresrückblick', icon: 'star' },
  frei:         { kind: 'standard', title: 'Neues Thema', icon: 'megaphone' },
  abschluss:    { kind: 'end', title: 'Abschluss', icon: 'chat', fixed: true }
};
SF.DEFAULT_ORDER = ['deckblatt', 'agenda', 'einleitung', 'ordnung', 'arbeit', 'programm', 'projekte', 'organisation', 'personal', 'verbesserung', 'allgemeines', 'abschluss'];
SF.FIXED_KINDS = ['cover', 'agenda', 'end'];
SF.isFixed = function (s) { return SF.FIXED_KINDS.indexOf(s.kind) >= 0; };

/* Standard-Gruppen Personalstatus (nur Bezeichnungen, Zahlen trägt man selbst ein) */
SF.PERSONAL_EIGEN = [
  ['Arbeitsvorbereitung / Support', 'support'], ['Führungskräfte', 'leader'], ['Mechanische Aufbauzelle', 'robot'],
  ['Änderungstrupp', 'cabinet'], ['Pultebau', 'desk'], ['Verdrahten', 'wiring'],
  ['Vorübergehend ausgeliehene Mitarbeiter', 'lent', true], ['Durchläufer Quali im Schnitt', 'growth'], ['Durchläufer Azubi', 'apprentice']
];
SF.newGroup = function (label, icon, flag) { return { id: SF.uid(), label: label || '', count: '', icon: icon || 'users', note: '', flag: !!flag, sum: true }; };
SF.newProdRow = function (label) { return { id: SF.uid(), label: label || '', plan: '', done: '', pct: '', note: '' }; };
SF.newProject = function () { return { id: SF.uid(), kunde: '', projekt: '', note: '' }; };

SF.defaultData = function (kind, tplKey) {
  if (kind === 'cover') return { kicker: '', title: 'Shopfloor', subline: '', tag: '', art: 'cabinet', showPresenter: true };
  if (kind === 'agenda') return { title: 'Agenda', sub: '', style: 'kacheln' };
  if (kind === 'end') return { title: '', sub: '', icon: 'chat', santa: true };
  if (kind === 'auslastung') return {
    prod: { show: true, title: 'Produktionssitzung', kw: '', rows: [SF.newProdRow('Rückmeldequote Schaltschrank'), SF.newProdRow('Rückmeldequote Bedienpult')], ref: null },
    chart: { show: true, title: 'Auslastung', unit: 'Vorgänge', capacity: '', weeks: [], notes: [], src: null }
  };
  if (kind === 'projekte') return {
    groups: [{ id: SF.uid(), title: 'Laufende Projekte', icon: 'list', rows: [SF.newProject()] }, { id: SF.uid(), title: 'Kommende Projekte', icon: 'next', rows: [SF.newProject()] }],
    extra: { title: 'Allgemein Bereich Zerspanung', icon: 'gear', text: '' }
  };
  if (kind === 'personal') return {
    eigen: { title: 'Personalstatus Eigen', groups: SF.PERSONAL_EIGEN.map(function (g) { return SF.newGroup(g[0], g[1], g[2]); }), notes: '' },
    extern: { title: 'Personalstatus Extern', groups: [SF.newGroup('', 'factory')], notes: '' },
    kpi: false, extras: [{ id: SF.uid(), label: 'Krank', count: 0 }, { id: SF.uid(), label: 'Urlaub', count: 0 }], note: ''
  };
  if (kind === 'verbesserung') return { problem: '', loesung: '', von: '', before: null, after: null };
  if (tplKey === 'ordnung') return { audit: { show: false, title: 'Rundgang', items: [] } };
  return {};
};

SF.newSection = function (tplKey) {
  const t = SF.SECTION_TEMPLATES[tplKey] || SF.SECTION_TEMPLATES.frei;
  const s = { id: SF.uid(), tpl: tplKey, kind: t.kind, title: t.title, subtitle: t.subtitle || '', icon: t.icon, enabled: true, pages: t.fixed ? [] : [SF.newPage()], data: SF.defaultData(t.kind, tplKey) };
  if (tplKey === 'einleitung') s.enabled = false;
  return s;
};

/* Feste Blöcke (Deckblatt, Agenda, Abschluss) sicherstellen und an ihren Platz setzen. */
SF.normalize = function (sf, settings) {
  const find = function (k) { return sf.sections.find(function (s) { return s.kind === k; }); };
  let cover = find('cover'), agenda = find('agenda'), end = find('end');
  if (!cover) { cover = SF.newSection('deckblatt'); if (sf.title) cover.data.title = sf.title; }
  if (!agenda) agenda = SF.newSection('agenda');
  if (!end) {
    end = SF.newSection('abschluss');
    if (settings) { if (settings.endTitle && settings.endTitle !== 'Danke für eure Aufmerksamkeit') end.data.title = settings.endTitle; if (settings.endSub && settings.endSub !== 'Noch Fragen, Wünsche, Anregungen?') end.data.sub = settings.endSub; }
  }
  cover.enabled = true;
  sf.sections = [cover, agenda].concat(sf.sections.filter(function (s) { return !SF.isFixed(s); }), [end]);
  return sf;
};

SF.newShopfloor = function (settings) {
  const date = SF.nextFriday();
  return {
    id: SF.uid(), date: date, theme: (settings && settings.defaultTheme) || 'blueprint', look: (settings && settings.defaultLook) || 'industrie', xmas: false,
    title: 'Shopfloor', created: Date.now(), updated: Date.now(),
    sections: SF.DEFAULT_ORDER.map(SF.newSection)
  };
};

/* Neuer Shopfloor auf Basis des letzten (Vorwoche übernehmen). */
SF.copyShopfloor = function (src, withImages) {
  const c = SF.clone(src);
  c.id = SF.uid(); c.created = c.updated = Date.now();
  c.date = SF.nextFriday(SF.addDays(src.date, 1));
  c.sections.forEach(function (s) {
    s.id = SF.uid();
    s.pages.forEach(function (p) {
      p.id = SF.uid();
      p.points.forEach(function (pt) { pt.id = SF.uid(); });
      if (!withImages) p.images = [];
      p.images.forEach(function (im) { im.id = SF.uid(); im.stale = true; });
    });
    if (s.kind === 'verbesserung') s.data = SF.defaultData('verbesserung');
    if (s.kind === 'auslastung') { s.data.prod.kw = ''; s.data.prod.ref = null; s.data.chart.src = null; }
  });
  return c;
};
SF.addDays = function (s, n) { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return SF.ymd(d); };

SF.LOOKS = { industrie: 'Industrie', glas: 'Glas', kontrast: 'Kontrast', neon: 'Neon', minimal: 'Minimal', kachel: 'Kachel' };
SF.PT_ANIMS = { slide: 'Gleiten von links', up: 'Von unten', pop: 'Aufploppen (Zoom)', fade: 'Weich einblenden', wipe: 'Wischen', blur: 'Scharf stellen' };
SF.AGENDA_STYLES = { kacheln: 'Kacheln', zeitstrahl: 'Zeitstrahl', liste: 'Liste' };

SF.defaultSettings = function () {
  return { presenter: '', role: 'Meister', dept: 'Elektromontage', defaultTheme: 'blueprint', defaultLook: 'industrie', endTitle: 'Danke für eure Aufmerksamkeit', endSub: 'Noch Fragen, Wünsche, Anregungen?', autoAdvance: 2, photo: null };
};

/* ---------- Speicher (IndexedDB) ---------- */
SF.db = (function () {
  let dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      const r = indexedDB.open('shopfloor-studio', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
    return dbp;
  }
  return {
    get: function (k) { return open().then(function (db) { return new Promise(function (res, rej) { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = function () { res(q.result); }; q.onerror = function () { rej(q.error); }; }); }); },
    set: function (k, v) { return open().then(function (db) { return new Promise(function (res, rej) { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = function () { res(); }; t.onerror = function () { rej(t.error); }; }); }); }
  };
})();

/* ---------- Ideen / Vorschläge (ohne KI, regelbasiert) ---------- */
SF.IDEAS = {
  einleitung: ['Kurzer Rückblick: Was lief diese Woche richtig gut?', 'Begrüßung neuer Kollegen', 'Ziel des heutigen Shopfloors'],
  ordnung: ['Ergebnis Rundgang Bereichsleiter', 'Vorher/Nachher-Foto eines aufgeräumten Platzes', 'Werkzeugwagen beschriftet & vollständig?', 'Kabelreste und Verpackung täglich entsorgen', 'Fluchtwege und Feuerlöscher frei'],
  arbeit: ['Kurzarbeit / Mehrarbeit nächster Monat', 'Betriebsurlaub und Notbesetzung', 'Stand Gleitzeitkonten', 'Samstagsarbeit geplant?'],
  programm: ['Engpass-Wochen benennen und Gegenmaßnahme', 'Nachläufer / Rückstand der Woche', 'Lieferprogramm nächste 4 Wochen'],
  projekte: ['Neue Projekte / Aufträge', 'Abgeschlossene Projekte – Danke ans Team', 'Kritische Termine'],
  organisation: ['Arbeitssicherheit: Vorkommnisse der Woche', 'Unterweisungen / Schulungen fällig', 'PSA-Kontrolle', 'Neue Regelungen (z. B. Pausen, Rauchen, Kopfhörer)'],
  personal: ['Neue Kollegen vorstellen', 'Geburtstage / Jubiläen', 'Azubis: Einsatz und Prüfungen'],
  verbesserung: ['Wer hatte die beste Idee der Woche?', 'Kosteneinsparung oder Zeitgewinn beziffern'],
  allgemeines: ['Abwesenheiten / Urlaubsplanung', 'Termine (Betriebsversammlung, Feiern)', 'Infos aus der Geschäftsleitung'],
  jahr: ['Highlights des Jahres', 'Zahlen des Jahres (gebaute Schränke, Projekte)', 'Danke ans Team', 'Ausblick nächstes Jahr'],
  frei: []
};
SF.SEASON_IDEAS = function (dateStr) {
  const m = +dateStr.slice(5, 7), kw = SF.isoWeek(dateStr), out = [];
  if (m === 12) out.push('Betriebsurlaub / Notbesetzung über die Feiertage', 'Weihnachtsgruß & Dank fürs Jahr', 'Jahresrückblick als eigenes Kapitel');
  if (m === 1) out.push('Ziele fürs neue Jahr', 'Urlaubsplanung bis Ende Februar abgeben');
  if (m >= 6 && m <= 8) out.push('Hitze: Trinken & Pausen beachten', 'Urlaubsvertretungen geklärt?');
  if (m === 11 || m === 2) out.push('Grippezeit: Hygiene am Arbeitsplatz');
  if (kw % 4 === 0) out.push('Monatsauswertung Arbeitssicherheit');
  return out;
};

/* Hinweise zum aktuellen Stand (Prüfung vor dem Shopfloor). */
SF.checks = function (sf) {
  const out = [];
  sf.sections.filter(function (s) { return s.enabled && !SF.isFixed(s); }).forEach(function (s) {
    if (!SF.sectionHasContent(s)) out.push({ sec: s.id, text: '„' + s.title + '“ ist noch leer.' });
    if (s.kind === 'auslastung' && s.data.chart.show && !s.data.chart.weeks.length) out.push({ sec: s.id, text: 'Auslastung: noch kein Diagramm (Screenshot einlesen).' });
    if (s.tpl === 'organisation' && !JSON.stringify(s.pages).toLowerCase().includes('sicherheit')) out.push({ sec: s.id, text: 'Arbeitssicherheit noch nicht erwähnt.' });
  });
  const stale = SF.imageSlots(sf).filter(function (x) { return x.img && x.img.stale; }).length;
  if (stale) out.unshift({ sec: null, stale: true, text: stale + ' Screenshot' + (stale > 1 ? 's sind' : ' ist') + ' noch von der Vorwoche → „⟳ Screenshots“' });
  return out;
};

/* ---------- Zahlen ---------- */
SF.num = function (v) { if (v === '' || v == null) return null; const n = +String(v).replace(',', '.'); return isNaN(n) ? null : n; };
SF.prodPct = function (r) {
  const p = SF.num(r.pct); if (p != null) return Math.round(p);
  const a = SF.num(r.plan), b = SF.num(r.done);
  return a ? Math.round(b / a * 100) : null;
};
SF.groupTotal = function (gs) { return gs.reduce(function (a, g) { return a + (g.sum === false ? 0 : (SF.num(g.count) || 0)); }, 0); };
SF.kwLabel = function (kw) { const n = String(kw).match(/\d+/); return n ? 'KW ' + String(+n[0]).padStart(2, '0') : String(kw); };

/* ---------- Inhalt prüfen ---------- */
SF.pointHas = function (x) { return !!((x.title || '').trim() || SF.plain(x.text).trim()); };
SF.pageHasContent = function (p) { return !!(p.heading.trim() || SF.plain(p.callout).trim() || p.images.length || p.points.some(SF.pointHas)); };
SF.prodHas = function (d) { return d.prod.show && d.prod.rows.some(function (r) { return r.label && (SF.prodPct(r) != null || SF.plain(r.note).trim()); }); };
/* Screenshot als eigene Folie: automatisch, wenn keine Zahlen eingetragen sind – oder ausdrücklich eingeschaltet */
SF.prodShot = function (d) { return !!(d.prod.show && d.prod.ref && (d.prod.showShot === true || (d.prod.showShot !== false && !SF.prodHas(d)))); };
SF.chartShot = function (d) { return !!(d.chart.show && d.chart.src && (d.chart.showShot === true || (d.chart.showShot !== false && !SF.chartHas(d)))); };
/* Reihenfolge der Folien im Block Wochenprogramm: 'prod', 'chart' und 'page:<id>' */
SF.auslOrder = function (s) {
  const keys = ['prod', 'chart'].concat(s.pages.map(function (p) { return 'page:' + p.id; }));
  const o = s.data.order || (s.data.order = []);
  for (let i = o.length - 1; i >= 0; i--) if (keys.indexOf(o[i]) < 0 || o.indexOf(o[i]) !== i) o.splice(i, 1);   // gleiche Liste behalten
  keys.forEach(function (k) { if (o.indexOf(k) < 0) o.push(k); });
  return o;
};
SF.chartHas = function (d) { return d.chart.show && d.chart.weeks.some(function (w) { return w.kw && SF.num(w.value) != null; }); };
SF.projHas = function (d) { return d.groups.some(function (g) { return g.rows.some(function (r) { return (r.kunde || r.projekt).trim(); }); }) || !!SF.plain(d.extra.text).trim(); };
SF.persHas = function (part) { return part.groups.some(function (g) { return g.label && SF.num(g.count) > 0; }); };
SF.auditHas = function (d) { return d && d.audit && d.audit.show && d.audit.items.some(function (i) { return i.area; }); };
SF.sectionHasContent = function (s) {
  if (SF.isFixed(s)) return true;
  if (s.pages.some(SF.pageHasContent)) return true;
  if (s.kind === 'auslastung') return SF.prodHas(s.data) || SF.chartHas(s.data) || SF.prodShot(s.data) || SF.chartShot(s.data) || s.pages.some(SF.pageHasContent);
  if (s.kind === 'projekte') return SF.projHas(s.data);
  if (s.kind === 'personal') return SF.persHas(s.data.eigen) || SF.persHas(s.data.extern);
  if (s.kind === 'verbesserung') return !!(s.data.problem || s.data.loesung || s.data.before || s.data.after);
  if (SF.auditHas(s.data)) return true;
  return false;
};

/* ---------- Folien aufbauen ---------- */
SF.buildSlides = function (sf, settings) {
  const slides = [];
  const fx = function (k) { return sf.sections.find(function (s) { return s.kind === k; }); };
  const cover = fx('cover'), agenda = fx('agenda'), end = fx('end');
  const secs = sf.sections.filter(function (s) { return s.enabled && !SF.isFixed(s); });
  slides.push({ type: 'title', sf: sf, sec: cover });
  /* Zusätzliche Agenda-Punkte ohne eigene Folie (z. B. „Persönliche Worte“) */
  const agx = agenda && agenda.data && Array.isArray(agenda.data.items) ? agenda.data.items.filter(function (x) { return (x.title || '').trim(); }).map(function (x) { return { title: x.title, subtitle: x.sub || '', icon: x.icon || 'heart', extra: true }; }) : [];
  if (agenda && agenda.enabled && secs.length + agx.length > 1) slides.push({ type: 'agenda', secs: secs.concat(agx), sec: agenda });
  secs.forEach(function (s, i) {
    const base = { sec: s, num: i + 1, total: secs.length };
    const add = function (o) { slides.push(Object.assign(o, base)); };
    add({ type: 'section' });
    const d = s.data;
    if (s.kind === 'auslastung') {
      SF.auslOrder(s).forEach(function (k) {
        if (k === 'prod') { if (SF.prodHas(d)) add({ type: 'prod' }); if (SF.prodShot(d)) add({ type: 'shot', img: d.prod.ref, title: d.prod.title || 'Produktionssitzung', icon: 'gauge' }); }
        else if (k === 'chart') { if (SF.chartHas(d)) add({ type: 'chart' }); if (SF.chartShot(d)) add({ type: 'shot', img: d.chart.src, title: d.chart.title || 'Auslastung', icon: 'chart' }); }
        else { const p = s.pages.find(function (x) { return 'page:' + x.id === k; }); if (p && SF.pageHasContent(p)) add({ type: 'page', page: p }); }
      });
      return;
    }
    if (s.kind === 'projekte' && SF.projHas(d)) {
      const gs = d.groups.filter(function (g) { return g.rows.some(function (r) { return (r.kunde || r.projekt).trim(); }); });
      if (d.split && gs.length > 1) gs.forEach(function (g, i) { add({ type: 'projects', only: g.id, extra: i === gs.length - 1 }); });
      else add({ type: 'projects' });
    }
    if (s.kind === 'personal') {
      if (d.kpi && (SF.persHas(d.eigen) || SF.persHas(d.extern))) add({ type: 'kpi' });
      if (SF.persHas(d.eigen)) add({ type: 'staff', which: 'eigen' });
      if (SF.persHas(d.extern)) add({ type: 'staff', which: 'extern' });
    }
    if (SF.auditHas(d)) add({ type: 'audit' });
    if (s.kind === 'verbesserung' && (d.problem || d.loesung || d.before || d.after)) add({ type: 'improve' });
    s.pages.filter(SF.pageHasContent).forEach(function (p) { add({ type: 'page', page: p }); });
  });
  if (!end || end.enabled) slides.push({ type: 'end', sf: sf, sec: end });
  slides.forEach(function (sl, i) { sl.index = i; sl.count = slides.length; });
  return slides;
};

/* Layout einer Inhaltsfolie bestimmen. */
SF.pageLayout = function (p) {
  const pts = p.points.filter(SF.pointHas);
  const n = p.images.length;
  if (!n) return { kind: 'text', pts: pts };
  if (!pts.length && n === 1) return { kind: 'image', pts: pts };
  if (!pts.length && n >= 2) return { kind: 'images', pts: pts };
  if (n === 1) return { kind: 'split', pts: pts };
  return { kind: 'splitmulti', pts: pts };
};
/* Aufteilung Text/Bild (Anteil Text an 1700 px) und Schriftfaktor einer Folie */
SF.pageSplit = function (p) { return Math.min(0.72, Math.max(0.28, +p.split || 0.44)); };
SF.pageScale = function (p) { return Math.min(1.7, Math.max(0.6, +p.scale || 1)); };

/* ---------- Screenshot-Plätze (für „Screenshots aktualisieren“) ---------- */
SF.imageSlots = function (sf) {
  const out = [];
  sf.sections.filter(function (s) { return s.enabled; }).forEach(function (s, si) {
    const nr = String(si + 1).padStart(2, '0');
    s.pages.forEach(function (p, pi) {
      p.images.forEach(function (im, ii) {
        out.push({ img: im, sec: s, label: nr + ' ' + s.title, sub: (p.heading || 'Folie ' + (pi + 1)) + (p.images.length > 1 ? ' · Bild ' + (ii + 1) : ''), set: function (n) { p.images[ii] = n; } });
      });
    });
  });
  return out;
};

/* Neues Bild in einen bestehenden Platz: gleicher Zuschnitt, gleiche Markierungen. */
SF.replaceImage = function (old, blob) {
  return SF.imageFromBlob(blob).then(function (fresh) {
    const keep = { id: old.id, shapes: SF.clone(old.shapes || []), caption: old.caption || '', crop: old.crop || null, stale: false };
    if (!old.crop) return Object.assign(fresh, keep);
    return SF.loadImage(fresh.src).then(function (im) {
      const c = old.crop, sx = Math.round(c.x * fresh.w), sy = Math.round(c.y * fresh.h), sw = Math.max(1, Math.round(c.w * fresh.w)), sh = Math.max(1, Math.round(c.h * fresh.h));
      const cv = document.createElement('canvas'); cv.width = sw; cv.height = sh;
      cv.getContext('2d').drawImage(im, sx, sy, sw, sh, 0, 0, sw, sh);
      let src = cv.toDataURL('image/png'); if (src.length > 1600000) src = cv.toDataURL('image/jpeg', 0.9);
      return Object.assign(fresh, keep, { src: src, w: sw, h: sh });
    });
  });
};

/* ---------- Vorlagen ---------- */
SF.makeTemplate = function (sf, name) {
  const t = SF.clone(sf);
  t.sections.forEach(function (s) { s.pages.forEach(function (p) { p.images.forEach(function (im) { im.stale = true; }); }); });
  return { id: SF.uid(), name: name, created: Date.now(), sf: t };
};
