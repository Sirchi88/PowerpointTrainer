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

  /* Säulen finden: zusammenhängende Spalten mit langen senkrechten Läufen */
  function columns(px, m, minH) {
    const W = px.w, H = px.h, col = new Array(W);
    for (let x = 0; x < W; x++) {
      // längster senkrechter Lauf in dieser Spalte
      let best = 0, bTop = 0, bBot = 0, run = 0, start = 0;
      for (let y = 0; y < H; y++) {
        if (m[y * W + x]) { if (!run) start = y; run++; if (run > best) { best = run; bTop = start; bBot = y; } }
        else if (run) {
          // kleine Lücken (Gitterlinien, Kanten) überbrücken
          let gap = 0; while (gap < 3 && y + gap < H && !m[(y + gap) * W + x]) gap++;
          if (gap < 3 && y + gap < H) { run += gap; y += gap - 1; continue; }
          run = 0;
        }
      }
      col[x] = best >= minH ? { top: bTop, bot: bBot, len: best } : null;
    }
    const runs = []; let cur = null;
    for (let x = 0; x < W; x++) {
      const c = col[x];
      const fits = c && cur && Math.abs(c.bot - cur.bots[cur.bots.length - 1]) <= 4;
      if (fits) { cur.x1 = x; cur.tops.push(c.top); cur.bots.push(c.bot); }
      else {
        if (cur) runs.push(cur);
        cur = c ? { x0: x, x1: x, tops: [c.top], bots: [c.bot] } : null;
      }
    }
    if (cur) runs.push(cur);
    return runs.map(function (r) {
      const n = r.tops.length, a = Math.floor(n * 0.2), b = Math.max(a + 1, Math.ceil(n * 0.8));
      const tops = r.tops.slice(a, b).sort(function (p, q) { return p - q; }), bots = r.bots.slice(a, b).sort(function (p, q) { return p - q; });
      return { x0: r.x0, x1: r.x1, w: r.x1 - r.x0 + 1, top: tops[Math.floor(tops.length / 2)], bot: bots[Math.floor(bots.length / 2)] };
    });
  }

  function median(a) { const s = a.slice().sort(function (p, q) { return p - q; }); return s.length ? s[Math.floor(s.length / 2)] : 0; }

  function detect(px, mode) {
    const bg = background(px), mk = mask(px, bg, mode);
    let runs = columns(px, mk.m, Math.max(4, Math.round(px.h * 0.015)));
    runs = runs.filter(function (r) { return r.w >= 4; });
    if (!runs.length) return null;
    // gemeinsame Grundlinie: häufigste Unterkante
    const base = median(runs.map(function (r) { return r.bot; }));
    runs = runs.filter(function (r) { return Math.abs(r.bot - base) <= Math.max(6, px.h * 0.02); });
    const mw = median(runs.map(function (r) { return r.w; }));
    runs = runs.filter(function (r) { return r.w >= mw * 0.45 && r.w <= mw * 2.4; });
    // Legende/Kästchen ausschließen: Balken müssen höher als ganz flach sein oder breit wie die anderen
    const bars = runs.map(function (r) { return { x0: r.x0, x1: r.x1, top: r.top, bot: base, h: Math.max(0, base - r.top + 1) }; });
    return { bars: bars, base: base, bg: bg };
  }

  /* Öffentliche Funktion: liefert erkannte Balken in Bildkoordinaten (0..1) */
  SF.scanChart = function (src) {
    return pixels(src).then(function (px) {
      let res = detect(px, 'color');
      if (!res || res.bars.length < 2) { const r2 = detect(px, 'dark'); if (r2 && (!res || r2.bars.length > res.bars.length)) res = r2; }
      if (!res) return { bars: [], w: px.w, h: px.h };
      return {
        w: px.w, h: px.h,
        bars: res.bars.map(function (b) { return { x0: b.x0 / px.w, x1: (b.x1 + 1) / px.w, top: b.top / px.h, bot: (b.bot + 1) / px.h, h: b.h }; })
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
})();
