/* PowerPoint-Export (PptxGenJS) – gleiche Folien wie im Browser, mit Morph-Übergängen. */
window.SF = window.SF || {};

(function () {
  const X = function (px) { return +(px / 144).toFixed(4); };   // 1920 px = 13,333 in
  const PT = function (px) { return +(px * 0.5).toFixed(1); };  // 1920 px = 960 pt
  const FONT = 'Segoe UI', MONO = 'Consolas';

  function palette(sf) {
    const p = sf.theme === 'tiefblau'
      ? { bg: '03142F', fg: 'F3F7FF', muted: '9FB3D6', acc: '4CB2FF', onacc: '03142F', warn: 'FFB547', ok: '4FE0A0', card: 'FFFFFF', cardT: 94, line: 'A0C8FF', lineT: 82, round: true }
      : { bg: '062A55', fg: 'E9F4FF', muted: '8FB4DA', acc: '7FD3FF', onacc: '062A55', warn: 'FFC65C', ok: '5FE0A0', card: '7FD3FF', cardT: 94, line: '7FD3FF', lineT: 70, round: false };
    if (sf.xmas) Object.assign(p, { acc: 'F0CF7F', onacc: '2A0D0D', warn: 'FF6A7A', ok: '6FE3A5' });
    p.upper = sf.theme !== 'tiefblau';
    p.num = sf.theme !== 'tiefblau' ? MONO : FONT;
    return p;
  }
  const hex = function (c) { return '#' + c; };
  function mix(a, b, t) {
    const p = function (c, i) { return parseInt(c.substr(i, 2), 16); };
    return [0, 2, 4].map(function (i) { return Math.round(p(a, i) * t + p(b, i) * (1 - t)).toString(16).padStart(2, '0'); }).join('').toUpperCase();
  }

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
  function box(s, P, o) {
    s.addShape(o.round && P.round ? 'roundRect' : 'rect', Object.assign({
      x: X(o.x), y: X(o.y), w: X(o.w), h: X(o.h),
      fill: o.fill ? { color: o.fill, transparency: o.fillT || 0 } : { color: P.card, transparency: P.cardT },
      line: o.noline ? { type: 'none' } : { color: o.line || P.line, width: o.lw || 1, transparency: o.line ? 0 : P.lineT }
    }, o.round && P.round ? { rectRadius: 0.14 } : {}, o.name ? { objectName: o.name } : {}));
  }
  function lineSh(s, x1, y1, x2, y2, color, wpt, extra) {
    s.addShape('line', Object.assign({ x: X(Math.min(x1, x2)), y: X(Math.min(y1, y2)), w: X(Math.max(1, Math.abs(x2 - x1))), h: X(Math.max(0.01, Math.abs(y2 - y1))), flipH: x2 < x1, flipV: y2 < y1, line: Object.assign({ color: color, width: wpt }, extra || {}) }));
  }
  function upper(P, t) { return (P === true || P.upper) ? String(t).toUpperCase() : t; }
  function approxLines(text, px, width) { const per = Math.max(8, Math.floor(width / (px * 0.53))); return String(text).split('\n').reduce(function (a, l) { return a + Math.max(1, Math.ceil(l.length / per)); }, 0); }

  function fitBox(w, h, maxW, maxH) { const k = Math.min(maxW / w, maxH / h); return { w: w * k, h: h * k }; }
  function image(s, P, img, x, y, maxW, maxH, center) {
    const b = fitBox(img.w, img.h, maxW, maxH);
    const ix = center ? x + (maxW - b.w) / 2 : x;
    s.addShape('rect', { x: X(ix - 8), y: X(y - 8), w: X(b.w + 16), h: X(b.h + 16), fill: { color: 'FFFFFF', transparency: 100 }, line: { color: P.line, width: 1, transparency: P.lineT } });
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
    s.addShape('rect', { x: X(1920 - 100 - 193), y: X(sf.xmas ? 74 : 56), w: X(193), h: X(70), fill: { color: 'FFFFFF' }, line: { type: 'none' }, rectRadius: P.round ? 0.08 : 0, objectName: '!!logobox' });
    s.addImage({ data: ctx.logo, x: X(1920 - 100 - 193 + 11), y: X((sf.xmas ? 74 : 56) + 7), w: X(171), h: X(56), objectName: '!!logo' });
    T(s, (sf.xmas ? 'Weihnachts-Shopfloor' : 'Shopfloor') + ' · ' + SF.fmtDate(sf.date) + ' · KW ' + SF.isoWeek(sf.date), 19, { x: 110, y: 1012, w: 900, h: 30, color: P.muted, font: MONO });
    T(s, (sl.index + 1) + ' / ' + sl.count, 19, { x: 1510, y: 1012, w: 300, h: 30, color: P.muted, font: MONO, align: 'right' });
    s.addShape('rect', { x: 0, y: X(1075), w: X(1920 * (sl.index + 1) / sl.count), h: X(5), fill: { color: P.acc }, line: { type: 'none' }, objectName: '!!progress' });
  }
  function head(s, sl, P, ctx, sub) {
    const top = ctx.sf.xmas ? 76 : 58, sec = sl.sec;
    s.addText(String(sl.num).padStart(2, '0'), { x: X(110), y: X(top + 18), w: X(64), h: X(48), fontSize: PT(24), fontFace: MONO, color: P.acc, align: 'center', valign: 'middle', margin: 0, line: { color: P.line, width: 1, transparency: P.lineT }, objectName: '!!hnum' });
    s.addImage({ data: ctx.icons[sec.icon], x: X(196), y: X(top + 14), w: X(56), h: X(56), objectName: '!!hico' });
    const tsz = P.upper ? 40 : 44;
    T(s, upper(P, sec.title), tsz, { x: 276, y: sub ? top + 6 : top + 18, w: 1200, h: 56, color: P.fg, bold: !P.upper, valign: 'middle', extra: { objectName: '!!htitle', charSpacing: P.upper ? 2 : 0 } });
    if (sub) T(s, sub, 26, { x: 276, y: top + 62, w: 1200, h: 36, color: P.muted });
  }
  /* formatierter Text (HTML) -> PptxGenJS-Textläufe */
  function htmlRuns(html, base, P) {
    const out = [];
    const rs = SF.runs(html);
    rs.forEach(function (r, i) {
      if (r.br) { if (out.length) out[out.length - 1].options.breakLine = true; else out.push({ text: '', options: Object.assign({}, base, { breakLine: true }) }); return; }
      const o = Object.assign({}, base);
      if (r.b) o.bold = true;
      if (r.u) o.underline = { style: 'sng' };
      if (r.i) o.italic = true;
      if (r.c) o.color = SF.TEXT_COLORS[r.c].slice(1).toUpperCase();
      out.push({ text: r.text, options: o });
    });
    return out;
  }
  function callout(s, P, ctx, txt, isHtml) {
    if (isHtml) {
      const plain = SF.plain(txt);
      if (!plain.trim()) return;
      const lines = approxLines(plain, 28, 1600), h = 44 + lines * 38;
      box(s, P, { x: 110, y: 980 - h, w: 1700, h: h, fill: P.bg, fillT: 12, line: P.acc, lw: 1, round: true });
      s.addImage({ data: ctx.icons.chat, x: X(140), y: X(980 - h + 22), w: X(40), h: X(40) });
      s.addText(htmlRuns(txt, { fontSize: PT(28), color: P.fg, fontFace: FONT }, P), { x: X(202), y: X(980 - h + 22), w: X(1580), h: X(h - 40), margin: 0, valign: 'top' });
      return;
    }
    if (!txt || !txt.trim()) return;
    const lines = approxLines(txt, 28, 1600), h = 44 + lines * 38;
    box(s, P, { x: 110, y: 980 - h, w: 1700, h: h, fill: P.bg, fillT: 12, line: P.acc, lw: 1, round: true });
    s.addImage({ data: ctx.icons.chat, x: X(140), y: X(980 - h + 22), w: X(40), h: X(40) });
    T(s, txt, 28, { x: 202, y: 980 - h + 22, w: 1580, h: h - 40, color: P.fg });
  }
  function ptHeight(p, z, w) {
    const ttl = (p.title || '').trim(), txt = SF.plain(p.text).trim(), sub = SF.plain(p.sub).trim();
    return z[2] * 2 + (ttl ? approxLines(ttl, z[0] * 0.78, w - 110) * z[0] * 0.78 * 1.3 : 0) + (txt ? approxLines(txt, z[0], w - 110) * z[0] * 1.3 : 0) + (sub ? approxLines(sub, z[1], w - 110) * z[1] * 1.35 + 6 : 0);
  }
  function pointsBlock(s, P, ctx, pts, x, y, w, maxH) {
    const sizes = [[36, 24, 22], [31, 22, 18], [27, 20, 14], [23, 18, 10]];
    let chosen = sizes[3];
    for (let i = 0; i < sizes.length; i++) {
      const z = sizes[i]; let tot = 0;
      pts.forEach(function (p) { tot += ptHeight(p, z, w) + 18; });
      if (tot <= maxH) { chosen = z; break; }
    }
    let cy = y;
    pts.forEach(function (p, j) {
      const z = chosen;
      const h = ptHeight(p, z, w);
      const col = p.mark === 'warn' ? P.warn : p.mark === 'ok' ? P.ok : P.acc;
      box(s, P, { x: x, y: cy, w: w, h: h, round: true });
      s.addShape('rect', { x: X(x), y: X(cy), w: X(5), h: X(h), fill: { color: col }, line: { type: 'none' } });
      const glyph = p.mark === 'warn' ? '!' : p.mark === 'ok' ? '✓' : p.mark === 'info' ? 'i' : '→';
      T(s, glyph, z[0] * 1.05, { x: x + 22, y: cy + z[2] - 2, w: 50, h: z[0] * 1.3, color: col, bold: true, font: p.mark === 'none' ? FONT : FONT });
      const runs = [];
      const ttl = (p.title || '').trim(), txt = SF.plain(p.text).trim(), sub = SF.plain(p.sub).trim();
      if (ttl) runs.push({ text: P.upper ? ttl.toUpperCase() : ttl, options: { fontSize: PT(z[0] * 0.78), color: P.acc, bold: true, charSpacing: P.upper ? 1.5 : 0, breakLine: !!(txt || sub) } });
      if (txt) { const tr = htmlRuns(p.text, { fontSize: PT(z[0]), color: P.fg }, P); if (sub && tr.length) tr[tr.length - 1].options.breakLine = true; Array.prototype.push.apply(runs, tr); }
      if (sub) Array.prototype.push.apply(runs, htmlRuns(p.sub, { fontSize: PT(z[1]), color: P.muted }, P));
      s.addText(runs, { x: X(x + 80), y: X(cy + z[2]), w: X(w - 110), h: X(h - z[2] * 2), fontFace: FONT, valign: 'top', margin: 0, lineSpacingMultiple: 1.05 });
      cy += h + 18;
    });
  }

  /* ---------- Folientypen ---------- */
  const R = {};
  R.title = function (s, sl, sf, P, ctx) {
    const kw = SF.isoWeek(sf.date), st = ctx.st;
    T(s, upper(true, (st.dept || 'Bereich') + ' · Wochen-Shopfloor'), 24, { x: 120, y: 250, w: 1100, h: 36, color: P.acc, font: MONO, extra: { charSpacing: 6 } });
    T(s, upper(P, sf.title || 'Shopfloor'), 170, { x: 112, y: 296, w: 1300, h: 200, color: P.fg, bold: true, extra: { objectName: '!!htitle' } });
    lineSh(s, 120, 532, 440, 532, P.acc, 1); lineSh(s, 600, 532, 880, 532, P.acc, 1);
    lineSh(s, 120, 521, 120, 543, P.acc, 1); lineSh(s, 880, 521, 880, 543, P.acc, 1);
    T(s, 'KW ' + String(kw).padStart(2, '0'), 26, { x: 440, y: 514, w: 160, h: 36, color: P.acc, font: MONO, align: 'center' });
    T(s, SF.fmtLong(sf.date), 40, { x: 120, y: 576, w: 1100, h: 56, color: P.muted });
    if (sf.xmas) { box(s, P, { x: 120, y: 670, w: 470, h: 66, fill: P.acc, noline: true, round: true }); T(s, '✦  Weihnachts-Shopfloor', 30, { x: 146, y: 670, w: 440, h: 66, color: P.onacc, bold: true, valign: 'middle' }); }
    s.addImage({ data: ctx.icons[sf.xmas ? 'star' : 'cabinet'], x: X(1220), y: X(240), w: X(560), h: X(560), objectName: '!!hico' });
    let tx = 120;
    if (st.photo) {
      s.addShape('ellipse', { x: X(120), y: X(834), w: X(150), h: X(150), fill: { color: 'FFFFFF', transparency: 100 }, line: { color: P.acc, width: 1.5 } });
      s.addImage({ data: st.photo, x: X(130), y: X(844), w: X(130), h: X(130), rounding: true });
      tx = 300;
    }
    if (st.presenter || st.photo) {
      T(s, st.presenter || '', 32, { x: tx, y: 868, w: 1000, h: 44, color: P.fg, bold: true });
      T(s, [st.role, st.dept].filter(Boolean).join(' · '), 26, { x: tx, y: 914, w: 1000, h: 40, color: P.muted });
    }
  };
  R.agenda = function (s, sl, sf, P, ctx) {
    const top = sf.xmas ? 76 : 58;
    s.addImage({ data: ctx.icons.target, x: X(196), y: X(top + 14), w: X(56), h: X(56), objectName: '!!hico' });
    T(s, upper(P, 'Agenda'), P.upper ? 40 : 44, { x: 276, y: top + 18, w: 900, h: 56, color: P.fg, bold: !P.upper, valign: 'middle', extra: { objectName: '!!htitle' } });
    const n = sl.secs.length, cols = n > 9 ? 4 : 3, rows = Math.ceil(n / cols), gap = 26;
    const cw = (1700 - gap * (cols - 1)) / cols, ch = Math.min(220, (770 - gap * (rows - 1)) / rows);
    sl.secs.forEach(function (sec, j) {
      const cx = 110 + (j % cols) * (cw + gap), cy = 200 + Math.floor(j / cols) * (ch + gap);
      box(s, P, { x: cx, y: cy, w: cw, h: ch, round: true });
      if (!P.round) { lineSh(s, cx - 1, cy - 1, cx + 16, cy - 1, P.acc, 2); lineSh(s, cx - 1, cy - 1, cx - 1, cy + 16, P.acc, 2); lineSh(s, cx + cw - 16, cy + ch + 1, cx + cw + 1, cy + ch + 1, P.acc, 2); lineSh(s, cx + cw + 1, cy + ch - 16, cx + cw + 1, cy + ch + 1, P.acc, 2); }
      const ic = Math.min(96, ch - 40);
      s.addShape('ellipse', { x: X(cx + 26), y: X(cy + (ch - ic) / 2), w: X(ic), h: X(ic), fill: { color: 'FFFFFF', transparency: 100 }, line: { color: P.line, width: 1, dashType: 'dash', transparency: P.lineT - 20 } });
      s.addImage({ data: ctx.icons[sec.icon], x: X(cx + 26 + ic * 0.22), y: X(cy + (ch - ic) / 2 + ic * 0.22), w: X(ic * 0.56), h: X(ic * 0.56) });
      T(s, String(j + 1).padStart(2, '0'), 22, { x: cx + ic + 50, y: cy + ch / 2 - 46, w: 120, h: 30, color: P.acc, font: MONO });
      T(s, sec.title, n > 9 ? 28 : 34, { x: cx + ic + 50, y: cy + ch / 2 - 12, w: cw - ic - 74, h: ch / 2, color: P.fg, bold: true });
    });
  };
  R.section = function (s, sl, sf, P, ctx) {
    const sec = sl.sec;
    s.addText(String(sl.num).padStart(2, '0'), { x: X(90), y: X(110), w: X(1100), h: X(440), fontSize: PT(420), fontFace: P.num, color: mix(P.acc, P.bg, 0.16), margin: 0, valign: 'top',
      outline: { size: 1.5, color: P.acc }, objectName: '!!hnum' });
    s.addImage({ data: ctx.icons[sec.icon], x: X(1270), y: X(170), w: X(480), h: X(480), objectName: '!!hico' });
    T(s, upper(true, 'Kapitel ' + sl.num + ' von ' + sl.total), 24, { x: 120, y: 640, w: 900, h: 36, color: P.acc, font: MONO, extra: { charSpacing: 6 } });
    T(s, upper(P, sec.title), sec.title.length > 32 ? 80 : sec.title.length > 22 ? 98 : 116, { x: 112, y: 690, w: 1700, h: 150, color: P.fg, bold: true, valign: 'top', extra: { objectName: '!!htitle' } });
    if (sec.subtitle) T(s, sec.subtitle, 34, { x: 120, y: 842, w: 1600, h: 46, color: P.muted });
    const gap = 12, sw = (1680 - gap * (sl.total - 1)) / sl.total;
    for (let j = 1; j <= sl.total; j++) {
      s.addShape('rect', { x: X(120 + (j - 1) * (sw + gap)), y: X(934), w: X(sw), h: X(6), fill: { color: j <= sl.num ? P.acc : P.line, transparency: j < sl.num ? 55 : j === sl.num ? 0 : P.lineT }, line: { type: 'none' } });
    }
  };
  R.chart = function (s, sl, sf, P, ctx) {
    const d = sl.sec.data, cap = +d.capacity || 100, w = d.weeks.filter(function (x) { return x.kw; });
    head(s, sl, P, ctx, d.chartTitle);
    const maxV = Math.max(cap * 1.15, ...w.map(function (x) { return +x.value || 0; }));
    const hmax = d.summary ? 420 : 540, base = 250 + hmax + 60, left = 130, width = 1660, gap = 22;
    const bw = Math.min(160, (width - gap * (w.length - 1)) / w.length), total = bw * w.length + gap * (w.length - 1), x0 = left + (width - total) / 2;
    w.forEach(function (x, j) {
      const v = +x.value || 0, h = Math.max(2, v / maxV * hmax), bx = x0 + j * (bw + gap), over = v > cap;
      s.addShape(P.round ? 'round2SameRect' : 'rect', { x: X(bx), y: X(base - h), w: X(bw), h: X(h), fill: { color: over ? P.warn : P.acc, transparency: P.round ? 0 : 8 }, line: { type: 'none' }, objectName: 'bar' + j });
      T(s, x.value + (d.unit === '%' ? '%' : ''), 27, { x: bx - 20, y: base - h - 46, w: bw + 40, h: 36, color: P.fg, font: MONO, align: 'center' });
      T(s, x.kw, 22, { x: bx - 20, y: base + 12, w: bw + 40, h: 32, color: P.muted, font: MONO, align: 'center' });
    });
    lineSh(s, left, base, left + width, base, P.line, 1, { transparency: P.lineT });
    const cy = base - cap / maxV * hmax;
    lineSh(s, left, cy, left + width, cy, P.fg, 1.5, { dashType: 'dash', transparency: 40 });
    T(s, 'Kapazität ' + cap + ' ' + d.unit, 22, { x: left + width - 400, y: cy - 38, w: 400, h: 30, color: P.fg, font: MONO, align: 'right' });
    const ly = base + 70;
    s.addShape('rect', { x: X(130), y: X(ly + 4), w: X(22), h: X(22), fill: { color: P.acc }, line: { type: 'none' } });
    T(s, 'im Rahmen', 22, { x: 162, y: ly, w: 200, h: 30, color: P.muted });
    s.addShape('rect', { x: X(330), y: X(ly + 4), w: X(22), h: X(22), fill: { color: P.warn }, line: { type: 'none' } });
    T(s, 'über Kapazität', 22, { x: 362, y: ly, w: 260, h: 30, color: P.muted });
    callout(s, P, ctx, d.summary);
  };
  R.kpi = function (s, sl, sf, P, ctx) {
    const d = sl.sec.data, sum = function (a) { return a.reduce(function (x, g) { return x + (+g.count || 0); }, 0); };
    const e = sum(d.eigen), x = sum(d.extern), tot = e + x;
    head(s, sl, P, ctx, 'Übersicht');
    const gw = (1700 - 3 * 28) / 4, top = 210, th = 240;
    box(s, P, { x: 110, y: top, w: gw * 2 + 28, h: th * 2 + 28, fill: P.acc, noline: true, round: true });
    T(s, String(tot), 230, { x: 146, y: top + 120, w: 800, h: 230, color: P.onacc, bold: !P.upper, font: P.num, valign: 'bottom' });
    T(s, 'Mitarbeiter gesamt', 34, { x: 146, y: top + 360, w: 800, h: 46, color: P.onacc });
    const tile = function (col, row, n, label, ic, small) {
      const tx = 110 + col * (gw + 28), ty = top + row * (th + 28);
      box(s, P, { x: tx, y: ty, w: gw, h: th, round: true });
      if (ic) s.addImage({ data: ctx.icons[ic], x: X(tx + gw - 88), y: X(ty + 30), w: X(58), h: X(58) });
      T(s, String(n), small ? 84 : 118, { x: tx + 36, y: ty + 36, w: gw - 60, h: small ? 100 : 130, color: P.fg, font: P.num, bold: !P.upper });
      T(s, label, 28, { x: tx + 36, y: ty + th - 70, w: gw - 60, h: 40, color: P.muted });
    };
    tile(2, 0, e, 'Eigene MA', 'users'); tile(3, 0, x, 'Externe MA', 'userplus');
    d.extras.filter(function (g) { return g.label; }).slice(0, 4).forEach(function (g, j) { tile(j % 2 + 2, 1 + Math.floor(j / 2), +g.count || 0, g.label, null, true); });
    callout(s, P, ctx, d.note);
  };
  R.groups = function (s, sl, sf, P, ctx) {
    const d = sl.sec.data, gs = d[sl.which].filter(function (g) { return +g.count > 0; });
    const tot = gs.reduce(function (a, g) { return a + (+g.count || 0); }, 0);
    head(s, sl, P, ctx, (sl.which === 'eigen' ? 'Eigene Mitarbeiter · ' : 'Externe Mitarbeiter · ') + tot);
    const cols = Math.max(2, gs.length > 4 ? 4 : gs.length), rows = Math.ceil(gs.length / cols), gap = 24;
    const cw = (1700 - gap * (cols - 1)) / cols, ch = Math.min(260, (760 - gap * (rows - 1)) / rows);
    gs.forEach(function (g, j) {
      const cx = 110 + (j % cols) * (cw + gap), cy = 210 + Math.floor(j / cols) * (ch + gap);
      box(s, P, { x: cx, y: cy, w: cw, h: ch, round: true });
      T(s, g.count + '×', 72, { x: cx + 30, y: cy + 22, w: cw - 60, h: 84, color: P.fg, font: P.num, bold: !P.upper });
      T(s, g.label, 27, { x: cx + 30, y: cy + 112, w: cw - 60, h: 66, color: P.fg });
      const n = Math.min(+g.count, 24), per = Math.floor((cw - 60) / 23);
      for (let k = 0; k < n && ch > 200; k++) s.addShape('roundRect', { x: X(cx + 30 + (k % per) * 23), y: X(cy + ch - 50 + Math.floor(k / per) * 30 - (n > per ? 30 : 0)), w: X(16), h: X(24), rectRadius: 0.03, fill: { color: P.acc, transparency: 25 }, line: { type: 'none' } });
    });
  };
  R.improve = function (s, sl, sf, P, ctx) {
    const d = sl.sec.data, hasImg = d.before || d.after;
    head(s, sl, P, ctx, d.von ? 'Idee von ' + d.von : '');
    const cw = (1700 - 190) / 2, ch = hasImg ? 280 : 480, fs = hasImg ? 32 : 40;
    [[110, P.warn, 'alert', 'PROBLEM', d.problem], [110 + cw + 190, P.ok, 'check', 'LÖSUNG', d.loesung]].forEach(function (c) {
      box(s, P, { x: c[0], y: 220, w: cw, h: ch, round: true });
      s.addShape('rect', { x: X(c[0]), y: X(220), w: X(cw), h: X(5), fill: { color: c[1] }, line: { type: 'none' } });
      s.addImage({ data: ctx.iconsC[c[2] + c[1]], x: X(c[0] + 34), y: X(254), w: X(60), h: X(60) });
      T(s, c[3], 22, { x: c[0] + 120, y: 254, w: 400, h: 30, color: P.muted, font: MONO, extra: { charSpacing: 4 } });
      T(s, c[4] || '', fs, { x: c[0] + 120, y: 294, w: cw - 160, h: ch - 100, color: P.fg });
    });
    lineSh(s, 110 + cw + 25, 220 + ch / 2, 110 + cw + 165, 220 + ch / 2, P.acc, 2.5, { endArrowType: 'triangle' });
    if (hasImg) {
      [[d.before, 'VORHER', P.warn, 110], [d.after, 'NACHHER', P.ok, 110 + 850 + 0]].forEach(function (c) {
        if (!c[0]) return;
        image(s, P, c[0], c[3] + (c[3] > 110 ? 0 : 0), 540, 820, 380, true);
        box(s, P, { x: c[3], y: 536, w: 150, h: 40, fill: c[2], noline: true });
        T(s, c[1], 20, { x: c[3], y: 536, w: 150, h: 40, color: '111111', font: MONO, align: 'center', valign: 'middle' });
      });
    }
  };
  R.page = function (s, sl, sf, P, ctx) {
    const p = sl.page, L = SF.pageLayout(p), hasCall = SF.plain(p.callout).trim();
    const top = 200, H = hasCall ? 600 : 740;
    head(s, sl, P, ctx, p.heading);
    if (L.kind === 'text') {
      if (L.pts.length > 6) { const half = Math.ceil(L.pts.length / 2); pointsBlock(s, P, ctx, L.pts.slice(0, half), 110, top, 830, H); pointsBlock(s, P, ctx, L.pts.slice(half), 980, top, 830, H); }
      else pointsBlock(s, P, ctx, L.pts, 110, top, 1500, H);
    } else if (L.kind === 'split') {
      pointsBlock(s, P, ctx, L.pts, 110, top, 1700 - 900 - 60, H);
      image(s, P, p.images[0], 1810 - 900, top, 900, H, true);
    } else if (L.kind === 'image') {
      image(s, P, p.images[0], 120, top, 1680, H, true);
    } else if (L.kind === 'images') {
      const n = p.images.length, cols = n <= 3 ? n : Math.ceil(n / 2), rows = n <= 3 ? 1 : 2;
      const bw = (1680 - (cols - 1) * 36) / cols, bh = (H - (rows - 1) * 36) / rows;
      p.images.forEach(function (im, j) { image(s, P, im, 120 + (j % cols) * (bw + 36), top + Math.floor(j / cols) * (bh + 36), bw, bh, true); });
    } else {
      pointsBlock(s, P, ctx, L.pts, 110, top, 1700 - 900 - 60, H);
      const n = p.images.length, bh = (H - (n - 1) * 24) / n;
      p.images.forEach(function (im, j) { image(s, P, im, 1810 - 900, top + j * (bh + 24), 900, bh, true); });
    }
    callout(s, P, ctx, p.callout, true);
  };
  R.end = function (s, sl, sf, P, ctx) {
    const st = ctx.st, xm = sf.xmas;
    s.addImage({ data: ctx.icons[xm ? 'tree' : 'chat'], x: X(880), y: X(250), w: X(160), h: X(160), objectName: '!!hico' });
    T(s, upper(P, xm ? 'Frohe Weihnachten & danke für ' + sf.date.slice(0, 4) + '!' : (st.endTitle || 'Danke für eure Aufmerksamkeit')), 100, { x: 160, y: 440, w: 1600, h: 260, color: P.fg, bold: true, align: 'center', valign: 'middle', extra: { objectName: '!!htitle' } });
    T(s, xm ? 'Erholsame Feiertage und einen guten Rutsch.' : (st.endSub || ''), 40, { x: 160, y: 730, w: 1600, h: 60, color: P.muted, align: 'center' });
  };

  /* ---------- Morph-Übergänge in die Datei schreiben ---------- */
  const MORPH = '<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"><mc:Choice xmlns:p159="http://schemas.microsoft.com/office/powerpoint/2015/09/main" Requires="p159"><p:transition xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" spd="slow" p14:dur="1000"><p159:morph option="byObject"/></p:transition></mc:Choice><mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>';
  function addTransitions(buf, adv) {
    adv = adv || {};
    return JSZip.loadAsync(buf).then(function (z) {
      const files = Object.keys(z.files).filter(function (f) { return /^ppt\/slides\/slide\d+\.xml$/.test(f); });
      return Promise.all(files.map(function (f) {
        return z.file(f).async('string').then(function (xml) {
          if (xml.indexOf('<p:transition') >= 0) return;
          let out, tr = MORPH;
          const n = +f.match(/slide(\d+)\.xml/)[1];
          if (adv[n]) tr = tr.split('<p:transition ').join('<p:transition advTm="' + adv[n] + '" ');
          if (xml.indexOf('</p:clrMapOvr>') >= 0) out = xml.replace('</p:clrMapOvr>', '</p:clrMapOvr>' + tr);
          else out = xml.replace('</p:cSld>', '</p:cSld>' + tr);
          z.file(f, out);
        });
      })).then(function () { return z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', compression: 'DEFLATE' }); });
    });
  }

  SF.exportPptx = function (sf, st) {
    const P = palette(sf);
    const slides = SF.buildSlides(sf, st);
    const iconNames = Object.keys(SF.ICONS);
    const ctx = { sf: sf, st: st, icons: {}, iconsC: {}, bg: background(sf, P) };
    const jobs = iconNames.map(function (n) { return SF.iconPng(n, hex(P.acc), 256).then(function (d) { ctx.icons[n] = d; }); });
    jobs.push(SF.iconPng('alert', hex(P.warn), 128).then(function (d) { ctx.iconsC['alert' + P.warn] = d; }));
    jobs.push(SF.iconPng('check', hex(P.ok), 128).then(function (d) { ctx.iconsC['check' + P.ok] = d; }));
    ctx.logo = SF.LOGO;
    return Promise.all(jobs).then(function () {
      const pptx = new PptxGenJS();
      pptx.layout = 'LAYOUT_WIDE';
      pptx.title = 'Shopfloor ' + SF.fmtDate(sf.date);
      pptx.author = st.presenter || '';
      pptx.defineSlideMaster({ title: 'SHOPFLOOR', background: { data: ctx.bg } });
      slides.forEach(function (sl) {
        const s = pptx.addSlide({ masterName: 'SHOPFLOOR' });
        frame(s, sl, sf, P, ctx);
        R[sl.type](s, sl, sf, P, ctx);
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
