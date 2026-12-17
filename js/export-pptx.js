/* PowerPoint-Export (PptxGenJS) – gleiche Folien wie im Browser, mit Morph-Übergängen. */
window.SF = window.SF || {};

(function () {
  const X = function (px) { return +(px / 144).toFixed(4); };   // 1920 px = 13,333 in
  const PT = function (px) { return +(px * 0.5).toFixed(1); };  // 1920 px = 960 pt
  const FONT = 'Segoe UI', MONO = 'Consolas';   // Schriften je Design: siehe palette()

  /* Farben + Design (Look) – entspricht den CSS-Variablen in deck.css */
  function palette(sf) {
    const p = sf.theme === 'tiefblau'
      ? { bg: '03142F', fg: 'F3F7FF', muted: '9FB3D6', acc: '4CB2FF', onacc: '03142F', warn: 'FFB547', ok: '4FE0A0', line: 'A0C8FF', lineT: 82 }
      : { bg: '062A55', fg: 'E9F4FF', muted: '8FB4DA', acc: '7FD3FF', onacc: '062A55', warn: 'FFC65C', ok: '5FE0A0', line: '7FD3FF', lineT: 70 };
    if (sf.xmas) Object.assign(p, { acc: 'F0CF7F', onacc: '2A0D0D', warn: 'FF6A7A', ok: '6FE3A5' });
    p.bad = 'FF6A7A';
    const look = sf.look || 'industrie';
    p.look = look;
    p.cfg = p.fg; p.cmuted = p.muted; p.cacc = p.acc; p.cwarn = p.warn; p.cok = p.ok; p.cbad = p.bad; p.conacc = p.onacc;
    if (look === 'industrie') Object.assign(p, { hf: 'Bahnschrift SemiBold', bf: 'Bahnschrift', hb: false, upper: true, card: '021026', cardT: 26, cline: null, rad: 0, strip: true });
    else if (look === 'glas') Object.assign(p, { hf: 'Segoe UI Semibold', bf: 'Segoe UI', hb: false, upper: false, card: 'FFFFFF', cardT: 87, cline: 'FFFFFF', clineT: 78, rad: 28, strip: false });
    else if (look === 'neon') Object.assign(p, { hf: 'Segoe UI Semibold', bf: 'Segoe UI', hb: true, upper: true, card: '000616', cardT: 42, cline: p.acc, clineT: 0, clineW: 2, rad: 16, strip: false, glow: p.acc });
    else if (look === 'minimal') Object.assign(p, { hf: 'Segoe UI Light', bf: 'Segoe UI', hb: false, upper: false, card: 'FFFFFF', cardT: 95, cline: null, rad: 0, strip: true, stripW: 3 });
    else if (look === 'kachel') Object.assign(p, { hf: 'Segoe UI Black', bf: 'Segoe UI', hb: false, upper: false, card: sf.theme === 'tiefblau' ? '0B2F66' : '0F3D7A', cardT: 0, cline: null, rad: 6, strip: true, stripW: 14 });
    else Object.assign(p, { hf: 'Segoe UI', bf: 'Segoe UI', hb: true, upper: false, card: 'F4F8FE', cardT: 0, cline: null, rad: 12, strip: true,
      cfg: '0B2148', cmuted: '4D6488', cacc: sf.xmas ? 'B3122E' : '0D62C4', cwarn: 'D9811A', cok: '14935A', cbad: 'D0142C', conacc: 'FFFFFF' });
    p.dark = look === 'kontrast';
    return p;
  }
  const hex = function (c) { return '#' + c; };
  function mix(a, b, t) {
    const p = function (c, i) { return parseInt(c.substr(i, 2), 16); };
    return [0, 2, 4].map(function (i) { return Math.round(p(a, i) * t + p(b, i) * (1 - t)).toString(16).padStart(2, '0'); }).join('').toUpperCase();
  }
  const TEXT_DARK = { red: 'D0142C', yellow: 'B8790A', green: '11824F', blue: '0D62C4' };

  /* ---------- Hintergrund als Bild ---------- */
  function background(sf, P) {
    const c = document.createElement('canvas'); c.width = 1920; c.height = 1080;
    const x = c.getContext('2d');
    if (sf.theme === 'tiefblau') {
      x.fillStyle = '#' + (sf.xmas ? '071B33' : '03142F'); x.fillRect(0, 0, 1920, 1080);
      [[1500, 120, 900, sf.xmas ? 'rgba(179,18,46,.35)' : 'rgba(29,108,242,.55)'], [200, 1000, 800, sf.xmas ? 'rgba(15,107,75,.4)' : 'rgba(0,163,196,.4)'], [1540, 100, 1200, 'rgba(11,78,168,.45)']].forEach(function (b) {
        const g = x.createRadialGradient(b[0], b[1], 0, b[0], b[1], b[2]); g.addColorStop(0, b[3]); g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.fillRect(0, 0, 1920, 1080);
      });
    } else {
      const g = x.createRadialGradient(1340, 320, 0, 1340, 320, 1500);
      g.addColorStop(0, sf.xmas ? '#0a3a6e' : '#0c3f7a'); g.addColorStop(1, sf.xmas ? '#051e40' : '#052248');
      x.fillStyle = g; x.fillRect(0, 0, 1920, 1080);
      if (sf.xmas) { const r = x.createRadialGradient(1440, 220, 0, 1440, 220, 900); r.addColorStop(0, 'rgba(58,16,48,.8)'); r.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r; x.fillRect(0, 0, 1920, 1080); }
      const line = sf.xmas ? '240,207,127' : '127,211,255';
      [[40, 0.07], [200, 0.15]].forEach(function (gg) {
        x.strokeStyle = 'rgba(' + line + ',' + gg[1] + ')'; x.lineWidth = 1; x.beginPath();
        for (let i = 0; i <= 1920; i += gg[0]) { x.moveTo(i + 0.5, 0); x.lineTo(i + 0.5, 1080); }
        for (let j = 0; j <= 1080; j += gg[0]) { x.moveTo(0, j + 0.5); x.lineTo(1920, j + 0.5); }
        x.stroke();
      });
      x.strokeStyle = hex(P.acc); x.globalAlpha = 0.55; x.lineWidth = 2;
      [[22, 22, 1, 1], [1898, 22, -1, 1], [22, 1058, 1, -1], [1898, 1058, -1, -1]].forEach(function (k) {
        x.beginPath(); x.moveTo(k[0], k[1] + 56 * k[3]); x.lineTo(k[0], k[1]); x.lineTo(k[0] + 56 * k[2], k[1]); x.stroke();
      });
      x.globalAlpha = 1;
    }
    if (sf.xmas) {
      for (let i = 0; i < 150; i++) { const r = 1 + Math.random() * 3; x.beginPath(); x.arc(Math.random() * 1920, Math.random() * 1080, r, 0, 6.283); x.fillStyle = 'rgba(255,255,255,' + (0.25 + r / 8) + ')'; x.fill(); }
      const n = 34, cols = ['#ff4d5e', '#ffd36b', '#5fe08a', '#6cc3ff'];
      x.strokeStyle = '#2b3a2e'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 10);
      for (let k = 0; k <= n; k++) { const px = k * 1920 / n; x.quadraticCurveTo(px - 1920 / n / 2, 52, px, 10); } x.stroke();
      for (let k = 0; k < n; k++) { const px = k * 1920 / n + 1920 / n / 2; x.shadowColor = cols[k % 4]; x.shadowBlur = 14; x.fillStyle = cols[k % 4]; x.beginPath(); x.arc(px, 33, 7, 0, 6.283); x.fill(); }
      x.shadowBlur = 0;
    }
    return c.toDataURL('image/jpeg', 0.92);
  }

  /* ---------- Hilfen ---------- */
  function T(s, text, px, o) {
    o = o || {};
    s.addText(text, Object.assign({
      x: X(o.x), y: X(o.y), w: X(o.w), h: X(o.h), fontSize: PT(px), fontFace: o.font || FONT, color: o.color, bold: !!o.bold,
      align: o.align || 'left', valign: o.valign || 'top', margin: 0, fit: 'none', paraSpaceAfter: 0
    }, o.extra || {}));
  }
  /* Überschrift-Text im Design */
  function H(s, P, text, px, o) {
    o = Object.assign({}, o);
    o.font = P.hf; o.bold = P.hb || o.bold;
    o.extra = Object.assign({ charSpacing: P.upper ? px * 0.015 : 0 }, o.extra || {});
    T(s, P.upper && !o.keepCase ? String(text).toUpperCase() : text, px, o);
  }
  /* Karte im Design: Platte + Akzentkante (links oder oben) */
  function card(s, P, x, y, w, h, o) {
    o = o || {};
    const round = P.rad > 0, acc = o.acc || P.cacc;
    s.addShape(round ? 'roundRect' : 'rect', Object.assign({
      x: X(x), y: X(y), w: X(w), h: X(h),
      fill: o.fill ? { color: o.fill, transparency: o.fillT || 0 } : { color: P.card, transparency: P.cardT },
      line: o.ring ? { color: o.ring, width: 2.5 } : P.cline ? { color: o.acc && P.glow ? o.acc : P.cline, width: P.clineW || 1, transparency: P.clineT } : { type: 'none' },
      shadow: P.glow ? { type: 'outer', color: o.acc || P.glow, opacity: 0.5, blur: 18, offset: 0, angle: 90 } : P.dark ? { type: 'outer', color: '000000', opacity: 0.35, blur: 14, offset: 6, angle: 90 } : undefined
    }, round ? { rectRadius: X(Math.min(P.rad, h / 2, w / 2)) } : {}, o.name ? { objectName: o.name } : {}));
    if (P.strip && o.strip !== false) {
      const sw = P.stripW || 10;
      if ((o.strip || 'left') === 'left') s.addShape('rect', { x: X(x), y: X(y), w: X(sw), h: X(h), fill: { color: acc }, line: { type: 'none' } });
      else s.addShape('rect', { x: X(x), y: X(y), w: X(w), h: X(Math.max(2, sw * 0.8)), fill: { color: acc }, line: { type: 'none' } });
    }
  }
  function rect(s, x, y, w, h, color, t) { s.addShape('rect', { x: X(x), y: X(y), w: X(w), h: X(Math.max(1, h)), fill: { color: color, transparency: t || 0 }, line: { type: 'none' } }); }
  function lineSh(s, x1, y1, x2, y2, color, wpt, extra) {
    s.addShape('line', Object.assign({ x: X(Math.min(x1, x2)), y: X(Math.min(y1, y2)), w: X(Math.max(1, Math.abs(x2 - x1))), h: X(Math.max(0.01, Math.abs(y2 - y1))), flipH: x2 < x1, flipV: y2 < y1, line: Object.assign({ color: color, width: wpt }, extra || {}) }));
  }
  function approxLines(text, px, width) { const per = Math.max(8, Math.floor(width / (px * 0.52))); return String(text).split('\n').reduce(function (a, l) { return a + Math.max(1, Math.ceil(l.length / per)); }, 0); }
  function icon(s, ctx, name, color, x, y, size, o) {
    const d = ctx.ic(name, color); if (!d) return;
    s.addImage(Object.assign({ data: d, x: X(x), y: X(y), w: X(size), h: X(size) }, o || {}));
  }
  /* Ring (Kreisdiagramm) aus zwei Bogen-Formen */
  function ring(s, P, cx, cy, d, pct, color, track) {
    const th = 0.13;
    s.addShape('blockArc', { x: X(cx - d / 2), y: X(cy - d / 2), w: X(d), h: X(d), angleRange: [0, 359.9], arcThicknessRatio: th, fill: { color: track, transparency: 70 }, line: { type: 'none' } });
    if (pct > 0) {
      const a = Math.min(359.9, pct * 3.6);
      s.addShape('blockArc', { x: X(cx - d / 2), y: X(cy - d / 2), w: X(d), h: X(d), angleRange: [270, (270 + a) % 360], arcThicknessRatio: th, fill: { color: color }, line: { type: 'none' } });
    }
  }

  function fitBox(w, h, maxW, maxH) { const k = Math.min(maxW / w, maxH / h); return { w: w * k, h: h * k }; }
  /* Diagramm aus Screenshot im Folien-Stil (wie SF.chartHTML) */
  let CTX = null, PT_ANIM = 'slide';
  /* Ampel-Balken: Zukunft gelb, vergangen grün, aktuell 80 % grün + 20 % rot oben */
  function ampBar(s, ph, x, y, w, h, horiz, extra) {
    const A = SF.AMP, col = ph === 'fut' ? A.fut : A.past;
    const base = function (o) { return Object.assign({ line: { type: 'none' } }, o); };
    if (ph !== 'cur') { s.addShape('rect', base({ x: X(x), y: X(y), w: X(w), h: X(h), fill: { color: col, transparency: 6 } })); return; }
    if (horiz) {
      s.addShape('rect', base({ x: X(x), y: X(y), w: X(w * 0.8), h: X(h), fill: { color: A.past } }));
      s.addShape('rect', base({ x: X(x + w * 0.8), y: X(y), w: X(w * 0.2), h: X(h), fill: { color: A.red } }));
    } else {
      s.addShape('rect', base({ x: X(x), y: X(y + h * 0.2), w: X(w), h: X(h * 0.8), fill: { color: A.past } }));
      s.addShape('rect', base({ x: X(x), y: X(y), w: X(w), h: X(h * 0.2), fill: { color: A.red } }));
    }
    if (extra) s.addShape('rect', { x: X(x - 4), y: X(y - 4), w: X(w + 8), h: X(h + 4 + (horiz ? 4 : 0)), fill: { type: 'none' }, line: { color: extra, width: 2.5 } });
  }
  function ampLegend(s, P, rightX, y) {
    const items = [['vergangene KW', 'past'], ['aktuelle KW', 'cur'], ['kommende KW', 'fut']];
    let lx = rightX;
    items.slice().reverse().forEach(function (it) {
      const tw = it[0].length * 11 + 34; lx -= tw + 20;
      if (it[1] === 'cur') { rect(s, lx, y + 3, 16, 13, SF.AMP.past); rect(s, lx, y, 16, 3.2, SF.AMP.red); }
      else rect(s, lx, y, 16, 16, it[1] === 'fut' ? SF.AMP.fut : SF.AMP.past);
      T(s, it[0], 20, { x: lx + 24, y: y - 6, w: tw, h: 28, color: P.cmuted, font: P.bf, valign: 'middle' });
    });
  }
  function chartShapes(s, P, c, x, y, w, h) {
    const it = SF.chartItems(c), n = it.length, type = c.type || 'col';
    const vals = it.map(function (q) { return SF.num(q.value) || 0; }), max = Math.max.apply(null, vals.concat([0])) * 1.12 || 1;
    const series = c.colors && c.colors.length > 1, scol = [P.cacc, P.cwarn, P.cok, P.cmuted];
    const colr = function (q) { return series ? scol[q.s || 0] || P.cacc : P.cacc; };
    const fv = function (v) { return v === '' || v == null ? '' : String(v).replace('.', ',') + (c.unit === '%' ? '%' : ''); };
    const cur = function (q) { return c.hl !== false && SF.chartKwNum(q.label) === CTX.curKw; };
    const amp = c.amp !== false && type !== 'kpi' && it.some(function (q) { return SF.chartKwNum(q.label) != null; });
    const ph = function (q) { return amp ? SF.kwPhase(SF.chartKwNum(q.label), CTX.curKw) : null; };
    const an0 = CTX.an;
    card(s, P, x, y, w, h, { strip: false });
    let top = y + 26;
    if (c.title) {
      T(s, c.title, 34, { x: x + 34, y: top, w: w - 68, h: 46, color: P.cfg, font: P.hf, bold: P.hb, valign: 'middle' });
      if (c.unit && c.unit !== '%') T(s, c.unit, 20, { x: x + w - 234, y: top + 8, w: 200, h: 32, color: P.cmuted, font: MONO, align: 'right', valign: 'middle' });
      top += 60;
    }
    const bottom = y + h - 22, L = x + 40, R = x + w - 40;
    const vfs = Math.max(16, Math.min(34, 900 / Math.max(n, 1) / 3.2)), lfs = Math.max(13, Math.min(24, 900 / Math.max(n, 1) / 4));
    if (type === 'kpi') {
      const cols = Math.max(1, Math.min(n, Math.floor((R - L) / 240))), rows = Math.ceil(n / cols), g = 18;
      const tw = (R - L - g * (cols - 1)) / cols, th = Math.min(220, (bottom - top - g * (rows - 1)) / rows), oy = top + (bottom - top - rows * th - g * (rows - 1)) / 2;
      it.forEach(function (q, j) {
        const tx = L + (j % cols) * (tw + g), ty = oy + Math.floor(j / cols) * (th + g), cc = colr(q);
        CTX.an = 'a~' + (400 + j * 120);
        s.addShape('rect', { x: X(tx), y: X(ty), w: X(tw), h: X(th), fill: { color: P.cfg, transparency: 94 }, line: cur(q) ? { color: P.cfg, width: 2 } : { type: 'none' } });
        rect(s, tx, ty, tw, 6, cc);
        T(s, fv(q.value), 64, { x: tx, y: ty + th * 0.18, w: tw, h: th * 0.45, color: cc, font: P.hf, bold: true, align: 'center', valign: 'middle', extra: { fit: 'shrink' } });
        T(s, q.label || '', 24, { x: tx + 10, y: ty + th * 0.63, w: tw - 20, h: th * 0.3, color: P.cmuted, font: P.bf, align: 'center', valign: 'top', extra: { fit: 'shrink' } });
      });
    } else if (type === 'bar') {
      const lw = Math.max(120, (R - L) * 0.22), rh = Math.min(90, (bottom - top) / Math.max(n, 1)), oy = top + ((bottom - top) - rh * n) / 2;
      const tw = R - L - lw - 18 - 110;
      it.forEach(function (q, j) {
        const ry = oy + j * rh, bh = rh * 0.62, bw = Math.max(2, vals[j] / max * tw), cc = colr(q);
        T(s, q.label || '', 26, { x: L, y: ry, w: lw, h: rh, color: P.cfg, font: P.bf, align: 'right', valign: 'middle', bold: cur(q), extra: { fit: 'shrink' } });
        CTX.an = 'a~' + (400 + j * 90);
        if (ph(q)) ampBar(s, ph(q), L + lw + 18, ry + (rh - bh) / 2, bw, bh, true, cur(q) ? P.cfg : null);
        else s.addShape('rect', { x: X(L + lw + 18), y: X(ry + (rh - bh) / 2), w: X(bw), h: X(bh), fill: { color: cc, transparency: cur(q) ? 0 : 25 }, line: cur(q) ? { color: P.cfg, width: 2 } : { type: 'none' } });
        T(s, fv(q.value), 30, { x: L + lw + 18 + bw + 14, y: ry, w: 160, h: rh, color: P.cfg, font: P.hf, valign: 'middle' });
        CTX.an = an0;
      });
    } else {
      const pt = top + 46, pb = bottom - 50, slot = (R - L) / Math.max(n, 1);
      lineSh(s, L, pb, R, pb, P.cfg, 1.5, { transparency: 60 });
      const pts = it.map(function (q, j) { return [type === 'line' ? (n > 1 ? L + j * (R - L) / (n - 1) : (L + R) / 2) : L + slot * (j + 0.5), pb - vals[j] / max * (pb - pt)]; });
      if (type === 'line') {
        CTX.an = 'a~400';
        for (let j = 1; j < n; j++) lineSh(s, pts[j - 1][0], pts[j - 1][1], pts[j][0], pts[j][1], P.cacc, 2.5);
      }
      it.forEach(function (q, j) {
        const px = pts[j][0], py = pts[j][1], cc = colr(q), cu = cur(q);
        CTX.an = 'a~' + (400 + j * 80);
        if (type === 'line') {
          const r = cu ? 13 : 9;
          s.addShape('ellipse', { x: X(px - r), y: X(py - r), w: X(2 * r), h: X(2 * r), fill: { color: ph(q) ? (ph(q) === 'fut' ? SF.AMP.fut : ph(q) === 'cur' ? SF.AMP.red : SF.AMP.past) : cu ? P.cfg : P.cacc }, line: cu ? { color: P.cfg, width: 3 } : { color: P.card, width: 2 } });
        } else {
          const bw = slot * 0.62;
          if (ph(q)) ampBar(s, ph(q), px - bw / 2, py, bw, Math.max(2, pb - py), false, cu ? P.cfg : null);
          else s.addShape(P.rad > 0 ? 'roundRect' : 'rect', Object.assign({ x: X(px - bw / 2), y: X(py), w: X(bw), h: X(Math.max(2, pb - py)), fill: { color: cc, transparency: cu ? 0 : 25 }, line: cu ? { color: P.cfg, width: 2 } : { type: 'none' } }, P.rad > 0 ? { rectRadius: X(Math.min(P.rad / 4, bw / 2)) } : {}));
        }
        T(s, fv(q.value), vfs, { x: px - slot / 2 - 20, y: py - vfs * 1.5 - 8, w: slot + 40, h: vfs * 1.5, color: P.cfg, font: P.hf, bold: true, align: 'center', valign: 'bottom' });
        T(s, q.label || '', lfs, { x: px - slot / 2 - 20, y: pb + 10, w: slot + 40, h: lfs * 1.4, color: cu ? P.cfg : P.cmuted, font: MONO, bold: cu, align: 'center' });
        if (cu && type !== 'line') T(s, 'aktuell', lfs * 0.7, { x: px - slot / 2 - 20, y: pb + 10 + lfs * 1.35, w: slot + 40, h: lfs, color: P.cacc, font: MONO, align: 'center' });
      });
    }
    CTX.an = an0;
    if (amp) ampLegend(s, P, R - (c.title && c.unit && c.unit !== '%' ? 40 + c.unit.length * 13 : 0), y + 34);
    else if (series && c.legend && c.legend.some(Boolean)) {
      let lx = R;
      c.colors.map(function (col, k) { return k; }).reverse().forEach(function (k) {
        if (!c.legend[k]) return;
        const tw = String(c.legend[k]).length * 11 + 34; lx -= tw + 20;
        rect(s, lx, y + 34, 16, 16, scol[k] || P.cacc);
        T(s, c.legend[k], 20, { x: lx + 24, y: y + 28, w: tw, h: 28, color: P.cmuted, font: P.bf, valign: 'middle' });
      });
    }
  }
  function image(s, P, img, x, y, maxW, maxH, center) {
    if (img.asChart && img.chart && SF.chartItems(img.chart).length) {
      const ar = img.chart.type === 'kpi' ? Math.min(maxW / maxH, 2.6) : img.w / img.h, cb = fitBox(ar * 1000, 1000, maxW, maxH);
      const cw = Math.max(cb.w, Math.min(maxW, 900));
      chartShapes(s, P, img.chart, center ? x + (maxW - cw) / 2 : x, y, cw, cb.h);
      return { w: cw, h: cb.h };
    }
    const b = fitBox(img.w, img.h, maxW, maxH);
    const ix = center ? x + (maxW - b.w) / 2 : x;
    s.addShape(P.rad > 0 ? 'roundRect' : 'rect', Object.assign({ x: X(ix - 8), y: X(y - 8), w: X(b.w + 16), h: X(b.h + 16), fill: { color: 'FFFFFF', transparency: 100 }, line: { color: P.line, width: 1, transparency: P.lineT } }, P.rad > 0 ? { rectRadius: X(18) } : {}));
    s.addImage({ data: img.src, x: X(ix), y: X(y), w: X(b.w), h: X(b.h) });
    const sw = Math.max(4, Math.min(b.w, b.h) / 110) * 0.5;
    (img.shapes || []).forEach(function (sh) {
      const c = (SF.COLORS[sh.color] || SF.COLORS.red).slice(1).toUpperCase();
      if (sh.t === 'rect' || sh.t === 'ellipse') s.addShape(sh.t === 'rect' ? 'roundRect' : 'ellipse', { x: X(ix + sh.x * b.w), y: X(y + sh.y * b.h), w: X(sh.w * b.w), h: X(sh.h * b.h), rectRadius: 0.05, fill: { color: 'FFFFFF', transparency: 100 }, line: { color: c, width: sw } });
      else if (sh.t === 'highlight') s.addShape('rect', { x: X(ix + sh.x * b.w), y: X(y + sh.y * b.h), w: X(sh.w * b.w), h: X(sh.h * b.h), fill: { color: c, transparency: 62 }, line: { type: 'none' } });
      else if (sh.t === 'arrow') lineSh(s, ix + sh.x1 * b.w, y + sh.y1 * b.h, ix + sh.x2 * b.w, y + sh.y2 * b.h, c, sw, { endArrowType: 'triangle' });
      else if (sh.t === 'text') {
        const fs = Math.max(16, b.h / 26), tw = sh.text.length * fs * 0.58 + fs;
        s.addText(sh.text, { x: X(ix + sh.x * b.w), y: X(y + sh.y * b.h - fs * 0.9), w: X(tw), h: X(fs * 1.7), fontSize: PT(fs), bold: true, fontFace: FONT, color: (sh.color === 'yellow' || sh.color === 'white') ? '111111' : 'FFFFFF', fill: { color: c }, margin: [2, 6, 2, 6], valign: 'middle', rectRadius: 0.05, shape: 'roundRect' });
      }
    });
    if (img.caption) T(s, img.caption, 22, { x: ix, y: y + b.h + 16, w: b.w, h: 34, color: P.muted, font: MONO });
    return b;
  }

  /* ---------- Gerüst je Folie ---------- */
  function frame(s, sl, sf, P, ctx) {
    const lh = 88, lw = lh * SF.LOGO_RATIO;
    s.addImage({ data: ctx.logo, x: X(1920 - 96 - lw), y: X(sf.xmas ? 70 : 50), w: X(lw), h: X(lh), objectName: '!!logo' });
    T(s, (sf.xmas ? 'Weihnachts-Shopfloor' : 'Shopfloor') + ' · ' + SF.fmtDate(sf.date) + ' · KW ' + SF.isoWeek(sf.date), 19, { x: 110, y: 1012, w: 900, h: 30, color: P.muted, font: MONO });
    T(s, (sl.index + 1) + ' / ' + sl.count, 19, { x: 1510, y: 1012, w: 300, h: 30, color: P.muted, font: MONO, align: 'right' });
    s.addShape('rect', { x: 0, y: X(1075), w: X(1920 * (sl.index + 1) / sl.count), h: X(5), fill: { color: P.acc }, line: { type: 'none' }, objectName: '!!progress' });
  }
  function head(s, sl, P, ctx, sub, title, ic) {
    const top = ctx.sf.xmas ? 72 : 54, sec = sl.sec;
    s.addText(String(sl.num || 0).padStart(2, '0'), { x: X(110), y: X(top + 22), w: X(70), h: X(52), fontSize: PT(26), fontFace: MONO, color: P.acc, align: 'center', valign: 'middle', margin: 0, line: { color: P.line, width: 1, transparency: P.lineT }, objectName: '!!hnum' });
    icon(s, ctx, ic || sec.icon, P.acc, 204, top + 16, 64, { objectName: '!!hico' });
    H(s, P, title || sec.title, 54 * ctx.fs.head, { x: 292, y: sub ? top + 2 : top + 16, w: 1180, h: 66, color: P.fg, valign: 'middle', extra: { objectName: '!!htitle' } });
    if (sub) T(s, sub, 28, { x: 292, y: top + 68, w: 1180, h: 38, color: P.muted, font: P.bf });
  }
  /* formatierter Text (HTML) -> PptxGenJS-Textläufe */
  function htmlRuns(html, base, P) {
    const out = [];
    SF.runs(html).forEach(function (r) {
      if (r.br) { if (out.length) out[out.length - 1].options.breakLine = true; else out.push({ text: '', options: Object.assign({}, base, { breakLine: true }) }); return; }
      const o = Object.assign({}, base);
      if (r.b) o.bold = true;
      if (r.u) o.underline = { style: 'sng' };
      if (r.i) o.italic = true;
      if (r.c) o.color = P && P.dark && base.onCard ? TEXT_DARK[r.c] : SF.TEXT_COLORS[r.c].slice(1).toUpperCase();
      delete o.onCard;
      out.push({ text: r.text, options: o });
    });
    return out;
  }
  function callout(s, P, ctx, html, y0) {
    const plain = SF.plain(html);
    if (!plain.trim()) return;
    const lines = approxLines(plain, 30, 1560), h = 48 + lines * 42, y = y0 || 980 - h;
    card(s, P, 110, y, 1700, h);
    icon(s, ctx, 'chat', P.cacc, 146, y + 24, 44);
    s.addText(htmlRuns(html, { fontSize: PT(30), color: P.cfg, fontFace: P.bf, onCard: true }, P), { x: X(212), y: X(y + 22), w: X(1570), h: X(h - 36), margin: 0, valign: 'top' });
  }
  function markColor(P, m) { return m === 'warn' ? P.cwarn : m === 'ok' ? P.cok : P.cacc; }
  function ptHeight(p, z, w) {
    const ttl = (p.title || '').trim(), txt = SF.plain(p.text).trim(), sub = SF.plain(p.sub).trim();
    const iw = w - z * 2.1;
    return z * 1.0 + (ttl ? approxLines(ttl, z * 0.72, iw) * z * 0.72 * 1.25 : 0) + (txt ? approxLines(txt, z, iw) * z * 1.22 : 0) + (sub ? approxLines(sub, z * 0.62, iw) * z * 0.62 * 1.3 + 6 : 0);
  }
  /* Punkte als Karten; Schrift passt sich an den Platz an (und an den Größen-Regler) */
  function pointsBlock(s, P, ctx, pts, x, y, w, maxH, scale, t0) {
    const sizes = [52, 44, 38, 33, 28, 24, 21].map(function (v) { return v * (scale || 1) * ctx.fs.text; });
    let z = sizes[sizes.length - 1];
    for (let i = 0; i < sizes.length; i++) {
      let tot = 0; pts.forEach(function (p) { tot += ptHeight(p, sizes[i], w) + 20; });
      if (tot <= maxH) { z = sizes[i]; break; }
    }
    let cy = y;
    pts.forEach(function (p, k) {
      ctx.an = 'p~' + Math.round((t0 == null ? 350 : t0) + k * ctx.ptst);
      const h = ptHeight(p, z, w), col = markColor(P, p.mark);
      card(s, P, x, cy, w, h, { acc: col });
      const glyph = p.mark === 'warn' ? '!' : p.mark === 'ok' ? '✓' : p.mark === 'info' ? 'i' : '→';
      const gx = x + (P.strip ? 26 : 20), gy = cy + z * 0.5;
      if (P.look === 'glas') {
        s.addShape('ellipse', { x: X(gx), y: X(gy), w: X(z * 1.15), h: X(z * 1.15), fill: { color: col }, line: { type: 'none' } });
        T(s, glyph, z * 0.7, { x: gx, y: gy, w: z * 1.15, h: z * 1.15, color: P.onacc, bold: true, align: 'center', valign: 'middle', font: P.bf });
      } else T(s, glyph, z * 0.95, { x: gx, y: gy - z * 0.05, w: z * 1.2, h: z * 1.2, color: col, bold: true, font: P.bf });
      const runs = [];
      const ttl = (p.title || '').trim(), txt = SF.plain(p.text).trim(), sub = SF.plain(p.sub).trim();
      if (ttl) runs.push({ text: ttl.toUpperCase(), options: { fontSize: PT(z * 0.72 * ctx.fs.ptHead), color: P.cacc, bold: true, fontFace: P.hf, charSpacing: 1.5, breakLine: !!(txt || sub) } });
      if (txt) { const tr = htmlRuns(p.text, { fontSize: PT(z), color: P.cfg, fontFace: P.bf, onCard: true }, P); if (sub && tr.length) tr[tr.length - 1].options.breakLine = true; Array.prototype.push.apply(runs, tr); }
      if (sub) Array.prototype.push.apply(runs, htmlRuns(p.sub, { fontSize: PT(z * 0.62), color: P.cmuted, fontFace: P.bf, onCard: true }, P));
      s.addText(runs, { x: X(x + z * 1.75 + (P.strip ? 10 : 0)), y: X(cy + z * 0.5), w: X(w - z * 2.1), h: X(h - z * 0.9), valign: 'top', margin: 0, lineSpacingMultiple: 1.02 });
      cy += h + 20;
    });
    ctx.an = null;
    return cy;
  }

  /* ---------- Folientypen ---------- */
  const R = {};
  R.title = function (s, sl, sf, P, ctx) {
    const st = ctx.st, d = (sl.sec && sl.sec.data) || SF.defaultData('cover'), kw = SF.isoWeek(sf.date);
    const title = d.title || sf.title || 'Shopfloor', tag = d.tag || (sf.xmas ? 'Weihnachts-Shopfloor' : '');
    const kick = (d.kicker || ((st.dept || 'Bereich') + ' · Wochen-Shopfloor')).toUpperCase();
    T(s, kick, 24, { x: 120, y: 236, w: 1100, h: 40, color: P.acc, font: MONO, valign: 'middle', extra: { charSpacing: 6 } });
    if (tag) {
      const tw = tag.length * 26 * 0.58 + 96;
      s.addShape(P.rad ? 'roundRect' : 'rect', Object.assign({ x: X(120), y: X(170), w: X(tw), h: X(48), fill: { color: P.acc }, line: { type: 'none' } }, P.rad ? { rectRadius: X(10) } : {}));
      icon(s, ctx, sf.xmas ? 'tree' : 'star', P.onacc, 134, 178, 32);
      T(s, tag, 26, { x: 174, y: 170, w: tw - 60, h: 48, color: P.onacc, font: P.hf, valign: 'middle' });
    }
    const tsz = title.length <= 10 ? 170 : title.length <= 15 ? 130 : 100;
    H(s, P, title, tsz * ctx.fs.title, { x: 112, y: 296, w: 1150, h: 210, color: P.fg, valign: 'middle', extra: { objectName: '!!htitle' } });
    lineSh(s, 120, 548, 440, 548, P.acc, 1); lineSh(s, 600, 548, 880, 548, P.acc, 1);
    lineSh(s, 120, 537, 120, 559, P.acc, 1); lineSh(s, 880, 537, 880, 559, P.acc, 1);
    T(s, 'KW ' + String(kw).padStart(2, '0'), 28, { x: 440, y: 530, w: 160, h: 38, color: P.acc, font: MONO, align: 'center' });
    T(s, d.subline || SF.fmtLong(sf.date), 40, { x: 120, y: 590, w: 1100, h: 56, color: P.muted, font: P.bf });
    const art = sf.xmas && (!d.art || d.art === 'cabinet') ? 'star' : (d.art || 'cabinet');
    icon(s, ctx, art, P.acc, 1240, 230, 520, { objectName: '!!hico' });
    icon(s, ctx, sf.xmas ? 'tree' : 'bolt', P.acc, 1640, 640, 180);
    if (d.showPresenter === false || !(st.presenter || st.photo)) return;
    let tx = 120;
    if (st.photo) {
      s.addShape('ellipse', { x: X(120), y: X(820), w: X(150), h: X(150), fill: { color: 'FFFFFF', transparency: 100 }, line: { color: P.acc, width: 1.5 } });
      s.addImage({ data: st.photo, x: X(130), y: X(830), w: X(130), h: X(130), rounding: true });
      tx = 300;
    }
    T(s, st.presenter || '', 36, { x: tx, y: 852, w: 1000, h: 48, color: P.fg, font: P.hf });
    T(s, [st.role, st.dept].filter(Boolean).join(' · '), 26, { x: tx, y: 904, w: 1000, h: 40, color: P.muted, font: P.bf });
  };

  R.agenda = function (s, sl, sf, P, ctx) {
    const d = (sl.sec && sl.sec.data) || SF.defaultData('agenda'), n = sl.secs.length, style = d.style || 'kacheln';
    head(s, Object.assign({}, sl, { num: 0 }), P, ctx, d.sub, d.title || 'Agenda', 'list');
    if (style === 'zeitstrahl') {
      const rows = n > 5 ? 2 : 1, per = Math.ceil(n / rows), dd = rows === 2 ? 110 : 132;
      const top = rows === 2 ? 250 : 380, rowH = rows === 2 ? 350 : 0;
      for (let rr = 0; rr < rows; rr++) {
        const part = sl.secs.slice(rr * per, rr * per + per), cw = 1700 / part.length, y = top + rr * rowH;
        lineSh(s, 110, y + 44 + dd / 2, 1810, y + 44 + dd / 2, P.acc, 2, { transparency: 50 });
        part.forEach(function (sec, j) {
          const cx = 110 + cw * j + cw / 2, idx = rr * per + j;
          T(s, String(idx + 1).padStart(2, '0'), 30, { x: cx - 80, y: y, w: 160, h: 40, color: P.acc, font: MONO, align: 'center' });
          s.addShape('ellipse', { x: X(cx - dd / 2), y: X(y + 44), w: X(dd), h: X(dd), fill: { color: P.look === 'kontrast' ? P.card : P.bg }, line: { color: P.look === 'industrie' ? P.acc : P.cacc, width: 3 } });
          icon(s, ctx, sec.icon, P.look === 'industrie' ? P.acc : P.cacc, cx - dd * 0.25, y + 44 + dd * 0.25, dd * 0.5);
          H(s, P, sec.title, rows === 2 ? 28 : 32, { x: cx - cw / 2 + 8, y: y + 64 + dd, w: cw - 16, h: 90, color: P.fg, align: 'center', keepCase: true });
        });
      }
      return;
    }
    if (style === 'liste') {
      const cols = n > 5 ? 2 : 1, rows = Math.ceil(n / cols), gap = 60, cw = (1700 - gap * (cols - 1)) / cols, rh = Math.min(130, 720 / rows);
      sl.secs.forEach(function (sec, j) {
        const c = Math.floor(j / rows), r = j % rows, x = 110 + c * (cw + gap), y = 230 + r * rh;
        T(s, String(j + 1).padStart(2, '0'), 44, { x: x, y: y, w: 100, h: rh - 14, color: P.acc, font: MONO, valign: 'middle' });
        icon(s, ctx, sec.icon, P.acc, x + 110, y + (rh - 14) / 2 - 24, 48);
        H(s, P, sec.title, 40, { x: x + 190, y: y, w: cw - 200, h: sec.subtitle ? rh - 44 : rh - 14, color: P.fg, valign: 'middle', keepCase: true });
        if (sec.subtitle) T(s, sec.subtitle, 24, { x: x + 190, y: y + rh - 50, w: cw - 200, h: 32, color: P.muted, font: P.bf });
        lineSh(s, x, y + rh - 4, x + cw, y + rh - 4, P.line, 1, { transparency: P.lineT });
      });
      return;
    }
    const cols = n > 9 ? 4 : 3, rows = Math.ceil(n / cols), gap = 26;
    const cw = (1700 - gap * (cols - 1)) / cols, ch = Math.min(240, (760 - gap * (rows - 1)) / rows);
    sl.secs.forEach(function (sec, j) {
      const cx = 110 + (j % cols) * (cw + gap), cy = 215 + Math.floor(j / cols) * (ch + gap);
      ctx.an = 'a~' + (200 + j * 120);
      card(s, P, cx, cy, cw, ch, { strip: 'top' });
      T(s, String(j + 1).padStart(2, '0'), 44, { x: cx + 30, y: cy + 24, w: 140, h: 54, color: P.cacc, font: MONO });
      icon(s, ctx, sec.icon, P.cacc, cx + cw - 90, cy + 26, 58);
      H(s, P, sec.title, n > 9 ? 32 : 38, { x: cx + 30, y: cy + 86, w: cw - 60, h: ch - 96 - (sec.subtitle ? 30 : 0), color: P.cfg, valign: 'bottom', keepCase: true });
      if (sec.subtitle) T(s, sec.subtitle, 22, { x: cx + 30, y: cy + ch - 42, w: cw - 60, h: 30, color: P.cmuted, font: P.bf });
    });
  };

  R.section = function (s, sl, sf, P, ctx) {
    const sec = sl.sec;
    s.addText(String(sl.num).padStart(2, '0'), { x: X(90), y: X(110), w: X(1100), h: X(440), fontSize: PT(420), fontFace: P.hf, color: mix(P.acc, P.bg, 0.16), margin: 0, valign: 'top',
      outline: { size: 1.5, color: P.acc }, objectName: '!!hnum' });
    icon(s, ctx, sec.icon, P.acc, 1270, 170, 480, { objectName: '!!hico' });
    T(s, ('Kapitel ' + sl.num + ' von ' + sl.total).toUpperCase(), 24, { x: 120, y: 640, w: 900, h: 36, color: P.acc, font: MONO, extra: { charSpacing: 6 } });
    H(s, P, sec.title, (sec.title.length > 32 ? 84 : sec.title.length > 22 ? 104 : 126) * ctx.fs.title, { x: 112, y: 684, w: 1700, h: 156, color: P.fg, valign: 'top', extra: { objectName: '!!htitle' } });
    if (sec.subtitle) T(s, sec.subtitle, 36, { x: 120, y: 846, w: 1600, h: 48, color: P.muted, font: P.bf });
    const gap = 12, sw = (1680 - gap * (sl.total - 1)) / sl.total;
    for (let j = 1; j <= sl.total; j++) {
      s.addShape('rect', { x: X(120 + (j - 1) * (sw + gap)), y: X(934), w: X(sw), h: X(6), fill: { color: j <= sl.num ? P.acc : P.line, transparency: j < sl.num ? 55 : j === sl.num ? 0 : P.lineT }, line: { type: 'none' } });
    }
  };

  /* Produktionssitzung: Rückmeldequoten */
  R.prod = function (s, sl, sf, P, ctx) {
    const d = sl.sec.data.prod, kw = d.kw ? SF.kwLabel(d.kw) : 'KW ' + String((SF.isoWeek(sf.date) + 50) % 52 + 1).padStart(2, '0');
    const rows = d.rows.filter(function (x) { return x.label && (SF.prodPct(x) != null || SF.plain(x.note).trim()); });
    head(s, sl, P, ctx, 'Wochenrückblick ' + kw, d.title || 'Produktionssitzung', 'gauge');
    const n = rows.length, cols = n === 4 ? 2 : Math.min(3, n), nr = Math.ceil(n / cols), gap = 30;
    const cw = (1700 - gap * (cols - 1)) / cols, ch = (760 - gap * (nr - 1)) / nr, tall = n <= 3;
    rows.forEach(function (x, j) {
      const cx = 110 + (j % cols) * (cw + gap), cy = 215 + Math.floor(j / cols) * (ch + gap);
      const pct = SF.prodPct(x), col = pct == null ? P.cmuted : pct >= 95 ? P.cok : pct >= 85 ? P.cwarn : P.cbad;
      const plan = SF.num(x.plan), done = SF.num(x.done), open = plan != null && done != null ? Math.max(0, plan - done) : null;
      ctx.an = 'a~' + (250 + j * 350);
      card(s, P, cx, cy, cw, ch, { strip: 'top' });
      const rd = tall ? (cols === 1 ? 300 : 230) : 170, rx = cx + 40 + rd / 2, ry = cy + 44 + rd / 2;
      ring(s, P, rx, ry, rd, pct || 0, col, P.cmuted);
      T(s, pct == null ? '–' : pct + '%', rd * 0.28, { x: rx - rd / 2, y: ry - rd / 2, w: rd, h: rd, color: col, font: P.hf, bold: true, align: 'center', valign: 'middle' });
      const m = x.label.match(/^(Rückmeldequote)\s+(.*)$/i), tx = cx + rd + 76, tw = cw - rd - 100;
      if (m) T(s, m[1].toUpperCase(), 20, { x: tx, y: cy + 46, w: tw, h: 28, color: P.cmuted, font: MONO, extra: { charSpacing: 3 } });
      H(s, P, m ? m[2] : x.label, tall ? 50 : 40, { x: tx, y: cy + (m ? 76 : 50), w: tw, h: tall ? 64 : 52, color: P.cfg, keepCase: true });
      const stats = [['VORGENOMMEN', plan, P.cfg], ['GESCHAFFT', done, P.cfg]];
      if (open) stats.push(['OFFEN', open, P.cwarn]);
      let sx = tx;
      stats.forEach(function (st) {
        if (st[1] == null) return;
        T(s, st[0], 18, { x: sx, y: cy + (tall ? 160 : 134), w: 200, h: 26, color: P.cmuted, font: MONO, extra: { charSpacing: 2 } });
        T(s, String(st[1]), tall ? 54 : 44, { x: sx, y: cy + (tall ? 188 : 160), w: 200, h: tall ? 64 : 54, color: st[2], font: P.hf, bold: true });
        sx += Math.min(210, tw / 3);
      });
      if (SF.plain(x.note).trim()) {
        const ny = cy + 44 + rd + 34;
        lineSh(s, cx + 30, ny - 14, cx + cw - 30, ny - 14, P.cmuted, 0.75, { transparency: 60 });
        icon(s, ctx, 'alert', P.cwarn, cx + 34, ny, 28);
        T(s, 'ENTSCHEIDUNG / MASSNAHME', 18, { x: cx + 72, y: ny + 2, w: cw - 100, h: 26, color: P.cwarn, font: MONO, extra: { charSpacing: 2 } });
        s.addText(htmlRuns(x.note, { fontSize: PT(tall ? 32 : 26), color: P.cfg, fontFace: P.bf, onCard: true }, P), { x: X(cx + 34), y: X(ny + 40), w: X(cw - 68), h: X(Math.max(40, cy + ch - ny - 60)), margin: 0, valign: 'top' });
      }
    });
    ctx.an = null;
  };

  /* Dashboard / Auslastung als Säulendiagramm */
  R.chart = function (s, sl, sf, P, ctx) {
    const d = sl.sec.data.chart, cap = SF.num(d.capacity), curKw = SF.isoWeek(sf.date);
    const w = d.weeks.filter(function (x) { return x.kw && SF.num(x.value) != null; });
    const notes = (d.notes || []).filter(SF.pointHas);
    head(s, sl, P, ctx, d.unit && d.unit !== '%' ? d.unit + ' je Kalenderwoche' : '', d.title || 'Auslastung', 'chart');
    const maxV = Math.max(cap ? cap * 1.12 : 0, Math.max.apply(null, w.map(function (x) { return SF.num(x.value); })) * 1.08, 1);
    const hmax = notes.length ? (notes.length > 2 ? 230 : 290) : 560, base = 300 + hmax;
    const left = 130, width = 1660, gap = 26;
    const bw = Math.min(150, (width - gap * (w.length - 1)) / w.length), total = bw * w.length + gap * (w.length - 1), x0 = left + (width - total) / 2;
    lineSh(s, left, base, left + width, base, P.line, 1, { transparency: P.lineT - 20 });
    w.forEach(function (x, j) {
      const v = SF.num(x.value), h = Math.max(3, v / maxV * hmax), bx = x0 + j * (bw + gap), over = cap && v > cap;
      const isCur = +String(x.kw).replace(/\D/g, '') === curKw, ph = d.amp !== false && SF.kwPhase(+String(x.kw).replace(/\D/g, '') || 0, curKw);
      const fill = over ? P.warn : P.acc;
      if (ph) ampBar(s, ph, bx, base - h, bw, h, false, isCur ? 'FFFFFF' : null);
      else s.addShape(P.rad ? 'round2SameRect' : 'rect', Object.assign({ x: X(bx), y: X(base - h), w: X(bw), h: X(h), fill: { color: isCur ? mix(fill, 'FFFFFF', 0.75) : fill, transparency: isCur ? 0 : 35 }, line: isCur ? { color: 'FFFFFF', width: 2 } : { type: 'none' }, objectName: 'bar' + j },
        P.rad ? { rectRadius: X(Math.min(14, bw / 3)) } : {}));
      T(s, String(x.value) + (d.unit === '%' ? '%' : ''), 34, { x: bx - 30, y: base - h - 50, w: bw + 60, h: 44, color: P.fg, font: P.hf, align: 'center', bold: isCur });
      T(s, SF.kwLabel(x.kw), 22, { x: bx - 30, y: base + 12, w: bw + 60, h: 32, color: isCur ? P.acc : P.muted, font: MONO, align: 'center', bold: isCur });
      if (isCur) {
        const tw = 210;
        s.addShape(P.rad ? 'roundRect' : 'rect', Object.assign({ x: X(bx + bw / 2 - tw / 2), y: X(base - h - 96), w: X(tw), h: X(38), fill: { color: P.acc }, line: { type: 'none' } }, P.rad ? { rectRadius: X(8) } : {}));
        T(s, 'AKTUELLE WOCHE', 17, { x: bx + bw / 2 - tw / 2, y: base - h - 96, w: tw, h: 38, color: P.onacc, font: MONO, bold: true, align: 'center', valign: 'middle', extra: { charSpacing: 1.5 } });
      }
    });
    if (d.amp !== false && w.length) ampLegend(s, P, left + width - 20, 206);
    if (cap) {
      const cy = base - cap / maxV * hmax;
      lineSh(s, left, cy, left + width, cy, P.fg, 1.5, { dashType: 'dash', transparency: 40 });
      T(s, 'Kapazität ' + cap + ' ' + (d.unit || ''), 22, { x: left + width - 420, y: cy - 36, w: 420, h: 30, color: P.fg, font: MONO, align: 'right' });
    }
    if (notes.length) {
      const ny = base + 80, avail = 990 - ny;
      if (notes.length > 2) { const half = Math.ceil(notes.length / 2); pointsBlock(s, P, ctx, notes.slice(0, half), 110, ny, 835, avail, 0.8, 1700); pointsBlock(s, P, ctx, notes.slice(half), 975, ny, 835, avail, 0.8, 1700 + half * ctx.ptst); }
      else pointsBlock(s, P, ctx, notes, 110, ny, 1700, avail, 0.85, 1700);
    }
  };

  /* Projektübersicht: Kunde | Projekt */
  function initials(t) { const w = String(t || '').trim().split(/[\s\-_.]+/).filter(Boolean); return (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || '?').slice(0, 2)).toUpperCase(); }
  R.projects = function (s, sl, sf, P, ctx) {
    const L = SF.projGroups(sl), d = L.d, gs = L.gs, ex = L.ex, rh = L.rh;
    head(s, sl, P, ctx);
    const cols = Math.max(1, gs.length), gap = 34, cw = (1700 - gap * (cols - 1)) / cols;
    let bottom = 205;
    gs.forEach(function (x, gi) {
      const cx = 110 + gi * (cw + gap), cy = 205, ch = 150 + x.rows.length * rh;
      const notes = x.rows.some(function (r) { return (r.note || '').trim(); });
      const fr = notes ? [1.45, 0.75, 1.1] : [1.3, 1], sum = fr.reduce(function (a, b) { return a + b; }, 0);
      const ix = cx + 28, iw = cw - 56, cg = 24, tw = iw - 28 - cg * (fr.length - 1);
      const colX = [], colW = fr.map(function (f) { return tw * f / sum; });
      colW.reduce(function (acc, w, i) { colX[i] = acc; return acc + w + cg; }, ix + 14);
      ctx.an = 'a~' + (250 + gi * 400);
      bottom = Math.max(bottom, cy + ch);
      card(s, P, cx, cy, cw, ch, { strip: 'top' });
      const gi2 = d.groups.indexOf(x.g);
      icon(s, ctx, x.g.icon || (gi2 ? 'next' : 'list'), P.cacc, cx + 30, cy + 28, 44);
      H(s, P, x.g.title, 36, { x: cx + 88, y: cy + 24, w: cw - 190, h: 52, color: P.cfg, valign: 'middle', extra: { charSpacing: 1.5 }, keepCase: false });
      T(s, String(x.rows.length), 28, { x: cx + cw - 100, y: cy + 30, w: 70, h: 44, color: P.cacc, font: MONO, align: 'right', valign: 'middle' });
      const bs = rh * 0.72, hy = cy + 96;
      ['KUNDE', 'PROJEKT', 'NOTIZ'].slice(0, fr.length).forEach(function (t, i) {
        T(s, t, 18, { x: colX[i] + (i ? 0 : bs + 18), y: hy, w: colW[i], h: 26, color: P.cmuted, font: MONO, extra: { charSpacing: 3 } });
      });
      rect(s, ix, hy + 34, iw, 3, P.cacc);
      x.rows.forEach(function (row, j) {
        const ry = hy + 37 + j * rh, cyr = ry + (rh - bs) / 2;
        if (j % 2 === 1) rect(s, ix, ry, iw, rh, P.cfg, 95);
        if (j < x.rows.length - 1) lineSh(s, ix, ry + rh, ix + iw, ry + rh, P.cfg, 1, { transparency: 78 });
        const lg = ctx.logos[row.logo];
        if (lg) {
          s.addShape('roundRect', { x: X(colX[0]), y: X(cyr), w: X(bs), h: X(bs), rectRadius: X(10), fill: { color: 'FFFFFF' }, line: { color: P.cfg, width: 0.75, transparency: 80 } });
          const p = bs * 0.06;
          s.addImage({ data: lg, x: X(colX[0] + p), y: X(cyr + p), w: X(bs - 2 * p), h: X(bs - 2 * p) });
        } else {
          s.addShape('ellipse', { x: X(colX[0]), y: X(cyr), w: X(bs), h: X(bs), fill: { color: P.cacc }, line: { type: 'none' } });
          T(s, initials(row.kunde), rh * 0.25, { x: colX[0], y: cyr, w: bs, h: bs, color: P.conacc, font: P.hf, bold: true, align: 'center', valign: 'middle' });
        }
        T(s, row.kunde, rh * 0.4, { x: colX[0] + bs + 18, y: ry, w: colW[0] - bs - 18, h: rh, color: P.cfg, font: P.bf, bold: true, valign: 'middle', extra: { fit: 'shrink' } });
        T(s, row.projekt || '', rh * 0.4, { x: colX[1], y: ry, w: colW[1], h: rh, color: P.cacc, font: MONO, bold: true, valign: 'middle', extra: { fit: 'shrink' } });
        if (notes && row.note) T(s, row.note, rh * 0.31, { x: colX[2], y: ry, w: colW[2], h: rh, color: P.cmuted, font: P.bf, valign: 'middle', extra: { fit: 'shrink' } });
      });
    });
    ctx.an = ex ? 'a~' + (250 + gs.length * 400) : null;
    if (ex) {
      const y = bottom + 30, h = Math.max(140, 985 - y);
      card(s, P, 110, y, 1700, h, { strip: 'top' });
      icon(s, ctx, d.extra.icon || 'gear', P.cacc, 140, y + 28, 44);
      H(s, P, d.extra.title, 34, { x: 198, y: y + 24, w: 1500, h: 52, color: P.cfg, valign: 'middle' });
      s.addText(htmlRuns(d.extra.text, { fontSize: PT(28), color: P.cfg, fontFace: P.bf, onCard: true }, P), { x: X(140), y: X(y + 90), w: X(1640), h: X(h - 110), margin: 0, valign: 'top', fit: 'shrink' });
    }
    ctx.an = null;
  };

  /* Personalstatus Eigen / Extern */
  function people(s, P, x, y, w, n, cap, color, big) {
    const pw = big ? 20 : 15, ph = big ? 30 : 22, step = pw + (big ? 8 : 6), per = Math.max(1, Math.floor(w / step));
    for (let k = 0; k < Math.min(n, cap); k++) s.addShape('roundRect', { x: X(x + (k % per) * step), y: X(y + Math.floor(k / per) * (ph + 6)), w: X(pw), h: X(ph), rectRadius: X(pw / 2), fill: { color: color, transparency: 15 }, line: { type: 'none' } });
  }
  R.staff = function (s, sl, sf, P, ctx) {
    const part = sl.sec.data[sl.which], gs = part.groups.filter(function (g) { return g.label && SF.num(g.count) > 0; });
    const tot = SF.groupTotal(gs), n = gs.length, notes = SF.plain(part.notes).trim(), sn = +part.sizeN || 1, sz = +part.sizeL || 1;
    head(s, sl, P, ctx, '', part.title || (sl.which === 'eigen' ? 'Personalstatus Eigen' : 'Personalstatus Extern'), sl.which === 'eigen' ? 'users' : 'factory');
    const cols = n <= 4 ? Math.max(n, 2) : n <= 9 ? 3 : 4, rows = Math.ceil(n / cols), big = rows === 1, gap = 24;
    const cw = (1700 - gap * (cols - 1)) / cols, areaH = 1080 - 205 - 250, ch = big ? Math.min(areaH, 470) : (areaH - gap * (rows - 1)) / rows;
    const y0 = big ? 205 + (areaH - ch) / 2 : 205;
    gs.forEach(function (g, j) {
      const cx = 110 + (j % cols) * (cw + gap), cy = y0 + Math.floor(j / cols) * (ch + gap), c = SF.num(g.count);
      const acc = g.flag ? P.cwarn : P.cacc;
      ctx.an = 'a~' + (200 + j * 140);
      card(s, P, cx, cy, cw, ch, { strip: 'top', acc: acc, ring: g.flag ? P.cwarn : null });
      if (big) {
        icon(s, ctx, g.icon || 'users', acc, cx + 34, cy + 40, 120);
        T(s, c + '×', 100 * sn, { x: cx + 34, y: cy + 165, w: cw - 68, h: 110 * sn, color: P.cfg, font: P.hf, bold: true, extra: { fit: 'shrink' } });
        T(s, g.label, 38 * sz, { x: cx + 34, y: cy + 165 + 112 * sn, w: cw - 68, h: 90 * sz, color: P.cfg, font: P.bf, extra: { fit: 'shrink' } });
        people(s, P, cx + 34, cy + ch - (g.note ? 120 : 70), cw - 68, c, 40, acc, true);
        if (g.note) T(s, g.note, 24, { x: cx + 34, y: cy + ch - 70, w: cw - 68, h: 50, color: P.cmuted, font: P.bf });
      } else {
        const is = Math.min(92, ch * 0.5);
        icon(s, ctx, g.icon || 'users', acc, cx + 24, cy + 26, is);
        const nf = (rows >= 3 ? 64 : 72) * sn, lf = (rows >= 3 ? 29 : 32) * sz;
        T(s, c + '×', nf, { x: cx + 44 + is, y: cy + 18, w: cw - is - 70, h: nf * 1.15, color: P.cfg, font: P.hf, bold: true, extra: { fit: 'shrink' } });
        const ly = 22 + nf * 1.15, lh = Math.max(lf * 1.3, Math.min(lf * 2.4, ch - (g.note ? 44 : 16) - ly));
        T(s, g.label, lf, { x: cx + 44 + is, y: cy + ly, w: cw - is - 70, h: lh, color: P.cfg, font: P.bf, extra: { fit: 'shrink' } });
        /* Personen-Punkte rechts neben der Zahl, damit sie nie abgeschnitten werden */
        const nx = cx + 44 + is + (String(c).length * 0.62 + 0.55) * nf + 22, pr = cx + cw - 24, pw2 = rows >= 3 ? 17 : 19, step = pw2 + 8;
        const perRow = Math.max(1, Math.floor((pr - nx) / step)), m = Math.min(c, 24), pl = Math.min(m, perRow), prow = Math.ceil(m / perRow);
        const ph2 = Math.round(pw2 * 1.52), py = cy + 18 + (nf * 1.15 - (prow * (ph2 + 7) - 7)) / 2;
        for (let k = 0; k < m; k++) s.addShape('roundRect', { x: X(pr - pl * step + 8 + (k % perRow) * step), y: X(py + Math.floor(k / perRow) * (ph2 + 7)), w: X(pw2), h: X(ph2), rectRadius: X(pw2 / 2), fill: { color: acc, transparency: 10 }, line: { type: 'none' } });
        if (g.note) T(s, g.note, 20, { x: cx + 24, y: cy + ch - 36, w: cw - 48, h: 28, color: P.cmuted, font: P.bf });
      }
    });
    ctx.an = 'a~' + (200 + n * 140);
    const ty = 1080 - 230, sumW = 520;
    if (notes) {
      card(s, P, 110, ty, 1700, 150);
      s.addText(htmlRuns(part.notes, { fontSize: PT(28), color: P.cfg, fontFace: P.bf, onCard: true }, P), { x: X(150), y: X(ty + 20), w: X(1700 - sumW - 80), h: X(110), margin: 0, valign: 'middle', fit: 'shrink' });
      lineSh(s, 1810 - sumW, ty + 24, 1810 - sumW, ty + 126, P.cmuted, 0.75, { transparency: 60 });
    } else card(s, P, 1810 - sumW, ty, sumW, 150);
    T(s, 'Gesamte Mitarbeiterzahl', 28, { x: 1810 - sumW + 30, y: ty, w: 300, h: 150, color: P.cfg, font: P.bf, valign: 'middle' });
    T(s, String(tot), 88, { x: 1810 - 190, y: ty, w: 160, h: 150, color: P.cacc, font: P.hf, bold: true, align: 'right', valign: 'middle' });
    ctx.an = null;
  };

  R.kpi = function (s, sl, sf, P, ctx) {
    const d = sl.sec.data, e = SF.groupTotal(d.eigen.groups), x = SF.groupTotal(d.extern.groups), tot = e + x;
    head(s, sl, P, ctx, 'Übersicht');
    const gw = (1700 - 3 * 28) / 4, top = 215, th = 240;
    s.addShape(P.rad ? 'roundRect' : 'rect', Object.assign({ x: X(110), y: X(top), w: X(gw * 2 + 28), h: X(th * 2 + 28), fill: { color: P.acc }, line: { type: 'none' } }, P.rad ? { rectRadius: X(P.rad) } : {}));
    T(s, String(tot), 230, { x: 146, y: top + 110, w: 800, h: 240, color: P.onacc, font: P.hf, bold: true, valign: 'bottom' });
    T(s, 'Mitarbeiter gesamt', 36, { x: 146, y: top + 370, w: 800, h: 50, color: P.onacc, font: P.bf });
    const tile = function (col, row, n, label, ic, small) {
      const tx = 110 + col * (gw + 28), ty = top + row * (th + 28);
      card(s, P, tx, ty, gw, th, { strip: 'top' });
      if (ic) icon(s, ctx, ic, P.cacc, tx + gw - 92, ty + 34, 58);
      T(s, String(n), small ? 84 : 118, { x: tx + 36, y: ty + 36, w: gw - 60, h: small ? 100 : 130, color: P.cfg, font: P.hf, bold: true });
      T(s, label, 28, { x: tx + 36, y: ty + th - 70, w: gw - 60, h: 40, color: P.cmuted, font: P.bf });
    };
    tile(2, 0, e, 'Eigene MA', 'users'); tile(3, 0, x, 'Externe MA', 'factory');
    (d.extras || []).filter(function (g) { return g.label; }).slice(0, 4).forEach(function (g, j) { tile(j % 2 + 2, 1 + Math.floor(j / 2), +g.count || 0, g.label, null, true); });
    callout(s, P, ctx, d.note);
  };

  /* Ordnung & Sauberkeit: Rundgang mit Ampel */
  R.audit = function (s, sl, sf, P, ctx) {
    const a = sl.sec.data.audit, it = a.items.filter(function (x) { return x.area; });
    const cnt = { ok: 0, warn: 0, bad: 0 }; it.forEach(function (x) { cnt[x.status || 'ok']++; });
    const score = it.length ? Math.round((cnt.ok + cnt.warn * 0.5) / it.length * 100) : 0;
    head(s, sl, P, ctx, '', a.title || 'Rundgang', 'traffic');
    const col = { ok: P.dark ? P.cok : '4FD99A', warn: P.dark ? P.cwarn : 'FFC65C', bad: P.dark ? P.cbad : 'FF5A6A' };
    card(s, P, 110, 205, 500, 760, { strip: 'top' });
    const sc = score >= 85 ? col.ok : score >= 60 ? col.warn : col.bad;
    ring(s, P, 360, 420, 300, score, sc, P.cmuted);
    T(s, score + '%', 84, { x: 210, y: 270, w: 300, h: 300, color: sc, font: P.hf, bold: true, align: 'center', valign: 'middle' });
    T(s, 'ORDNUNGS-SCORE', 22, { x: 130, y: 600, w: 460, h: 32, color: P.cmuted, font: MONO, align: 'center', extra: { charSpacing: 3 } });
    [['ok', 'top'], ['warn', 'geht so'], ['bad', 'nacharbeiten']].forEach(function (k, i) {
      s.addShape('ellipse', { x: X(170), y: X(680 + i * 60 + 8), w: X(26), h: X(26), fill: { color: col[k[0]] }, line: { type: 'none' } });
      T(s, cnt[k[0]] + ' ' + k[1], 30, { x: 214, y: 680 + i * 60, w: 360, h: 42, color: P.cfg, font: P.bf, valign: 'middle' });
    });
    const n = it.length, gap = n > 6 ? 12 : 18, rh = Math.min(120, (760 - gap * (n - 1)) / Math.max(n, 1));
    it.forEach(function (x, j) {
      const y = 205 + j * (rh + gap), st = x.status || 'ok';
      ctx.an = 'a~' + (400 + j * 300);
      card(s, P, 650, y, 1160, rh, { acc: col[st] });
      ['bad', 'warn', 'ok'].forEach(function (k, i) {
        const ls = Math.min(30, rh * 0.26);
        s.addShape('ellipse', { x: X(690 + i * (ls + 10)), y: X(y + rh / 2 - ls / 2), w: X(ls), h: X(ls), fill: { color: col[k], transparency: k === st ? 0 : 82 }, line: { type: 'none' } });
      });
      const runs = [{ text: x.area, options: { fontSize: PT(Math.min(38, rh * 0.36)), color: P.cfg, fontFace: P.hf, bold: P.hb, breakLine: !!x.note } }];
      if (x.note) runs.push({ text: x.note, options: { fontSize: PT(Math.min(24, rh * 0.24)), color: P.cmuted, fontFace: P.bf } });
      s.addText(runs, { x: X(830), y: X(y), w: X(950), h: X(rh), margin: 0, valign: 'middle' });
    });
    ctx.an = null;
  };

  R.improve = function (s, sl, sf, P, ctx) {
    const d = sl.sec.data, hasImg = d.before || d.after;
    head(s, sl, P, ctx, d.von ? 'Idee von ' + d.von : '');
    const cw = (1700 - 190) / 2, ch = hasImg ? 290 : 500, fs = hasImg ? 34 : 44;
    [[110, P.cwarn, 'alert', 'PROBLEM', d.problem], [110 + cw + 190, P.cok, 'check', 'LÖSUNG', d.loesung]].forEach(function (c) {
      card(s, P, c[0], 215, cw, ch, { strip: 'top', acc: c[1] });
      icon(s, ctx, c[2], c[1], c[0] + 34, 252, 60);
      T(s, c[3], 22, { x: c[0] + 120, y: 254, w: 400, h: 30, color: P.cmuted, font: MONO, extra: { charSpacing: 4 } });
      T(s, c[4] || '', fs, { x: c[0] + 120, y: 296, w: cw - 160, h: ch - 110, color: P.cfg, font: P.bf });
    });
    lineSh(s, 110 + cw + 25, 215 + ch / 2, 110 + cw + 165, 215 + ch / 2, P.acc, 2.5, { endArrowType: 'triangle' });
    if (hasImg) {
      [[d.before, 'VORHER', P.warn, 110], [d.after, 'NACHHER', P.ok, 960]].forEach(function (c) {
        if (!c[0]) return;
        image(s, P, c[0], c[3], 550, 850, 380, true);
        rect(s, c[3], 546, 150, 40, c[2]);
        T(s, c[1], 20, { x: c[3], y: 546, w: 150, h: 40, color: '111111', font: MONO, align: 'center', valign: 'middle' });
      });
    }
  };

  R.page = function (s, sl, sf, P, ctx) {
    const p = sl.page, L = SF.pageLayout(p), hasCall = SF.plain(p.callout).trim();
    const top = 215, H0 = hasCall ? 600 : 740, ts = SF.pageScale(p), sp = SF.pageSplit(p);
    head(s, sl, P, ctx, '', p.heading || sl.sec.title);
    const tw = Math.round(sp * 1640), iw = 1640 - tw;
    if (L.kind === 'text') {
      if (L.pts.length > 6) { const half = Math.ceil(L.pts.length / 2); pointsBlock(s, P, ctx, L.pts.slice(0, half), 110, top, 830, H0, ts); pointsBlock(s, P, ctx, L.pts.slice(half), 980, top, 830, H0, ts, 350 + half * ctx.ptst); }
      else pointsBlock(s, P, ctx, L.pts, 110, top, 1580, H0, ts);
    } else if (L.kind === 'split' || L.kind === 'splitmulti') {
      pointsBlock(s, P, ctx, L.pts, 110, top, tw, H0, ts);
      const n = p.images.length, bh = (H0 - (n - 1) * 24) / n;
      p.images.forEach(function (im, j) { image(s, P, im, 110 + tw + 60, top + j * (bh + 24), iw, bh, true); });
    } else if (L.kind === 'image') {
      image(s, P, p.images[0], 120, top, 1680, H0, true);
    } else {
      const n = p.images.length, cols = n <= 3 ? n : Math.ceil(n / 2), rows = n <= 3 ? 1 : 2;
      const bw = (1680 - (cols - 1) * 36) / cols, bh = (H0 - (rows - 1) * 36) / rows;
      p.images.forEach(function (im, j) { image(s, P, im, 120 + (j % cols) * (bw + 36), top + Math.floor(j / cols) * (bh + 36), bw, bh, true); });
    }
    callout(s, P, ctx, p.callout);
  };

  R.shot = function (s, sl, sf, P, ctx) {
    head(s, sl, P, ctx, '', sl.title, sl.icon);
    image(s, P, sl.img, 120, 215, 1680, 740, true);
  };

  R.end = function (s, sl, sf, P, ctx) {
    const st = ctx.st, xm = sf.xmas, d = (sl.sec && sl.sec.data) || SF.defaultData('end');
    const title = d.title || (xm ? 'Frohe Weihnachten & danke für ' + sf.date.slice(0, 4) + '!' : (st.endTitle || 'Danke für eure Aufmerksamkeit'));
    const sub = d.sub || (xm ? 'Erholsame Feiertage und einen guten Rutsch.' : (st.endSub || ''));
    const ic = xm && (!d.icon || d.icon === 'chat') ? 'tree' : (d.icon || 'chat');
    icon(s, ctx, ic, P.acc, 880, 230, 160, { objectName: '!!hico' });
    H(s, P, title, title.length > 40 ? 92 : 116, { x: 160, y: 420, w: 1600, h: 280, color: P.fg, align: 'center', valign: 'middle', extra: { objectName: '!!htitle' } });
    if (sub) T(s, sub, 44, { x: 160, y: 720, w: 1600, h: 64, color: P.muted, align: 'center', font: P.bf });
    if (xm && d.santa !== false && ctx.santa) s.addImage({ data: ctx.santa, x: X(1920 - 360 - 300), y: X(1080 - 338), w: X(300), h: X(338), objectName: 'Weihnachtsmann' });
  };

  /* ---------- Morph-Übergänge + Weihnachtsmann-Animation in die Datei schreiben ---------- */
  const MORPH = '<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"><mc:Choice xmlns:p159="http://schemas.microsoft.com/office/powerpoint/2015/09/main" Requires="p159"><p:transition xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" spd="slow" p14:dur="1000"><p159:morph option="byObject"/></p:transition></mc:Choice><mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>';

  /* Animationen beim Folienstart (ohne Klick): Elemente steigen nacheinander weich auf,
     der Weihnachtsmann fliegt von unten rein und wieder raus. */
  function timingXml(effects) {
    let id = 4;
    const tgt = function (sp) { return '<p:tgtEl><p:spTgt spid="' + sp + '"/></p:tgtEl>'; };
    const vis = function (sp, delay, val) { return '<p:set><p:cBhvr><p:cTn id="' + (id++) + '" dur="1" fill="hold"><p:stCondLst><p:cond delay="' + delay + '"/></p:stCondLst></p:cTn>' + tgt(sp) + '<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="' + val + '"/></p:to></p:set>'; };
    const anim = function (sp, attr, from, to, dur, dec) { return '<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base"><p:cTn id="' + (id++) + '" dur="' + dur + '"' + (dec ? ' decel="100000"' : '') + ' fill="hold"/>' + tgt(sp) + '<p:attrNameLst><p:attrName>' + attr + '</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst><p:tav tm="0"><p:val><p:strVal val="' + from + '"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="' + to + '"/></p:val></p:tav></p:tavLst></p:anim>'; };
    const fade = function (sp, dur) { return '<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="' + (id++) + '" dur="' + dur + '"/>' + tgt(sp) + '</p:cBhvr></p:animEffect>'; };
    effects.sort(function (x, y) { return x.delay - y.delay; });
    const items = effects.map(function (e, i) {
      const node = i === 0 ? 'afterEffect' : 'withEffect';
      let inner, preset;
      if (e.type === 'pt-slide') { preset = 'presetID="47" presetClass="entr" presetSubtype="0"'; inner = vis(e.id, 0, 'visible') + fade(e.id, 700) + anim(e.id, 'ppt_x', '#ppt_x-.03', '#ppt_x', 800, true) + anim(e.id, 'ppt_y', '#ppt_y', '#ppt_y', 800, true); }
      else if (e.type === 'pt-pop') { preset = 'presetID="53" presetClass="entr" presetSubtype="16"'; inner = vis(e.id, 0, 'visible') + anim(e.id, 'ppt_w', '#ppt_w*0.5', '#ppt_w', 450, true) + anim(e.id, 'ppt_h', '#ppt_h*0.5', '#ppt_h', 450, true) + fade(e.id, 350); }
      else if (e.type === 'pt-fade' || e.type === 'pt-blur') { preset = 'presetID="10" presetClass="entr" presetSubtype="0"'; inner = vis(e.id, 0, 'visible') + fade(e.id, e.type === 'pt-blur' ? 900 : 1000); }
      else if (e.type === 'pt-wipe') { preset = 'presetID="22" presetClass="entr" presetSubtype="8"'; inner = vis(e.id, 0, 'visible') + '<p:animEffect transition="in" filter="wipe(left)"><p:cBhvr><p:cTn id="' + (id++) + '" dur="800"/>' + tgt(e.id) + '</p:cBhvr></p:animEffect>'; }
      else if (e.type === 'rise' || e.type === 'pt-up') { preset = 'presetID="42" presetClass="entr" presetSubtype="0"'; inner = vis(e.id, 0, 'visible') + fade(e.id, 700) + anim(e.id, 'ppt_x', '#ppt_x', '#ppt_x', 700, true) + anim(e.id, 'ppt_y', '#ppt_y+.04', '#ppt_y', 700, true); }
      else if (e.type === 'flyin') { preset = 'presetID="2" presetClass="entr" presetSubtype="4"'; inner = vis(e.id, 0, 'visible') + anim(e.id, 'ppt_x', '#ppt_x', '#ppt_x', 800) + anim(e.id, 'ppt_y', '1+#ppt_h/2', '#ppt_y', 800); }
      else { preset = 'presetID="2" presetClass="exit" presetSubtype="4"'; inner = anim(e.id, 'ppt_x', '#ppt_x', '#ppt_x', 800) + anim(e.id, 'ppt_y', '#ppt_y', '1+#ppt_h/2', 800) + vis(e.id, 799, 'hidden'); }
      const cid = id++;
      return '<p:par><p:cTn id="' + cid + '" ' + preset + ' fill="hold" nodeType="' + node + '"><p:stCondLst><p:cond delay="' + e.delay + '"/></p:stCondLst><p:childTnLst>' + inner + '</p:childTnLst></p:cTn></p:par>';
    }).join('');
    return '<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>' +
      '<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>' +
      '<p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>' +
      '<p:par><p:cTn id="' + (id++) + '" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>' + items + '</p:childTnLst></p:cTn></p:par>' +
      '</p:childTnLst></p:cTn></p:par>' +
      '</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>' +
      '</p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>';
  }
  function slideEffects(xml) {
    const eff = [], re = /<p:cNvPr id="(\d+)" name="([^"]+)"/g; let m;
    while ((m = re.exec(xml))) {
      const nm = m[2];
      if (nm === 'Weihnachtsmann') { eff.push({ id: m[1], delay: 1000, type: 'flyin' }); eff.push({ id: m[1], delay: 5300, type: 'flyout' }); }
      else if (nm.indexOf('a~') === 0) eff.push({ id: m[1], delay: +nm.split('~')[1] || 0, type: 'rise' });
      else if (nm.indexOf('p~') === 0) eff.push({ id: m[1], delay: +nm.split('~')[1] || 0, type: 'pt-' + PT_ANIM });
    }
    return eff;
  }

  function addTransitions(buf, adv) {
    adv = adv || {};
    return JSZip.loadAsync(buf).then(function (z) {
      const files = Object.keys(z.files).filter(function (f) { return /^ppt\/slides\/slide\d+\.xml$/.test(f); });
      return Promise.all(files.map(function (f) {
        return z.file(f).async('string').then(function (xml) {
          if (xml.indexOf('<p:transition') >= 0) return;
          let tr = MORPH;
          const n = +f.match(/slide(\d+)\.xml/)[1];
          if (adv[n]) tr = tr.split('<p:transition ').join('<p:transition advTm="' + adv[n] + '" ');
          const eff = slideEffects(xml);
          if (eff.length) tr += timingXml(eff);
          const out = xml.indexOf('</p:clrMapOvr>') >= 0 ? xml.replace('</p:clrMapOvr>', '</p:clrMapOvr>' + tr) : xml.replace('</p:cSld>', '</p:cSld>' + tr);
          z.file(f, out);
        });
      })).then(function () { return z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', compression: 'DEFLATE' }); });
    });
  }

  /* Bild-Helfer: Logo einfärben, Weihnachtsmann als PNG */
  function tintLogo(color) {
    return SF.loadImage(SF.LOGO_MASK).then(function (im) {
      const c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height;
      const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
      return c.toDataURL('image/png');
    });
  }
  function santaPng() {
    return SF.loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(SF.SANTA_SVG.replace('<svg ', '<svg width="640" height="720" '))).then(function (im) {
      const c = document.createElement('canvas'); c.width = 640; c.height = 720;
      c.getContext('2d').drawImage(im, 0, 0, 640, 720);
      return c.toDataURL('image/png');
    }).catch(function () { return null; });
  }

  SF.exportPptx = function (sf, st) {
    const P = palette(sf);
    const slides = SF.buildSlides(sf, st);
    const fs = sf.fs || {}, stg = st.ptStagger != null ? +st.ptStagger : 0.9;
    const ctx = { sf: sf, st: st, bg: background(sf, P), iconCache: {}, seq: 0, an: null, ptst: Math.round(stg * 1000),
      fs: { head: +fs.head || 1, ptHead: +fs.ptHead || 1, text: +fs.text || 1, title: +fs.title || 1 } };
    CTX = ctx; ctx.curKw = SF.isoWeek(sf.date); PT_ANIM = SF.PT_ANIMS[st.ptAnim] ? st.ptAnim : 'slide';
    ctx.ic = function (n, c) { return ctx.iconCache[n + c] || ctx.iconCache[(SF.ICONS[n] ? 'info' : 'info') + c]; };
    const colors = [P.acc, P.cacc, P.cwarn, P.cok, P.onacc].filter(function (c, i, a) { return a.indexOf(c) === i; });
    const jobs = [];
    Object.keys(SF.ICONS).forEach(function (n) { colors.forEach(function (c) { jobs.push(SF.iconPng(n, hex(c), 256).then(function (d) { ctx.iconCache[n + c] = d; })); }); });
    jobs.push(tintLogo('#6CC6FF').then(function (d) { ctx.logo = d; }));
    ctx.logos = {};
    sf.sections.forEach(function (sec) {
      if (sec.kind !== 'projekte' || !sec.enabled) return;
      sec.data.groups.forEach(function (g) { g.rows.forEach(function (r) {
        const u = SF.projLogo(r);
        if (u && !(u in ctx.logos)) { ctx.logos[u] = null; jobs.push(SF.logoToData(u).then(function (dd) { ctx.logos[u] = dd; }, function () {})); }
      }); });
    });
    if (sf.xmas) jobs.push(santaPng().then(function (d) { ctx.santa = d; }));
    return Promise.all(jobs).then(function () {
      const pptx = new PptxGenJS();
      pptx.layout = 'LAYOUT_WIDE';
      pptx.title = 'Shopfloor ' + SF.fmtDate(sf.date);
      pptx.author = st.presenter || '';
      pptx.defineSlideMaster({ title: 'SHOPFLOOR', background: { data: ctx.bg } });
      slides.forEach(function (sl) {
        const s = pptx.addSlide({ masterName: 'SHOPFLOOR' });
        // Elemente, die nacheinander erscheinen sollen, bekommen einen Namen „a~<Verzögerung ms>~<Nr>“
        ['addShape', 'addText', 'addImage'].forEach(function (m) {
          const f = s[m].bind(s);
          s[m] = function (a, b) { const o = m === 'addImage' ? a : b; if (ctx.an && o && !o.objectName) o.objectName = ctx.an + '~' + (ctx.seq++); return f(a, b); };
        });
        ctx.an = null;
        frame(s, sl, sf, P, ctx);
        R[sl.type](s, sl, sf, P, ctx);
        ctx.an = null;
        if (sl.type === 'page' && SF.plain(sl.page.callout).trim()) s.addNotes(SF.plain(sl.page.callout));
      });
      return pptx.write({ outputType: 'arraybuffer' });
    }).then(function (buf) {
      const adv = {};
      const sec = +st.autoAdvance || 0;
      if (sec > 0) slides.forEach(function (sl, i) { if (sl.type === 'section') adv[i + 1] = Math.round(sec * 1000); });
      return addTransitions(buf, adv);
    });
  };
})();
