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

  /* Diagramm aus einem Screenshot, gezeichnet im Folien-Stil */
  SF.chartItems = function (c) {
    return ((c && c.items) || []).filter(function (x) { return x.on !== false && (String(x.label || '').trim() || SF.num(x.value) != null); });
  };
  SF.chartKwNum = function (label) { const m = /^\s*(?:kw|cw|wk)\s*0*(\d{1,2})\s*$/i.exec(String(label || '')); return m ? +m[1] : null; };
  /* Ampel nach KW: vergangen grün, aktuell 80 % grün / 20 % rot, Zukunft gelb */
  SF.kwPhase = function (kw, cur) {
    if (!kw || !cur) return null;
    let d = kw - cur; if (d < -26) d += 52; else if (d > 26) d -= 52;
    return d < 0 ? 'past' : d > 0 ? 'fut' : 'cur';
  };
  SF.AMP = { past: '3FCB6E', cur: '3FCB6E', red: 'F0504F', fut: 'F7CF3D' };
  SF.ampLegend = function () { return '<div class="xleg amp"><span class="ap-past"><i></i>vergangene KW</span><span class="ap-cur"><i></i>aktuelle KW</span><span class="ap-fut"><i></i>kommende KW</span></div>'; };
  SF.chartHTML = function (c, W, H, i) {
    const it = SF.chartItems(c), type = c.type || 'col', cur = SF._curKw;
    const vals = it.map(function (x) { return SF.num(x.value) || 0; });
    const max = Math.max.apply(null, vals.concat([0])) * 1.12 || 1, u = c.unit ? (c.unit === '%' ? '%' : ' ' + c.unit) : '';
    const series = c.colors && c.colors.length > 1;
    const fv = function (v) { return v === '' || v == null ? '' : E(String(v).replace('.', ',')) + (c.unit === '%' ? '%' : ''); };
    let h = '<figure class="r xch t-' + type + '" style="--i:' + (i || 0) + ';width:' + W + 'px;height:' + H + 'px;--n:' + it.length + '">';
    if (c.title) h += '<figcaption class="xt">' + E(c.title) + (c.unit && c.unit !== '%' ? '<small>' + E(c.unit) + '</small>' : '') + '</figcaption>';
    const isCur = function (x) { return c.hl !== false && cur && SF.chartKwNum(x.label) === cur; };
    const amp = c.amp !== false && type !== 'kpi' && it.some(function (x) { return SF.chartKwNum(x.label) != null; });
    const cls = function (x) { const ph = amp && SF.kwPhase(SF.chartKwNum(x.label), cur); return (isCur(x) ? ' cur' : '') + (ph ? ' ap-' + ph : series && x.s ? ' xs' + x.s : ''); };
    if (type === 'kpi') {
      h += '<div class="xk">' + it.map(function (x, j) { return '<div class="xkt' + cls(x) + '" style="--j:' + j + '"><b>' + fv(x.value) + '</b><span>' + E(x.label) + '</span></div>'; }).join('') + '</div>';
    } else if (type === 'bar') {
      h += '<div class="xh">' + it.map(function (x, j) { return '<div class="xhr' + cls(x) + '" style="--j:' + j + '"><span class="xl">' + E(x.label) + '</span><span class="xtrack"><i style="width:' + (vals[j] / max * 100).toFixed(1) + '%"></i><b>' + fv(x.value) + '</b></span></div>'; }).join('') + '</div>';
    } else if (type === 'line') {
      const n = it.length, pts = it.map(function (x, j) { return [n > 1 ? j / (n - 1) * 100 : 50, 100 - vals[j] / max * 100]; });
      h += '<div class="xp xline"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="' + pts.map(function (p) { return p[0].toFixed(2) + ',' + p[1].toFixed(2); }).join(' ') + '"/></svg>' +
        it.map(function (x, j) { return '<div class="xd' + cls(x) + '" style="--j:' + j + ';left:' + pts[j][0] + '%;top:' + pts[j][1] + '%"><b>' + fv(x.value) + '</b></div><span class="xl xla' + cls(x) + '" style="left:' + pts[j][0] + '%">' + E(x.label) + '</span>'; }).join('') + '</div>';
    } else {
      h += '<div class="xp">' + it.map(function (x, j) { return '<div class="xb' + cls(x) + '" style="--j:' + j + ';--h:' + (vals[j] / max * 100).toFixed(1) + '%"><div class="xf"></div><b class="xv">' + fv(x.value) + '</b><span class="xl">' + E(x.label) + '</span></div>'; }).join('') + '</div>';
    }
    if (amp) h += SF.ampLegend();
    else if (series && c.legend && c.legend.some(Boolean)) h += '<div class="xleg">' + c.colors.map(function (col, k) { return c.legend[k] ? '<span class="xs' + k + '"><i></i>' + E(c.legend[k]) + '</span>' : ''; }).join('') + '</div>';
    return h + '</figure>';
  };

  SF.shotHTML = function (img, maxW, maxH, i, baseDelay) {
    if (img.asChart && img.chart && SF.chartItems(img.chart).length) {
      const t = img.chart.type, ar = t === 'kpi' ? Math.min(maxW / maxH, 2.6) : img.w / img.h;
      const cb = fitBox(ar * 1000, 1000, maxW, maxH);
      return SF.chartHTML(img.chart, Math.max(cb.w, Math.min(maxW, 900)), cb.h, i);
    }
    const b = fitBox(img.w, img.h, maxW, maxH);
    return '<figure class="r shot" style="--i:' + i + ';width:' + b.w + 'px;aspect-ratio:' + img.w + '/' + img.h + '">' +
      '<img src="' + img.src + '" alt="">' +
      '<svg class="anno" viewBox="0 0 ' + b.w + ' ' + b.h + '" preserveAspectRatio="none">' + SF.shapesSvg(img.shapes, b.w, b.h, baseDelay || 1.0) + '</svg>' +
      (img.caption ? '<figcaption>' + E(img.caption) + '</figcaption>' : '') + '</figure>';
  };

  /* ---------- Weihnachtsmann (Karikatur, reine Vektorgrafik) ---------- */
  SF.SANTA_SVG = '<svg class="santa-svg" viewBox="0 0 320 360" xmlns="http://www.w3.org/2000/svg">' +
    '<g class="s-body"><path d="M30 360c4-70 50-108 130-108s126 38 130 108z" fill="#c8102e"/><path d="M118 262h84l-14 98h-56z" fill="#a50d26"/>' +
    '<path d="M136 268h48v92h-48z" fill="#f4f1ea"/><circle cx="160" cy="300" r="5" fill="#2a2a2a"/><circle cx="160" cy="330" r="5" fill="#2a2a2a"/></g>' +
    '<g class="s-arm"><path d="M262 300c22-24 30-58 26-92" stroke="#c8102e" stroke-width="34" stroke-linecap="round" fill="none"/>' +
    '<rect x="266" y="176" width="40" height="16" rx="8" fill="#f4f1ea" transform="rotate(-8 286 184)"/>' +
    '<path d="M268 176c-6-22 0-44 18-46 8-1 12 6 11 14l8-10c7-6 15 2 10 9l-12 20c-6 10-18 16-35 13z" fill="#1f7a46"/></g>' +
    '<g class="s-head"><ellipse cx="160" cy="166" rx="74" ry="78" fill="#f6c9a6"/>' +
    '<path d="M76 168c0 70 34 112 84 112s84-42 84-112c-18 18-44 26-84 26s-66-8-84-26z" fill="#fbfaf6"/>' +
    '<path d="M92 196c18 30 42 46 68 46s50-16 68-46c-10 40-34 70-68 70s-58-30-68-70z" fill="#ebe7dd" opacity=".7"/>' +
    '<g class="s-eyes"><ellipse cx="132" cy="154" rx="8.5" ry="11" fill="#2a2a2a"/><ellipse cx="188" cy="154" rx="8.5" ry="11" fill="#2a2a2a"/>' +
    '<circle cx="135" cy="150" r="2.6" fill="#fff"/><circle cx="191" cy="150" r="2.6" fill="#fff"/></g>' +
    '<path d="M118 134q14-10 28-2M174 132q14-8 28 2" stroke="#fbfaf6" stroke-width="9" stroke-linecap="round" fill="none"/>' +
    '<ellipse cx="114" cy="182" rx="14" ry="9" fill="#ef8f8f" opacity=".75"/><ellipse cx="206" cy="182" rx="14" ry="9" fill="#ef8f8f" opacity=".75"/>' +
    '<path d="M160 190c-16-14-42-14-54 4 14 2 30 6 54-2 24 8 40 4 54 2-12-18-38-18-54-4z" fill="#fbfaf6"/>' +
    '<circle cx="160" cy="180" r="15" fill="#e8907f"/>' +
    '<path d="M144 214q16 12 32 0" stroke="#9b3b3b" stroke-width="5" stroke-linecap="round" fill="none"/>' +
    '<g class="s-hat"><path d="M80 110c8-62 54-96 104-92 44 4 74 34 80 70 4 22-6 44-22 52-4-30-22-50-46-54-34-6-82 8-116 24z" fill="#c8102e"/>' +
    '<path d="M76 104c30-22 136-30 172-6 6 10 4 26-4 30-40-24-128-18-164 4-8-6-10-20-4-28z" fill="#fbfaf6"/>' +
    '<circle cx="250" cy="124" r="20" fill="#fbfaf6"/></g></g></svg>';

  /* ---------- Bausteine ---------- */
  function head(sl, sub, title, icon) {
    const s = sl.sec;
    return '<div class="head"><span class="hnum">' + String(sl.num).padStart(2, '0') + '</span>' + SF.icon(icon || s.icon, 'hico') +
      '<div class="htxt"><h2>' + E(title || s.title) + '</h2>' + (sub ? '<div class="hsub">' + E(sub) + '</div>' : '') + '</div></div>';
  }
  function markIcon(m) {
    const n = m === 'warn' ? 'alert' : m === 'ok' ? 'check' : m === 'info' ? 'info' : null;
    if (n) return SF.icon(n, 'pm');
    return '<svg class="ico pm arrow" viewBox="0 0 24 24"><path pathLength="1" d="M4 12h14M13 6l6 6-6 6"/></svg>';
  }
  function pointsHTML(pts, startI, size, extra) {
    return '<ul class="points ' + size + '"' + (extra || '') + '>' + pts.map(function (p, j) {
      const txt = SF.sanitize(p.text), sub = SF.sanitize(p.sub);
      return '<li class="r pt mark-' + p.mark + '" style="--i:' + (startI + j) + ';--k:' + j + '">' + markIcon(p.mark) + '<div class="ptc">' +
        (p.title && p.title.trim() ? '<div class="pt-h">' + E(p.title) + '</div>' : '') +
        (SF.plain(txt).trim() ? '<div class="pt-t">' + txt + '</div>' : '') +
        (SF.plain(sub).trim() ? '<div class="pt-s">' + sub + '</div>' : '') + '</div></li>';
    }).join('') + '</ul>';
  }
  function sizeClass(pts, avail) {
    const chars = pts.reduce(function (a, p) { return a + SF.plain(p.text).length + SF.plain(p.sub).length * 0.6 + (p.title ? p.title.length + 30 : 0) + 40; }, 0) / (avail || 1);
    return chars > 520 ? 'xs' : chars > 360 ? 'sm' : chars > 220 ? 'md' : chars > 130 ? 'lg' : 'xl';
  }
  function callout(txt, i) {
    if (!txt || !txt.trim()) return '';
    return '<div' + r(i, 'callout') + '>' + SF.icon('chat', 'cico') + '<div>' + E(txt).replace(/\n/g, '<br>') + '</div></div>';
  }
  function calloutHTML(html, i, cls) {
    const c = SF.sanitize(html);
    if (!SF.plain(c).trim()) return '';
    return '<div' + r(i, 'callout ' + (cls || '')) + '>' + SF.icon('chat', 'cico') + '<div>' + c + '</div></div>';
  }
  function people(n, cap) {
    let h = '<div class="people">';
    const m = Math.min(n, cap || 60);
    for (let j = 0; j < m; j++) h += '<i style="--j:' + j + '"></i>';
    return h + (n > m ? '<b>+' + (n - m) + '</b>' : '') + '</div>';
  }
  function ring(pct, size, cls) {
    const p = Math.max(0, Math.min(100, pct || 0));
    return '<svg class="ring ' + (cls || '') + '" viewBox="0 0 120 120" style="--p:' + p + ';width:' + size + 'px;height:' + size + 'px">' +
      '<circle class="trk" cx="60" cy="60" r="52"/><circle class="arc" cx="60" cy="60" r="52" pathLength="100"/></svg>';
  }
  function initials(t) { const w = String(t || '').trim().split(/\s+/).filter(Boolean); return ((w[0] || '?')[0] + (w[1] ? w[1][0] : (w[0] || '')[1] || '')).toUpperCase(); }

  /* ---------- Folientypen ---------- */
  const R = {};

  R.title = function (sl, st, sf) {
    const d = (sl.sec && sl.sec.data) || SF.defaultData('cover'), kw = SF.isoWeek(sf.date);
    const title = d.title || sf.title || 'Shopfloor', tag = d.tag || (sf.xmas ? 'Weihnachts-Shopfloor' : '');
    const tsz = title.length <= 10 ? '' : title.length <= 15 ? ' long' : ' xlong';
    const art = sf.xmas && (!d.art || d.art === 'cabinet') ? 'star' : (d.art || 'cabinet');
    const showP = d.showPresenter !== false && (st.presenter || st.photo);
    return '<div class="title-wrap">' +
      '<div' + r(0, 'kickrow') + '><span class="kicker">' + E(d.kicker || ((st.dept || 'Bereich') + ' · Wochen-Shopfloor')) + '</span>' +
      (tag ? '<span class="ttag">' + SF.icon(sf.xmas ? 'tree' : 'star', 'xt') + E(tag) + '</span>' : '') + '</div>' +
      '<h1' + r(1, tsz) + '>' + E(title) + '</h1>' +
      '<div class="dimline r" style="--i:2"><i></i><span>KW ' + String(kw).padStart(2, '0') + '</span><i></i></div>' +
      '<div' + r(3, 'tsub') + '>' + E(d.subline || SF.fmtLong(sf.date)) + '</div>' +
      '</div>' +
      '<div class="title-art">' + SF.icon(art, 'art') + SF.icon(sf.xmas ? 'tree' : 'bolt', 'art2') + '</div>' +
      (showP ? '<div' + r(5, 'presenter' + (st.photo ? ' with-photo' : '')) + '>' +
        (st.photo ? '<div class="pphoto"><svg class="pring" viewBox="0 0 200 200"><circle pathLength="1" cx="100" cy="100" r="96"/></svg><img src="' + st.photo + '" alt=""></div>' : '') +
        '<div><b>' + E(st.presenter || '') + '</b>' + E([st.role, st.dept].filter(Boolean).join(' · ')) + '</div></div>' : '');
  };

  R.agenda = function (sl) {
    const d = (sl.sec && sl.sec.data) || SF.defaultData('agenda'), n = sl.secs.length, style = d.style || 'kacheln';
    let h = '<div class="head"><span class="hnum">00</span>' + SF.icon('list', 'hico') + '<div class="htxt"><h2>' + E(d.title || 'Agenda') + '</h2>' + (d.sub ? '<div class="hsub">' + E(d.sub) + '</div>' : '') + '</div></div>';
    const items = sl.secs.map(function (s, j) { return { n: String(j + 1).padStart(2, '0'), s: s, j: j }; });
    if (style === 'zeitstrahl') {
      const rows = n > 5 ? 2 : 1, per = Math.ceil(n / rows);
      h += '<div class="ag-tl rows' + rows + '">';
      for (let rr = 0; rr < rows; rr++) {
        const part = items.slice(rr * per, rr * per + per);
        h += '<div class="tl-row" style="--n:' + part.length + '"><div class="tl-track"></div>' + part.map(function (it) {
          return '<div' + r(it.j, 'tl-node') + '><div class="tl-num">' + it.n + '</div><div class="tl-dot">' + SF.icon(it.s.icon) + '</div><div class="tl-t">' + E(it.s.title) + '</div></div>';
        }).join('') + '</div>';
      }
      return h + '</div>';
    }
    if (style === 'liste') {
      const cols = n > 5 ? 2 : 1, rows = Math.ceil(n / cols);
      h += '<div class="ag-list cols' + cols + '" style="grid-template-rows:repeat(' + rows + ',1fr)">' + items.map(function (it) {
        return '<div' + r(it.j, 'al') + '><div class="al-n">' + it.n + '</div><div class="al-i">' + SF.icon(it.s.icon) + '</div><div class="al-x"><div class="al-t">' + E(it.s.title) + '</div>' + (it.s.subtitle ? '<div class="al-s">' + E(it.s.subtitle) + '</div>' : '') + '</div></div>';
      }).join('') + '</div>';
      return h;
    }
    const cols = n <= 4 ? 2 : n <= 9 ? 3 : 4;
    h += '<div class="agenda cols' + cols + (n > 9 ? ' dense' : '') + '">' + items.map(function (it) {
      return '<div' + r(it.j, 'ag') + '><div class="ag-num">' + it.n + '</div><div class="ag-ico">' + SF.icon(it.s.icon) + '</div>' +
        '<div class="ag-t">' + E(it.s.title) + '</div>' + (it.s.subtitle ? '<div class="ag-s">' + E(it.s.subtitle) + '</div>' : '') + '</div>';
    }).join('') + '</div>';
    return h;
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

  /* Produktionssitzung: Rückmeldequoten */
  R.prod = function (sl, st, sf) {
    const d = sl.sec.data.prod, kw = d.kw ? SF.kwLabel(d.kw) : 'KW ' + String((SF.isoWeek(sf.date) + 50) % 52 + 1).padStart(2, '0');
    const rows = d.rows.filter(function (x) { return x.label && (SF.prodPct(x) != null || SF.plain(x.note).trim()); });
    const cols = rows.length === 4 ? 2 : Math.min(3, rows.length), tall = rows.length <= 3;
    let h = head(sl, 'Wochenrückblick ' + kw, d.title || 'Produktionssitzung', 'gauge') + '<div class="prod cols' + cols + (tall ? ' tall' : '') + '">';
    rows.forEach(function (x, j) {
      const pct = SF.prodPct(x), m = x.label.match(/^(Rückmeldequote)\s+(.*)$/i);
      const cls = pct == null ? '' : pct >= 95 ? 'good' : pct >= 85 ? 'mid' : 'low';
      const plan = SF.num(x.plan), done = SF.num(x.done), open = plan != null && done != null ? Math.max(0, plan - done) : null;
      h += '<div' + r(j, 'pc ' + cls) + '><div class="pc-top">' +
        '<div class="pc-g">' + ring(pct, tall ? 250 : 190) + '<div class="pc-v">' + (pct == null ? '–' : '<span data-count="' + pct + '">' + pct + '<small>%</small></span>') + '</div></div>' +
        '<div class="pc-k">' + (m ? '<div class="pc-kick">' + E(m[1]) + '</div><div class="pc-name">' + E(m[2]) + '</div>' : '<div class="pc-name">' + E(x.label) + '</div>') +
        '<div class="pc-stats">' + (plan != null ? '<div><span>Vorgenommen</span><b>' + plan + '</b></div>' : '') + (done != null ? '<div><span>Geschafft</span><b>' + done + '</b></div>' : '') +
        (open ? '<div class="open"><span>Offen</span><b>' + open + '</b></div>' : '') + '</div></div></div>' +
        (SF.plain(x.note).trim() ? '<div class="pc-note"><div class="pc-nk">' + SF.icon('alert', 'nico') + 'Entscheidung / Maßnahme</div><div class="pc-nt">' + SF.sanitize(x.note) + '</div></div>' : '') + '</div>';
    });
    return h + '</div>';
  };

  /* Auslastung / Dashboard als Säulendiagramm */
  R.chart = function (sl, st, sf) {
    const d = sl.sec.data.chart, cap = SF.num(d.capacity), curKw = SF.isoWeek(sf.date);
    const w = d.weeks.filter(function (x) { return x.kw && SF.num(x.value) != null; });
    const notes = (d.notes || []).filter(SF.pointHas);
    const maxV = Math.max(cap ? cap * 1.12 : 0, Math.max.apply(null, w.map(function (x) { return SF.num(x.value); })) * 1.08, 1);
    const hmax = notes.length ? (notes.length > 2 ? 230 : 290) : 560;
    let bars = '';
    w.forEach(function (x, j) {
      const v = SF.num(x.value), hh = Math.round(v / maxV * hmax), over = cap && v > cap;
      const isCur = (+String(x.kw).replace(/\D/g, '') === curKw), ph = d.amp !== false && SF.kwPhase(+String(x.kw).replace(/\D/g, '') || 0, curKw);
      bars += '<div class="bar' + (over && !ph ? ' over' : '') + (isCur ? ' cur' : '') + (ph ? ' ap-' + ph : '') + '" style="--i:' + j + ';height:' + hh + 'px">' +
        (isCur ? '<div class="curtag">aktuelle Woche</div>' : '') +
        '<div class="fill"></div><div class="v">' + E(x.value) + (d.unit === '%' ? '%' : '') + '</div><div class="k">' + E(SF.kwLabel(x.kw)) + '</div></div>';
    });
    let h = head(sl, d.unit && d.unit !== '%' ? d.unit + ' je Kalenderwoche' : '', d.title || 'Auslastung') +
      '<div class="chart" style="height:' + (hmax + 70) + 'px">' + bars +
      (cap ? '<div class="capline" style="bottom:' + Math.round(cap / maxV * hmax) + 'px"><span>Kapazität ' + cap + ' ' + E(d.unit) + '</span></div>' : '') + '</div>' +
      (d.amp !== false && w.length ? '<div class="r chleg" style="--i:' + w.length + '">' + SF.ampLegend() + '</div>' : '');
    if (notes.length) h += '<div class="chart-notes' + (notes.length > 2 ? ' two' : '') + '" style="top:' + (270 + hmax + 70 + 80) + 'px">' + pointsHTML(notes, w.length > 0 ? 6 : 0, notes.length > 4 ? 'sm' : 'md', ' style="--pt0:1700ms"') + '</div>';
    return h;
  };

  /* Projektübersicht: Kunde | Projekt */
  /* Projektübersicht – Logo oder Kürzel */
  SF.projLogo = function (row) { return row.logo && /^(data:|https?:)/.test(row.logo) ? row.logo : null; };
  SF.projGroups = function (sl) {
    const d = sl.sec.data;
    let gs = d.groups.map(function (g) { return { g: g, rows: g.rows.filter(function (x) { return (x.kunde || x.projekt).trim(); }) }; }).filter(function (x) { return x.rows.length; });
    if (sl.only) gs = gs.filter(function (x) { return x.g.id === sl.only; });
    const ex = sl.only && !sl.extra ? '' : SF.plain(d.extra.text).trim();
    const maxRows = Math.max.apply(null, gs.map(function (x) { return x.rows.length; }).concat([1]));
    const avail = (ex ? 520 : 760) - 120, one = gs.length <= 1;
    const rh = Math.max(46, Math.min(one ? 104 : 92, Math.floor(avail / maxRows)));
    return { d: d, gs: gs, ex: ex, rh: rh, one: one };
  };
  R.projects = function (sl) {
    const L = SF.projGroups(sl), d = L.d;
    let h = head(sl) + '<div class="proj cols' + Math.max(1, L.gs.length) + '" style="--rh:' + L.rh + 'px">', k = 0;
    L.gs.forEach(function (x, gi) {
      const notes = x.rows.some(function (r) { return (r.note || '').trim(); });
      const gi2 = d.groups.indexOf(x.g);
      h += '<div' + r(k++, 'pg' + (notes ? ' wn' : '')) + '><div class="pg-h">' + SF.icon(x.g.icon || (gi2 ? 'next' : 'list'), 'pgi') + '<span>' + E(x.g.title) + '</span><em>' + x.rows.length + '</em></div><div class="pg-t">' +
        '<div class="pg-th"><span>Kunde</span><span>Projekt</span>' + (notes ? '<span>Notiz</span>' : '') + '</div>' +
        x.rows.map(function (row, j) {
          const lg = SF.projLogo(row);
          return '<div class="pg-r" style="--j:' + j + '"><span class="pk">' + (lg ? '<b class="lg"><img src="' + E(lg) + '" alt=""></b>' : '<i>' + E(initials(row.kunde)) + '</i>') + '<span class="pkn">' + E(row.kunde) + '</span></span><span class="pp">' + E(row.projekt) + '</span>' + (notes ? '<span class="pn">' + E(row.note || '') + '</span>' : '') + '</div>';
        }).join('') + '</div></div>';
    });
    h += '</div>';
    if (L.ex) h += '<div' + r(k + 1, 'pextra') + '><div class="pg-h">' + SF.icon(d.extra.icon || 'gear', 'pgi') + '<span>' + E(d.extra.title) + '</span></div><div class="pe-t">' + SF.sanitize(d.extra.text) + '</div></div>';
    return h;
  };

  /* Personalstatus Eigen / Extern */
  R.staff = function (sl) {
    const part = sl.sec.data[sl.which], gs = part.groups.filter(function (g) { return g.label && SF.num(g.count) > 0; });
    const tot = SF.groupTotal(gs), n = gs.length, notes = SF.plain(part.notes).trim();
    const cols = n <= 4 ? Math.max(n, 2) : n <= 6 ? 3 : n <= 9 ? 3 : 4, rows = Math.ceil(n / cols);
    const big = rows === 1;
    let h = head(sl, '', part.title || (sl.which === 'eigen' ? 'Personalstatus Eigen' : 'Personalstatus Extern'), sl.which === 'eigen' ? 'users' : 'factory') +
      '<div class="staff' + (big ? ' big' : '') + (rows >= 3 ? ' dense' : '') + '" style="grid-template-columns:repeat(' + cols + ',1fr);--sn:' + (+part.sizeN || 1) + ';--sl:' + (+part.sizeL || 1) + '">';
    gs.forEach(function (g, j) {
      const c = SF.num(g.count);
      h += '<div' + r(j, 'sg' + (g.flag ? ' flag' : '')) + '><div class="sg-ico">' + SF.icon(g.icon || 'users') + '</div>' +
        '<div class="sg-x"><div class="sg-top"><div class="sg-n"><span data-count="' + c + '">' + c + '</span><small>×</small></div>' + (big ? '' : people(c, 24)) + '</div><div class="sg-l">' + E(g.label) + '</div></div>' +
        (big ? people(c, 40) : '') + (g.note ? '<div class="sg-note">' + E(g.note) + '</div>' : '') + '</div>';
    });
    h += '</div><div' + r(n + 1, 'stotal' + (notes ? '' : ' solo')) + '>' + (notes ? '<div class="st-notes">' + SF.sanitize(part.notes) + '</div>' : '') +
      '<div class="st-sum"><span>Gesamte Mitarbeiterzahl</span><b data-count="' + tot + '">' + tot + '</b></div></div>';
    return h;
  };

  R.kpi = function (sl) {
    const d = sl.sec.data;
    const e = SF.groupTotal(d.eigen.groups), x = SF.groupTotal(d.extern.groups), tot = e + x;
    const extras = (d.extras || []).filter(function (g) { return g.label; });
    let h = head(sl, 'Übersicht') + '<div class="kpis">' +
      '<div' + r(0, 'kpi hero') + '><div class="n" data-count="' + tot + '">' + tot + '</div><div class="l">Mitarbeiter gesamt</div>' + people(tot) + '</div>' +
      '<div' + r(1, 'kpi') + '>' + SF.icon('users', 'kico') + '<div class="n" data-count="' + e + '">' + e + '</div><div class="l">Eigene MA</div></div>' +
      '<div' + r(2, 'kpi') + '>' + SF.icon('factory', 'kico') + '<div class="n" data-count="' + x + '">' + x + '</div><div class="l">Externe MA</div></div>';
    extras.slice(0, 4).forEach(function (g, j) {
      h += '<div' + r(3 + j, 'kpi small') + '><div class="n" data-count="' + (+g.count || 0) + '">' + (+g.count || 0) + '</div><div class="l">' + E(g.label) + '</div></div>';
    });
    return h + '</div>' + callout(d.note, 8);
  };

  /* Ordnung & Sauberkeit: Rundgang mit Ampel */
  R.audit = function (sl) {
    const a = sl.sec.data.audit, it = a.items.filter(function (x) { return x.area; });
    const cnt = { ok: 0, warn: 0, bad: 0 }; it.forEach(function (x) { cnt[x.status || 'ok']++; });
    const score = it.length ? Math.round((cnt.ok + cnt.warn * 0.5) / it.length * 100) : 0;
    let h = head(sl, a.title || 'Rundgang', '', 'traffic') + '<div class="audit"><div' + r(0, 'au-score') + '>' + '<div class="au-g">' + ring(score, 300, 'big') + '<div class="au-v"><span data-count="' + score + '">' + score + '<small>%</small></span></div></div><em class="au-k">Ordnungs-Score</em>' +
      '<div class="au-leg"><span class="ok"><i></i>' + cnt.ok + ' top</span><span class="warn"><i></i>' + cnt.warn + ' geht so</span><span class="bad"><i></i>' + cnt.bad + ' nacharbeiten</span></div></div>' +
      '<div class="au-list' + (it.length > 6 ? ' dense' : '') + '">';
    it.forEach(function (x, j) {
      h += '<div' + r(j + 1, 'au-r ' + (x.status || 'ok')) + '><span class="lamp"><i></i><i></i><i></i></span><div><b>' + E(x.area) + '</b>' + (x.note ? '<span>' + E(x.note) + '</span>' : '') + '</div></div>';
    });
    return h + '</div></div>';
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

  R.page = function (sl, st, sf, opts) {
    const p = sl.page, L = SF.pageLayout(p), hasCall = SF.plain(p.callout).trim();
    const H = hasCall ? 600 : 740, ts = SF.pageScale(p), sp = SF.pageSplit(p);
    const ed = opts && opts.edit, tw = Math.round(sp * 1640), iw = 1640 - tw;
    const hs = ed ? '<div class="hdl h-scale" data-h="scale" data-page="' + p.id + '" title="Ziehen: Schrift größer/kleiner">⤡</div>' : '';
    let h = head(sl, p.heading);
    const bodyStyle = ' style="--ts:' + ts + '"';
    if (L.kind === 'text') {
      const two = L.pts.length > 6;
      h += '<div class="body text' + (two ? ' two' : '') + '"' + bodyStyle + '><div class="ptwrap">' + pointsHTML(L.pts, 0, sizeClass(L.pts, two ? 1.8 : 1)) + hs + '</div></div>';
    } else if (L.kind === 'split' || L.kind === 'splitmulti') {
      const n = p.images.length, bh = L.kind === 'split' ? H : (H - (n - 1) * 24) / n;
      h += '<div class="body split"' + bodyStyle.replace('"', '"grid-template-columns:' + tw + 'px ' + iw + 'px;') + '><div class="ptwrap">' + pointsHTML(L.pts, 0, sizeClass(L.pts, sp / 0.44 * 0.75)) + hs + '</div>' +
        '<div class="imgcol' + (n > 1 ? ' stack' : '') + '">' + p.images.map(function (im, j) { return SF.shotHTML(im, iw, bh, L.pts.length + j, 0.9 + L.pts.length * 0.09 + j * 0.3); }).join('') + '</div>' +
        (ed ? '<div class="hdl h-split" data-h="split" data-page="' + p.id + '" style="left:' + (tw + 30) + 'px" title="Ziehen: Aufteilung Text / Bild"></div>' : '') + '</div>';
    } else if (L.kind === 'image') {
      h += '<div class="body solo">' + SF.shotHTML(p.images[0], 1680, H, 0, 0.9) + '</div>';
    } else {
      const n = p.images.length, cols = n <= 3 ? n : Math.ceil(n / 2), rows = n <= 3 ? 1 : 2;
      const bw = (1680 - (cols - 1) * 36) / cols, bh = (H - (rows - 1) * 36) / rows;
      h += '<div class="body grid" style="grid-template-columns:repeat(' + cols + ',1fr)">' + p.images.map(function (im, j) { return '<div class="cell">' + SF.shotHTML(im, bw, bh, j, 0.9 + j * 0.2) + '</div>'; }).join('') + '</div>';
    }
    return h + calloutHTML(p.callout, 9);
  };

  /* Screenshot als eigene Folie (z. B. Dashboard ohne eingetippte Zahlen) */
  R.shot = function (sl) {
    return head(sl, '', sl.title, sl.icon) + '<div class="body solo">' + SF.shotHTML(sl.img, 1680, 740, 0, 0.6) + '</div>';
  };

  R.end = function (sl, st, sf) {
    const d = (sl.sec && sl.sec.data) || SF.defaultData('end'), xm = sf.xmas;
    const title = d.title || (xm ? 'Frohe Weihnachten & danke für ' + sf.date.slice(0, 4) + '!' : (st.endTitle || 'Danke für eure Aufmerksamkeit'));
    const sub = d.sub || (xm ? 'Erholsame Feiertage und einen guten Rutsch.' : (st.endSub || ''));
    const ic = xm && (!d.icon || d.icon === 'chat') ? 'tree' : (d.icon || 'chat');
    return '<div class="end"><div>' + SF.icon(ic, 'end-ico') +
      '<h1' + r(0) + '>' + E(title) + '</h1>' + (sub ? '<p' + r(1) + '>' + E(sub) + '</p>' : '') + '</div></div>' +
      (xm && d.santa !== false ? '<div class="santa">' + SF.SANTA_SVG + '</div>' : '');
  };

  SF.renderSlide = function (sl, st, sf, opts) {
    return '<section class="slide t-' + sl.type + '" data-type="' + sl.type + '">' + R[sl.type](sl, st || {}, sf || sl.sf, opts || {}) + '</section>';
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
    SF._curKw = SF.isoWeek(sf.date);
    opts = opts || {};
    this.host = host; this.sf = sf; this.st = settings; this.opts = opts;
    this.slides = SF.buildSlides(sf, settings);
    this.cur = -1;
    const stage = document.createElement('div');
    const fs = sf.fs || {}, stg = settings && settings.ptStagger != null ? +settings.ptStagger : 0.9;
    const stageVars = '--hs:' + (+fs.head || 1) + ';--phs:' + (+fs.ptHead || 1) + ';--gts:' + (+fs.text || 1) + ';--tis:' + (+fs.title || 1) + ';--ptst:' + Math.round(stg * 1000) + 'ms';
    stage.className = 'stage th-' + (sf.theme || 'blueprint') + ' look-' + (sf.look || 'industrie') + (sf.xmas ? ' xmas' : '') + ' pa-' + ((settings && settings.ptAnim) || 'slide') + (opts.static ? ' static' : '') + (opts.edit ? ' edit' : '');
    stage.style.cssText += stageVars;
    if (+opts.auto > 0) stage.style.setProperty('--autodur', Math.max(0.6, +opts.auto - 0.4) + 's');
    stage.innerHTML = '<div class="bgfx"><div class="blob a"></div><div class="blob b"></div><div class="corner tl"></div><div class="corner tr"></div><div class="corner bl"></div><div class="corner br"></div><div class="sheet"></div></div>' +
      (sf.xmas ? '<canvas class="snow" width="1920" height="1080"></canvas><div class="lights">' + lightsSvg() + '</div>' : '') +
      '<div class="logo" aria-label="GROB"><i style="-webkit-mask-image:url(' + SF.LOGO_MASK + ');mask-image:url(' + SF.LOGO_MASK + ')"></i></div>' +
      this.slides.map(function (s) { return SF.renderSlide(s, settings, sf, opts); }).join('') +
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
    if (!this.opts.static && auto > 0 && !instant && next.dataset.type === 'section' && n < this.els.length - 1) {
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
