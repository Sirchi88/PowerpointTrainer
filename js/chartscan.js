/* Halbautomatische Balken-Erkennung für hochgeladene Diagramm-Screenshots.
   Läuft komplett im Browser: findet die Säulen über Farbe, misst ihre Höhe
   und rechnet mit einem bekannten Wert (z. B. höchster Balken = 31) die Zahlen aus. */
(function () {
  function hsv(r, g, b) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    return { s: mx ? (mx - mn) / mx : 0, v: mx / 255, d: mx - mn };
  }

  /* Bild (dataURL/src) → Pixel-Daten in begrenzter Größe */
  function pixels(src) {
    return SF.loadImage(src).then(function (img) {
      const k = Math.min(1, 1400 / img.width, 1000 / img.height);
      const w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h);
      return { w: w, h: h, data: x.getImageData(0, 0, w, h).data, img: img, k: k };
    });
  }

  /* Hintergrundfarbe = häufigste (grob quantisierte) Farbe */
  function background(px) {
    const cnt = {}; let best = null, bn = 0;
    for (let i = 0; i < px.data.length; i += 4 * 7) {
      const key = (px.data[i] >> 4) + ',' + (px.data[i + 1] >> 4) + ',' + (px.data[i + 2] >> 4);
      cnt[key] = (cnt[key] || 0) + 1;
      if (cnt[key] > bn) { bn = cnt[key]; best = key; }
    }
    return best.split(',').map(function (v) { return v * 16 + 8; });
  }

  /* Maske der "Balkenpixel": farbig (gesättigt) und deutlich anders als der Hintergrund */
  function mask(px, bg, mode) {
    const m = new Uint8Array(px.w * px.h);
    let n = 0;
    for (let p = 0, i = 0; p < m.length; p++, i += 4) {
      const r = px.data[i], g = px.data[i + 1], b = px.data[i + 2];
      const dist = Math.abs(r - bg[0]) + Math.abs(g - bg[1]) + Math.abs(b - bg[2]);
      const c = hsv(r, g, b);
      const on = mode === 'color' ? (c.s > 0.28 && c.d > 40 && dist > 70) : dist > 110;
      if (on) { m[p] = 1; n++; }
    }
    return { m: m, n: n };
  }

  /* Säulen finden: zusammenhängende Spalten mit langen senkrechten Läufen; Farbwechsel trennt Balken */
  function columns(px, m, minH) {
    const W = px.w, H = px.h, col = new Array(W), D = px.data;
    for (let x = 0; x < W; x++) {
      let best = 0, bTop = 0, bBot = 0, run = 0, start = 0;
      for (let y = 0; y < H; y++) {
        if (m[y * W + x]) { if (!run) start = y; run++; if (run > best) { best = run; bTop = start; bBot = y; } }
        else if (run) {
          let gap = 0; while (gap < 3 && y + gap < H && !m[(y + gap) * W + x]) gap++;
          if (gap < 3 && y + gap < H) { run += gap; y += gap - 1; continue; }
          run = 0;
        }
      }
      if (best >= minH) {
        const i = (Math.round((bTop + bBot) / 2) * W + x) * 4;
        col[x] = { top: bTop, bot: bBot, c: [D[i], D[i + 1], D[i + 2]] };
      } else col[x] = null;
    }
    const runs = []; let cur = null;
    function cdist(a, b) { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]); }
    for (let x = 0; x < W; x++) {
      const c = col[x];
      const fits = c && cur && Math.abs(c.bot - cur.bots[cur.bots.length - 1]) <= 4 && cdist(c.c, cur.c) < 90;
      if (fits) { cur.x1 = x; cur.tops.push(c.top); cur.bots.push(c.bot); }
      else {
        if (cur) runs.push(cur);
        cur = c ? { x0: x, x1: x, tops: [c.top], bots: [c.bot], c: c.c } : null;
      }
    }
    if (cur) runs.push(cur);
    return runs.map(function (r) {
      const n = r.tops.length, a = Math.floor(n * 0.2), b = Math.max(a + 1, Math.ceil(n * 0.8));
      const tops = r.tops.slice(a, b).sort(function (p, q) { return p - q; }), bots = r.bots.slice(a, b).sort(function (p, q) { return p - q; });
      return { x0: r.x0, x1: r.x1, w: r.x1 - r.x0 + 1, top: tops[Math.floor(tops.length / 2)], bot: bots[Math.floor(bots.length / 2)], c: r.c };
    });
  }

  function median(a) { const s = a.slice().sort(function (p, q) { return p - q; }); return s.length ? s[Math.floor(s.length / 2)] : 0; }

  function detect(px, mode) {
    const bg = background(px), mk = mask(px, bg, mode);
    let runs = columns(px, mk.m, Math.max(4, Math.round(px.h * 0.015)));
    runs = runs.filter(function (r) { return r.w >= 3; });
    if (!runs.length) return null;
    // gemeinsame Grundlinie: Unterkante, die die meisten Balken teilen
    const cnt = {}; runs.forEach(function (r) { const k = Math.round(r.bot / 4); cnt[k] = (cnt[k] || 0) + r.w; });
    const bk = Object.keys(cnt).sort(function (p, q) { return cnt[q] - cnt[p]; })[0] * 4;
    runs = runs.filter(function (r) { return Math.abs(r.bot - bk) <= Math.max(6, px.h * 0.02); });
    const base = median(runs.map(function (r) { return r.bot; }));
    const mw = median(runs.map(function (r) { return r.w; }));
    runs = runs.filter(function (r) { return r.w >= mw * 0.4 && r.w <= mw * 2.6; });
    // Legenden-Kästchen: so hoch wie breit und weit weg von den anderen -> raus
    const bars = runs.map(function (r) { return { x0: r.x0, x1: r.x1, top: r.top, bot: base, h: Math.max(0, base - r.top + 1), c: r.c }; });
    return { bars: bars, base: base, bg: bg };
  }

  // Bild um 90° drehen: liegende Balken werden zu stehenden (links -> unten)
  function rotate(px) {
    const W = px.w, H = px.h, d = new Uint8ClampedArray(px.data.length);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const s = (y * W + x) * 4, X2 = y, Y2 = W - 1 - x, t = (Y2 * H + X2) * 4;
      d[t] = px.data[s]; d[t + 1] = px.data[s + 1]; d[t + 2] = px.data[s + 2]; d[t + 3] = 255;
    }
    return { w: H, h: W, data: d };
  }
  function best(px) {
    let res = detect(px, 'color');
    if (!res || res.bars.length < 2) { const r2 = detect(px, 'dark'); if (r2 && (!res || r2.bars.length > res.bars.length)) res = r2; }
    return res;
  }
  function score(res) { return res ? res.bars.length * (1 + res.bars.reduce(function (a, b) { return a + b.h; }, 0) / 1e4) : 0; }

  /* Öffentliche Funktion: liefert erkannte Balken in Bildkoordinaten (0..1). horiz = liegende Balken */
  SF.scanChart = function (src) {
    return pixels(src).then(function (px) {
      let res = best(px), horiz = false;
      const rp = rotate(px), rr = best(rp);
      if (rr && rr.bars.length >= 3 && score(rr) > score(res) * 1.3) {
        horiz = true;
        // zurückrechnen: X2 = y, Y2 = W-1-x  ->  y = X2, x = W-1-Y2
        res = { bars: rr.bars.map(function (b) { return { y0: b.x0, y1: b.x1, x1: px.w - 1 - b.top, x0: px.w - 1 - b.bot, h: b.h, c: b.c }; }) };
        return { w: px.w, h: px.h, horiz: true, bars: res.bars.map(function (b) { return { x0: b.x0 / px.w, x1: (b.x1 + 1) / px.w, top: b.y0 / px.h, bot: (b.y1 + 1) / px.h, h: b.h, c: b.c }; }) };
      }
      if (!res) return { bars: [], w: px.w, h: px.h };
      return {
        w: px.w, h: px.h, horiz: horiz,
        bars: res.bars.map(function (b) { return { x0: b.x0 / px.w, x1: (b.x1 + 1) / px.w, top: b.top / px.h, bot: (b.bot + 1) / px.h, h: b.h, c: b.c }; })
      };
    });
  };

  /* Werte aus Pixelhöhen: ein bekannter Balken (Index ref) hat den Wert refVal */
  SF.scanValues = function (bars, ref, refVal, decimals) {
    const rb = bars[ref]; if (!rb || !rb.h || !(refVal > 0)) return bars.map(function () { return ''; });
    const f = Math.pow(10, decimals || 0);
    return bars.map(function (b) { return Math.round(b.h / rb.h * refVal * f) / f; });
  };

  /* Bild im "Dashboard-Look": Helligkeit umkehren, Farbton behalten, auf Navy-Hintergrund */
  SF.dashboardLook = function (src) {
    return SF.loadImage(src).then(function (img) {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
      const bgR = 10, bgG = 30, bgB = 64;
      for (let i = 0; i < a.length; i += 4) {
        const r = a[i] / 255, g = a[i + 1] / 255, b = a[i + 2] / 255;
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, sat = mx - mn;
        if (sat < 0.12) {
          // grau/weiß/schwarz → Helligkeit umkehren, auf Navy abbilden
          const t = 1 - l;
          a[i] = Math.round(bgR + (232 - bgR) * t); a[i + 1] = Math.round(bgG + (240 - bgG) * t); a[i + 2] = Math.round(bgB + (250 - bgB) * t);
        } else {
          // farbig → Farbton behalten, leicht aufhellen, damit es auf dunkel leuchtet
          const boost = l < 0.5 ? 0.18 : 0;
          a[i] = Math.min(255, Math.round((r + boost) * 255)); a[i + 1] = Math.min(255, Math.round((g + boost) * 255)); a[i + 2] = Math.min(255, Math.round((b + boost) * 255));
        }
      }
      x.putImageData(d, 0, 0);
      return c.toDataURL('image/png');
    });
  };

  /* ---------- Texterkennung (Tesseract, lokal im Browser, wird erst bei Bedarf geladen) ---------- */
  const TDIR = 'vendor/tesseract/';
  let tessP = null, workerP = null;
  function loadTess() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (!tessP) tessP = new Promise(function (res, rej) {
      const sc = document.createElement('script'); sc.src = TDIR + 'tesseract.min.js';
      sc.onload = function () { res(window.Tesseract); }; sc.onerror = function () { tessP = null; rej(new Error('Texterkennung nicht ladbar')); };
      document.head.appendChild(sc);
    });
    return tessP;
  }
  function simdOk() {
    try { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch (e) { return false; }
  }
  function worker() {
    if (!workerP) workerP = loadTess().then(function (T) {
      const base = new URL(TDIR, location.href).href;
      return T.createWorker('eng', 1, {
        workerPath: base + 'worker.min.js', langPath: base + 'lang', gzip: true, workerBlobURL: false,
        corePath: base + (simdOk() ? 'tesseract-core-simd-lstm.wasm.js' : 'tesseract-core-lstm.wasm.js'),
        cacheMethod: 'none'
      });
    }).catch(function (e) { workerP = null; throw e; });
    return workerP;
  }
  /* Wörter mit Position (Pixel im Originalbild). Bild wird für bessere Erkennung vergrößert. */
  function ocrPass(img, clean) {
    {
      const k = Math.max(1, Math.min(3, 1800 / img.width)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      // Farbflächen (Balken) weiß machen, dunkle Dashboards umkehren -> Text steht frei
      if (clean) {
      const id = x.getImageData(0, 0, c.width, c.height), a = id.data;
      let lum = 0; for (let i = 0; i < a.length; i += 4 * 53) lum += a[i] + a[i + 1] + a[i + 2];
      const dark = lum / (a.length / (4 * 53)) / 3 < 110;
      for (let i = 0; i < a.length; i += 4) {
        let r = a[i], g = a[i + 1], b = a[i + 2];
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        if (dark) { r = 255 - r; g = 255 - g; b = 255 - b; }
        let v = (r * 0.3 + g * 0.59 + b * 0.11);
        if (mx - mn > 70 && !(dark && mx > 200)) v = 255;
        v = v < 150 ? Math.max(0, v - 60) : 255;
        a[i] = a[i + 1] = a[i + 2] = v;
      }
      x.putImageData(id, 0, 0);
      }
      return worker().then(function (w) {
        return w.setParameters({ tessedit_pageseg_mode: '11' }).then(function () { return w.recognize(c, {}, { blocks: true }); });
      }).then(function (r) {
        const out = [];
        (r.data.blocks || []).forEach(function (b) { (b.paragraphs || []).forEach(function (p) { (p.lines || []).forEach(function (l) { (l.words || []).forEach(function (wd) {
          const t = String(wd.text || '').trim(); if (!t) return;
          out.push({ t: t, conf: wd.confidence, x0: wd.bbox.x0 / k, y0: wd.bbox.y0 / k, x1: wd.bbox.x1 / k, y1: wd.bbox.y1 / k });
        }); }); }); });
        return out;
      });
    }
  }
  function iou(a, b) {
    const ix = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)), iy = Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
    const i = ix * iy, u = (a.x1 - a.x0) * (a.y1 - a.y0) + (b.x1 - b.x0) * (b.y1 - b.y0) - i;
    return u > 0 ? i / u : 0;
  }
  /* zwei Durchgänge (Original + Balken ausgeblendet), Treffer zusammenführen */
  SF.ocrWords = function (src) {
    return SF.loadImage(src).then(function (img) {
      return ocrPass(img, true).then(function (a) {
        return ocrPass(img, false).then(function (b) {
          const all = a.concat(b).filter(function (w) { return w.conf >= 30; }).sort(function (p, q) { return q.conf - p.conf; }), out = [];
          all.forEach(function (w) { if (!out.some(function (o) { return iou(o, w) > 0.3; })) out.push(w); });
          return { words: out, w: img.width, h: img.height };
        });
      });
    });
  };

  /* ---------- Diagramm lesen: Balken + Texterkennung zusammenführen ---------- */
  function parseNum(t) {
    let x = String(t).replace(/[€$%‰]|[a-zA-Z]+$/g, '').replace(/\s/g, '');
    if (!/^-?\d{1,3}([.,']\d{3})*([.,]\d+)?$|^-?\d+([.,]\d+)?$/.test(x)) return null;
    if (/^-?\d{1,3}([.,']\d{3})+$/.test(x) && !/^-?\d+[.,]\d{1,2}$/.test(x)) x = x.replace(/[.,']/g, '');
    else x = x.replace(/'/g, '').replace(/\.(?=\d{3}[,])/g, '').replace(',', '.');
    const v = parseFloat(x); return isFinite(v) ? v : null;
  }
  SF.parseNum = parseNum;
  function linfit(pts) {
    const n = pts.length; if (n < 2) return null;
    let sx = 0, sy = 0, sxx = 0, sxy = 0; pts.forEach(function (p) { sx += p[0]; sy += p[1]; sxx += p[0] * p[0]; sxy += p[0] * p[1]; });
    const d = n * sxx - sx * sx; if (!d) return null;
    const a = (n * sxy - sx * sy) / d, b = (sy - a * sx) / n;
    const err = pts.reduce(function (m, p) { return Math.max(m, Math.abs(a * p[0] + b - p[1])); }, 0);
    return { a: a, b: b, err: err };
  }
  function cx(w) { return (w.x0 + w.x1) / 2; }
  function cy(w) { return (w.y0 + w.y1) / 2; }
  function round(v) { const a = Math.abs(v); return a >= 100 ? Math.round(v) : a >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100; }
  // OCR-Verwechsler in KW-Zahlen ausgleichen ("Kws0" -> 50, "wal" -> 41)
  const DIG = { o: 0, O: 0, D: 0, Q: 0, l: 1, I: 1, i: 1, '|': 1, '!': 1, z: 2, Z: 2, a: 4, A: 4, s: 5, S: 5, e: 6, b: 6, G: 6, T: 7, B: 8, g: 9, q: 9 };
  function kwDigits(t) {
    const r = String(t || '').replace(/\s+/g, '').replace(/^[kc]?w[^a-z0-9]?/i, '');
    if (!r || r.length > 4) return null;
    let d = '';
    for (const ch of r) { if (/\d/.test(ch)) d += ch; else if (DIG[ch] != null) d += DIG[ch]; }
    if (!d) return null;
    const n = +d.slice(-2);
    return n >= 1 && n <= 53 ? n : null;
  }
  function normLabel(t) {
    const m = /^(kw|cw|wk|w)\s*0*(\d{1,2})$/i.exec(t.replace(/\s+/g, ' ').trim());
    return m ? 'KW' + String(+m[2]).padStart(2, '0') : t.trim();
  }

  /* Ergebnis: { horiz, bars:[{x0,x1,top,bot (0..1), value, vsrc:'gelesen'|'berechnet'|'', label, color}], title, unit } */
  SF.readChart = function (src, opts) {
    opts = opts || {};
    return SF.scanChart(src).then(function (sc) {
      return (opts.ocr === false ? Promise.resolve(null) : SF.ocrWords(src).catch(function () { return null; })).then(function (o) {
        const W = o ? o.w : sc.w, Hh = o ? o.h : sc.h;
        const words = o ? o.words : [];
        const used = new Set();
        const bars = sc.bars.map(function (b) { return { x0: b.x0 * W, x1: b.x1 * W, top: b.top * Hh, bot: b.bot * Hh, hpx: sc.horiz ? (b.x1 - b.x0) * W : (b.bot - b.top) * Hh, c: b.c }; });
        const nums = words.map(function (w) { return { w: w, v: parseNum(w.t) }; }).filter(function (x) { return x.v != null; });
        const slot = bars.length > 1 ? (sc.horiz ? (bars[bars.length - 1].top - bars[0].top) : (bars[bars.length - 1].x0 - bars[0].x0)) / (bars.length - 1) : (sc.horiz ? Hh : W) / 4;
        bars.forEach(function (b, i) {
          let bestW = null, bd = 1e9;
          nums.forEach(function (n) {
            if (used.has(n.w)) return;
            const w = n.w;
            if (!sc.horiz) {
              const okx = cx(w) >= b.x0 - slot * 0.3 && cx(w) <= b.x1 + slot * 0.3;
              const oky = w.y1 <= b.top + (b.bot - b.top) * 0.6 && w.y1 >= b.top - Hh * 0.12;
              if (okx && oky) { const dd = Math.abs(w.y1 - b.top) + Math.abs(cx(w) - (b.x0 + b.x1) / 2); if (dd < bd) { bd = dd; bestW = n; } }
            } else {
              const oky = cy(w) >= b.top - slot * 0.3 && cy(w) <= b.bot + slot * 0.3;
              const okx = w.x0 >= b.x0 + (b.x1 - b.x0) * 0.4 && w.x0 <= b.x1 + W * 0.12;
              if (okx && oky) { const dd = Math.abs(w.x0 - b.x1) + Math.abs(cy(w) - (b.top + b.bot) / 2); if (dd < bd) { bd = dd; bestW = n; } }
            }
          });
          if (bestW) { b.value = bestW.v; b.vsrc = 'gelesen'; used.add(bestW.w); }
        });
        // Beschriftung: jedes Wort unter (bzw. links von) den Balken geht an den nächsten Balken
        const lw = {};
        const base = sc.horiz ? Math.min.apply(null, bars.map(function (b) { return b.x0; })) : Math.max.apply(null, bars.map(function (b) { return b.bot; }));
        words.forEach(function (w) {
          if (used.has(w) || !bars.length) return;
          const inBand = sc.horiz ? (w.x1 <= base + 6 && w.x1 >= base - W * 0.35) : (w.y0 >= base - 4 && w.y0 <= base + Hh * 0.12);
          if (!inBand) return;
          let bi = -1, bd = 1e9;
          bars.forEach(function (b, i) { const dd = sc.horiz ? Math.abs(cy(w) - (b.top + b.bot) / 2) : Math.abs(cx(w) - (b.x0 + b.x1) / 2); if (dd < bd) { bd = dd; bi = i; } });
          if (bi >= 0 && bd <= Math.max(slot * 0.6, 10)) { (lw[bi] = lw[bi] || []).push(w); used.add(w); }
        });
        bars.forEach(function (b, i) {
          const lab = (lw[i] || []).sort(function (p, q) { return Math.abs(p.y0 - q.y0) < 8 ? p.x0 - q.x0 : p.y0 - q.y0; });
          if (lab.length) b.label = normLabel(lab.map(function (w) { return w.t; }).join(' '));
        });
        // KW-Folge reparieren: aus den sauber gelesenen KWs den Start bestimmen
        const votes = {}; let kwish = 0, has53 = false;
        bars.forEach(function (b, i) {
          const t = b.label || '';
          if (/k|w/i.test(t)) kwish++;
          const m = kwDigits(t);
          if (m != null) { const k0 = m - i; votes[k0] = (votes[k0] || 0) + 1; }
          if (/^KW53$/.test(t)) has53 = true;
        });
        const vk = Object.keys(votes).sort(function (p, q) { return votes[q] - votes[p]; })[0];
        if (vk != null && votes[vk] >= Math.max(2, bars.length * 0.25) && kwish >= bars.length * 0.4) {
          bars.forEach(function (b, i) { const n = +vk + i; const top = has53 ? 53 : 52; b.label = 'KW' + String(n > top ? n - top : n < 1 ? n + top : n).padStart(2, '0'); });
        }
        // Maßstab: aus gelesenen Werten (Wert / Höhe) oder aus der Achsenbeschriftung
        const ks = bars.filter(function (b) { return b.vsrc && b.hpx > 3 && b.value > 0; }).map(function (b) { return b.value / b.hpx; });
        let k = ks.length >= 2 ? median(ks) : null, axis = null;
        if (!k) {
          const first = bars[0];
          const ax = first ? nums.filter(function (n) { return !used.has(n.w) && (sc.horiz ? n.w.y0 >= first.bot - 4 : n.w.x1 <= first.x0 + 4); }) : [];
          axis = linfit(ax.map(function (n) { return [sc.horiz ? cx(n.w) : cy(n.w), n.v]; }));
          if (axis && ax.length >= 2 && Math.abs(axis.a) > 0) {
            const span = Math.max.apply(null, ax.map(function (n) { return n.v; })) - Math.min.apply(null, ax.map(function (n) { return n.v; }));
            if (axis.err < span * 0.08 + 1e-9) k = Math.abs(axis.a); else axis = null;
          } else axis = null;
        }
        bars.forEach(function (b) {
          const calc = k ? round(b.hpx * k) : null;
          if (b.vsrc && calc != null && b.value > 0 && Math.abs(calc - b.value) / Math.max(b.value, calc) > 0.3) { b.check = true; b.read = b.value; b.value = calc; b.vsrc = 'berechnet'; }
          if (!b.vsrc && calc != null) { b.value = calc; b.vsrc = 'berechnet'; }
        });
        // Titel: oberste große Zeile ohne Zahlen
        let title = '';
        const top = words.filter(function (w) { return w.y0 < Hh * 0.14 && parseNum(w.t) == null; }).sort(function (p, q) { return p.x0 - q.x0; });
        if (top.length) { const y = Math.min.apply(null, top.map(function (w) { return w.y0; })); title = top.filter(function (w) { return Math.abs(w.y0 - y) < 14; }).map(function (w) { return w.t; }).join(' '); }
        const unit = words.some(function (w) { return /%$/.test(w.t); }) ? '%' : '';
        return {
          horiz: !!sc.horiz, ocr: !!o, scale: !!k, title: title, unit: unit,
          bars: bars.map(function (b) { return { x0: b.x0 / W, x1: b.x1 / W, top: b.top / Hh, bot: b.bot / Hh, h: b.hpx, value: b.value == null ? '' : b.value, vsrc: b.vsrc || '', label: b.label || '', check: !!b.check, color: b.c ? '#' + b.c.map(function (v) { return v.toString(16).padStart(2, '0'); }).join('') : '' }; })
        };
      });
    });
  };
})();
