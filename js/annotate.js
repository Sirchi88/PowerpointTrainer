/* Bilder laden + Markierungs-Editor (Rahmen, Kreis, Pfeil, Text, Textmarker, Zuschneiden). */
window.SF = window.SF || {};

SF.loadImage = function (src) {
  return new Promise(function (res, rej) { const i = new Image(); i.onload = function () { res(i); }; i.onerror = rej; i.src = src; });
};

/* Datei/Blob -> komprimiertes Bild-Objekt */
SF.imageFromBlob = function (blob) {
  return new Promise(function (res, rej) {
    const fr = new FileReader();
    fr.onload = function () {
      SF.loadImage(fr.result).then(function (im) {
        const MAX = 2400, k = Math.min(1, MAX / Math.max(im.naturalWidth, im.naturalHeight));
        const w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h);
        let src = c.toDataURL('image/png');
        if (src.length > 1600000) src = c.toDataURL('image/jpeg', 0.9);
        res({ id: SF.uid(), src: src, w: w, h: h, shapes: [], caption: '' });
      }).catch(rej);
    };
    fr.onerror = rej;
    fr.readAsDataURL(blob);
  });
};

SF.annotate = function (imgObj, onSave) {
  const work = SF.clone(imgObj);
  const undo = [];
  let tool = 'rect', color = 'red', sel = -1, drag = null;

  const ov = document.createElement('div');
  ov.className = 'modal-bg';
  ov.innerHTML =
    '<div class="modal annot">' +
    '<div class="annot-bar">' +
    '<div class="seg tools">' +
    [['rect', 'Rahmen'], ['ellipse', 'Kreis'], ['arrow', 'Pfeil'], ['highlight', 'Textmarker'], ['text', 'Text'], ['crop', 'Zuschneiden'], ['select', 'Auswählen']].map(function (t) {
      return '<button data-tool="' + t[0] + '">' + t[1] + '</button>';
    }).join('') + '</div>' +
    '<div class="seg colors">' + Object.keys(SF.COLORS).map(function (c) { return '<button data-color="' + c + '" title="' + c + '" style="--c:' + SF.COLORS[c] + '"></button>'; }).join('') + '</div>' +
    '<button class="ghost" data-act="undo">↶ Rückgängig</button><button class="ghost" data-act="del">Auswahl löschen</button><button class="ghost" data-act="clear">Alle Markierungen entfernen</button>' +
    '<span class="grow"></span><button class="ghost" data-act="cancel">Abbrechen</button><button class="primary" data-act="save">Übernehmen</button>' +
    '</div>' +
    '<div class="annot-hint">Ziehen zum Zeichnen. Bei „Text“ klicken und Text eingeben. Zuschnitt und Markierungen werden gemerkt und beim Ersetzen durch einen neuen Screenshot automatisch wieder angewendet.</div>' +
    '<div class="annot-area"><div class="annot-wrap stage-like static"><img alt=""><svg class="anno"></svg><div class="crop-box"></div></div></div>' +
    '</div>';
  document.body.appendChild(ov);
  const wrap = ov.querySelector('.annot-wrap'), img = wrap.querySelector('img'), svg = wrap.querySelector('svg'), cropBox = wrap.querySelector('.crop-box');
  const area = ov.querySelector('.annot-area');

  function layout() {
    const ar = area.getBoundingClientRect();
    if (ar.width < 60 || ar.height < 60) { requestAnimationFrame(layout); return; }
    const k = Math.min((ar.width - 20) / work.w, (ar.height - 20) / work.h, 1.5);
    const W = Math.round(work.w * k), H = Math.round(work.h * k);
    wrap.style.width = W + 'px'; wrap.style.height = H + 'px';
    img.src = work.src;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    draw();
  }
  function draw() {
    const W = wrap.clientWidth, H = wrap.clientHeight;
    if (!W || !H) return;
    svg.innerHTML = SF.shapesSvg(work.shapes, W, H, 0);
    if (sel >= 0 && work.shapes[sel]) {
      const b = bbox(work.shapes[sel]);
      svg.innerHTML += '<rect x="' + (b.x * W - 8) + '" y="' + (b.y * H - 8) + '" width="' + (b.w * W + 16) + '" height="' + (b.h * H + 16) + '" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="6 5"/>';
    }
  }
  function bbox(s) {
    if (s.t === 'arrow') return { x: Math.min(s.x1, s.x2), y: Math.min(s.y1, s.y2), w: Math.abs(s.x2 - s.x1), h: Math.abs(s.y2 - s.y1) };
    if (s.t === 'text') return { x: s.x, y: s.y - 0.04, w: Math.min(0.5, s.text.length * 0.015 + 0.03), h: 0.07 };
    return { x: s.x, y: s.y, w: s.w, h: s.h };
  }
  function pos(e) {
    const r = wrap.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
  }
  function snapshot() { undo.push(JSON.stringify({ src: work.src, w: work.w, h: work.h, shapes: work.shapes, crop: work.crop || null })); if (undo.length > 40) undo.shift(); }
  function setTool(t) { tool = t; sel = -1; ov.querySelectorAll('[data-tool]').forEach(function (b) { b.classList.toggle('on', b.dataset.tool === t); }); wrap.dataset.tool = t; draw(); }
  function setColor(c) { color = c; ov.querySelectorAll('[data-color]').forEach(function (b) { b.classList.toggle('on', b.dataset.color === c); }); if (sel >= 0) { snapshot(); work.shapes[sel].color = c; draw(); } }

  wrap.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    const p = pos(e);
    if (tool === 'select') {
      sel = -1;
      for (let i = work.shapes.length - 1; i >= 0; i--) { const b = bbox(work.shapes[i]); if (p.x >= b.x - 0.02 && p.x <= b.x + b.w + 0.02 && p.y >= b.y - 0.02 && p.y <= b.y + b.h + 0.02) { sel = i; break; } }
      draw(); return;
    }
    if (tool === 'text') {
      const t = prompt('Text für die Markierung:');
      if (t && t.trim()) { snapshot(); work.shapes.push({ t: 'text', x: p.x, y: p.y, text: t.trim(), color: color }); draw(); }
      return;
    }
    drag = { x0: p.x, y0: p.y };
    wrap.setPointerCapture(e.pointerId);
    if (tool !== 'crop') { snapshot(); drag.shape = tool === 'arrow' ? { t: 'arrow', x1: p.x, y1: p.y, x2: p.x, y2: p.y, color: color } : { t: tool, x: p.x, y: p.y, w: 0, h: 0, color: color }; work.shapes.push(drag.shape); }
  });
  wrap.addEventListener('pointermove', function (e) {
    if (!drag) return;
    const p = pos(e);
    const x = Math.min(drag.x0, p.x), y = Math.min(drag.y0, p.y), w = Math.abs(p.x - drag.x0), h = Math.abs(p.y - drag.y0);
    if (tool === 'crop') {
      Object.assign(cropBox.style, { display: 'block', left: x * 100 + '%', top: y * 100 + '%', width: w * 100 + '%', height: h * 100 + '%' });
      drag.crop = { x: x, y: y, w: w, h: h };
      return;
    }
    const s = drag.shape;
    if (s.t === 'arrow') { s.x2 = p.x; s.y2 = p.y; } else { s.x = x; s.y = y; s.w = w; s.h = h; }
    draw();
  });
  wrap.addEventListener('pointerup', function () {
    if (!drag) return;
    const d = drag; drag = null;
    if (tool === 'crop') {
      cropBox.style.display = 'none';
      if (d.crop && d.crop.w > 0.03 && d.crop.h > 0.03) doCrop(d.crop);
      return;
    }
    const s = d.shape;
    const tiny = s.t === 'arrow' ? Math.hypot(s.x2 - s.x1, s.y2 - s.y1) < 0.02 : (s.w < 0.01 || s.h < 0.01);
    if (tiny) { work.shapes.pop(); undo.pop(); }
    draw();
  });

  function doCrop(c) {
    snapshot();
    SF.loadImage(work.src).then(function (im) {
      const sx = Math.round(c.x * work.w), sy = Math.round(c.y * work.h), sw = Math.round(c.w * work.w), sh = Math.round(c.h * work.h);
      const cv = document.createElement('canvas'); cv.width = sw; cv.height = sh;
      cv.getContext('2d').drawImage(im, sx, sy, sw, sh, 0, 0, sw, sh);
      let src = cv.toDataURL('image/png'); if (src.length > 1600000) src = cv.toDataURL('image/jpeg', 0.9);
      const tx = function (v) { return (v - c.x) / c.w; }, ty = function (v) { return (v - c.y) / c.h; };
      work.shapes = work.shapes.map(function (s) {
        if (s.t === 'arrow') return Object.assign({}, s, { x1: tx(s.x1), y1: ty(s.y1), x2: tx(s.x2), y2: ty(s.y2) });
        if (s.t === 'text') return Object.assign({}, s, { x: tx(s.x), y: ty(s.y) });
        return Object.assign({}, s, { x: tx(s.x), y: ty(s.y), w: s.w / c.w, h: s.h / c.h });
      }).filter(function (s) { const b = bbox(s); return b.x < 1 && b.y < 1 && b.x + b.w > 0 && b.y + b.h > 0; });
      const o = work.crop || { x: 0, y: 0, w: 1, h: 1 };
      work.crop = { x: o.x + c.x * o.w, y: o.y + c.y * o.h, w: c.w * o.w, h: c.h * o.h };   // Zuschnitt merken (für neue Screenshots)
      work.src = src; work.w = sw; work.h = sh;
      setTool('rect');
      img.onload = layout; img.src = src;
    });
  }

  function close() { document.removeEventListener('keydown', key); window.removeEventListener('resize', layout); ov.remove(); }
  function key(e) {
    if ((e.key === 'Delete' || e.key === 'Backspace') && sel >= 0 && e.target.tagName !== 'INPUT') { snapshot(); work.shapes.splice(sel, 1); sel = -1; draw(); }
    if (e.key === 'z' && (e.ctrlKey || e.metaKey)) ov.querySelector('[data-act=undo]').click();
    if (e.key === 'Escape') close();
  }
  document.addEventListener('keydown', key);
  window.addEventListener('resize', layout);
  ov.addEventListener('click', function (e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tool) setTool(b.dataset.tool);
    else if (b.dataset.color) setColor(b.dataset.color);
    else if (b.dataset.act === 'undo') { const u = undo.pop(); if (u) { const o = JSON.parse(u); const srcChanged = o.src !== work.src; Object.assign(work, o); sel = -1; if (srcChanged) { img.onload = layout; img.src = work.src; } else draw(); } }
    else if (b.dataset.act === 'del') { if (sel >= 0) { snapshot(); work.shapes.splice(sel, 1); sel = -1; draw(); } }
    else if (b.dataset.act === 'clear') { if (work.shapes.length) { snapshot(); work.shapes = []; draw(); } }
    else if (b.dataset.act === 'cancel') close();
    else if (b.dataset.act === 'save') { close(); onSave(work); }
  });
  setTool('rect'); setColor('red');
  img.onload = layout; img.src = work.src;
};
