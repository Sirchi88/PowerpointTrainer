/* Eingabe-Oberfläche: Shopfloor anlegen, Themenblöcke füllen, Vorschau, Präsentieren, Export. */
(function () {
  const E = SF.esc;
  const app = { settings: SF.defaultSettings(), shopfloors: [], currentId: null };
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
  function toast(t) { const el = h('div', { class: 'toast', text: t }); document.body.appendChild(el); setTimeout(function () { el.classList.add('out'); }, 2600); setTimeout(function () { el.remove(); }, 3200); }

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
  function field(label, el, hint) { return h('label', { class: 'field' }, h('span', { class: 'fl', text: label }), el, hint ? h('span', { class: 'fh', text: hint }) : null); }
  function toggle(obj, key, label, structural) {
    const el = h('label', { class: 'switch' }, h('input', { type: 'checkbox', checked: !!obj[key], onchange: function (e) { obj[key] = e.target.checked; changed(structural !== false); if (structural !== false) renderEditor(); } }), h('i'), label ? h('span', { text: label }) : null);
    return el;
  }
  function iconBtn(name, title, fn, cls) { return h('button', { class: 'ib ' + (cls || ''), title: title, html: cls === 'up' ? '▲' : cls === 'down' ? '▼' : SF.icon(name), onclick: function (e) { e.stopPropagation(); fn(e); } }); }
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
      field('Titel', input(sf, 'title', { placeholder: 'Shopfloor' })),
      h('div', { class: 'field' }, h('span', { class: 'fl', text: 'Stil' }),
        h('div', { class: 'seg' }, Object.keys(SF.THEMES).map(function (k) {
          return h('button', { class: sf.theme === k ? 'on' : '', text: SF.THEMES[k], onclick: function () { sf.theme = k; changed(true); } });
        }))),
      h('div', { class: 'xrow' }, toggle(sf, 'xmas', '❄ Weihnachtsmodus'))
    ));

    const list = h('div', { class: 'seclist' });
    sf.sections.forEach(function (s, i) {
      const row = h('div', { class: 'secrow' + (s.id === ui.secId ? ' on' : '') + (s.enabled ? '' : ' off'), draggable: 'true', 'data-id': s.id, onclick: function () { selectSection(s.id); } },
        h('span', { class: 'grip', text: '⋮⋮' }),
        h('span', { class: 'sicon', html: SF.icon(s.icon) }),
        h('span', { class: 'stitle', text: s.title || 'Ohne Titel' }),
        h('span', { class: 'dot ' + (SF.sectionHasContent(s) ? 'full' : 'none'), title: SF.sectionHasContent(s) ? 'hat Inhalt' : 'noch leer' }),
        h('label', { class: 'switch mini', onclick: function (e) { e.stopPropagation(); } }, h('input', { type: 'checkbox', checked: s.enabled, onchange: function (e) { s.enabled = e.target.checked; changed(true); } }), h('i'))
      );
      row.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/sec', s.id); row.classList.add('dragging'); });
      row.addEventListener('dragend', function () { row.classList.remove('dragging'); });
      row.addEventListener('dragover', function (e) { if (e.dataTransfer.types.includes('text/sec')) { e.preventDefault(); row.classList.add('dropto'); } });
      row.addEventListener('dragleave', function () { row.classList.remove('dropto'); });
      row.addEventListener('drop', function (e) {
        e.preventDefault(); row.classList.remove('dropto');
        const id = e.dataTransfer.getData('text/sec'); const from = sf.sections.findIndex(function (x) { return x.id === id; });
        if (from < 0 || from === i) return;
        const [m] = sf.sections.splice(from, 1); sf.sections.splice(i, 0, m); changed(true); renderEditor();
      });
      list.appendChild(row);
    });
    const addMenu = h('select', { class: 'addsec', onchange: function (e) { if (!e.target.value) return; const s = SF.newSection(e.target.value); s.enabled = true; sf.sections.push(s); ui.secId = s.id; changed(true); renderEditor(); } },
      h('option', { value: '', text: '+ Themenblock hinzufügen …' }),
      Object.keys(SF.SECTION_TEMPLATES).map(function (k) { return h('option', { value: k, text: SF.SECTION_TEMPLATES[k].title }); }));
    box.appendChild(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Themenblöcke', h('span', { class: 'sub', text: 'ziehen zum Sortieren' })), list, addMenu));

    const checks = SF.checks(sf);
    const ideas = SF.SEASON_IDEAS(sf.date);
    if (checks.length || ideas.length) {
      box.appendChild(h('div', { class: 'card tips' }, h('div', { class: 'ct', text: 'Check & Ideen' }),
        checks.map(function (c) { return h('div', { class: 'tip warn', onclick: function () { selectSection(c.sec); } }, c.text); }),
        ideas.map(function (t) { return h('div', { class: 'tip idea', text: '💡 ' + t }); })));
    }
  }
  function updateSidebarDots() {
    const sf = cur(); if (!sf) return;
    sf.sections.forEach(function (s) {
      const row = document.querySelector('.secrow[data-id="' + s.id + '"]'); if (!row) return;
      row.querySelector('.stitle').textContent = s.title || 'Ohne Titel';
      const d = row.querySelector('.dot'); d.className = 'dot ' + (SF.sectionHasContent(s) ? 'full' : 'none');
    });
  }
  function selectSection(id) { ui.secId = id; ui.pageId = null; renderSidebar(); renderEditor(); renderPreview(true); }

  /* ---------- Bilder ---------- */
  function addImages(files, cb) {
    const list = Array.from(files).filter(function (f) { return f.type && f.type.indexOf('image/') === 0; });
    if (!list.length) return;
    Promise.all(list.map(SF.imageFromBlob)).then(function (imgs) { cb(imgs); }).catch(function () { alert('Bild konnte nicht gelesen werden.'); });
  }
  function thumb(img, onChange, onDelete, extra) {
    const box = h('div', { class: 'thumb' });
    const W = 240, H = Math.round(240 * img.h / img.w);
    box.innerHTML = '<div class="tw" style="height:' + Math.min(H, 180) + 'px"><img src="' + img.src + '"><svg class="anno" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet">' + SF.shapesSvg(img.shapes, W, H, 0) + '</svg></div>';
    const cap = h('input', { type: 'text', placeholder: 'Bildunterschrift (optional)', value: img.caption || '' });
    cap.addEventListener('input', function () { img.caption = cap.value; changed(false); });
    box.appendChild(h('div', { class: 'tbtns' },
      h('button', { class: 'small primary', text: '✎ Markieren', onclick: function () { SF.annotate(img, function (res) { Object.assign(img, res); onChange(); }); } }),
      extra || null,
      h('button', { class: 'small ghost', text: 'Entfernen', onclick: function () { if (confirm('Bild entfernen?')) onDelete(); } })));
    box.appendChild(cap);
    if (img.shapes.length) box.appendChild(h('span', { class: 'badge', text: img.shapes.length + ' Markierung' + (img.shapes.length > 1 ? 'en' : '') }));
    return box;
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

    // Kopf: Icon, Titel
    const iconPick = h('button', { class: 'iconpick', title: 'Symbol wählen', html: SF.icon(s.icon), onclick: function (e) { e.stopPropagation(); openIconPicker(iconPick, s); } });
    box.appendChild(h('div', { class: 'card sechead' + (s.enabled ? '' : ' disabled') },
      h('div', { class: 'sh-row' }, iconPick,
        h('div', { class: 'grow' }, input(s, 'title', { class: 'big', placeholder: 'Titel des Themenblocks' }, false),
          input(s, 'subtitle', { class: 'subin', placeholder: 'Untertitel (optional, z. B. Kurzarbeit · Mehrarbeit)' })),
        h('div', { class: 'sh-act' },
          toggle(s, 'enabled', s.enabled ? 'In Präsentation' : 'Ausgeblendet'),
          h('div', { class: 'btnrow' },
            iconBtn('trend', 'Nach oben', function () { if (move(sf.sections, idx, -1)) { changed(true); renderEditor(); } }, 'up'),
            iconBtn('trend', 'Nach unten', function () { if (move(sf.sections, idx, 1)) { changed(true); renderEditor(); } }, 'down'),
            h('button', { class: 'small ghost danger', text: 'Löschen', onclick: function () { if (confirm('Themenblock „' + s.title + '“ löschen?')) { sf.sections.splice(idx, 1); ui.secId = null; changed(true); renderEditor(); } } }))))));

    if (s.kind === 'auslastung') box.appendChild(editAuslastung(s, sf));
    if (s.kind === 'personal') box.appendChild(editPersonal(s));
    if (s.kind === 'verbesserung') box.appendChild(editVerbesserung(s));

    // Ideen
    const ideas = (SF.IDEAS[s.tpl] || []).slice();
    if (ideas.length) {
      box.appendChild(h('div', { class: 'ideas' }, h('span', { class: 'il', text: 'Ideen:' }), ideas.map(function (t) {
        return h('button', { class: 'chip', text: '+ ' + t, onclick: function () { const p = s.pages[s.pages.length - 1] || (s.pages.push(SF.newPage()), s.pages[0]); p.points.push(SF.newPoint(t)); ui.pageId = p.id; changed(true); renderEditor(); } });
      })));
    }

    // Folien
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
        const t = input(pt, 'text', { type: 'textarea', rows: 1, class: 'pt-in', placeholder: 'Punkt, z. B. „Rundgang Bereichsleiter: Werkzeugwagen beschriften“' });
        t.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const np = SF.newPoint(); p.points.splice(j + 1, 0, np); changed(true); drawPts(); ptsBox.querySelectorAll('.pt-in')[j + 1].focus(); }
          if (e.key === 'Backspace' && !t.value && p.points.length > 0) { e.preventDefault(); p.points.splice(j, 1); changed(true); drawPts(); const all = ptsBox.querySelectorAll('.pt-in'); if (all[j - 1]) all[j - 1].focus(); }
        });
        ptsBox.appendChild(h('div', { class: 'ptrow' }, marks,
          h('div', { class: 'grow' }, t, input(pt, 'sub', { class: 'sub-in', placeholder: 'Detail / Verantwortlich / Termin (optional)' })),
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
    card.appendChild(h('button', { class: 'small ghost addpt', text: '+ Punkt (oder Enter im Textfeld)', onclick: function () { p.points.push(SF.newPoint()); changed(true); drawPts(); const all = ptsBox.querySelectorAll('.pt-in'); all[all.length - 1].focus(); } }));
    card.appendChild(imgBox);
    card.appendChild(field('Kommentar auf der Folie', input(p, 'callout', { type: 'textarea', rows: 1, placeholder: 'z. B. „Bitte bis Mittwoch erledigen“ – erscheint als Hinweis-Kasten unten' })));
    return card;
  }
  function setActivePage(id) {
    if (ui.pageId === id) return;
    ui.pageId = id;
    document.querySelectorAll('.card.page').forEach(function (c) { c.classList.toggle('active', c.dataset.page === id); c.querySelectorAll('.dropzone').forEach(function (d) { d.classList.toggle('active', c.dataset.page === id); }); });
    renderPreview(true);
  }

  /* Spezial-Editoren */
  function editAuslastung(s, sf) {
    const d = s.data, card = h('div', { class: 'card special' });
    const rows = h('div', { class: 'weeks' });
    function drawRows() {
      rows.innerHTML = '';
      d.weeks.forEach(function (w, j) {
        const over = +w.value > (+d.capacity || 100);
        rows.appendChild(h('div', { class: 'wk' + (over ? ' over' : '') }, input(w, 'kw', { placeholder: 'KW' }), input(w, 'value', { type: 'number', placeholder: 'Wert', after: function () { drawBarsOnly(); } }),
          h('button', { class: 'ib x', text: '×', onclick: function () { d.weeks.splice(j, 1); changed(true); drawRows(); } })));
      });
      rows.appendChild(h('button', { class: 'small ghost', text: '+ Woche', onclick: function () {
        const last = d.weeks[d.weeks.length - 1]; let kw = '';
        if (last && /\d+/.test(last.kw)) { const n = (+last.kw.match(/\d+/)[0]) % 52 + 1; kw = 'KW' + String(n).padStart(2, '0'); }
        d.weeks.push({ kw: kw, value: '' }); changed(true); drawRows();
      } }));
    }
    function drawBarsOnly() { rows.querySelectorAll('.wk').forEach(function (r, j) { r.classList.toggle('over', +d.weeks[j].value > (+d.capacity || 100)); }); }
    drawRows();
    const quick = h('input', { type: 'text', placeholder: 'Schnell-Eingabe: 78 85 92 104 118 …' });
    const sum = input(d, 'summary', { type: 'textarea', rows: 2, placeholder: 'Kommentar zur Auslastung (erscheint unter dem Diagramm)' });
    card.appendChild(h('div', { class: 'ct' }, SF.icon('chart'), ' Auslastung als animiertes Diagramm', h('span', { class: 'sub', text: 'Werte aus dem Screenshot abtippen. Der Screenshot selbst kommt unten in eine Folie.' })));
    card.appendChild(h('div', { class: 'grid3' }, field('Diagramm-Titel', input(d, 'chartTitle')),
      field('Einheit', (function () { const sl = h('select', { onchange: function (e) { d.unit = e.target.value; changed(false); } }, ['%', 'Std', 'Stk'].map(function (u) { return h('option', { value: u, selected: d.unit === u, text: u }); })); return sl; })()),
      field('Kapazität (100 %-Linie)', input(d, 'capacity', { type: 'number', after: drawBarsOnly }))));
    card.appendChild(h('div', { class: 'grid2' },
      h('div', {}, h('div', { class: 'fl', text: 'Wochenwerte' }), rows),
      h('div', {},
        h('div', { class: 'fl', text: 'Schnell-Eingabe' }), quick,
        h('div', { class: 'btnrow' },
          h('button', { class: 'small', text: 'Ab aktueller KW übernehmen', onclick: function () {
            const vals = quick.value.split(/[\s;,]+/).filter(Boolean).map(Number).filter(function (x) { return !isNaN(x); });
            if (!vals.length) return alert('Bitte Zahlen eingeben, getrennt durch Leerzeichen.');
            let kw = SF.isoWeek(sf.date);
            d.weeks = vals.map(function (v, j) { return { kw: 'KW' + String((kw - 1 + j) % 52 + 1).padStart(2, '0'), value: v }; });
            quick.value = ''; changed(true); drawRows();
          } })),
        h('div', { class: 'fl', style: 'margin-top:14px', text: 'Kommentar' }), sum,
        h('button', { class: 'small', text: '✦ Kommentar vorschlagen', onclick: function () { const t = SF.autoSummary(d); if (!t) return alert('Erst Wochenwerte eintragen.'); d.summary = t; sum.value = t; sum.dispatchEvent(new Event('input')); } }))));
    return card;
  }

  function editPersonal(s) {
    const d = s.data, card = h('div', { class: 'card special' });
    const totals = h('div', { class: 'totals' });
    function upd() {
      const e = d.eigen.reduce(function (a, g) { return a + (+g.count || 0); }, 0), x = d.extern.reduce(function (a, g) { return a + (+g.count || 0); }, 0);
      totals.innerHTML = '<span>Eigen <b>' + e + '</b></span><span>Extern <b>' + x + '</b></span><span>Gesamt <b>' + (e + x) + '</b></span>';
    }
    function list(key, title, ph) {
      const box = h('div', { class: 'glist' });
      function draw() {
        box.innerHTML = '';
        box.appendChild(h('div', { class: 'fl', text: title }));
        d[key].forEach(function (g, j) {
          box.appendChild(h('div', { class: 'grow-row' }, input(g, 'label', { placeholder: ph }), input(g, 'count', { type: 'number', min: 0, class: 'num', after: upd }),
            h('button', { class: 'ib x', text: '×', onclick: function () { d[key].splice(j, 1); changed(true); draw(); upd(); } })));
        });
        box.appendChild(h('button', { class: 'small ghost', text: '+ Zeile', onclick: function () { d[key].push({ id: SF.uid(), label: '', count: 0 }); changed(true); draw(); } }));
      }
      draw(); return box;
    }
    upd();
    card.appendChild(h('div', { class: 'ct' }, SF.icon('users'), ' Personalstatus als animierte Kennzahlen', totals));
    card.appendChild(h('div', { class: 'grid3' }, list('eigen', 'Eigene Mitarbeiter (Gruppen)', 'z. B. Verdrahter'), list('extern', 'Externe Mitarbeiter (Firmen)', 'z. B. Dienstleister A'), list('extras', 'Zusatz-Kennzahlen (max. 4)', 'z. B. Krank')));
    card.appendChild(field('Kommentar', input(d, 'note', { type: 'textarea', rows: 1, placeholder: 'z. B. „Reduzierung im Bereich vorerst nicht geplant“' })));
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

  function openIconPicker(anchor, s) {
    const old = document.querySelector('.iconpop'); if (old) old.remove();
    const pop = h('div', { class: 'iconpop' }, Object.keys(SF.ICONS).map(function (k) {
      return h('button', { class: s.icon === k ? 'on' : '', title: SF.ICONS[k].label, html: SF.icon(k), onclick: function () { s.icon = k; pop.remove(); changed(true); renderEditor(); } });
    }));
    const r = anchor.getBoundingClientRect();
    pop.style.left = r.left + 'px'; pop.style.top = (r.bottom + 8) + 'px';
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
    previewDeck = new SF.Deck(host, sf, app.settings, { static: true });
    if (jump !== false) ui.previewIdx = previewTargetIndex(previewDeck.slides);
    previewDeck.go(Math.min(ui.previewIdx, previewDeck.els.length - 1), true);
    $('#pvInfo').textContent = 'Folie ' + (previewDeck.cur + 1) + ' von ' + previewDeck.els.length;
  }
  function stepPreview(d) {
    if (!previewDeck) return;
    const n = Math.max(0, Math.min(previewDeck.els.length - 1, previewDeck.cur + d));
    ui.previewIdx = n; previewDeck.go(n, true);
    $('#pvInfo').textContent = 'Folie ' + (n + 1) + ' von ' + previewDeck.els.length;
  }

  /* ---------- Präsentieren ---------- */
  function present(startAt) {
    const sf = cur(); if (!sf) return;
    const ov = h('div', { class: 'present' }, h('div', { class: 'phost' }),
      h('div', { class: 'pctl' }, h('button', { text: '←', onclick: function (e) { e.stopPropagation(); deck.prev(); } }), h('button', { text: '→', onclick: function (e) { e.stopPropagation(); deck.next(); } }), h('button', { text: 'Beenden (Esc)', onclick: function (e) { e.stopPropagation(); end(); } })));
    document.body.appendChild(ov);
    const deck = new SF.Deck(ov.querySelector('.phost'), sf, app.settings, {});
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
    function end() { document.removeEventListener('keydown', key); window.removeEventListener('resize', fit); document.removeEventListener('fullscreenchange', fsch); ov.remove(); if (document.fullscreenElement) document.exitFullscreen(); }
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
    const withImg = h('input', { type: 'checkbox' });
    const date = h('input', { type: 'date', value: last ? SF.nextFriday(SF.addDays(last.date, 1)) : SF.nextFriday() });
    const body = h('div', { class: 'stack' },
      field('Datum', date),
      last ? h('label', { class: 'radio' }, h('input', { type: 'radio', name: 'm', checked: true, onchange: function () { mode = 'copy'; } }), h('span', {}, h('b', { text: 'Vorwoche übernehmen' }), ' – Inhalte vom ' + SF.fmtDate(last.date) + ' als Startpunkt')) : null,
      last ? h('label', { class: 'check indent' }, withImg, h('span', { text: 'Bilder/Screenshots auch übernehmen' })) : null,
      h('label', { class: 'radio' }, h('input', { type: 'radio', name: 'm', checked: !last, onchange: function () { mode = 'empty'; } }), h('span', {}, h('b', { text: 'Leer starten' }), ' – mit den Standard-Themenblöcken')));
    modal('Neuer Shopfloor', body, [{ text: 'Abbrechen' }, { text: 'Anlegen', cls: 'primary', fn: function () {
      const sf = mode === 'copy' && last ? SF.copyShopfloor(last, withImg.checked) : SF.newShopfloor(app.settings);
      sf.date = date.value || sf.date;
      sf.xmas = mode === 'copy' && last ? last.xmas : false;
      app.shopfloors.push(sf); app.currentId = sf.id; ui.secId = null; ui.pageId = null;
      changed(true); renderAll(); toast('Shopfloor für ' + SF.fmtDate(sf.date) + ' angelegt');
    } }]);
  }
  function settingsDialog() {
    const st = SF.clone(app.settings);
    const body = h('div', { class: 'stack' },
      h('div', { class: 'grid2' }, field('Dein Name (Titelfolie)', input(st, 'presenter', { placeholder: 'Vorname Nachname' })), field('Funktion', input(st, 'role'))),
      field('Bereich / Abteilung', input(st, 'dept')),
      field('Standard-Stil für neue Shopfloors', h('select', { onchange: function (e) { st.defaultTheme = e.target.value; } }, Object.keys(SF.THEMES).map(function (k) { return h('option', { value: k, selected: st.defaultTheme === k, text: SF.THEMES[k] }); }))),
      field('Abschlussfolie – Überschrift', input(st, 'endTitle')),
      field('Abschlussfolie – Unterzeile', input(st, 'endSub')),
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
        if (d.settings) app.settings = Object.assign(SF.defaultSettings(), d.settings);
        app.currentId = d.currentId || app.shopfloors[0].id; ui.secId = null;
        changed(true); renderAll(); toast('Sicherung geladen');
      }).catch(function (err) { alert('Datei konnte nicht gelesen werden: ' + err.message); });
    } });
    const sf = cur();
    const body = h('div', { class: 'stack' },
      h('p', { text: 'Deine Daten liegen nur in diesem Browser. Sichere sie regelmäßig als Datei (z. B. auf dem Firmenlaufwerk).' }),
      h('div', { class: 'btnrow' },
        h('button', { class: 'primary', text: '⬇ Alles sichern (.json)', onclick: function () { download(new Blob([JSON.stringify(app)], { type: 'application/json' }), 'shopfloor-sicherung-' + SF.ymd(new Date()) + '.json'); } }),
        h('button', { text: '⬆ Sicherung laden', onclick: function () { fileIn.click(); } }), fileIn),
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
    $('#pvPrev').onclick = function () { stepPreview(-1); };
    $('#pvNext').onclick = function () { stepPreview(1); };
    window.addEventListener('resize', function () { if (previewDeck) previewDeck.fit(); });
    new ResizeObserver(function () { if (previewDeck) previewDeck.fit(); }).observe($('#previewHost'));
  }

  SF.db.get('app').then(function (stored) {
    if (stored && stored.shopfloors && stored.shopfloors.length) {
      app.settings = Object.assign(SF.defaultSettings(), stored.settings || {});
      app.shopfloors = stored.shopfloors; app.currentId = stored.currentId || stored.shopfloors[0].id;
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
