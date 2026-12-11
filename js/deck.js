/* Präsentations-Engine: rendert Folien aus dem Datenmodell und steuert Übergänge. */
window.SF = window.SF || {};

SF.COLORS = { red: '#ff4f5e', yellow: '#ffc94a', green: '#3fd68b', blue: '#5cc8ff', white: '#ffffff' };
SF.THEMES = { blueprint: 'Blueprint', tiefblau: 'Tiefblau' };

(function () {
  const E = SF.esc;

  function r(i, cls) { return ' class="r ' + (cls || '') + '" style="--i:' + i + '"'; }

  /* ---------- Screenshot mit Markierungen ---------- */
  function fitBox(w, h, maxW, maxH) { const k = Math.min(maxW / w, maxH / h); return { w: Math.round(w * k), h: Math.round(h * k) }; }

  SF.shapesSvg = function (shapes, W, H, baseDelay) {
    let out = '', k = 0;
    const sw = Math.max(4, Math.round(Math.min(W, H) / 110));
    (shapes || []).forEach(function (s) {
      const c = SF.COLORS[s.color] || SF.COLORS.red, del = 'style="--d:' + (baseDelay + k * 0.35).toFixed(2) + 's"';
      k++;
      if (s.t === 'rect') out += '<rect class="an" ' + del + ' pathLength="1" x="' + s.x * W + '" y="' + s.y * H + '" width="' + s.w * W + '" height="' + s.h * H + '" rx="' + sw * 1.5 + '" stroke="' + c + '" stroke-width="' + sw + '"/>';
      else if (s.t === 'ellipse') out += '<ellipse class="an" ' + del + ' pathLength="1" cx="' + (s.x + s.w / 2) * W + '" cy="' + (s.y + s.h / 2) * H + '" rx="' + Math.abs(s.w * W / 2) + '" ry="' + Math.abs(s.h * H / 2) + '" stroke="' + c + '" stroke-width="' + sw + '"/>';
      else if (s.t === 'highlight') out += '<rect class="an-hl" ' + del + ' x="' + s.x * W + '" y="' + s.y * H + '" width="' + s.w * W + '" height="' + s.h * H + '" fill="' + c + '"/>';
      else if (s.t === 'arrow') {
        const x1 = s.x1 * W, y1 = s.y1 * H, x2 = s.x2 * W, y2 = s.y2 * H, a = Math.atan2(y2 - y1, x2 - x1), L = sw * 4.5;
        const hx1 = x2 - L * Math.cos(a - 0.45), hy1 = y2 - L * Math.sin(a - 0.45), hx2 = x2 - L * Math.cos(a + 0.45), hy2 = y2 - L * Math.sin(a + 0.45);
        out += '<g class="an-arrow" style="--d:' + (baseDelay + (k - 1) * 0.35).toFixed(2) + 's;--dx:' + (-(x2 - x1) * 0.25).toFixed(0) + 'px;--dy:' + (-(y2 - y1) * 0.25).toFixed(0) + 'px">' +
          '<path class="an" pathLength="1" d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + '" stroke="' + c + '" stroke-width="' + sw + '"/>' +
          '<path d="M' + hx1 + ' ' + hy1 + 'L' + x2 + ' ' + y2 + 'L' + hx2 + ' ' + hy2 + '" stroke="' + c + '" stroke-width="' + sw + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>';
      }
      else if (s.t === 'text') {
        const fs = Math.max(16, Math.round(H / 26));
        out += '<g class="an-text" ' + del + '><foreignObject x="' + s.x * W + '" y="' + (s.y * H - fs * 0.9) + '" width="' + (W - s.x * W) + '" height="' + fs * 2.2 + '"><div xmlns="http://www.w3.org/1999/xhtml" class="an-label" style="background:' + c + ';font-size:' + fs + 'px;color:' + (s.color === 'yellow' || s.color === 'white' ? '#111' : '#fff') + '">' + E(s.text) + '</div></foreignObject></g>';
      }
    });
    return out;
  };

  SF.shotHTML = function (img, maxW, maxH, i, baseDelay) {
    const b = fitBox(img.w, img.h, maxW, maxH);
    return '<figure class="r shot" style="--i:' + i + ';width:' + b.w + 'px;height:' + b.h + 'px">' +
      '<img src="' + img.src + '" alt="">' +
      '<svg class="anno" viewBox="0 0 ' + b.w + ' ' + b.h + '">' + SF.shapesSvg(img.shapes, b.w, b.h, baseDelay || 1.0) + '</svg>' +
      (img.caption ? '<figcaption>' + E(img.caption) + '</figcaption>' : '') + '</figure>';
  };

  /* ---------- Bausteine ---------- */
  function head(sl, sub) {
    const s = sl.sec;
    return '<div class="head"><span class="hnum">' + String(sl.num).padStart(2, '0') + '</span>' + SF.icon(s.icon, 'hico') +
      '<div class="htxt"><h2>' + E(s.title) + '</h2>' + (sub ? '<div class="hsub">' + E(sub) + '</div>' : '') + '</div></div>';
  }
  function markIcon(m) {
    const n = m === 'warn' ? 'alert' : m === 'ok' ? 'check' : m === 'info' ? 'info' : null;
    if (n) return SF.icon(n, 'pm');
    return '<svg class="ico pm arrow" viewBox="0 0 24 24"><path pathLength="1" d="M4 12h14M13 6l6 6-6 6"/></svg>';
  }
  function pointsHTML(pts, startI, size) {
    return '<ul class="points ' + size + '">' + pts.map(function (p, j) {
      const txt = SF.sanitize(p.text), sub = SF.sanitize(p.sub);
      return '<li' + r(startI + j, 'pt mark-' + p.mark) + '>' + markIcon(p.mark) + '<div>' +
        (p.title && p.title.trim() ? '<div class="pt-h">' + E(p.title) + '</div>' : '') +
        (SF.plain(txt).trim() ? '<div class="pt-t">' + txt + '</div>' : '') +
        (SF.plain(sub).trim() ? '<div class="pt-s">' + sub + '</div>' : '') + '</div></li>';
    }).join('') + '</ul>';
  }
  function sizeClass(pts, avail) {
    const chars = pts.reduce(function (a, p) { return a + SF.plain(p.text).length + SF.plain(p.sub).length * 0.6 + (p.title ? p.title.length + 30 : 0) + 40; }, 0) / (avail || 1);
    return chars > 520 ? 'xs' : chars > 360 ? 'sm' : chars > 220 ? 'md' : 'lg';
  }
  function callout(txt, i) {
    if (!txt || !txt.trim()) return '';
    return '<div' + r(i, 'callout') + '>' + SF.icon('chat', 'cico') + '<div>' + E(txt).replace(/\n/g, '<br>') + '</div></div>';
  }
  function calloutHTML(html, i) {
    const c = SF.sanitize(html);
    if (!SF.plain(c).trim()) return '';
    return '<div' + r(i, 'callout') + '>' + SF.icon('chat', 'cico') + '<div>' + c + '</div></div>';
  }
  function people(n, i) {
    let h = '<div class="people">';
    const m = Math.min(n, 60);
    for (let j = 0; j < m; j++) h += '<i style="--j:' + j + '"></i>';
    return h + (n > 60 ? '<b>+' + (n - 60) + '</b>' : '') + '</div>';
  }

  /* ---------- Folientypen ---------- */
  const R = {};

  R.title = function (sl, st) {
    const sf = sl.sf, kw = SF.isoWeek(sf.date);
    return '<div class="title-wrap">' +
      '<div' + r(0, 'kicker') + '>' + E(st.dept || 'Bereich') + ' · Wochen-Shopfloor</div>' +
      '<h1' + r(1) + '>' + E(sf.title || 'Shopfloor') + '</h1>' +
      '<div class="dimline r" style="--i:2"><i></i><span>KW ' + String(kw).padStart(2, '0') + '</span><i></i></div>' +
      '<div' + r(3, 'tsub') + '>' + E(SF.fmtLong(sf.date)) + '</div>' +
      (sf.xmas ? '<div' + r(4, 'xmas-tag') + '>' + SF.icon('tree', 'xt') + 'Weihnachts-Shopfloor</div>' : '') +
      '</div>' +
      '<div class="title-art">' + (sf.xmas ? SF.icon('star', 'art') : SF.icon('cabinet', 'art')) + SF.icon(sf.xmas ? 'tree' : 'bolt', 'art2') + '</div>' +
      (st.presenter || st.photo ? '<div' + r(5, 'presenter' + (st.photo ? ' with-photo' : '')) + '>' +
        (st.photo ? '<div class="pphoto"><svg class="pring" viewBox="0 0 200 200"><circle pathLength="1" cx="100" cy="100" r="96"/></svg><img src="' + st.photo + '" alt=""></div>' : '') +
        '<div><b>' + E(st.presenter || '') + '</b>' + E([st.role, st.dept].filter(Boolean).join(' · ')) + '</div></div>' : '');
  };

  R.agenda = function (sl) {
    const n = sl.secs.length, cols = n > 9 ? 4 : 3;
    return '<div class="head"><span class="hnum">00</span>' + SF.icon('target', 'hico') + '<div class="htxt"><h2>Agenda</h2></div></div>' +
      '<div class="agenda cols' + cols + (n > 9 ? ' dense' : '') + '">' + sl.secs.map(function (s, j) {
        return '<div' + r(j, 'ag') + '><div class="ag-ico">' + SF.icon(s.icon) + '</div><div class="ag-num">' + String(j + 1).padStart(2, '0') + '</div>' +
          '<div class="ag-t">' + E(s.title) + '</div>' + (s.subtitle ? '<div class="ag-s">' + E(s.subtitle) + '</div>' : '') + '</div>';
      }).join('') + '</div>';
  };

  R.section = function (sl) {
    const s = sl.sec;
    let pager = '<div class="pager">';
    for (let j = 1; j <= sl.total; j++) pager += '<i class="' + (j < sl.num ? 'done' : j === sl.num ? 'cur' : '') + '"></i>';
    pager += '</div>';
    return '<div class="big">' + String(sl.num).padStart(2, '0') + '</div>' +
      '<div class="sec-art">' + SF.icon(s.icon, 'art') + '</div>' +
      '<div class="sectitle' + (s.title.length > 32 ? ' xlong' : s.title.length > 22 ? ' long' : '') + '"><span class="kicker">Kapitel ' + sl.num + ' von ' + sl.total + '</span><h2>' + E(s.title) + '</h2>' +
      (s.subtitle ? '<div class="ssub">' + E(s.subtitle) + '</div>' : '') + '</div>' + pager;
  };

  R.chart = function (sl) {
    const d = sl.sec.data, cap = +d.capacity || 100;
    const w = d.weeks.filter(function (x) { return x.kw; });
    const maxV = Math.max(cap * 1.15, ...w.map(function (x) { return +x.value || 0; }));
    const hmax = d.summary ? 420 : 540;
    let maxIdx = -1, maxVal = -1;
    w.forEach(function (x, j) { if (+x.value > maxVal) { maxVal = +x.value; maxIdx = j; } });
    let bars = '';
    w.forEach(function (x, j) {
      const v = +x.value || 0, h = Math.round(v / maxV * hmax), over = v > cap;
      bars += '<div class="bar' + (over ? ' over' : '') + '" style="--i:' + j + ';height:' + h + 'px">' +
        (j === maxIdx && over ? '<svg class="flyarrow" viewBox="0 0 24 24"><path d="M12 3v15M6 12l6 6 6-6"/></svg>' : '') +
        '<div class="fill"></div><div class="v">' + E(x.value) + (d.unit === '%' ? '%' : '') + '</div><div class="k">' + E(x.kw) + '</div></div>';
    });
    const capH = Math.round(cap / maxV * hmax);
    return head(sl, d.chartTitle) +
      '<div class="chart" style="height:' + (hmax + 60) + 'px">' + bars +
      '<div class="capline" style="bottom:' + capH + 'px"><span>Kapazität ' + cap + ' ' + E(d.unit) + '</span></div></div>' +
      '<div class="legend r" style="--i:3;top:' + (250 + hmax + 60 + 70) + 'px"><span><i class="lg-ok"></i>im Rahmen</span><span><i class="lg-over"></i>über Kapazität</span></div>' +
      callout(d.summary, 4);
  };

  R.kpi = function (sl) {
    const d = sl.sec.data;
    const sum = function (a) { return a.reduce(function (x, g) { return x + (+g.count || 0); }, 0); };
    const e = sum(d.eigen), x = sum(d.extern), tot = e + x;
    const extras = d.extras.filter(function (g) { return g.label; });
    let h = head(sl, 'Übersicht') + '<div class="kpis">' +
      '<div' + r(0, 'kpi hero') + '><div class="n" data-count="' + tot + '">' + tot + '</div><div class="l">Mitarbeiter gesamt</div>' + people(tot) + '</div>' +
      '<div' + r(1, 'kpi') + '>' + SF.icon('users', 'kico') + '<div class="n" data-count="' + e + '">' + e + '</div><div class="l">Eigene MA</div></div>' +
      '<div' + r(2, 'kpi') + '>' + SF.icon('userplus', 'kico') + '<div class="n" data-count="' + x + '">' + x + '</div><div class="l">Externe MA</div></div>';
    extras.slice(0, 4).forEach(function (g, j) {
      h += '<div' + r(3 + j, 'kpi small') + '><div class="n" data-count="' + (+g.count || 0) + '">' + (+g.count || 0) + '</div><div class="l">' + E(g.label) + '</div></div>';
    });
    return h + '</div>' + callout(d.note, 8);
  };

  R.groups = function (sl) {
    const d = sl.sec.data, gs = d[sl.which].filter(function (g) { return +g.count > 0; });
    const tot = gs.reduce(function (a, g) { return a + (+g.count || 0); }, 0);
    const cols = gs.length > 8 ? 4 : gs.length > 4 ? 4 : gs.length;
    let h = head(sl, sl.which === 'eigen' ? 'Eigene Mitarbeiter · ' + tot : 'Externe Mitarbeiter · ' + tot) +
      '<div class="groups" style="grid-template-columns:repeat(' + Math.max(cols, 2) + ',1fr)">';
    gs.forEach(function (g, j) {
      h += '<div' + r(j, 'grp') + '><div class="n" data-count="' + g.count + '">' + g.count + '<small>×</small></div><div class="l">' + E(g.label) + '</div>' + people(+g.count) + '</div>';
    });
    return h + '</div>';
  };

  R.improve = function (sl) {
    const d = sl.sec.data;
    const hasImg = d.before || d.after;
    let h = head(sl, d.von ? 'Idee von ' + d.von : '') + '<div class="improve' + (hasImg ? ' withimg' : '') + '">' +
      '<div' + r(0, 'imp prob') + '>' + SF.icon('alert', 'iico') + '<div class="imp-k">Problem</div><div class="imp-t">' + E(d.problem) + '</div></div>' +
      '<svg class="imp-arrow" viewBox="0 0 120 40"><path pathLength="1" d="M5 20h100M88 6l18 14-18 14"/></svg>' +
      '<div' + r(2, 'imp sol') + '>' + SF.icon('check', 'iico') + '<div class="imp-k">Lösung</div><div class="imp-t">' + E(d.loesung) + '</div></div></div>';
    if (hasImg) {
      h += '<div class="imp-imgs">';
      if (d.before) h += '<div class="imp-img"><span class="tag">Vorher</span>' + SF.shotHTML(d.before, 820, 380, 3, 1.4) + '</div>';
      if (d.after) h += '<div class="imp-img"><span class="tag ok">Nachher</span>' + SF.shotHTML(d.after, 820, 380, 4, 1.8) + '</div>';
      h += '</div>';
    }
    return h;
  };

  R.page = function (sl) {
    const p = sl.page, L = SF.pageLayout(p), hasCall = SF.plain(p.callout).trim();
    const H = hasCall ? 600 : 740;
    let h = head(sl, p.heading);
    if (L.kind === 'text') {
      const two = L.pts.length > 6;
      h += '<div class="body text' + (two ? ' two' : '') + '">' + pointsHTML(L.pts, 0, sizeClass(L.pts, two ? 1.8 : 1)) + '</div>';
    } else if (L.kind === 'split') {
      h += '<div class="body split">' + pointsHTML(L.pts, 0, sizeClass(L.pts, 0.75)) +
        '<div class="imgcol">' + SF.shotHTML(p.images[0], 900, H, L.pts.length, 0.9 + L.pts.length * 0.09) + '</div></div>';
    } else if (L.kind === 'image') {
      h += '<div class="body solo">' + SF.shotHTML(p.images[0], 1680, H, 0, 0.9) + '</div>';
    } else if (L.kind === 'images') {
      const n = p.images.length, cols = n <= 3 ? n : Math.ceil(n / 2), rows = n <= 3 ? 1 : 2;
      const bw = (1680 - (cols - 1) * 36) / cols, bh = (H - (rows - 1) * 36) / rows;
      h += '<div class="body grid" style="grid-template-columns:repeat(' + cols + ',1fr)">' + p.images.map(function (im, j) { return '<div class="cell">' + SF.shotHTML(im, bw, bh, j, 0.9 + j * 0.2) + '</div>'; }).join('') + '</div>';
    } else {
      const n = p.images.length, bh = (H - (n - 1) * 24) / n;
      h += '<div class="body split">' + pointsHTML(L.pts, 0, sizeClass(L.pts, 0.75)) + '<div class="imgcol stack">' +
        p.images.map(function (im, j) { return SF.shotHTML(im, 900, bh, L.pts.length + j, 0.9 + j * 0.3); }).join('') + '</div></div>';
    }
    return h + calloutHTML(p.callout, 9);
  };

  R.end = function (sl, st) {
    const xm = sl.sf.xmas;
    return '<div class="end"><div>' + SF.icon(xm ? 'tree' : 'chat', 'end-ico') +
      '<h1' + r(0) + '>' + E(xm ? 'Frohe Weihnachten & danke für ' + sl.sf.date.slice(0, 4) + '!' : (st.endTitle || 'Danke für eure Aufmerksamkeit')) + '</h1>' +
      '<p' + r(1) + '>' + E(xm ? 'Erholsame Feiertage und einen guten Rutsch.' : (st.endSub || '')) + '</p></div></div>';
  };

  SF.renderSlide = function (sl, st) {
    return '<section class="slide t-' + sl.type + '" data-type="' + sl.type + '">' + R[sl.type](sl, st || {}) + '</section>';
  };

  /* ---------- Stage ---------- */
  function lightsSvg() {
    let d = 'M0 10', h = '';
    const n = 34, cols = ['#ff4d5e', '#ffd36b', '#5fe08a', '#6cc3ff'];
    for (let k = 0; k <= n; k++) { const x = k * 1920 / n; d += ' Q ' + (x - 1920 / n / 2) + ' 52 ' + x + ' 10'; }
    h += '<path d="' + d + '" stroke="#2b3a2e" stroke-width="3" fill="none"/>';
    for (let k = 0; k < n; k++) { const x = k * 1920 / n + 1920 / n / 2; h += '<circle cx="' + x + '" cy="33" r="7" fill="' + cols[k % 4] + '" style="animation-delay:' + ((k % 5) * 0.3) + 's;filter:drop-shadow(0 0 8px ' + cols[k % 4] + ')"/>'; }
    return '<svg viewBox="0 0 1920 70" preserveAspectRatio="none">' + h + '</svg>';
  }

  SF.Deck = function (host, sf, settings, opts) {
    opts = opts || {};
    this.host = host; this.sf = sf; this.st = settings; this.opts = opts;
    this.slides = SF.buildSlides(sf, settings);
    this.cur = -1;
    const stage = document.createElement('div');
    stage.className = 'stage th-' + (sf.theme || 'blueprint') + (sf.xmas ? ' xmas' : '') + (opts.static ? ' static' : '');
    if (+opts.auto > 0) stage.style.setProperty('--autodur', Math.max(0.6, +opts.auto - 0.4) + 's');
    stage.innerHTML = '<div class="bgfx"><div class="blob a"></div><div class="blob b"></div><div class="corner tl"></div><div class="corner tr"></div><div class="corner bl"></div><div class="corner br"></div><div class="sheet"></div></div>' +
      (sf.xmas ? '<canvas class="snow" width="1920" height="1080"></canvas><div class="lights">' + lightsSvg() + '</div>' : '') +
      '<div class="logo"><img src="' + SF.LOGO + '" alt="GROB"></div>' +
      this.slides.map(function (s) { return SF.renderSlide(s, settings); }).join('') +
      '<div class="foot"><span class="fdate">' + (sf.xmas ? 'Weihnachts-Shopfloor' : 'Shopfloor') + ' · ' + SF.fmtDate(sf.date) + ' · KW ' + SF.isoWeek(sf.date) + '</span><span class="fpage"></span></div>' +
      '<div class="progress"></div><div class="scan"></div>';
    host.innerHTML = '';
    host.appendChild(stage);
    this.stage = stage;
    this.els = Array.from(stage.querySelectorAll('.slide'));
    if (sf.xmas) this.snow(stage.querySelector('.snow'), !!opts.static);
    this.fit();
  };

  SF.Deck.prototype.fit = function () {
    const r = this.host.getBoundingClientRect();
    if (!r.width) return;
    const k = Math.min(r.width / 1920, r.height / 1080);
    this.stage.style.transform = 'translate(-50%,-50%) scale(' + k + ')';
  };

  SF.Deck.prototype.go = function (n, instant) {
    if (n < 0 || n >= this.els.length || n === this.cur) return;
    const prev = this.els[this.cur], next = this.els[n], back = n < this.cur;
    const wipe = this.stage.classList.contains('th-blueprint');   // Blueprint: alte Folie bleibt stehen und wird weggewischt
    this.els.forEach(function (e) { if (e !== prev) { clearTimeout(e._lt); e.classList.remove('is-leaving', 'back'); if (e !== next) e.classList.remove('is-active'); } });
    if (prev && !instant) {
      clearTimeout(prev._lt);
      if (!wipe) prev.classList.remove('is-active');
      prev.classList.toggle('back', back);
      prev.classList.add('is-leaving');
      prev._lt = setTimeout(function () { prev.classList.remove('is-leaving', 'back', 'is-active'); }, 1000);
    } else if (prev) prev.classList.remove('is-active', 'is-leaving', 'back');
    clearTimeout(next._lt);
    next.classList.remove('is-leaving', 'is-active');
    next.classList.toggle('back', back);
    next.classList.add('enter'); void next.offsetWidth; next.classList.remove('enter'); next.classList.add('is-active');
    this.stage.dataset.type = next.dataset.type;
    const sc = this.stage.querySelector('.scan');
    sc.classList.remove('run', 'rev'); void sc.offsetWidth;
    if (prev && !instant) { sc.classList.add('run'); if (back) sc.classList.add('rev'); }
    if (!this.opts.static) next.querySelectorAll('[data-count]').forEach(countUp);
    clearTimeout(this._auto);
    const auto = +this.opts.auto || 0, self = this;
    if (!this.opts.static && auto > 0 && !back && !instant && next.dataset.type === 'section' && n < this.els.length - 1) {
      this._auto = setTimeout(function () { if (self.cur === n) self.go(n + 1); }, auto * 1000);
    }
    this.cur = n;
    this.stage.querySelector('.progress').style.width = ((n + 1) / this.els.length * 100) + '%';
    this.stage.querySelector('.fpage').textContent = (n + 1) + ' / ' + this.els.length;
    this.stage.querySelector('.sheet').textContent = 'BLATT ' + String(n + 1).padStart(2, '0') + ' / ' + String(this.els.length).padStart(2, '0');
  };
  SF.Deck.prototype.destroy = function () { clearTimeout(this._auto); this.els.forEach(function (e) { clearTimeout(e._lt); }); };
  SF.Deck.prototype.next = function () { this.go(this.cur + 1); };
  SF.Deck.prototype.prev = function () { this.go(this.cur - 1); };

  SF.Deck.prototype.snow = function (c, still) {
    const x = c.getContext('2d'), self = this;
    const fl = Array.from({ length: 160 }, function () { return { x: Math.random() * 1920, y: Math.random() * 1080, r: 1 + Math.random() * 3.4, s: 0.35 + Math.random() * 1.2, w: Math.random() * 6.28 }; });
    function draw() {
      x.clearRect(0, 0, 1920, 1080);
      fl.forEach(function (p) {
        if (!still) { p.y += p.s; p.w += 0.01; p.x += Math.sin(p.w) * 0.5; if (p.y > 1090) { p.y = -10; p.x = Math.random() * 1920; } }
        x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.283); x.fillStyle = 'rgba(255,255,255,' + (0.3 + p.r / 7) + ')'; x.fill();
      });
      if (!still && document.body.contains(c)) requestAnimationFrame(draw);
    }
    draw();
  };

  function countUp(el) {
    const to = +el.dataset.count, t0 = performance.now(), dur = 1300, delay = 350;
    const small = el.querySelector('small'), suf = small ? small.outerHTML : '';
    el.innerHTML = '0' + suf;
    function f(t) {
      const p = Math.min(1, Math.max(0, (t - t0 - delay) / dur));
      el.innerHTML = Math.round(to * (1 - Math.pow(1 - p, 3))) + suf;
      if (p < 1) requestAnimationFrame(f);
    }
    requestAnimationFrame(f);
  }
})();
