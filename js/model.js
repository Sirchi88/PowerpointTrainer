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
SF.newPage = function () { return { id: SF.uid(), heading: '', points: [], images: [], callout: '' }; };
SF.newPoint = function (text, sub, mark) { return { id: SF.uid(), text: text || '', sub: sub || '', mark: mark || 'none' }; };

SF.SECTION_TEMPLATES = {
  einleitung:   { kind: 'standard', title: 'Einleitung Shopfloor', icon: 'flag' },
  ordnung:      { kind: 'standard', title: 'Ordnung & Sauberkeit', icon: 'broom' },
  arbeit:       { kind: 'standard', title: 'Arbeitssituation', icon: 'clock', subtitle: 'Kurzarbeit · Mehrarbeit · Betriebsurlaub' },
  programm:     { kind: 'auslastung', title: 'Wochenprogramm & Auslastung', icon: 'chart' },
  projekte:     { kind: 'standard', title: 'Projektübersicht', icon: 'folder' },
  organisation: { kind: 'standard', title: 'Organisation & Arbeitssicherheit', icon: 'helmet' },
  personal:     { kind: 'personal', title: 'Personalstatus', icon: 'users' },
  verbesserung: { kind: 'verbesserung', title: 'Verbesserung der Woche', icon: 'bulb' },
  allgemeines:  { kind: 'standard', title: 'Allgemeines', icon: 'info' },
  jahr:         { kind: 'standard', title: 'Jahresrückblick', icon: 'star' },
  frei:         { kind: 'standard', title: 'Neues Thema', icon: 'megaphone' }
};
SF.DEFAULT_ORDER = ['einleitung', 'ordnung', 'arbeit', 'programm', 'projekte', 'organisation', 'personal', 'verbesserung', 'allgemeines'];

SF.newSection = function (tplKey) {
  const t = SF.SECTION_TEMPLATES[tplKey] || SF.SECTION_TEMPLATES.frei;
  const s = { id: SF.uid(), tpl: tplKey, kind: t.kind, title: t.title, subtitle: t.subtitle || '', icon: t.icon, enabled: true, pages: [SF.newPage()], data: {} };
  if (t.kind === 'auslastung') s.data = { chartTitle: 'Auslastung', unit: '%', capacity: 100, weeks: [], summary: '' };
  if (t.kind === 'personal') s.data = {
    eigen: [{ id: SF.uid(), label: 'Arbeitsvorbereitung / Support', count: 0 }, { id: SF.uid(), label: 'Führungskräfte', count: 0 }],
    extern: [], extras: [{ id: SF.uid(), label: 'Krank', count: 0 }, { id: SF.uid(), label: 'Urlaub', count: 0 }], note: ''
  };
  if (t.kind === 'verbesserung') s.data = { problem: '', loesung: '', von: '', before: null, after: null };
  if (tplKey === 'einleitung') s.enabled = false;
  return s;
};

SF.newShopfloor = function (settings) {
  const date = SF.nextFriday();
  return {
    id: SF.uid(), date: date, theme: (settings && settings.defaultTheme) || 'blueprint', xmas: false,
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
    s.pages.forEach(function (p) { p.id = SF.uid(); if (!withImages) p.images = []; });
    if (s.kind === 'verbesserung') s.data = { problem: '', loesung: '', von: '', before: null, after: null };
  });
  return c;
};
SF.addDays = function (s, n) { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return SF.ymd(d); };

SF.defaultSettings = function () {
  return { presenter: '', role: 'Meister', dept: 'Elektromontage', defaultTheme: 'blueprint', endTitle: 'Danke für eure Aufmerksamkeit', endSub: 'Noch Fragen, Wünsche, Anregungen?' };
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
  sf.sections.filter(function (s) { return s.enabled; }).forEach(function (s) {
    if (!SF.sectionHasContent(s)) out.push({ sec: s.id, text: '„' + s.title + '“ ist noch leer.' });
    if (s.kind === 'auslastung' && s.data.weeks.length === 0 && !s.pages.some(function (p) { return p.images.length; })) out.push({ sec: s.id, text: 'Auslastung: keine Wochenwerte und kein Screenshot.' });
    if (s.tpl === 'organisation' && !JSON.stringify(s.pages).toLowerCase().includes('sicherheit')) out.push({ sec: s.id, text: 'Arbeitssicherheit noch nicht erwähnt.' });
  });
  return out;
};

