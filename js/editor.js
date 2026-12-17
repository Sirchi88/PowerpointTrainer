/* Eingabe-Oberfläche: Shopfloor anlegen, Themenblöcke füllen, Vorschau, Präsentieren, Export. */
(function () {
  const E = SF.esc;
  const app = { settings: SF.defaultSettings(), shopfloors: [], currentId: null, templates: [] };
  const ui = { secId: null, pageId: null, previewIdx: 0 };
  let saveT = null, prevT = null, previewDeck = null;

  /* ---------- Helfer ---------- */
  function h(tag, attrs) {
    const el = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      const v = attrs[k];
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, '');
      else if (v !== false && v != null) el.setAttribute(k, v);
    });
    for (let i = 2; i < arguments.length; i++) {
      const c = arguments[i];
      (Array.isArray(c) ? c : [c]).forEach(function (x) {
        if (x == null || x === false) return;
        if (typeof x === 'string' && x.indexOf('<svg') === 0) { const t = document.createElement('template'); t.innerHTML = x; el.appendChild(t.content.firstChild); return; }
        el.appendChild(typeof x === 'string' ? document.createTextNode(x) : x);
      });
    }
    return el;
  }
  function $(s) { return document.querySelector(s); }
  function cur() { return app.shopfloors.find(function (s) { return s.id === app.currentId; }); }
  function sec() { const sf = cur(); return sf && sf.sections.find(function (s) { return s.id === ui.secId; }); }
  function toast(t) { document.querySelectorAll('.toast').forEach(function (x) { x.remove(); }); const el = h('div', { class: 'toast', text: t }); document.body.appendChild(el); setTimeout(function () { el.classList.add('out'); }, 2600); setTimeout(function () { el.remove(); }, 3200); }

  function changed(structural) {
    const sf = cur(); if (sf) sf.updated = Date.now();
    clearTimeout(saveT); saveT = setTimeout(save, 400);
    clearTimeout(prevT); prevT = setTimeout(renderPreview, structural ? 0 : 350);
    if (structural) { renderSidebar(); }
    else updateSidebarDots();
  }
  function save() {
    SF.db.set('app', app).then(function () { $('#saved').textContent = 'Gespeichert ' + new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); })
      .catch(function (e) { alert('Speichern fehlgeschlagen: ' + e.message); });
  }

  /* ---------- Eingabe-Felder ---------- */
  function input(obj, key, attrs, structural) {
    attrs = Object.assign({ type: 'text' }, attrs || {});
    const el = h(attrs.type === 'textarea' ? 'textarea' : 'input', Object.assign({}, attrs, { type: attrs.type === 'textarea' ? null : attrs.type }));
    el.value = obj[key] == null ? '' : obj[key];
    el.addEventListener('input', function () { obj[key] = attrs.type === 'number' ? (el.value === '' ? '' : +el.value) : el.value; changed(structural); if (attrs.after) attrs.after(); });
    if (attrs.type === 'textarea') { const fit = function () { el.style.height = 'auto'; el.style.height = (el.scrollHeight + 2) + 'px'; }; el.addEventListener('input', fit); setTimeout(fit, 0); }
    return el;
  }
  /* Formatierbares Textfeld (fett, unterstrichen, kursiv, Farben) */
  const fmtBar = (function () {
    const bar = h('div', { class: 'fmtbar' });
    [['bold', '<b>F</b>', 'Fett (Strg+B)'], ['underline', '<u>U</u>', 'Unterstrichen (Strg+U)'], ['italic', '<i>K</i>', 'Kursiv (Strg+I)']].forEach(function (b) {
      bar.appendChild(h('button', { type: 'button', title: b[2], html: b[1], onmousedown: function (e) { e.preventDefault(); document.execCommand(b[0]); } }));
    });
    bar.appendChild(h('span', { class: 'sep' }));
    Object.keys(SF.TEXT_COLORS).forEach(function (k) {
      bar.appendChild(h('button', { type: 'button', class: 'col', title: { red: 'Rot', yellow: 'Gelb', green: 'Grün', blue: 'Blau' }[k], style: '--c:' + SF.TEXT_COLORS[k], onmousedown: function (e) { e.preventDefault(); document.execCommand('styleWithCSS', false, false); document.execCommand('foreColor', false, SF.TEXT_COLORS[k]); } }));
    });
    bar.appendChild(h('button', { type: 'button', title: 'Formatierung entfernen', text: '⌫', onmousedown: function (e) { e.preventDefault(); document.execCommand('removeFormat'); document.execCommand('unlink'); } }));
    return bar;
  })();
  function rich(obj, key, attrs) {
    attrs = attrs || {};
    const el = h('div', { class: 'rt ' + (attrs.class || ''), contenteditable: 'true', 'data-ph': attrs.placeholder || '', spellcheck: 'true' });
    el.innerHTML = SF.sanitize(obj[key]);
    el.addEventListener('input', function () { obj[key] = SF.sanitize(el.innerHTML); if (!SF.plain(obj[key]).trim() && !el.querySelector('img')) { if (el.innerHTML === '<br>') el.innerHTML = ''; } changed(attrs.structural); });
    el.addEventListener('paste', function (e) {
      const items = Array.from(e.clipboardData ? e.clipboardData.items : []);
      if (items.some(function (i) { return i.kind === 'file' && i.type.indexOf('image/') === 0; })) return;   // Bilder: globaler Einfügen-Handler
      e.preventDefault(); e.stopPropagation();
      document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
    });
    el.addEventListener('focus', function () { const w = el.parentNode; if (w && w.classList.contains('rtwrap')) w.appendChild(fmtBar); fmtBar.classList.add('show'); });
    el.addEventListener('blur', function () { setTimeout(function () { if (!document.activeElement || !document.activeElement.classList.contains('rt')) fmtBar.classList.remove('show'); }, 120); });
    if (attrs.onkeydown) el.addEventListener('keydown', attrs.onkeydown);
    return h('div', { class: 'rtwrap' }, el);
  }
  function field(label, el, hint) {
    // formatierbare Textfelder (contenteditable) dürfen nicht in <label> stecken – sonst lässt sich nicht hineinklicken
    const tag = el && el.classList && (el.classList.contains('rtwrap') || el.querySelector && el.querySelector('.rt')) ? 'div' : 'label';
    return h(tag, { class: 'field' }, h('span', { class: 'fl', text: label }), el, hint ? h('span', { class: 'fh', text: hint }) : null);
  }
  function toggle(obj, key, label, structural) {
    const el = h('label', { class: 'switch' }, h('input', { type: 'checkbox', checked: !!obj[key], onchange: function (e) { obj[key] = e.target.checked; changed(structural !== false); if (structural !== false) renderEditor(); } }), h('i'), label ? h('span', { text: label }) : null);
    return el;
  }
  /* Ampel nach KW (Standard: an) */
  function ampSwitch(obj, curKw, live) {
    return h('label', { class: 'switch' }, h('input', { type: 'checkbox', checked: obj.amp !== false, onchange: function (e) { obj.amp = e.target.checked; if (!live) changed(false); } }), h('i'),
      h('span', { text: 'Ampel-Farben: vergangene KW grün · aktuelle KW ' + curKw + ' 80 % grün / 20 % rot · kommende KW gelb' }));
  }
  function iconBtn(name, title, fn, cls) { return h('button', { class: 'ib ' + (cls || ''), title: title, html: cls === 'up' ? '▲' : cls === 'down' ? '▼' : SF.icon(name), onclick: function (e) { e.stopPropagation(); fn(e); } }); }
  function focusEnd(el) { el.focus(); const r = document.createRange(); r.selectNodeContents(el); r.collapse(false); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); }
  function move(arr, i, d) { const j = i + d; if (j < 0 || j >= arr.length) return false; const t = arr[i]; arr[i] = arr[j]; arr[j] = t; return true; }

  /* ---------- Kopfzeile ---------- */
  function renderTop() {
    const sel = $('#sfSelect'); sel.innerHTML = '';
    app.shopfloors.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }).forEach(function (s) {
      sel.appendChild(h('option', { value: s.id, selected: s.id === app.currentId, text: SF.fmtDate(s.date) + ' · KW ' + SF.isoWeek(s.date) + (s.xmas ? ' ✦' : '') }));
    });
  }

  /* ---------- Seitenleiste ---------- */
  function renderSidebar() {
    const sf = cur(), box = $('#sidebar'); box.innerHTML = '';
    if (!sf) return;
    const kw = h('span', { class: 'kwbadge', text: 'KW ' + SF.isoWeek(sf.date) });
    const dateIn = h('input', { type: 'date', value: sf.date, onchange: function (e) { if (e.target.value) { sf.date = e.target.value; changed(true); renderTop(); } } });
    const wd = new Date(sf.date + 'T12:00:00').getDay();
    box.appendChild(h('div', { class: 'card meta' },
      h('div', { class: 'meta-row' }, field('Datum', dateIn), kw),
      wd !== 5 ? h('div', { class: 'note warn', text: 'Hinweis: Das ist kein Freitag (' + SF.fmtLong(sf.date).split(',')[0] + ').' }) : null,
      h('div', { class: 'field' }, h('span', { class: 'fl', text: 'Design (Schrift & Boxen)' }),
        h('div', { class: 'seg' }, Object.keys(SF.LOOKS).map(function (k) {
          return h('button', { class: (sf.look || 'industrie') === k ? 'on' : '', text: SF.LOOKS[k], onclick: function () { sf.look = k; changed(true); } });
        }))),
      h('div', { class: 'field' }, h('span', { class: 'fl', text: 'Hintergrund' }),
        h('div', { class: 'seg' }, Object.keys(SF.THEMES).map(function (k) {
          return h('button', { class: sf.theme === k ? 'on' : '', text: SF.THEMES[k], onclick: function () { sf.theme = k; changed(true); } });
        }))),
      h('div', { class: 'xrow' }, toggle(sf, 'xmas', '❄ Weihnachtsmodus')),
      h('label', { class: 'field' }, h('span', { class: 'fl', text: 'Animation der Punkte (gilt überall)' }),
        h('select', { onchange: function (e) { app.settings.ptAnim = e.target.value; changed(true); setTimeout(replayPreview, 80); } }, Object.keys(SF.PT_ANIMS).map(function (k) { return h('option', { value: k, selected: (app.settings.ptAnim || 'slide') === k, text: SF.PT_ANIMS[k] }); }))),
      fontSizes(sf)
    ));

    const list = h('div', { class: 'seclist' });
    sf.sections.forEach(function (s, i) {
      const fixed = SF.isFixed(s), sw = s.kind !== 'cover';
      const row = h('div', { class: 'secrow' + (fixed ? ' fixed' : '') + (s.id === ui.secId ? ' on' : '') + (s.enabled ? '' : ' off'), draggable: fixed ? null : 'true', 'data-id': s.id, onclick: function () { selectSection(s.id); } },
        h('span', { class: 'grip', text: fixed ? '' : '⋮⋮', title: fixed ? 'Fester Platz' : 'Ziehen zum Sortieren' }),
        h('span', { class: 'sicon', html: SF.icon(s.icon) }),
        h('span', { class: 'stitle', text: s.title || 'Ohne Titel' }),
        fixed ? h('span', { class: 'fixtag', text: s.kind === 'cover' ? 'Start' : s.kind === 'end' ? 'Ende' : 'fest' }) : h('span', { class: 'dot ' + (SF.sectionHasContent(s) ? 'full' : 'none'), title: SF.sectionHasContent(s) ? 'hat Inhalt' : 'noch leer' }),
        sw ? h('label', { class: 'switch mini', onclick: function (e) { e.stopPropagation(); } }, h('input', { type: 'checkbox', checked: s.enabled, onchange: function (e) { s.enabled = e.target.checked; changed(true); } }), h('i')) : h('span', { class: 'swgap' })
      );
      if (!fixed) {
        row.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/sec', s.id); row.classList.add('dragging'); });
        row.addEventListener('dragend', function () { row.classList.remove('dragging'); });
      }
      row.addEventListener('dragover', function (e) { if (e.dataTransfer.types.includes('text/sec')) { e.preventDefault(); row.classList.add('dropto'); } });
      row.addEventListener('dragleave', function () { row.classList.remove('dropto'); });
      row.addEventListener('drop', function (e) {
        e.preventDefault(); row.classList.remove('dropto');
        const id = e.dataTransfer.getData('text/sec'); const from = sf.sections.findIndex(function (x) { return x.id === id; });
        if (from < 0 || from === i) return;
        const [m] = sf.sections.splice(from, 1); sf.sections.splice(i, 0, m); SF.normalize(sf); changed(true); renderEditor();
      });
      list.appendChild(row);
    });
    const addMenu = h('select', { class: 'addsec', onchange: function (e) { if (!e.target.value) return; const s = SF.newSection(e.target.value); s.enabled = true; sf.sections.push(s); SF.normalize(sf); ui.secId = s.id; changed(true); renderEditor(); } },
      h('option', { value: '', text: '+ Themenblock hinzufügen …' }),
      Object.keys(SF.SECTION_TEMPLATES).filter(function (k) { return !SF.SECTION_TEMPLATES[k].fixed; }).map(function (k) { return h('option', { value: k, text: SF.SECTION_TEMPLATES[k].title }); }));
    box.appendChild(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Themenblöcke', h('span', { class: 'sub', text: 'ziehen zum Sortieren' })), list, addMenu));

    const checks = SF.checks(sf);
    const ideas = SF.SEASON_IDEAS(sf.date);
    if (checks.length || ideas.length) {
      box.appendChild(h('div', { class: 'card tips' }, h('div', { class: 'ct', text: 'Check & Ideen' }),
        checks.map(function (c) { return h('div', { class: 'tip warn', onclick: function () { if (c.stale) shotsDialog(); else selectSection(c.sec); } }, c.text); }),
        ideas.map(function (t) { return h('div', { class: 'tip idea', text: '💡 ' + t }); })));
    }
  }
  /* Schriftgrößen für den ganzen Shopfloor */
  function fontSizes(sf) {
    const fs = sf.fs || (sf.fs = {});
    const row = function (key, label) {
      const v = +fs[key] || 1, out = h('span', { class: 'rv', text: Math.round(v * 100) + ' %' });
      const r = h('input', { type: 'range', min: 0.7, max: 1.6, step: 0.05, value: v });
      r.addEventListener('input', function () { fs[key] = +r.value; out.textContent = Math.round(fs[key] * 100) + ' %'; changed(false); });
      return h('label', { class: 'fsrow' }, h('span', { text: label }), r, out);
    };
    return h('details', { class: 'fsbox', open: !!ui.fsOpen, ontoggle: function (e) { ui.fsOpen = e.target.open; } }, h('summary', { text: 'Aa  Schriftgrößen' }),
      row('head', 'Folien-Überschrift'), row('ptHead', 'Punkt-Überschrift'), row('text', 'Text der Punkte'), row('title', 'Titel Deckblatt / Kapitel'),
      h('button', { class: 'small ghost', text: 'Alle zurücksetzen', onclick: function () { sf.fs = {}; changed(true); } }));
  }
  function updateSidebarDots() {
    const sf = cur(); if (!sf) return;
    sf.sections.forEach(function (s) {
      const row = document.querySelector('.secrow[data-id="' + s.id + '"]'); if (!row) return;
      row.querySelector('.stitle').textContent = s.title || 'Ohne Titel';
      const d = row.querySelector('.dot'); if (d) d.className = 'dot ' + (SF.sectionHasContent(s) ? 'full' : 'none');
    });
  }
  function selectSection(id) {
    ui.secId = id; ui.pageId = null; renderSidebar(); renderEditor(); renderPreview(true);
    if (window.matchMedia('(max-width: 900px)').matches) $('#editor').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- Bilder ---------- */
  function addImages(files, cb) {
    const list = Array.from(files).filter(function (f) { return f.type && f.type.indexOf('image/') === 0; });
    if (!list.length) return;
    Promise.all(list.map(SF.imageFromBlob)).then(function (imgs) { cb(imgs); }).catch(function () { alert('Bild konnte nicht gelesen werden.'); });
  }
  function replaceBtn(img, onDone) {
    const fi = h('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: function (e) {
      const f = e.target.files[0]; if (!f) return;
      const dark = !!img.orig;
      SF.replaceImage(img, f).then(function (n) {
        Object.assign(img, n); delete img.orig;
        if (!dark) return;
        return SF.dashboardLook(img.src).then(function (src) { img.orig = img.src; img.src = src; });
      }).then(function () { onDone(); toast('Bild ersetzt – Zuschnitt & Markierungen übernommen'); });
    } });
    return h('span', {}, h('button', { class: 'small ghost', text: '↻ Ersetzen', title: 'Neues Bild, gleicher Zuschnitt und gleiche Markierungen', onclick: function () { fi.click(); } }), fi);
  }
  function thumb(img, onChange, onDelete, extra) {
    const box = h('div', { class: 'thumb' + (img.stale ? ' stale' : '') });
    const W = 240, H = Math.round(240 * img.h / img.w);
    box.innerHTML = '<div class="tw" style="height:' + Math.min(H, 180) + 'px"><img src="' + img.src + '"><svg class="anno" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet">' + SF.shapesSvg(img.shapes, W, H, 0) + '</svg></div>';
    const cap = h('input', { type: 'text', placeholder: 'Bildunterschrift (optional)', value: img.caption || '' });
    cap.addEventListener('input', function () { img.caption = cap.value; changed(false); });
    box.appendChild(h('div', { class: 'tbtns' },
      h('button', { class: 'small primary', text: '✎ Markieren', onclick: function () { SF.annotate(img, function (res) { Object.assign(img, res); delete img.orig; onChange(); }); } }),
      replaceBtn(img, onChange),
      h('button', { class: 'small ghost' + (img.orig ? ' on' : ''), text: img.orig ? '◐ Original' : '◐ Dashboard-Look', title: 'Hellen Screenshot in dunkle Folienfarben umwandeln (Farben bleiben erhalten)', onclick: function () {
        if (img.orig) { img.src = img.orig; delete img.orig; onChange(); return; }
        const o = img.src; SF.dashboardLook(o).then(function (src) { img.orig = o; img.src = src; onChange(); toast('Dashboard-Look angewendet'); });
      } }),
      extra || chartBtn(img, onChange),
      img.stale ? h('button', { class: 'small ghost', text: '✓ Passt so', title: 'Bild bleibt wie in der Vorwoche', onclick: function () { img.stale = false; onChange(); } }) : null,
      h('button', { class: 'small ghost', text: 'Entfernen', onclick: function () { if (confirm('Bild entfernen?')) onDelete(); } })));
    if (img.stale) box.appendChild(h('span', { class: 'stalebadge', text: 'Vorwoche – ersetzen?' }));
    box.appendChild(cap);
    if (img.shapes.length) box.appendChild(h('span', { class: 'badge', text: img.shapes.length + ' Markierung' + (img.shapes.length > 1 ? 'en' : '') }));
    return box;
  }
  function chartBtn(img, onChange) {
    const sf = cur();
    const b = h('button', { class: 'small ghost' + (img.asChart ? ' on' : ''), text: img.asChart ? '▦ Diagramm bearbeiten' : '▦ Diagramm erkennen', title: 'Balken, Zahlen und KWs aus dem Bild lesen und im Stil der Präsentation zeichnen',
      onclick: function () { chartDialog(img, sf, { onApply: onChange }); } });
    // Neues Bild: kurz prüfen, ob es nach Diagramm aussieht -> Knopf hervorheben
    if (img.chartHint == null && !img.asChart) {
      img.chartHint = 0;
      SF.scanChart(img.src).then(function (r) {
        img.chartHint = r.bars.length;
        if (r.bars.length >= 3 && b.isConnected) { b.classList.add('hint'); b.textContent = '▦ Diagramm erkannt – im Folien-Stil zeigen?'; toast('Im Bild steckt ein Diagramm – „▦ Diagramm erkannt“ anklicken, um es im Folien-Stil zu zeigen.'); }
      }).catch(function () {});
    } else if (img.chartHint >= 3 && !img.asChart) { b.classList.add('hint'); b.textContent = '▦ Diagramm erkannt – im Folien-Stil zeigen?'; }
    return b;
  }
  function dropzone(label, onFiles, active) {
    const fileIn = h('input', { type: 'file', accept: 'image/*', multiple: true, style: 'display:none', onchange: function (e) { onFiles(e.target.files); e.target.value = ''; } });
    const dz = h('div', { class: 'dropzone' + (active ? ' active' : ''), onclick: function () { fileIn.click(); } },
      h('span', { html: SF.icon('folder') }), h('div', {}, h('b', { text: label }), h('div', { class: 'fh', text: 'Klicken, Datei hierher ziehen oder Screenshot mit Strg+V einfügen' })), fileIn);
    dz.addEventListener('dragover', function (e) { e.preventDefault(); dz.classList.add('over'); });
    dz.addEventListener('dragleave', function () { dz.classList.remove('over'); });
    dz.addEventListener('drop', function (e) { e.preventDefault(); dz.classList.remove('over'); onFiles(e.dataTransfer.files); });
    return dz;
  }
  let pasteTarget = null;

  /* ---------- Editor ---------- */
  function renderEditor() {
    const box = $('#editor'); box.innerHTML = '';
    const sf = cur(); if (!sf) return;
    let s = sec();
    if (!s) { s = sf.sections[0]; ui.secId = s && s.id; }
    if (!s) { box.appendChild(h('div', { class: 'empty-state', text: 'Keine Themenblöcke. Links einen hinzufügen.' })); return; }
    const idx = sf.sections.indexOf(s);
    box.appendChild(h('div', { class: 'mnav' },
      h('button', { class: 'ib', text: '◀', disabled: idx === 0, onclick: function () { selectSection(sf.sections[idx - 1].id); } }),
      h('select', { onchange: function (e) { selectSection(e.target.value); } }, sf.sections.map(function (x, i) { return h('option', { value: x.id, selected: x.id === s.id, text: String(i + 1).padStart(2, '0') + ' · ' + x.title + (x.enabled ? '' : ' (aus)') }); })),
      h('button', { class: 'ib', text: '▶', disabled: idx === sf.sections.length - 1, onclick: function () { selectSection(sf.sections[idx + 1].id); } })));

    // Feste Blöcke: Deckblatt, Agenda, Abschluss
    if (SF.isFixed(s)) {
      box.appendChild(h('div', { class: 'card sechead fixedhead' + (s.enabled ? '' : ' disabled') },
        h('div', { class: 'sh-row' }, h('span', { class: 'iconpick static', html: SF.icon(s.icon) }),
          h('div', { class: 'grow' }, h('div', { class: 'fixtitle', text: s.title }), h('div', { class: 'fh', text: s.kind === 'cover' ? 'Erste Folie – immer dabei.' : s.kind === 'agenda' ? 'Zweite Folie – listet automatisch alle eingeschalteten Themenblöcke.' : 'Letzte Folie.' })),
          s.kind !== 'cover' ? h('div', { class: 'sh-act' }, toggle(s, 'enabled', s.enabled ? 'In Präsentation' : 'Ausgeblendet')) : null)));
      if (s.kind === 'cover') box.appendChild(editCover(s, sf));
      if (s.kind === 'agenda') box.appendChild(editAgenda(s, sf));
      if (s.kind === 'end') box.appendChild(editEnd(s, sf));
      return;
    }

    // Kopf: Icon, Titel
    const iconPick = h('button', { class: 'iconpick', title: 'Symbol wählen', html: SF.icon(s.icon), onclick: function (e) { e.stopPropagation(); openIconPicker(iconPick, s); } });
    const mv = function (d) { if (move(sf.sections, idx, d)) { SF.normalize(sf); changed(true); renderEditor(); } };
    box.appendChild(h('div', { class: 'card sechead' + (s.enabled ? '' : ' disabled') },
      h('div', { class: 'sh-row' }, iconPick,
        h('div', { class: 'grow' }, input(s, 'title', { class: 'big', placeholder: 'Titel des Themenblocks' }, false),
          input(s, 'subtitle', { class: 'subin', placeholder: 'Untertitel (optional, z. B. Kurzarbeit · Mehrarbeit)' })),
        h('div', { class: 'sh-act' },
          toggle(s, 'enabled', s.enabled ? 'In Präsentation' : 'Ausgeblendet'),
          h('div', { class: 'btnrow' },
            iconBtn('trend', 'Nach oben', function () { mv(-1); }, 'up'),
            iconBtn('trend', 'Nach unten', function () { mv(1); }, 'down'),
            h('button', { class: 'small ghost danger', text: 'Löschen', onclick: function () { if (confirm('Themenblock „' + s.title + '“ löschen?')) { sf.sections.splice(idx, 1); ui.secId = null; changed(true); renderEditor(); } } }))))));

    if (s.kind === 'projekte') box.appendChild(editProjekte(s));
    if (s.kind === 'personal') { box.appendChild(editStaff(s, 'eigen')); box.appendChild(editStaff(s, 'extern')); box.appendChild(editKpi(s)); }
    if (s.kind === 'verbesserung') box.appendChild(editVerbesserung(s));
    if (s.data && s.data.audit) box.appendChild(editAudit(s));

    // Ideen
    const ideas = (SF.IDEAS[s.tpl] || []).slice();
    if (ideas.length) {
      box.appendChild(h('div', { class: 'ideas' }, h('span', { class: 'il', text: 'Ideen:' }), ideas.map(function (t) {
        return h('button', { class: 'chip', text: '+ ' + t, onclick: function () { const p = s.pages[s.pages.length - 1] || (s.pages.push(SF.newPage()), s.pages[0]); p.points.push(SF.newPoint(t)); ui.pageId = p.id; changed(true); renderEditor(); } });
      })));
    }

    // Wochenprogramm: alle Folien in frei wählbarer Reihenfolge
    if (s.kind === 'auslastung') {
      const order = SF.auslOrder(s);
      box.appendChild(h('div', { class: 'fh', style: 'margin:-4px 0 10px', text: 'Reihenfolge der Folien mit ▲ ▼ rechts an jeder Karte ändern.' }));
      order.forEach(function (k, oi) {
        let el;
        if (k === 'prod') el = editProd(s, sf);
        else if (k === 'chart') el = editChart(s, sf);
        else { const pi = s.pages.findIndex(function (x) { return 'page:' + x.id === k; }); el = editPage(s, s.pages[pi], pi); }
        const mvo = function (d) { if (move(order, oi, d)) { changed(true); renderEditor(); renderPreview(true); } };
        box.appendChild(h('div', { class: 'ordwrap' }, el, h('div', { class: 'ordbtns' },
          h('button', { class: 'ib', title: 'Folie nach vorne', text: '▲', disabled: oi === 0, onclick: function () { mvo(-1); } }),
          h('span', { class: 'ordn', text: String(oi + 1) }),
          h('button', { class: 'ib', title: 'Folie nach hinten', text: '▼', disabled: oi === order.length - 1, onclick: function () { mvo(1); } }))));
      });
      box.appendChild(h('button', { class: 'addpage', text: '+ Weitere Folie in „' + s.title + '“', onclick: function () { const p = SF.newPage(); s.pages.push(p); ui.pageId = p.id; changed(true); renderEditor(); } }));
      return;
    }

    // Folien
    const special = ['auslastung', 'projekte', 'personal', 'verbesserung'].indexOf(s.kind) >= 0;
    if (special && s.pages.length) box.appendChild(h('div', { class: 'sepline', text: 'Weitere Folien mit Text & Bildern' }));
    s.pages.forEach(function (p, pi) { box.appendChild(editPage(s, p, pi)); });
    box.appendChild(h('button', { class: 'addpage', text: '+ Weitere Folie in „' + s.title + '“', onclick: function () { const p = SF.newPage(); s.pages.push(p); ui.pageId = p.id; changed(true); renderEditor(); } }));
  }

  function editPage(s, p, pi) {
    const card = h('div', { class: 'card page' + (ui.pageId === p.id ? ' active' : ''), 'data-page': p.id });
    card.addEventListener('focusin', function () { setActivePage(p.id); });
    card.addEventListener('click', function () { setActivePage(p.id); });
    const ptsBox = h('div', { class: 'pts' });
    function drawPts() {
      ptsBox.innerHTML = '';
      p.points.forEach(function (pt, j) {
        const marks = h('div', { class: 'marks' }, [['none', '→', 'Normal'], ['warn', '!', 'Achtung'], ['ok', '✓', 'Erledigt / positiv'], ['info', 'i', 'Info']].map(function (m) {
          return h('button', { class: 'mk mk-' + m[0] + (pt.mark === m[0] ? ' on' : ''), title: m[2], text: m[1], onclick: function () { pt.mark = m[0]; changed(false); drawPts(); } });
        }));
        const t = rich(pt, 'text', { class: 'pt-in', placeholder: 'Text, z. B. „Im Januar ist keine Mehrarbeit vorgesehen.“', onkeydown: function (e) {
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const np = SF.newPoint(); p.points.splice(j + 1, 0, np); changed(true); drawPts(); ptsBox.querySelectorAll('.pt-in')[j + 1].focus(); }
          if (e.key === 'Backspace' && !SF.plain(pt.text) && !pt.title && p.points.length > 0) { e.preventDefault(); p.points.splice(j, 1); changed(true); drawPts(); const all = ptsBox.querySelectorAll('.pt-in'); if (all[j - 1]) focusEnd(all[j - 1]); }
        } });
        ptsBox.appendChild(h('div', { class: 'ptrow' }, marks,
          h('div', { class: 'grow' }, input(pt, 'title', { class: 'pt-title', placeholder: 'Überschrift (optional), z. B. Mehrarbeit' }), t,
            rich(pt, 'sub', { class: 'sub-in', placeholder: 'Detail / Verantwortlich / Termin (optional)' })),
          h('div', { class: 'ptbtns' },
            iconBtn('trend', 'Hoch', function () { if (move(p.points, j, -1)) { changed(false); drawPts(); } }, 'up'),
            iconBtn('trend', 'Runter', function () { if (move(p.points, j, 1)) { changed(false); drawPts(); } }, 'down'),
            h('button', { class: 'ib x', title: 'Löschen', text: '×', onclick: function () { p.points.splice(j, 1); changed(true); drawPts(); } }))));
      });
    }
    drawPts();
    const imgBox = h('div', { class: 'imgs' });
    function drawImgs() {
      imgBox.innerHTML = '';
      p.images.forEach(function (im, j) {
        imgBox.appendChild(thumb(im, function () { changed(true); drawImgs(); }, function () { p.images.splice(j, 1); changed(true); drawImgs(); },
          p.images.length > 1 ? h('button', { class: 'small ghost', text: '◀', title: 'Nach vorne', onclick: function () { if (move(p.images, j, -1)) { changed(true); drawImgs(); } } }) : null));
      });
      imgBox.appendChild(dropzone(p.images.length ? 'Weiteres Bild' : 'Screenshot / Bild hinzufügen', function (files) { addImages(files, function (imgs) { p.images.push.apply(p.images, imgs); changed(true); drawImgs(); }); }, ui.pageId === p.id));
    }
    drawImgs();
    card._paste = function (imgs) { p.images.push.apply(p.images, imgs); changed(true); drawImgs(); };

    card.appendChild(h('div', { class: 'ph' },
      h('span', { class: 'pnum', text: 'Folie ' + (pi + 1) }),
      input(p, 'heading', { class: 'ph-in', placeholder: 'Überschrift dieser Folie (optional, sonst Titel des Blocks)' }),
      s.pages.length > 1 ? h('button', { class: 'small ghost danger', text: 'Folie löschen', onclick: function () { if (confirm('Folie löschen?')) { s.pages.splice(pi, 1); changed(true); renderEditor(); } } }) : null));
    card.appendChild(ptsBox);
    card.appendChild(h('button', { class: 'small ghost addpt', text: '+ Punkt (oder Enter im Textfeld)', onclick: function () { p.points.push(SF.newPoint()); changed(true); drawPts(); const all = ptsBox.querySelectorAll('.pt-title'); all[all.length - 1].focus(); } }));
    card.appendChild(imgBox);
    card.appendChild(sizeCtl(p));
    card.appendChild(h('div', { class: 'field' }, h('span', { class: 'fl', text: 'Kommentar auf der Folie' }), rich(p, 'callout', { placeholder: 'z. B. „Bitte bis Mittwoch erledigen“ – erscheint als Hinweis-Kasten unten' })));
    return card;
  }
  /* Größe: Schrift und Aufteilung Text/Bild (auch per Ziehen in der Vorschau) */
  function sizeCtl(p) {
    const pct = function (v) { return Math.round(v * 100) + ' %'; };
    const sc = h('input', { type: 'range', min: 0.6, max: 1.7, step: 0.05, value: SF.pageScale(p), 'data-ctl': 'scale', 'data-page': p.id });
    const scv = h('span', { class: 'rv', text: pct(SF.pageScale(p)) });
    const sp = h('input', { type: 'range', min: 0.28, max: 0.72, step: 0.01, value: SF.pageSplit(p), 'data-ctl': 'split', 'data-page': p.id });
    const spv = h('span', { class: 'rv', text: pct(SF.pageSplit(p)) });
    sc.addEventListener('input', function () { p.scale = +sc.value; scv.textContent = pct(p.scale); changed(false); });
    sp.addEventListener('input', function () { p.split = +sp.value; spv.textContent = pct(p.split); changed(false); });
    sc._v = scv; sp._v = spv;
    return h('div', { class: 'sizectl' }, h('span', { class: 'fl', text: 'Größe' }),
      h('label', {}, 'Schrift', sc, scv),
      h('label', { title: 'Nur bei Text + Bild auf einer Folie' }, 'Textbreite (bei Text + Bild)', sp, spv),
      h('button', { class: 'small ghost', text: 'Zurücksetzen', onclick: function () { delete p.scale; delete p.split; sc.value = 1; sp.value = 0.44; scv.textContent = '100 %'; spv.textContent = '44 %'; changed(false); } }),
      h('span', { class: 'fh', text: 'Tipp: in der Vorschau an den gelben Griffen ziehen.' }));
  }
  function setActivePage(id) {
    if (ui.pageId === id) return;
    ui.pageId = id;
    document.querySelectorAll('.card.page').forEach(function (c) { c.classList.toggle('active', c.dataset.page === id); c.querySelectorAll('.dropzone').forEach(function (d) { d.classList.toggle('active', c.dataset.page === id); }); });
    renderPreview(true);
  }

  /* ---------- Spezial-Editoren ---------- */
  function seg(obj, key, opts, structural, after) {
    return h('div', { class: 'seg' }, Object.keys(opts).map(function (k) {
      return h('button', { type: 'button', class: obj[key] === k ? 'on' : '', html: opts[k], onclick: function (e) { obj[key] = k; e.currentTarget.parentNode.querySelectorAll('button').forEach(function (b) { b.classList.remove('on'); }); e.currentTarget.classList.add('on'); changed(structural); if (after) after(); } });
    }));
  }
  function iconPickFor(obj, key, after) {
    const b = h('button', { type: 'button', class: 'iconpick sm', title: 'Symbol wählen', html: SF.icon(obj[key] || 'users'), onclick: function (e) { e.stopPropagation(); openIconPicker(b, obj, key, function () { b.innerHTML = SF.icon(obj[key]); if (after) after(); }); } });
    return b;
  }
  function imgSlot(obj, key, label, extra) {
    const b = h('div', { class: 'slot' });
    function draw() {
      b.innerHTML = ''; if (label) b.appendChild(h('div', { class: 'fl', text: label }));
      if (obj[key]) b.appendChild(thumb(obj[key], function () { changed(true); draw(); }, function () { obj[key] = null; changed(true); draw(); }, extra ? extra(draw) : null));
      else b.appendChild(dropzone((label || 'Bild') + ' hinzufügen', function (f) { addImages(f, function (imgs) { obj[key] = imgs[0]; changed(true); draw(); }); }));
    }
    b._paste = function (imgs) { obj[key] = imgs[0]; changed(true); draw(); };
    b._redraw = draw;
    draw(); return b;
  }
  function cardHead(icon, title, sub, right) {
    return h('div', { class: 'ct' }, SF.icon(icon), ' ' + title, sub ? h('span', { class: 'sub', text: sub }) : null, right || null);
  }
  function rowBtns(arr, j, redraw, structural) {
    return h('div', { class: 'ptbtns' },
      iconBtn('trend', 'Hoch', function () { if (move(arr, j, -1)) { changed(structural); redraw(); } }, 'up'),
      iconBtn('trend', 'Runter', function () { if (move(arr, j, 1)) { changed(structural); redraw(); } }, 'down'),
      h('button', { class: 'ib x', title: 'Löschen', text: '×', onclick: function () { arr.splice(j, 1); changed(true); redraw(); } }));
  }
  /* Kurze Notizen als Punkte (Markierung, Überschrift, Text) */
  function notesEditor(arr, ph) {
    const box = h('div', { class: 'notes' });
    function draw() {
      box.innerHTML = '';
      arr.forEach(function (pt, j) {
        const marks = h('div', { class: 'marks' }, [['none', '→', 'Normal'], ['warn', '!', 'Achtung'], ['ok', '✓', 'Positiv'], ['info', 'i', 'Info']].map(function (m) {
          return h('button', { class: 'mk mk-' + m[0] + (pt.mark === m[0] ? ' on' : ''), title: m[2], text: m[1], onclick: function () { pt.mark = m[0]; changed(false); draw(); } });
        }));
        box.appendChild(h('div', { class: 'ptrow' }, marks,
          h('div', { class: 'grow' }, input(pt, 'title', { class: 'pt-title', placeholder: 'Überschrift (optional)' }), rich(pt, 'text', { class: 'pt-in', placeholder: ph || 'Notiz' })),
          rowBtns(arr, j, draw, false)));
      });
      box.appendChild(h('button', { class: 'small ghost', text: '+ Notiz', onclick: function () { arr.push(SF.newPoint()); changed(true); draw(); } }));
    }
    draw(); return box;
  }

  /* Schalter: Screenshot zusätzlich als eigene Folie zeigen */
  function shotSwitch(part, data, test) {
    const cb = h('input', { type: 'checkbox', checked: test(data), onchange: function (e) { part.showShot = e.target.checked; changed(true); } });
    return h('div', { class: 'shotsw' }, h('label', { class: 'switch' }, cb, h('i'), h('span', { text: 'Screenshot als eigene Folie zeigen' })),
      h('span', { class: 'fh', text: 'Ohne eingetippte Zahlen wird der Screenshot automatisch gezeigt.' }));
  }

  /* Deckblatt */
  function editCover(s, sf) {
    const d = s.data, st = app.settings, card = h('div', { class: 'card special' });
    const art = iconPickFor(d, 'art');
    card.appendChild(cardHead('flag', 'Deckblatt', 'Leere Felder = automatisch'));
    card.appendChild(h('div', { class: 'grid2' },
      field('Großer Titel', input(d, 'title', { class: 'big', placeholder: 'Shopfloor', after: function () { sf.title = d.title; } })),
      field('Oberzeile', input(d, 'kicker', { placeholder: (st.dept || 'Bereich') + ' · Wochen-Shopfloor' }))));
    card.appendChild(h('div', { class: 'grid2' },
      field('Unterzeile', input(d, 'subline', { placeholder: SF.fmtLong(sf.date) })),
      field('Plakette (optional)', input(d, 'tag', { placeholder: sf.xmas ? 'Weihnachts-Shopfloor' : 'z. B. Sonderausgabe' }), 'Kleines Etikett neben der Oberzeile – steht jetzt neben dem Text, nicht mehr über deinem Namen.')));
    card.appendChild(h('div', { class: 'grid2' },
      h('div', { class: 'field' }, h('span', { class: 'fl', text: 'Bild rechts' }), h('div', { class: 'btnrow' }, art, h('span', { class: 'fh', text: sf.xmas ? 'Im Weihnachtsmodus wird der Schaltschrank zum Stern.' : 'Großes Strich-Symbol rechts.' }))),
      h('div', { class: 'field' }, h('span', { class: 'fl', text: 'Name & Foto' }), h('div', { class: 'btnrow' }, toggle(d, 'showPresenter', 'anzeigen', false), h('button', { class: 'small ghost', text: 'Name / Foto ändern …', onclick: settingsDialog })))));
    return card;
  }

  /* Agenda: Stil mit Mini-Vorschau */
  function agendaThumb(k) {
    const box = '<i></i>'.repeat(6);
    if (k === 'kacheln') return '<span class="agt kach">' + box + '</span><b>Kacheln</b>';
    if (k === 'zeitstrahl') return '<span class="agt zeit"><em></em>' + '<i></i>'.repeat(5) + '</span><b>Zeitstrahl</b>';
    return '<span class="agt list">' + '<i></i>'.repeat(4) + '</span><b>Liste</b>';
  }
  function editAgenda(s, sf) {
    const d = s.data, card = h('div', { class: 'card special' });
    const opts = {}; Object.keys(SF.AGENDA_STYLES).forEach(function (k) { opts[k] = agendaThumb(k); });
    card.appendChild(cardHead('list', 'Agenda', 'Inhalt kommt automatisch aus den Themenblöcken'));
    card.appendChild(h('div', { class: 'grid2' }, field('Überschrift', input(d, 'title', { placeholder: 'Agenda' })), field('Unterzeile (optional)', input(d, 'sub', { placeholder: 'z. B. Was uns diese Woche bewegt' }))));
    const sg = seg(d, 'style', opts, false); sg.classList.add('agstyles');
    card.appendChild(field('Aussehen', sg));
    const secs = sf.sections.filter(function (x) { return x.enabled && !SF.isFixed(x); });
    card.appendChild(h('div', { class: 'aglist' }, secs.map(function (x, i) { return h('span', { class: 'chip static', html: String(i + 1).padStart(2, '0') + ' ' + SF.icon(x.icon) + ' ' + E(x.title) }); })));
    card.appendChild(h('div', { class: 'fh', text: 'Reihenfolge und Auswahl änderst du links in der Liste der Themenblöcke. Bei nur einem Block wird die Agenda übersprungen.' }));
    /* Zusätzliche Punkte nur für die Agenda – ohne eigene Folie */
    if (!Array.isArray(d.items)) d.items = [];
    const xl = h('div', { class: 'stack' });
    function drawX() {
      xl.innerHTML = '';
      d.items.forEach(function (it, i) {
        xl.appendChild(h('div', { class: 'row agx' }, h('span', { class: 'agxn', text: String(secs.length + i + 1).padStart(2, '0') }), iconPickFor(it, 'icon', function () { changed(false); }),
          input(it, 'title', { placeholder: 'z. B. Persönliche Worte' }), input(it, 'sub', { placeholder: 'Unterzeile (optional)' }),
          iconBtn('', 'nach oben', function () { if (move(d.items, i, -1)) { changed(false); drawX(); } }, 'up'),
          iconBtn('', 'nach unten', function () { if (move(d.items, i, 1)) { changed(false); drawX(); } }, 'down'),
          h('button', { class: 'ib del', title: 'Punkt entfernen', text: '×', onclick: function () { d.items.splice(i, 1); changed(false); drawX(); } })));
      });
    }
    drawX();
    card.appendChild(field('Zusätzliche Agenda-Punkte (ohne eigene Folie)', h('div', {}, xl,
      h('button', { class: 'small ghost', text: '+ Punkt hinzufügen', onclick: function () { d.items.push({ id: SF.uid(), title: '', sub: '', icon: 'heart' }); changed(false); drawX(); const ins = xl.querySelectorAll('input'); if (ins.length) ins[ins.length - 2].focus(); } })),
      'Erscheint nur in der Agenda, hinter den Themenblöcken – z. B. „Persönliche Worte“, die du auf der Abschlussfolie sagst.'));
    return card;
  }

  /* Abschluss */
  function editEnd(s, sf) {
    const d = s.data, card = h('div', { class: 'card special' }), y = sf.date.slice(0, 4);
    card.appendChild(cardHead('chat', 'Abschlussfolie'));
    card.appendChild(h('div', { class: 'grid2' },
      field('Überschrift', input(d, 'title', { class: 'big', placeholder: sf.xmas ? 'Frohe Weihnachten & danke für ' + y + '!' : 'Danke für eure Aufmerksamkeit' })),
      field('Unterzeile', input(d, 'sub', { placeholder: sf.xmas ? 'Erholsame Feiertage und einen guten Rutsch.' : 'Noch Fragen, Wünsche, Anregungen?' }))));
    card.appendChild(h('div', { class: 'grid2' },
      h('div', { class: 'field' }, h('span', { class: 'fl', text: 'Symbol' }), iconPickFor(d, 'icon')),
      h('div', { class: 'field' }, h('span', { class: 'fl', text: 'Weihnachtsmann' }), toggle(d, 'santa', '🎅 kommt kurz rein, schaut und geht', false),
        h('span', { class: 'fh', text: sf.xmas ? 'Nur auf dieser letzten Folie – im Browser und in der PowerPoint.' : 'Erscheint nur, wenn der Weihnachtsmodus an ist.' }))));
    return card;
  }

  /* Wochenprogramm: Produktionssitzung */
  function editProd(s, sf) {
    const d = s.data.prod, card = h('div', { class: 'card special' + (d.show ? '' : ' muted') });
    const prevKw = 'KW ' + String((SF.isoWeek(sf.date) + 50) % 52 + 1).padStart(2, '0');
    const rows = h('div', { class: 'prodrows' });
    function draw() {
      rows.innerHTML = '';
      d.rows.forEach(function (x, j) {
        const auto = h('span', { class: 'pctauto' });
        const upd = function () { const v = SF.prodPct(x); auto.textContent = v == null ? '–' : v + ' %'; auto.className = 'pctauto ' + (v == null ? '' : v >= 95 ? 'good' : v >= 85 ? 'mid' : 'low'); };
        upd();
        rows.appendChild(h('div', { class: 'prodrow' },
          h('div', { class: 'pr-top' }, auto,
            input(x, 'label', { class: 'pr-label', placeholder: 'z. B. Rückmeldequote Schaltschrank' }),
            rowBtns(d.rows, j, draw, true)),
          h('div', { class: 'grid3' },
            field('Vorgenommen', input(x, 'plan', { type: 'number', min: 0, after: upd })),
            field('Geschafft', input(x, 'done', { type: 'number', min: 0, after: upd })),
            field('Quote %', input(x, 'pct', { type: 'number', min: 0, max: 200, placeholder: 'auto', after: upd }), 'leer = Geschafft ÷ Vorgenommen')),
          field('Entscheidung / Maßnahme', rich(x, 'note', { placeholder: 'z. B. 3x TM 101 konstruktive Klärung' }))));
      });
      rows.appendChild(h('button', { class: 'small ghost', text: '+ Kennzahl', onclick: function () { d.rows.push(SF.newProdRow()); changed(true); draw(); } }));
    }
    draw();
    card.appendChild(cardHead('gauge', 'Produktionssitzung', 'Wochenrückblick der letzten Woche', toggle(d, 'show', 'zeigen')));
    if (!d.show) return card;
    card.appendChild(h('div', { class: 'grid2' }, field('Überschrift', input(d, 'title', { placeholder: 'Produktionssitzung' })), field('Rückblick auf', input(d, 'kw', { placeholder: prevKw }))));
    const ref = imgSlot(d, 'ref', 'Screenshot');
    card.appendChild(h('div', { class: 'typewith' }, h('div', { class: 'tw-form' }, rows), h('div', { class: 'tw-ref' }, ref,
      shotSwitch(d, s.data, SF.prodShot))));
    return card;
  }

  /* Wochenprogramm: Auslastung / Dashboard als Säulendiagramm */
  function editChart(s, sf) {
    const d = s.data.chart, card = h('div', { class: 'card special' + (d.show ? '' : ' muted') });
    card.appendChild(cardHead('chart', 'Dashboard / Auslastung', 'Balkendiagramm im Folien-Stil', toggle(d, 'show', 'zeigen')));
    if (!d.show) return card;
    const curKw = SF.isoWeek(sf.date);
    card.appendChild(h('div', { class: 'grid3' }, field('Überschrift', input(d, 'title', { placeholder: 'Auslastung' })),
      field('Einheit (Y-Achse)', input(d, 'unit', { placeholder: 'Vorgänge' })),
      field('Kapazitätslinie (optional)', input(d, 'capacity', { type: 'number', placeholder: 'leer = keine' }))));
    card.appendChild(h('div', { class: 'shotsw' }, ampSwitch(d, curKw)));
    const weeks = h('div', { class: 'weeks' });
    function drawWeeks() {
      weeks.innerHTML = '';
      d.weeks.forEach(function (w, j) {
        const isCur = (String(w.kw).match(/\d+/) || [])[0] == curKw;
        weeks.appendChild(h('div', { class: 'wk' + (isCur ? ' cur' : '') }, input(w, 'kw', { placeholder: 'KW', after: drawWeeksSoon }), input(w, 'value', { type: 'number', placeholder: 'Wert' }),
          h('button', { class: 'ib x', text: '×', onclick: function () { d.weeks.splice(j, 1); changed(true); drawWeeks(); } })));
      });
      weeks.appendChild(h('button', { class: 'small ghost', text: '+ Woche', onclick: function () {
        const last = d.weeks[d.weeks.length - 1]; let kw = 'KW' + String(curKw).padStart(2, '0');
        if (last && /\d+/.test(last.kw)) { const n = (+last.kw.match(/\d+/)[0]) % 52 + 1; kw = 'KW' + String(n).padStart(2, '0'); }
        d.weeks.push({ kw: kw, value: '' }); changed(true); drawWeeks();
      } }));
    }
    let wt = null; function drawWeeksSoon() { clearTimeout(wt); wt = setTimeout(function () { const a = document.activeElement, i = Array.from(weeks.querySelectorAll('input')).indexOf(a); drawWeeks(); const n = weeks.querySelectorAll('input')[i]; if (n) n.focus(); }, 900); }
    drawWeeks();
    const quick = h('input', { type: 'text', placeholder: 'z. B. 12 18 22 25 31 27 19' });
    const firstKw = h('input', { type: 'number', min: 1, max: 53, value: Math.max(1, curKw - 2), class: 'num' });
    const shot = imgSlot(d, 'src', 'Dashboard-Screenshot', function (redraw) {
      return h('button', { class: 'small primary', text: '▦ Diagramm erkennen', onclick: function () { chartDialog(d.src, sf, { mode: 'weeks', onApply: function (w) { d.weeks = w; changed(true); drawWeeks(); } }); } });
    });
    card.appendChild(h('div', { class: 'typewith' },
      h('div', { class: 'tw-form' },
        h('div', { class: 'fl', text: 'Werte je KW' }), h('div', { class: 'fh', text: 'Die aktuelle KW ' + curKw + ' wird auf der Folie automatisch hervorgehoben.' }), weeks,
        h('div', { class: 'fl', style: 'margin-top:14px', text: 'Schnell-Eingabe' }),
        h('div', { class: 'btnrow' }, quick, h('span', { class: 'fh', text: 'ab KW' }), firstKw,
          h('button', { class: 'small', text: 'Übernehmen', onclick: function () {
            const vals = quick.value.split(/[\s;,]+/).filter(Boolean).map(function (x) { return +x.replace(',', '.'); }).filter(function (x) { return !isNaN(x); });
            if (!vals.length) return alert('Bitte Zahlen eingeben, getrennt durch Leerzeichen.');
            const k0 = +firstKw.value || curKw;
            d.weeks = vals.map(function (v, j) { return { kw: 'KW' + String((k0 - 1 + j) % 52 + 1).padStart(2, '0'), value: v }; });
            quick.value = ''; changed(true); drawWeeks();
          } }))),
      h('div', { class: 'tw-ref' }, shot, h('div', { class: 'fh', text: 'Screenshot reinziehen → „Diagramm erkennen“: Zahlen und KWs werden gelesen, du prüfst und korrigierst.' }), shotSwitch(d, s.data, SF.chartShot))));
    card.appendChild(h('div', { class: 'fl', style: 'margin-top:16px', text: 'Notizen unter dem Diagramm' }));
    card.appendChild(notesEditor(d.notes, 'z. B. Spitze in KW 53 durch Projekt-Endtermine'));
    return card;
  }

  /* Diagramm-Erkennung: Balken finden + Zahlen/KWs lesen, alles von Hand korrigierbar */
  function chartDialog(img, sf, opts) {
    opts = opts || {};
    const weeksMode = opts.mode === 'weeks', curKw = SF.isoWeek(sf.date);
    const prev = !weeksMode && img.chart ? JSON.parse(JSON.stringify(img.chart)) : null;
    const st = prev || { type: 'col', title: '', unit: '', hl: true, items: [], colors: [], legend: [] };
    let bars = [];          // erkannte Rahmen (fürs Overlay), Index = items[i].b
    const pic = h('img', { src: img.src, alt: '' });
    const ov = h('div', { class: 'scanov' });
    const wrap = h('div', { class: 'scanwrap' }, pic, ov);
    const info = h('div', { class: 'note', text: 'Lese das Diagramm … (beim ersten Mal wird die Texterkennung geladen, das dauert ein paar Sekunden)' });
    const table = h('div', { class: 'ctab' });
    const legBox = h('div', { class: 'cleg' });
    const fmt = function (v) { return v === '' || v == null ? '?' : String(v).replace('.', ','); };
    function drawOv() {
      ov.innerHTML = '';
      st.items.forEach(function (it, j) {
        const b = bars[it.b]; if (!b) return;
        ov.appendChild(h('div', { class: 'sbar' + (it.on === false ? ' off' : '') + (it.check ? ' chk' : ''), title: it.on === false ? 'Klicken: wieder mitnehmen' : 'Klicken: ignorieren',
          style: 'left:' + b.x0 * 100 + '%;width:' + (b.x1 - b.x0) * 100 + '%;top:' + b.top * 100 + '%;height:' + (b.bot - b.top) * 100 + '%',
          onclick: function () { it.on = it.on === false; drawAll(); } }, h('span', { text: it.on === false ? '–' : fmt(it.value) })));
      });
    }
    function drawTable() {
      table.innerHTML = '';
      table.appendChild(h('div', { class: 'crow hdr' }, h('span'), h('span', { text: 'Beschriftung' }), h('span', { text: 'Wert' }), h('span', { text: 'Quelle' }), h('span')));
      st.items.forEach(function (it, j) {
        const lab = h('input', { type: 'text', value: it.label || '', placeholder: 'z. B. KW51' });
        lab.addEventListener('input', function () { it.label = lab.value; });
        const val = h('input', { type: 'text', inputmode: 'decimal', class: 'num', value: it.value === '' || it.value == null ? '' : String(it.value).replace('.', ','), placeholder: '?' });
        val.addEventListener('input', function () { const v = SF.parseNum(val.value); it.value = v == null ? '' : v; it.src = 'von Hand'; it.check = false; drawOv(); });
        const series = st.colors.length > 1 ? h('button', { type: 'button', class: 'sdot', style: 'background:' + (st.colors[it.s || 0] || '#888'), title: 'Reihe wechseln', onclick: function () { it.s = ((it.s || 0) + 1) % st.colors.length; drawTable(); } }) : null;
        table.appendChild(h('div', { class: 'crow' + (it.on === false ? ' off' : '') },
          h('input', { type: 'checkbox', checked: it.on !== false, title: 'mitnehmen', onchange: function (e) { it.on = e.target.checked; drawAll(); } }),
          h('span', { class: 'cl' }, series, lab), val,
          h('span', { class: 'csrc' + (it.check ? ' warn' : ''), text: it.check ? '⚠ prüfen' + (it.read != null ? ' (gelesen ' + fmt(it.read) + ')' : '') : (it.src || '') }),
          h('div', { class: 'ptbtns' },
            h('button', { class: 'ib up', text: '▲', onclick: function () { if (move(st.items, j, -1)) drawAll(); } }),
            h('button', { class: 'ib down', text: '▼', onclick: function () { if (move(st.items, j, 1)) drawAll(); } }),
            h('button', { class: 'ib x', text: '×', onclick: function () { st.items.splice(j, 1); drawAll(); } }))));
      });
      table.appendChild(h('button', { class: 'small ghost', text: '+ Wert von Hand', onclick: function () { st.items.push({ label: '', value: '', on: true, src: 'von Hand' }); drawAll(); } }));
      legBox.innerHTML = '';
      if (st.colors.length > 1) {
        legBox.appendChild(h('span', { class: 'fl', text: 'Datenreihen (Farben aus dem Bild):' }));
        st.colors.forEach(function (c, k) {
          const inp = h('input', { type: 'text', value: st.legend[k] || '', placeholder: k ? 'z. B. Forecast' : 'z. B. Ist' });
          inp.addEventListener('input', function () { st.legend[k] = inp.value; });
          legBox.appendChild(h('span', { class: 'legi' }, h('i', { style: 'background:' + c }), inp));
        });
      }
    }
    function drawAll() { drawOv(); drawTable(); }
    // Werkzeuge: KWs durchnummerieren, Maßstab setzen
    const kw0 = h('input', { type: 'number', min: 1, max: 53, class: 'num', value: Math.max(1, curKw - 2) });
    const refSel = h('select'), refVal = h('input', { type: 'text', inputmode: 'decimal', class: 'num', placeholder: 'Wert' });
    function fillRef() { refSel.innerHTML = ''; st.items.forEach(function (it, j) { if (bars[it.b]) refSel.appendChild(h('option', { value: j, text: (it.label || 'Balken ' + (j + 1)) })); }); }
    const tools = h('div', { class: 'ctools' },
      h('div', { class: 'btnrow' }, h('span', { class: 'fl', text: 'Beschriftung: erste ist KW' }), kw0, h('button', { class: 'small', text: '↻ KWs durchnummerieren', onclick: function () {
        let k = +kw0.value || 1; st.items.forEach(function (it) { if (it.on === false) return; it.label = 'KW' + String(k).padStart(2, '0'); k = k % 52 + 1; }); drawAll();
      } })),
      h('div', { class: 'btnrow' }, h('span', { class: 'fl', text: 'Maßstab:' }), refSel, h('span', { text: '=' }), refVal, h('button', { class: 'small', text: '↻ übrige Werte umrechnen', title: 'Nur Werte, die nicht gelesen oder von Hand eingetragen sind', onclick: function () {
        const r = st.items[+refSel.value], v = SF.parseNum(refVal.value); if (!r || !(v > 0) || !bars[r.b]) return alert('Bitte einen Balken wählen und seinen Wert eintragen.');
        const k = v / bars[r.b].h; r.value = v; r.src = 'von Hand';
        st.items.forEach(function (it) { if (it === r || !bars[it.b] || it.src === 'gelesen' || it.src === 'von Hand') return; it.value = SF.parseNum(String(Math.round(bars[it.b].h * k * 100) / 100)); it.src = 'berechnet'; it.check = false; });
        drawAll();
      } })));
    // Darstellung (nur für Folienbilder)
    const typeSel = h('select', {}, [['col', 'Säulen'], ['bar', 'Balken (liegend)'], ['line', 'Linie'], ['kpi', 'Kennzahlen-Kacheln']].map(function (o) { return h('option', { value: o[0], text: o[1], selected: st.type === o[0] }); }));
    typeSel.addEventListener('change', function () { st.type = typeSel.value; });
    const title = h('input', { type: 'text', value: st.title || '', placeholder: 'Titel über dem Diagramm (optional)' });
    title.addEventListener('input', function () { st.title = title.value; });
    const unit = h('input', { type: 'text', class: 'num', value: st.unit || '', placeholder: 'Einheit', style: 'width:90px' });
    unit.addEventListener('input', function () { st.unit = unit.value.trim(); });
    const hl = h('label', { class: 'switch' }, h('input', { type: 'checkbox', checked: st.hl !== false, onchange: function (e) { st.hl = e.target.checked; } }), h('i'), h('span', { text: 'aktuelle KW ' + curKw + ' hervorheben' }));
    const look = weeksMode ? null : h('div', { class: 'clook' }, h('div', { class: 'btnrow' }, h('span', { class: 'fl', text: 'Darstellung' }), typeSel, title, unit), hl, ampSwitch(st, curKw, true));

    SF.readChart(img.src).then(function (res) {
      bars = res.bars;
      const fresh = res.bars.map(function (b, i) { return { b: i, label: b.label, value: b.value, src: b.vsrc, check: b.check, read: b.read, on: true, color: b.color }; });
      if (!prev) {
        st.items = fresh; st.type = res.horiz ? 'bar' : 'col'; typeSel.value = st.type;
        if (res.title && !st.title) { st.title = res.title; title.value = res.title; }
        if (res.unit && !st.unit) { st.unit = res.unit; unit.value = res.unit; }
      } else {
        st.items.forEach(function (it) { if (it.b != null && !bars[it.b]) delete it.b; });
      }
      // Datenreihen aus den Balkenfarben
      if (!prev || !st.colors.length) {
        const cols = [], dist = function (a, b) { const p = function (c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }; const x = p(a), y = p(b); return Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]); };
        st.items.forEach(function (it) { if (!it.color) return; let k = cols.findIndex(function (c) { return dist(c, it.color) < 90; }); if (k < 0) { cols.push(it.color); k = cols.length - 1; } it.s = k; });
        st.colors = cols.length > 1 ? cols.slice(0, 4) : []; st.legend = st.legend || [];
        if (st.colors.length < 2) st.items.forEach(function (it) { delete it.s; });
      }
      const nr = st.items.filter(function (it) { return it.src === 'gelesen'; }).length, nb = bars.length;
      info.textContent = !nb ? 'Keine Balken gefunden – Werte unten von Hand eintragen („+ Wert von Hand“).' :
        nb + ' ' + (res.horiz ? 'liegende ' : '') + 'Balken erkannt, ' + nr + ' Zahl' + (nr === 1 ? '' : 'en') + ' direkt gelesen' + (res.scale ? '' : ' – kein Maßstab gefunden: unten einen Wert als Maßstab eintragen') +
        (res.ocr ? '' : ' (Texterkennung nicht verfügbar)') + '. Bitte kurz prüfen: Rahmen anklicken = ignorieren, Werte und Beschriftungen sind änderbar.';
      fillRef(); drawAll();
    }).catch(function (e) { info.textContent = 'Erkennung fehlgeschlagen: ' + e.message + ' – Werte von Hand eintragen.'; drawAll(); });

    const body = h('div', { class: 'stack' }, info, h('div', { class: 'scanbox' }, wrap), look, h('div', { class: 'cgrid' }, table, h('div', {}, legBox, tools)));
    const btns = [{ text: 'Abbrechen' }];
    if (!weeksMode && img.chart) btns.push({ text: img.asChart ? 'Wieder Original-Bild zeigen' : 'Original-Bild behalten', fn: function () { img.asChart = false; opts.onApply && opts.onApply(); } });
    btns.push({ text: weeksMode ? 'Werte übernehmen' : 'Als Diagramm im Folien-Stil zeigen', cls: 'primary', fn: function () {
      const use = st.items.filter(function (it) { return it.on !== false && (String(it.label || '').trim() || it.value !== ''); });
      if (!use.length) { alert('Keine Werte zum Übernehmen.'); return false; }
      if (weeksMode) {
        opts.onApply(use.map(function (it) { return { kw: it.label, value: it.value }; }));
        toast(use.length + ' Werte übernommen');
      } else {
        img.chart = { type: st.type, title: st.title, unit: st.unit, hl: st.hl, amp: st.amp !== false, colors: st.colors, legend: st.legend,
          items: st.items.map(function (it) { return { b: it.b, label: it.label, value: it.value, on: it.on !== false, src: it.src, s: it.s || 0 }; }) };
        img.asChart = true; opts.onApply && opts.onApply();
        toast('Diagramm im Folien-Stil übernommen');
      }
    } });
    const bg = modal(weeksMode ? '▦ Werte aus Diagramm übernehmen' : '▦ Diagramm erkennen & im Folien-Stil zeigen', body, btns);
    bg.querySelector('.modal').classList.add('wide');
  }

  /* Projektübersicht */
  function editProjekte(s) {
    const d = s.data, card = h('div', { class: 'card special' });
    const gbox = h('div', { class: 'pgroups' });
    function draw() {
      gbox.innerHTML = '';
      d.groups.forEach(function (g, gi) {
        const rows = h('div', { class: 'projrows' });
        function drawRows() {
          rows.innerHTML = '';
          rows.appendChild(h('div', { class: 'projrow hdr' }, h('span', { text: 'Logo' }), h('span', { text: 'Kunde' }), h('span', { text: 'Projekt' }), h('span', { text: 'Notiz (optional)' }), h('span')));
          g.rows.forEach(function (x, j) {
            rows.appendChild(h('div', { class: 'projrow' }, logoBtn(x, d, drawRows), input(x, 'kunde', { placeholder: 'Kunde' }), input(x, 'projekt', { placeholder: 'Projektnummer' }), input(x, 'note', { placeholder: 'z. B. Auslieferung KW 04' }), rowBtns(g.rows, j, drawRows, false)));
          });
          rows.appendChild(h('button', { class: 'small ghost', text: '+ Projekt', onclick: function () { g.rows.push(SF.newProject()); changed(true); drawRows(); rows.querySelectorAll('.projrow:not(.hdr) input')[g.rows.length * 3 - 3].focus(); } }));
        }
        drawRows();
        gbox.appendChild(h('div', { class: 'pgroup' },
          h('div', { class: 'pg-h' }, iconPickFor(g, 'icon'), input(g, 'title', { class: 'pg-title', placeholder: 'Rubrik, z. B. Laufende Projekte' }), rowBtns(d.groups, gi, draw, true)),
          rows));
      });
      gbox.appendChild(h('button', { class: 'small ghost', text: '+ Rubrik', onclick: function () { d.groups.push({ id: SF.uid(), title: '', icon: 'folder', rows: [SF.newProject()] }); changed(true); draw(); } }));
    }
    draw();
    card.appendChild(cardHead('folder', 'Projektübersicht', 'Kunden & Projekte bleiben von Woche zu Woche erhalten'));
    card.appendChild(gbox);
    card.appendChild(h('div', { class: 'shotsw' }, toggle(d, 'split', 'Jede Rubrik (z. B. laufende / kommende Projekte) auf neuer Seite darstellen'),
      h('span', { class: 'fh', text: 'Aus: alles auf einer Folie nebeneinander. An: eine Folie pro Rubrik, der freie Text kommt auf die letzte.' })));
    card.appendChild(h('div', { class: 'pgroup extra' },
      h('div', { class: 'pg-h' }, iconPickFor(d.extra, 'icon'), input(d.extra, 'title', { class: 'pg-title', placeholder: 'z. B. Allgemein Bereich Zerspanung' })),
      rich(d.extra, 'text', { class: 'long', placeholder: 'Freier Text – auch länger. Enter = neue Zeile.' })));
    return card;
  }

  /* Kundenlogo: Knopf in der Projektzeile + Dialog */
  function sameCustomer(d, kunde) {
    const k = String(kunde || '').trim().toLowerCase(), out = [];
    if (!k) return out;
    d.groups.forEach(function (g) { g.rows.forEach(function (r) { if (String(r.kunde || '').trim().toLowerCase() === k) out.push(r); }); });
    return out;
  }
  function logoBtn(row, d, redraw) {
    const lg = SF.projLogo(row);
    return h('button', { type: 'button', class: 'logobtn' + (lg ? ' has' : ''), title: lg ? 'Logo ändern' : 'Kundenlogo aus dem Internet holen', html: lg ? '<img src="' + SF.esc(lg) + '" alt="">' : '🌐',
      onclick: function () { logoDialog(row, d, redraw); } });
  }
  function logoDialog(row, d, redraw) {
    const name = String(row.kunde || '').trim();
    const dom = h('input', { type: 'text', value: row.logoDomain || SF.logoGuessDomain(name), placeholder: 'z. B. firma.de' });
    const grid = h('div', { class: 'logogrid' }), msg = h('div', { class: 'fh' });
    const fi = h('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: function (e) { const f = e.target.files[0]; if (f) SF.logoFromBlob(f).then(take); } });
    let bg;
    function take(src, note) {
      sameCustomer(d, name).concat([row]).forEach(function (r) { r.logo = src; r.logoDomain = dom.value.trim(); });
      changed(true); redraw(); if (bg) bg.remove();
      toast(note || 'Logo übernommen');
    }
    function search() {
      const v = dom.value.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
      grid.innerHTML = ''; if (!v) return;
      msg.textContent = 'Klick auf das passende Logo. Ist keins dabei: Web-Adresse anpassen oder Bild einfügen.';
      SF.logoSources(v).forEach(function (src) {
        const im = h('img', { src: src.url, alt: '' });
        const tile = h('button', { type: 'button', class: 'logotile', title: src.name }, im, h('span', { text: src.name }));
        im.onerror = function () { tile.remove(); if (!grid.children.length) msg.textContent = 'Nichts gefunden – Web-Adresse prüfen oder Bild einfügen (Strg+V).'; };
        im.onload = function () { if (im.naturalWidth < 8) tile.remove(); };
        tile.onclick = function () {
          tile.classList.add('busy');
          SF.logoToData(src.url).then(function (data) { take(data); }, function () {
            take(src.url, 'Logo übernommen – wird im Browser gezeigt. Für PowerPoint: Bild kopieren und hier mit Strg+V einfügen.');
          });
        };
        grid.appendChild(tile);
      });
    }
    function onPaste(e) {
      if (!bg || !bg.isConnected) { document.removeEventListener('paste', onPaste); return; }
      const f = Array.from(e.clipboardData ? e.clipboardData.items : []).filter(function (i) { return i.kind === 'file' && i.type.indexOf('image/') === 0; }).map(function (i) { return i.getAsFile(); })[0];
      if (f) { e.preventDefault(); SF.logoFromBlob(f).then(take); }
    }
    document.addEventListener('paste', onPaste);
    dom.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); search(); } });
    const body = h('div', { class: 'stack' },
      h('div', { class: 'fh', text: 'Logo für „' + (name || 'Kunde') + '“. Es gilt für alle Zeilen mit diesem Kunden.' }),
      h('div', { class: 'row' }, dom, h('button', { class: 'primary small', text: '🔍 Logo suchen', onclick: search })),
      grid, msg,
      h('div', { class: 'row' },
        h('button', { class: 'small ghost', text: '📁 Bild-Datei wählen', onclick: function () { fi.click(); } }), fi,
        h('a', { class: 'small ghost btnlink', href: 'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(name + ' logo'), target: '_blank', rel: 'noopener', text: '↗ Bildersuche öffnen' }),
        row.logo ? h('button', { class: 'small ghost', text: 'Logo entfernen (Kürzel zeigen)', onclick: function () { sameCustomer(d, name).concat([row]).forEach(function (r) { r.logo = null; }); changed(true); redraw(); bg.remove(); } }) : null),
      h('div', { class: 'fh', text: 'Tipp: Logo im Internet per Rechtsklick „Bild kopieren“ und hier mit Strg+V einfügen. Bei der Suche wird nur die Web-Adresse (z. B. firma.de) an den Logo-Dienst geschickt.' }));
    bg = modal('🌐 Kundenlogo', body, [{ text: 'Schließen' }]);
    search();
  }

  /* Personalstatus eigen / extern */
  function editStaff(s, which) {
    const d = s.data[which], ext = which === 'extern', card = h('div', { class: 'card special' });
    const tot = h('span', { class: 'totalpill' });
    function upd() { tot.innerHTML = 'Gesamt <b>' + SF.groupTotal(d.groups) + '</b>'; }
    const list = h('div', { class: 'staffrows' });
    function draw() {
      list.innerHTML = '';
      d.groups.forEach(function (g, j) {
        list.appendChild(h('div', { class: 'staffrow' + (g.flag ? ' flag' : '') },
          iconPickFor(g, 'icon'),
          h('div', { class: 'grow' },
            h('div', { class: 'sr-top' }, input(g, 'label', { placeholder: ext ? 'Firma' : 'Bereich' }), input(g, 'count', { type: 'number', min: 0, class: 'num', placeholder: '0', after: upd })),
            input(g, 'note', { class: 'sr-note', placeholder: 'Notiz (optional), z. B. davon 1 in Einarbeitung' })),
          h('div', { class: 'sr-opts' },
            h('button', { class: 'ib tog' + (g.flag ? ' on' : ''), title: 'Hervorheben (z. B. ausgeliehen)', text: '⚑', onclick: function () { g.flag = !g.flag; changed(false); draw(); } }),
            h('button', { class: 'ib tog' + (g.sum !== false ? ' on' : ''), title: g.sum !== false ? 'Zählt zur Gesamtzahl' : 'Zählt NICHT zur Gesamtzahl (z. B. Azubis/Durchläufer)', text: 'Σ', onclick: function () { g.sum = g.sum === false; changed(false); upd(); draw(); } })),
          rowBtns(d.groups, j, function () { upd(); draw(); }, false)));
      });
      list.appendChild(h('button', { class: 'small ghost', text: ext ? '+ Firma' : '+ Bereich', onclick: function () { d.groups.push(SF.newGroup('', ext ? 'factory' : 'users')); changed(true); draw(); const all = list.querySelectorAll('.sr-top input:first-child'); all[all.length - 1].focus(); } }));
    }
    upd(); draw();
    card.appendChild(cardHead(ext ? 'factory' : 'users', ext ? 'Personalstatus Extern' : 'Personalstatus Eigen', ext ? 'Firmennamen bleiben nur in deinem Browser' : '⚑ = hervorheben · Σ = zählt zur Summe', tot));
    card.appendChild(field('Überschrift der Folie', input(d, 'title', { placeholder: ext ? 'Personalstatus Extern' : 'Personalstatus Eigen' })));
    card.appendChild(list);
    const szRow = function (key, label) {
      const v = +d[key] || 1, out = h('span', { class: 'rv', text: Math.round(v * 100) + ' %' });
      const r = h('input', { type: 'range', min: 0.7, max: 1.8, step: 0.05, value: v });
      r.addEventListener('input', function () { d[key] = +r.value; out.textContent = Math.round(d[key] * 100) + ' %'; changed(false); });
      return h('label', { class: 'fsrow' }, h('span', { text: label }), r, out);
    };
    card.appendChild(h('div', { class: 'szbox' }, h('div', { class: 'fl', text: 'Schriftgröße auf dieser Folie' }),
      szRow('sizeN', 'Anzahl (Zahl)'), szRow('sizeL', ext ? 'Firmenname' : 'Abteilungsname'),
      h('button', { class: 'small ghost', text: 'Zurücksetzen', onclick: function () { delete d.sizeN; delete d.sizeL; changed(true); renderEditor(); } })));
    card.appendChild(field('Notizen unten auf der Folie', rich(d, 'notes', { placeholder: 'z. B. Reduzierung im Bereich vorerst nicht geplant' })));
    return card;
  }
  function editKpi(s) {
    const d = s.data, card = h('div', { class: 'card special' + (d.kpi ? '' : ' muted') });
    card.appendChild(cardHead('trend', 'Übersichtsfolie (optional)', 'Gesamt · Eigen · Extern als große Zahlen', toggle(d, 'kpi', 'zeigen')));
    if (!d.kpi) return card;
    const box = h('div', { class: 'glist' });
    function draw() {
      box.innerHTML = '';
      d.extras.forEach(function (g, j) { box.appendChild(h('div', { class: 'grow-row' }, input(g, 'label', { placeholder: 'z. B. Krank' }), input(g, 'count', { type: 'number', min: 0, class: 'num' }), rowBtns(d.extras, j, draw, false))); });
      if (d.extras.length < 4) box.appendChild(h('button', { class: 'small ghost', text: '+ Zusatz-Kennzahl', onclick: function () { d.extras.push({ id: SF.uid(), label: '', count: 0 }); changed(true); draw(); } }));
    }
    draw();
    card.appendChild(h('div', { class: 'grid2' }, h('div', {}, h('div', { class: 'fl', text: 'Zusatz-Kennzahlen (max. 4)' }), box), field('Kommentar', rich(d, 'note', { placeholder: 'optional' }))));
    return card;
  }

  /* Ordnung & Sauberkeit: Rundgang mit Ampel */
  function editAudit(s) {
    const a = s.data.audit, card = h('div', { class: 'card special' + (a.show ? '' : ' muted') });
    card.appendChild(cardHead('traffic', 'Rundgang mit Ampel', 'Bereiche bewerten → Ordnungs-Score in %', toggle(a, 'show', 'zeigen')));
    if (!a.show) return card;
    const list = h('div', { class: 'auditrows' });
    function draw() {
      list.innerHTML = '';
      a.items.forEach(function (x, j) {
        list.appendChild(h('div', { class: 'auditrow' },
          h('div', { class: 'lampsel' }, [['ok', 'top'], ['warn', 'geht so'], ['bad', 'nacharbeiten']].map(function (m) {
            return h('button', { class: 'ls ' + m[0] + ((x.status || 'ok') === m[0] ? ' on' : ''), title: m[1], onclick: function () { x.status = m[0]; changed(false); draw(); } });
          })),
          input(x, 'area', { placeholder: 'Bereich, z. B. Linie 1' }), input(x, 'note', { placeholder: 'Bemerkung (optional)' }),
          rowBtns(a.items, j, draw, false)));
      });
      list.appendChild(h('div', { class: 'btnrow' },
        h('button', { class: 'small ghost', text: '+ Bereich', onclick: function () { a.items.push({ id: SF.uid(), area: '', status: 'ok', note: '' }); changed(true); draw(); } }),
        a.items.length ? h('button', { class: 'small ghost', text: 'Alle auf grün', onclick: function () { a.items.forEach(function (x) { x.status = 'ok'; x.note = ''; }); changed(false); draw(); } }) : null));
    }
    draw();
    card.appendChild(field('Überschrift', input(a, 'title', { placeholder: 'Rundgang' })));
    card.appendChild(list);
    card.appendChild(h('div', { class: 'fh', text: 'Bereiche bleiben von Woche zu Woche stehen – jeden Freitag nur die Ampel neu setzen.' }));
    return card;
  }

  function editVerbesserung(s) {
    const d = s.data, card = h('div', { class: 'card special' });
    function slot(key, label) {
      const b = h('div', { class: 'slot' });
      function draw() {
        b.innerHTML = ''; b.appendChild(h('div', { class: 'fl', text: label }));
        if (d[key]) b.appendChild(thumb(d[key], function () { changed(true); draw(); }, function () { d[key] = null; changed(true); draw(); }));
        else b.appendChild(dropzone(label + '-Bild', function (f) { addImages(f, function (imgs) { d[key] = imgs[0]; changed(true); draw(); }); }));
      }
      b._paste = function (imgs) { d[key] = imgs[0]; changed(true); draw(); };
      draw(); return b;
    }
    card.appendChild(h('div', { class: 'ct' }, SF.icon('bulb'), ' Verbesserung der Woche: Problem → Lösung'));
    card.appendChild(h('div', { class: 'grid2' }, field('Problemstellung', input(d, 'problem', { type: 'textarea', rows: 2, placeholder: 'Was war das Problem?' })), field('Lösung', input(d, 'loesung', { type: 'textarea', rows: 2, placeholder: 'Wie wurde es gelöst?' }))));
    card.appendChild(field('Idee von (optional)', input(d, 'von', { placeholder: 'Name oder Team' })));
    card.appendChild(h('div', { class: 'grid2' }, slot('before', 'Vorher'), slot('after', 'Nachher')));
    return card;
  }

  function openIconPicker(anchor, obj, key, after) {
    key = key || 'icon';
    const old = document.querySelector('.iconpop'); if (old) old.remove();
    const pop = h('div', { class: 'iconpop' }, Object.keys(SF.ICONS).map(function (k) {
      return h('button', { class: obj[key] === k ? 'on' : '', title: SF.ICONS[k].label, html: SF.icon(k), onclick: function () { obj[key] = k; pop.remove(); changed(true); if (after) after(); else renderEditor(); } });
    }));
    const r = anchor.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(r.left, innerWidth - 310)) + 'px'; pop.style.top = Math.min(r.bottom + 8, innerHeight - 330) + 'px';
    document.body.appendChild(pop);
    setTimeout(function () { document.addEventListener('click', function f(e) { if (!pop.contains(e.target)) { pop.remove(); document.removeEventListener('click', f); } }); }, 0);
  }

  /* ---------- Vorschau ---------- */
  function previewTargetIndex(slides) {
    const s = sec(); if (!s) return 0;
    let i = -1;
    if (ui.pageId) i = slides.findIndex(function (sl) { return sl.page && sl.page.id === ui.pageId; });
    if (i < 0) i = slides.findIndex(function (sl) { return sl.sec && sl.sec.id === s.id && sl.type !== 'section'; });
    if (i < 0) i = slides.findIndex(function (sl) { return sl.sec && sl.sec.id === s.id; });
    return Math.max(0, i);
  }
  function renderPreview(jump) {
    const sf = cur(); if (!sf) return;
    const host = $('#previewHost');
    previewDeck = new SF.Deck(host, sf, app.settings, { static: true, edit: true });
    if (jump !== false) ui.previewIdx = previewTargetIndex(previewDeck.slides);
    previewDeck.go(Math.min(ui.previewIdx, previewDeck.els.length - 1), true);
    $('#pvInfo').textContent = 'Folie ' + (previewDeck.cur + 1) + ' von ' + previewDeck.els.length;
  }
  // Animation einmal in der Vorschau vorführen
  function replayPreview() {
    if (!previewDeck) return;
    const st = previewDeck.stage, el = previewDeck.els[previewDeck.cur];
    st.classList.remove('static'); el.classList.remove('is-active'); void el.offsetWidth;
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('is-active'); }); });
    setTimeout(function () { if (st.isConnected) st.classList.add('static'); }, 6000);
  }
  function stepPreview(d) {
    if (!previewDeck) return;
    const n = Math.max(0, Math.min(previewDeck.els.length - 1, previewDeck.cur + d));
    ui.previewIdx = n; previewDeck.go(n, true);
    $('#pvInfo').textContent = 'Folie ' + (n + 1) + ' von ' + previewDeck.els.length;
  }

  /* Ziehgriffe in der Vorschau: Schriftgröße und Aufteilung Text/Bild */
  function findPage(id) {
    const sf = cur(); let r = null;
    sf.sections.forEach(function (s) { s.pages.forEach(function (p) { if (p.id === id) r = p; }); });
    return r;
  }
  function wireHandles(host) {
    let drag = null;
    host.addEventListener('pointerdown', function (e) {
      const hd = e.target.closest('.hdl'); if (!hd || !previewDeck) return;
      const slide = hd.closest('.slide'), p = slide && findPage(slide.querySelector('[data-page]').dataset.page); if (!p) return;
      e.preventDefault(); e.stopPropagation();
      const k = previewDeck.stage.getBoundingClientRect().width / 1920;
      drag = { h: hd.dataset.h, p: p, x: e.clientX, y: e.clientY, k: k, body: hd.closest('.body'), hd: hd, s0: SF.pageScale(p), p0: SF.pageSplit(p) };
      hd.setPointerCapture(e.pointerId); host.classList.add('dragging');
    });
    host.addEventListener('pointermove', function (e) {
      if (!drag) return;
      const dx = (e.clientX - drag.x) / drag.k, dy = (e.clientY - drag.y) / drag.k;
      if (drag.h === 'scale') {
        drag.v = Math.round(Math.min(1.7, Math.max(0.6, drag.s0 * (1 + (dx + dy) / 900))) * 100) / 100;
        drag.body.style.setProperty('--ts', drag.v);
      } else {
        drag.v = Math.round(Math.min(0.72, Math.max(0.28, drag.p0 + dx / 1640)) * 100) / 100;
        const tw = Math.round(drag.v * 1640);
        drag.body.style.gridTemplateColumns = tw + 'px ' + (1640 - tw) + 'px';
        drag.hd.style.left = (tw + 30) + 'px';
      }
    });
    function end() {
      if (!drag) return;
      const d = drag; drag = null; host.classList.remove('dragging');
      if (d.v == null) return;
      d.p[d.h] = d.v;
      document.querySelectorAll('[data-ctl="' + d.h + '"][data-page="' + d.p.id + '"]').forEach(function (r) { r.value = d.v; if (r._v) r._v.textContent = Math.round(d.v * 100) + ' %'; });
      changed(false);
    }
    host.addEventListener('pointerup', end);
    host.addEventListener('pointercancel', end);
  }

  /* ---------- Präsentieren ---------- */
  function present(startAt) {
    const sf = cur(); if (!sf) return;
    const ov = h('div', { class: 'present' }, h('div', { class: 'phost' }),
      h('div', { class: 'pctl' }, h('button', { text: '←', onclick: function (e) { e.stopPropagation(); deck.prev(); } }), h('button', { text: '→', onclick: function (e) { e.stopPropagation(); deck.next(); } }), h('button', { text: 'Beenden (Esc)', onclick: function (e) { e.stopPropagation(); end(); } })));
    document.body.appendChild(ov);
    const deck = new SF.Deck(ov.querySelector('.phost'), sf, app.settings, { auto: +app.settings.autoAdvance || 0 });
    document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(function () {});
    setTimeout(function () { deck.fit(); deck.go(startAt || 0); }, 60);
    let hideT;
    function key(e) {
      if (['ArrowRight', 'PageDown', ' ', 'Enter', 'ArrowDown'].includes(e.key)) { e.preventDefault(); deck.next(); }
      else if (['ArrowLeft', 'PageUp', 'Backspace', 'ArrowUp'].includes(e.key)) { e.preventDefault(); deck.prev(); }
      else if (e.key === 'Home') deck.go(0); else if (e.key === 'End') deck.go(deck.els.length - 1);
      else if (e.key === 'Escape') end();
    }
    function fit() { deck.fit(); }
    function fsch() { if (!document.fullscreenElement && ov.isConnected) setTimeout(fit, 50); else fit(); }
    function mm() { ov.classList.add('showctl'); clearTimeout(hideT); hideT = setTimeout(function () { ov.classList.remove('showctl'); }, 1800); }
    function end() { deck.destroy(); document.removeEventListener('keydown', key); window.removeEventListener('resize', fit); document.removeEventListener('fullscreenchange', fsch); ov.remove(); if (document.fullscreenElement) document.exitFullscreen(); }
    ov.addEventListener('click', function () { deck.next(); });
    ov.addEventListener('contextmenu', function (e) { e.preventDefault(); deck.prev(); });
    ov.addEventListener('mousemove', mm);
    document.addEventListener('keydown', key);
    window.addEventListener('resize', fit);
    document.addEventListener('fullscreenchange', fsch);
  }

  /* ---------- Dialoge ---------- */
  function modal(title, body, buttons) {
    const bg = h('div', { class: 'modal-bg' });
    const m = h('div', { class: 'modal small' }, h('h3', { text: title }), body, h('div', { class: 'mbtns' }, buttons.map(function (b) {
      return h('button', { class: b.cls || 'ghost', text: b.text, onclick: function () { if (b.fn && b.fn() === false) return; bg.remove(); } });
    })));
    bg.appendChild(m); document.body.appendChild(bg);
    bg.addEventListener('mousedown', function (e) { if (e.target === bg) bg.remove(); });
    return bg;
  }
  function newShopfloorDialog() {
    const last = app.shopfloors.slice().sort(function (a, b) { return b.date.localeCompare(a.date); })[0];
    let mode = last ? 'copy' : 'empty';
    const withImg = h('input', { type: 'checkbox', checked: true });
    const date = h('input', { type: 'date', value: last ? SF.nextFriday(SF.addDays(last.date, 1)) : SF.nextFriday() });
    const opt = function (val, title, text, checked) {
      return h('label', { class: 'radio' }, h('input', { type: 'radio', name: 'm', checked: checked, onchange: function () { mode = val; } }), h('span', {}, h('b', { text: title }), text ? ' – ' + text : ''));
    };
    const body = h('div', { class: 'stack' },
      field('Datum', date),
      last ? opt('copy', 'Vorwoche übernehmen', 'Inhalte vom ' + SF.fmtDate(last.date) + ' als Startpunkt', true) : null,
      app.templates.map(function (t) { return opt('tpl:' + t.id, 'Vorlage „' + t.name + '“', 'gespeichert am ' + SF.fmtDate(SF.ymd(new Date(t.created))), false); }),
      opt('empty', 'Leer starten', 'mit den Standard-Themenblöcken', !last),
      (last || app.templates.length) ? h('label', { class: 'check' }, withImg, h('span', { text: 'Screenshots als Platzhalter übernehmen – danach einfach die neuen Bilder reinziehen, Zuschnitt & Markierungen bleiben' })) : null);
    modal('Neuer Shopfloor', body, [{ text: 'Abbrechen' }, { text: 'Anlegen', cls: 'primary', fn: function () {
      let sf;
      const tpl = mode.indexOf('tpl:') === 0 && app.templates.find(function (t) { return 'tpl:' + t.id === mode; });
      if (tpl) { sf = SF.copyShopfloor(tpl.sf, withImg.checked); sf.xmas = !!tpl.sf.xmas; }
      else if (mode === 'copy' && last) { sf = SF.copyShopfloor(last, withImg.checked); sf.xmas = last.xmas; }
      else { sf = SF.newShopfloor(app.settings); sf.xmas = false; }
      sf.date = date.value || sf.date;
      app.shopfloors.push(sf); app.currentId = sf.id; ui.secId = null; ui.pageId = null;
      changed(true); renderAll(); toast('Shopfloor für ' + SF.fmtDate(sf.date) + ' angelegt');
      if (SF.imageSlots(sf).some(function (x) { return x.img.stale; })) setTimeout(shotsDialog, 300);
    } }]);
  }

  /* Screenshots der Woche auf einen Schlag aktualisieren */
  function shotsDialog() {
    const sf = cur(); if (!sf) return;
    const list = h('div', { class: 'slotlist' });
    const fi = h('input', { type: 'file', accept: 'image/*', multiple: true, style: 'display:none', onchange: function (e) { fill(Array.from(e.target.files)); e.target.value = ''; } });
    const drop = h('div', { class: 'dropzone big' }, h('b', { text: 'Neue Screenshots hierher ziehen' }), h('span', { text: 'oder klicken / Strg+V – sie werden der Reihe nach in die markierten Plätze gesetzt, mit gleichem Zuschnitt und gleichen Markierungen' }));
    drop.onclick = function () { fi.click(); };
    drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', function () { drop.classList.remove('over'); });
    drop.addEventListener('drop', function (e) { e.preventDefault(); drop.classList.remove('over'); fill(Array.from(e.dataTransfer.files)); });
    function slots() { return SF.imageSlots(sf); }
    function fill(files, target) {
      files = files.filter(function (f) { return f.type && f.type.indexOf('image/') === 0; });
      if (!files.length) return;
      const all = slots();
      let order = target ? [target] : all.filter(function (x) { return x.img.stale; });
      if (!order.length) order = all;
      const jobs = files.slice(0, order.length).map(function (f, i) {
        const sl = order[i];
        return SF.replaceImage(sl.img, f).then(function (n) { Object.assign(sl.img, n); });
      });
      Promise.all(jobs).then(function () {
        changed(true); draw(); renderEditor(); renderSidebar();
        toast(jobs.length + ' Bild' + (jobs.length > 1 ? 'er' : '') + ' aktualisiert' + (files.length > order.length ? ' · ' + (files.length - order.length) + ' übrig (keine freien Plätze)' : ''));
      }).catch(function () { alert('Bild konnte nicht gelesen werden.'); });
    }
    function draw() {
      list.innerHTML = '';
      const all = slots();
      if (!all.length) { list.appendChild(h('div', { class: 'note', text: 'In diesem Shopfloor sind noch keine Screenshots. Füge sie einmal in den Themenblöcken ein und markiere sie – ab dann kannst du sie hier jede Woche mit einem Rutsch austauschen.' })); return; }
      all.forEach(function (sl, i) {
        const one = h('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: function (e) { fill(Array.from(e.target.files), sl); } });
        list.appendChild(h('div', { class: 'slotrow' + (sl.img.stale ? ' stale' : '') },
          h('span', { class: 'snr', text: String(i + 1) }),
          h('img', { src: sl.img.src, alt: '' }),
          h('div', { class: 'grow' }, h('b', { text: sl.label }), h('div', { class: 'sub', text: sl.sub })),
          h('span', { class: 'sst', text: sl.img.stale ? 'Vorwoche' : 'aktuell ✓' }),
          h('button', { class: 'small ghost', text: '↻', title: 'Dieses Bild ersetzen', onclick: function () { one.click(); } }), one,
          sl.img.stale ? h('button', { class: 'small ghost', text: 'Passt', title: 'Bild bleibt wie in der Vorwoche', onclick: function () { sl.img.stale = false; changed(true); draw(); renderEditor(); renderSidebar(); } }) : null));
      });
    }
    draw();
    const bg = modal('⟳ Screenshots der Woche', h('div', { class: 'stack' }, drop, fi, list), [{ text: 'Fertig', cls: 'primary', fn: function () { renderEditor(); renderSidebar(); renderPreview(true); } }]);
    bg.querySelector('.modal').classList.add('wide');
    function onPaste(e) {
      if (!bg.isConnected) { document.removeEventListener('paste', onPaste); return; }
      const files = Array.from(e.clipboardData ? e.clipboardData.items : []).filter(function (i) { return i.kind === 'file' && i.type.indexOf('image/') === 0; }).map(function (i) { return i.getAsFile(); });
      if (files.length) { e.preventDefault(); fill(files); }
    }
    document.addEventListener('paste', onPaste);
  }

  /* Foto für die Titelfolie: rund zuschneiden */
  function photoDialog(st, onDone) {
    const fi = h('input', { type: 'file', accept: 'image/*', style: 'display:none' });
    const cv = h('canvas', { width: 600, height: 600, class: 'photocv' });
    const zoom = h('input', { type: 'range', min: 1, max: 4, step: 0.01, value: 1 });
    let img = null, z = 1, ox = 0, oy = 0;
    function base() { return img ? 600 / Math.min(img.width, img.height) : 1; }
    function clamp() { const s = base() * z, w = img.width * s, hh = img.height * s; ox = Math.min(0, Math.max(600 - w, ox)); oy = Math.min(0, Math.max(600 - hh, oy)); }
    function draw() {
      const c = cv.getContext('2d'); c.fillStyle = '#0b1830'; c.fillRect(0, 0, 600, 600);
      if (!img) return;
      clamp(); const s = base() * z; c.drawImage(img, ox, oy, img.width * s, img.height * s);
      c.save(); c.fillStyle = 'rgba(5,12,28,.6)'; c.beginPath(); c.rect(0, 0, 600, 600); c.arc(300, 300, 296, 0, Math.PI * 2, true); c.fill('evenodd'); c.restore();
      c.strokeStyle = '#5cc8ff'; c.lineWidth = 4; c.beginPath(); c.arc(300, 300, 296, 0, Math.PI * 2); c.stroke();
    }
    fi.onchange = function (e) {
      const f = e.target.files[0]; if (!f) return;
      const r = new FileReader(); r.onload = function () { SF.loadImage(r.result).then(function (im) { img = im; z = 1; zoom.value = 1; const s = base(); ox = (600 - im.width * s) / 2; oy = (600 - im.height * s) / 2; draw(); }); }; r.readAsDataURL(f);
    };
    zoom.oninput = function () {
      if (!img) return; const nz = +zoom.value, cx = (300 - ox) / (base() * z), cy = (300 - oy) / (base() * z);
      z = nz; ox = 300 - cx * base() * z; oy = 300 - cy * base() * z; draw();
    };
    let drag = null;
    cv.addEventListener('pointerdown', function (e) { if (!img) { fi.click(); return; } drag = { x: e.clientX, y: e.clientY, ox: ox, oy: oy }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', function (e) { if (!drag) return; const k = 600 / cv.getBoundingClientRect().width; ox = drag.ox + (e.clientX - drag.x) * k; oy = drag.oy + (e.clientY - drag.y) * k; draw(); });
    cv.addEventListener('pointerup', function () { drag = null; });
    cv.addEventListener('wheel', function (e) { if (!img) return; e.preventDefault(); zoom.value = Math.min(4, Math.max(1, z * (e.deltaY < 0 ? 1.08 : 0.93))); zoom.oninput(); }, { passive: false });
    draw();
    const body = h('div', { class: 'stack photobox' },
      h('div', { class: 'note', text: 'Bild wählen, mit der Maus/dem Finger verschieben und zoomen, bis dein Kopf im Kreis sitzt. Das Foto bleibt nur in diesem Browser (und in deinen Sicherungen).' }),
      cv, h('div', { class: 'btnrow' }, h('button', { class: 'ghost', text: 'Bild wählen …', onclick: function () { fi.click(); } }), fi, h('span', { class: 'fl', text: 'Zoom' }), zoom));
    modal('Foto für die Titelfolie', body, [{ text: 'Abbrechen' }, { text: 'Übernehmen', cls: 'primary', fn: function () {
      if (!img) return false;
      const out = document.createElement('canvas'); out.width = out.height = 512;
      const s = base() * z * 512 / 600;
      out.getContext('2d').drawImage(img, ox * 512 / 600, oy * 512 / 600, img.width * s, img.height * s);
      st.photo = out.toDataURL('image/jpeg', 0.9); onDone();
    } }]);
    setTimeout(function () { fi.click(); }, 50);
  }

  function settingsDialog() {
    const st = SF.clone(app.settings);
    const ph = h('div', { class: 'photorow' });
    function drawPh() {
      ph.innerHTML = '';
      ph.appendChild(st.photo ? h('img', { src: st.photo, class: 'phprev', alt: '' }) : h('div', { class: 'phprev none', text: '?' }));
      ph.appendChild(h('button', { class: 'small ghost', text: st.photo ? 'Foto ändern …' : 'Foto hinzufügen …', onclick: function () { photoDialog(st, drawPh); } }));
      if (st.photo) ph.appendChild(h('button', { class: 'small ghost danger', text: 'Entfernen', onclick: function () { st.photo = null; drawPh(); } }));
    }
    drawPh();
    const autoSel = h('select', { onchange: function (e) { st.autoAdvance = +e.target.value; } },
      [[0, 'aus – immer selbst weiterklicken'], [1.5, '1,5 Sekunden'], [2, '2 Sekunden'], [3, '3 Sekunden'], [4, '4 Sekunden'], [5, '5 Sekunden']].map(function (o) { return h('option', { value: o[0], selected: +st.autoAdvance === o[0], text: o[1] }); }));
    const body = h('div', { class: 'stack' },
      h('div', { class: 'grid2' }, field('Dein Name (Titelfolie)', input(st, 'presenter', { placeholder: 'Vorname Nachname' })), field('Funktion', input(st, 'role'))),
      field('Foto auf der Titelfolie (optional)', ph),
      field('Bereich / Abteilung', input(st, 'dept')),
      h('div', { class: 'grid2' },
        field('Standard-Design für neue Shopfloors', h('select', { onchange: function (e) { st.defaultLook = e.target.value; } }, Object.keys(SF.LOOKS).map(function (k) { return h('option', { value: k, selected: (st.defaultLook || 'industrie') === k, text: SF.LOOKS[k] }); }))),
        field('Standard-Hintergrund', h('select', { onchange: function (e) { st.defaultTheme = e.target.value; } }, Object.keys(SF.THEMES).map(function (k) { return h('option', { value: k, selected: st.defaultTheme === k, text: SF.THEMES[k] }); })))),
      field('Kapitel-Intro automatisch weiterblättern nach', autoSel, 'Gilt beim Präsentieren und in der PowerPoint.'),
      field('Punkte einblenden – Art', h('select', { onchange: function (e) { st.ptAnim = e.target.value; } }, Object.keys(SF.PT_ANIMS).map(function (k) { return h('option', { value: k, selected: (st.ptAnim || 'slide') === k, text: SF.PT_ANIMS[k] }); })), 'Gilt für alle Folien und auch in der PowerPoint.'),
      field('Punkte nacheinander einblenden – Abstand', h('select', { onchange: function (e) { st.ptStagger = +e.target.value; } },
        [[0.6, '0,6 Sekunden'], [0.9, '0,9 Sekunden (Standard)'], [1.2, '1,2 Sekunden'], [1.6, '1,6 Sekunden'], [0, 'alle auf einmal']].map(function (o) { return h('option', { value: o[0], selected: (st.ptStagger == null ? 0.9 : +st.ptStagger) === o[0], text: o[1] }); })),
        'Punkte bauen sich beim Präsentieren einzeln auf – auch in der PowerPoint.'),
      h('div', { class: 'note', text: 'Alle Daten bleiben nur in diesem Browser gespeichert. Für eine Sicherung oder den Umzug auf einen anderen PC: „Sichern“ in der Kopfzeile.' }));
    // Eingaben oben markieren "changed" – das ist hier harmlos; übernommen wird erst beim Speichern
    modal('Einstellungen', body, [{ text: 'Abbrechen' }, { text: 'Speichern', cls: 'primary', fn: function () { app.settings = st; changed(true); } }]);
  }
  function backupDialog() {
    const fileIn = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none', onchange: function (e) {
      const f = e.target.files[0]; if (!f) return;
      f.text().then(function (t) {
        const d = JSON.parse(t);
        if (!d.shopfloors) throw new Error('Keine Shopfloor-Sicherung');
        if (!confirm('Sicherung laden? ' + d.shopfloors.length + ' Shopfloor(s). Vorhandene mit gleicher ID werden ersetzt, andere bleiben erhalten.')) return;
        d.shopfloors.forEach(function (s) { const i = app.shopfloors.findIndex(function (x) { return x.id === s.id; }); if (i >= 0) app.shopfloors[i] = s; else app.shopfloors.push(s); });
        if (d.settings) app.settings = d.settings;
        (d.templates || []).forEach(function (t) { if (!app.templates.some(function (x) { return x.id === t.id; })) app.templates.push(t); });
        SF.migrate(app);
        app.currentId = d.currentId || app.shopfloors[0].id; ui.secId = null;
        changed(true); renderAll(); toast('Sicherung geladen');
      }).catch(function (err) { alert('Datei konnte nicht gelesen werden: ' + err.message); });
    } });
    const sf = cur();
    const tplBox = h('div', { class: 'archive' });
    function drawTpl() {
      tplBox.innerHTML = '';
      app.templates.forEach(function (t) {
        tplBox.appendChild(h('div', { class: 'arow' }, h('span', { text: '★ ' + t.name }),
          h('button', { class: 'small ghost danger', text: 'Löschen', onclick: function () { if (!confirm('Vorlage „' + t.name + '“ löschen?')) return; app.templates = app.templates.filter(function (x) { return x !== t; }); changed(true); drawTpl(); } })));
      });
    }
    drawTpl();
    const body = h('div', { class: 'stack' },
      h('p', { text: 'Deine Daten liegen nur in diesem Browser. Sichere sie regelmäßig als Datei (z. B. auf dem Firmenlaufwerk).' }),
      h('div', { class: 'btnrow' },
        h('button', { class: 'primary', text: '⬇ Alles sichern (.json)', onclick: function () { download(new Blob([JSON.stringify(app)], { type: 'application/json' }), 'shopfloor-sicherung-' + SF.ymd(new Date()) + '.json'); } }),
        h('button', { text: '⬆ Sicherung laden', onclick: function () { fileIn.click(); } }), fileIn),
      h('hr'),
      h('div', { class: 'fl', text: 'Vorlagen' }),
      h('p', { class: 'note', text: 'Speichere den aktuellen Shopfloor als Vorlage (z. B. „Produktionssitzung“). Beim nächsten „+ Neuer Shopfloor“ wählst du sie aus und ziehst nur noch die neuen Screenshots rein – Zuschnitt und Markierungen bleiben gleich.' }),
      (function () {
        const name = h('input', { type: 'text', placeholder: 'Name der Vorlage, z. B. Standard-Shopfloor' });
        return h('div', { class: 'btnrow' }, name, h('button', { text: '★ Als Vorlage speichern', onclick: function () {
          const n = name.value.trim() || ('Vorlage ' + SF.fmtDate(sf.date));
          const ex = app.templates.find(function (t) { return t.name === n; });
          if (ex && !confirm('Vorlage „' + n + '“ überschreiben?')) return;
          const t = SF.makeTemplate(sf, n);
          if (ex) app.templates[app.templates.indexOf(ex)] = t; else app.templates.push(t);
          changed(true); drawTpl(); name.value = ''; toast('Vorlage „' + n + '“ gespeichert');
        } }));
      })(),
      tplBox,
      h('hr'),
      h('div', { class: 'fl', text: 'Archiv' }),
      h('div', { class: 'archive' }, app.shopfloors.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }).map(function (s) {
        return h('div', { class: 'arow' + (s.id === app.currentId ? ' on' : '') }, h('span', { text: SF.fmtDate(s.date) + ' · KW ' + SF.isoWeek(s.date) + (s.xmas ? ' ✦' : '') }),
          h('button', { class: 'small ghost', text: 'Öffnen', onclick: function () { app.currentId = s.id; ui.secId = null; changed(true); renderAll(); document.querySelector('.modal-bg').remove(); } }),
          h('button', { class: 'small ghost danger', text: 'Löschen', disabled: app.shopfloors.length < 2, onclick: function (e) {
            if (!confirm('Shopfloor vom ' + SF.fmtDate(s.date) + ' endgültig löschen?')) return;
            app.shopfloors = app.shopfloors.filter(function (x) { return x.id !== s.id; });
            if (app.currentId === s.id) app.currentId = app.shopfloors[0].id;
            changed(true); renderAll(); e.target.closest('.arow').remove();
          } }));
      })));
    modal('Sichern, Laden & Archiv', body, [{ text: 'Schließen' }]);
  }
  function download(blob, name) {
    const a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  SF.download = download;

  function exportPptx() {
    const sf = cur(); if (!sf) return;
    const btn = $('#btnPptx'); btn.disabled = true; btn.textContent = 'Erstelle PowerPoint …';
    SF.exportPptx(sf, app.settings).then(function (blob) {
      download(blob, 'Shopfloor_' + sf.date + (sf.xmas ? '_Weihnachten' : '') + '.pptx');
      toast('PowerPoint erstellt');
    }).catch(function (e) { console.error(e); alert('Export fehlgeschlagen: ' + e.message); })
      .finally(function () { btn.disabled = false; btn.textContent = '⬇ PowerPoint'; });
  }

  /* ---------- Einfügen per Strg+V ---------- */
  document.addEventListener('paste', function (e) {
    if (document.querySelector('.modal-bg')) return;
    const files = Array.from(e.clipboardData ? e.clipboardData.items : []).filter(function (i) { return i.kind === 'file' && i.type.indexOf('image/') === 0; }).map(function (i) { return i.getAsFile(); });
    if (!files.length) return;
    e.preventDefault();
    let target = document.querySelector('.card.page.active');
    const slot = document.activeElement && document.activeElement.closest && document.activeElement.closest('.slot');
    if (!target) target = document.querySelector('.card.page');
    const recv = slot || target;
    if (!recv || !recv._paste) { toast('Erst eine Folie anklicken, dann einfügen.'); return; }
    addImages(files, function (imgs) { recv._paste(imgs); toast('Screenshot eingefügt'); });
  });

  /* ---------- Start ---------- */
  function renderAll() { renderTop(); renderSidebar(); renderEditor(); renderPreview(true); }

  function wire() {
    $('#sfSelect').addEventListener('change', function (e) { app.currentId = e.target.value; ui.secId = null; ui.pageId = null; changed(true); renderAll(); });
    $('#btnNew').onclick = newShopfloorDialog;
    $('#btnPresent').onclick = function () { present(0); };
    $('#btnPresentHere').onclick = function () { present(previewDeck ? previewDeck.cur : 0); };
    $('#btnPptx').onclick = exportPptx;
    $('#btnSettings').onclick = settingsDialog;
    $('#btnBackup').onclick = backupDialog;
    $('#btnShots').onclick = shotsDialog;
    $('#pvPrev').onclick = function () { stepPreview(-1); };
    $('#pvNext').onclick = function () { stepPreview(1); };
    window.addEventListener('resize', function () { if (previewDeck) previewDeck.fit(); });
    new ResizeObserver(function () { if (previewDeck) previewDeck.fit(); }).observe($('#previewHost'));
    wireHandles($('#previewHost'));
  }

  SF.db.get('app').then(function (stored) {
    if (stored && stored.shopfloors && stored.shopfloors.length) {
      app.settings = stored.settings || {};
      app.shopfloors = stored.shopfloors; app.currentId = stored.currentId || stored.shopfloors[0].id;
      app.templates = stored.templates || [];
      SF.migrate(app);
    } else {
      const sf = SF.newShopfloor(app.settings);
      app.shopfloors = [sf]; app.currentId = sf.id;
    }
    if (!cur()) app.currentId = app.shopfloors[0].id;
    wire(); renderAll();
    if (!app.settings.presenter) setTimeout(settingsDialog, 400);
  }).catch(function (e) {
    document.body.innerHTML = '<p style="padding:40px;font:16px sans-serif">Der Browser-Speicher ist nicht verfügbar (' + E(e.message) + '). Bitte die Seite nicht im privaten Modus öffnen.</p>';
  });

  SF.app = app; SF.ui = ui;
})();
