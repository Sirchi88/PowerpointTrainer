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

/* Ältere Daten (reiner Text) auf das neue Format bringen. */
SF.migrate = function (app) {
  const fixSf = function (sf) {
    (sf.sections || []).forEach(function (s) {
      (s.pages || []).forEach(function (p) {
        (p.points || []).forEach(function (pt) {
          if (!pt.fmt) { pt.text = SF.esc(pt.text || ''); pt.sub = SF.esc(pt.sub || ''); pt.fmt = 1; }
          if (pt.title == null) pt.title = '';
        });
        if (!p.calloutFmt) { p.callout = SF.esc(p.callout || '').replace(/\n/g, '<br>'); p.calloutFmt = 1; }
      });
    });
  };
  (app.shopfloors || []).forEach(fixSf);
  (app.templates || []).forEach(function (t) { fixSf(t.sf); });
  if (!app.templates) app.templates = [];
  app.settings = Object.assign(SF.defaultSettings(), app.settings || {});
  return app;
};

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
    s.pages.forEach(function (p) {
      p.id = SF.uid();
      p.points.forEach(function (pt) { pt.id = SF.uid(); });
      if (!withImages) p.images = [];
      p.images.forEach(function (im) { im.id = SF.uid(); im.stale = true; });
    });
    if (s.kind === 'verbesserung') s.data = { problem: '', loesung: '', von: '', before: null, after: null };
  });
  return c;
};
SF.addDays = function (s, n) { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return SF.ymd(d); };

SF.defaultSettings = function () {
  return { presenter: '', role: 'Meister', dept: 'Elektromontage', defaultTheme: 'blueprint', endTitle: 'Danke für eure Aufmerksamkeit', endSub: 'Noch Fragen, Wünsche, Anregungen?', autoAdvance: 2, photo: null };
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
  const stale = SF.imageSlots(sf).filter(function (x) { return x.img && x.img.stale; }).length;
  if (stale) out.unshift({ sec: null, stale: true, text: stale + ' Screenshot' + (stale > 1 ? 's sind' : ' ist') + ' noch von der Vorwoche → „⟳ Screenshots“' });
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
SF.pointHas = function (x) { return !!((x.title || '').trim() || SF.plain(x.text).trim()); };
SF.pageHasContent = function (p) { return !!(p.heading.trim() || SF.plain(p.callout).trim() || p.images.length || p.points.some(SF.pointHas)); };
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
  const pts = p.points.filter(SF.pointHas);
  const n = p.images.length;
  if (!n) return { kind: 'text', pts: pts };
  if (!pts.length && n === 1) return { kind: 'image', pts: pts };
  if (!pts.length && n >= 2) return { kind: 'images', pts: pts };
  if (n === 1) return { kind: 'split', pts: pts };
  return { kind: 'splitmulti', pts: pts };
};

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