/* Automatischer Text für die Auslastung. */
SF.autoSummary = function (d) {
  const w = d.weeks.filter(function (x) { return x.kw && x.value !== '' && x.value != null; });
  if (!w.length) return '';
  const cap = +d.capacity || 100, over = w.filter(function (x) { return +x.value > cap; });
  const max = w.reduce(function (a, b) { return +b.value > +a.value ? b : a; });
  const min = w.reduce(function (a, b) { return +b.value < +a.value ? b : a; });
  const avg = Math.round(w.reduce(function (a, b) { return a + +b.value; }, 0) / w.length);
  let t = '';
  if (over.length) t += over.map(function (x) { return x.kw; }).join(', ') + ' über Kapazität (Spitze ' + max.kw + ' mit ' + max.value + ' ' + d.unit + '). ';
  else t += 'Alle Wochen im Rahmen der Kapazität. ';
  t += 'Ø ' + avg + ' ' + d.unit + ', schwächste Woche ' + min.kw + ' (' + min.value + ' ' + d.unit + ').';
  return t;
};

/* ---------- Inhalt prüfen ---------- */
SF.pageHasContent = function (p) { return !!(p.heading.trim() || p.callout.trim() || p.images.length || p.points.some(function (x) { return x.text.trim(); })); };
SF.sectionHasContent = function (s) {
  if (s.pages.some(SF.pageHasContent)) return true;
  if (s.kind === 'auslastung') return s.data.weeks.length > 0;
  if (s.kind === 'personal') return s.data.eigen.concat(s.data.extern).some(function (g) { return +g.count > 0; });
  if (s.kind === 'verbesserung') return !!(s.data.problem || s.data.loesung || s.data.before || s.data.after);
  return false;
};

/* ---------- Folien aufbauen ---------- */
SF.buildSlides = function (sf, settings) {
  const slides = [];
  const secs = sf.sections.filter(function (s) { return s.enabled; });
  slides.push({ type: 'title', sf: sf });
  if (secs.length > 1) slides.push({ type: 'agenda', secs: secs });
  secs.forEach(function (s, i) {
    const base = { sec: s, num: i + 1, total: secs.length };
    slides.push(Object.assign({ type: 'section' }, base));
    if (s.kind === 'auslastung' && s.data.weeks.length) slides.push(Object.assign({ type: 'chart' }, base));
    if (s.kind === 'personal' && SF.sectionHasContent(s)) {
      slides.push(Object.assign({ type: 'kpi' }, base));
      if (s.data.eigen.some(function (g) { return +g.count > 0; })) slides.push(Object.assign({ type: 'groups', which: 'eigen' }, base));
      if (s.data.extern.some(function (g) { return +g.count > 0; })) slides.push(Object.assign({ type: 'groups', which: 'extern' }, base));
    }
    if (s.kind === 'verbesserung' && (s.data.problem || s.data.loesung || s.data.before || s.data.after)) slides.push(Object.assign({ type: 'improve' }, base));
    s.pages.filter(SF.pageHasContent).forEach(function (p) { slides.push(Object.assign({ type: 'page', page: p }, base)); });
  });
  slides.push({ type: 'end', sf: sf });
  slides.forEach(function (sl, i) { sl.index = i; sl.count = slides.length; });
  return slides;
};

/* Layout einer Inhaltsfolie bestimmen. */
SF.pageLayout = function (p) {
  const pts = p.points.filter(function (x) { return x.text.trim(); });
  const n = p.images.length;
  if (!n) return { kind: 'text', pts: pts };
  if (!pts.length && n === 1) return { kind: 'image', pts: pts };
  if (!pts.length && n >= 2) return { kind: 'images', pts: pts };
  if (n === 1) return { kind: 'split', pts: pts };
  return { kind: 'splitmulti', pts: pts };
};
