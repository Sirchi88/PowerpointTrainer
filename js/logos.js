/* Kundenlogos: Web-Adresse raten, Logo-Dienste abfragen, Bild auf ein quadratisches PNG bringen */
(function () {
  'use strict';
  const SF = window.SF = window.SF || {};

  // "Müller Maschinenbau GmbH & Co. KG" -> "mueller-maschinenbau.com"
  SF.logoGuessDomain = function (name) {
    let t = String(name || '').toLowerCase().trim();
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(t)) return t;
    t = t.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
      .replace(/\b(gmbh|ag|se|kg|kgaa|co|inc|ltd|llc|corp|corporation|group|gruppe|holding|s\.?a\.?|s\.?p\.?a\.?|b\.?v\.?|plc|ug)\b\.?/g, ' ')
      .replace(/[&+.,()]/g, ' ').replace(/\s+/g, ' ').trim();
    const words = t.split(' ').filter(Boolean);
    if (!words.length) return '';
    return (words.length > 2 ? words.slice(0, 2) : words).join('').replace(/[^a-z0-9-]/g, '') + '.com';
  };
  SF.logoSources = function (domain) {
    const d = encodeURIComponent(domain);
    return [
      { name: 'Logo-Dienst (unavatar)', url: 'https://unavatar.io/' + d + '?fallback=false' },
      { name: 'Google Favicon', url: 'https://www.google.com/s2/favicons?domain=' + d + '&sz=256' },
      { name: 'DuckDuckGo Icon', url: 'https://icons.duckduckgo.com/ip3/' + d + '.ico' },
      { name: 'Icon Horse', url: 'https://icon.horse/icon/' + d }
    ];
  };
  // Bild -> 256×256 PNG (eingepasst, transparenter Rand)
  function square(im) {
    const S = 256, c = document.createElement('canvas'); c.width = S; c.height = S;
    const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
    if (!w || !h) throw new Error('leer');
    const k = Math.min(S / w, S / h), dw = w * k, dh = h * k;
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    x.drawImage(im, (S - dw) / 2, (S - dh) / 2, dw, dh);
    return c.toDataURL('image/png');   // wirft bei fremden Bildern ohne Freigabe
  }
  function loadImg(src, cors) {
    return new Promise(function (res, rej) {
      const im = new Image();
      if (cors) im.crossOrigin = 'anonymous';
      im.onload = function () { res(im); }; im.onerror = function () { rej(new Error('Bild nicht geladen')); };
      im.src = src;
    });
  }
  SF.logoFromBlob = function (blob) {
    const u = URL.createObjectURL(blob);
    return loadImg(u).then(function (im) { URL.revokeObjectURL(u); return square(im); });
  };
  // Web-Bild in eingebettete Daten wandeln (klappt nur, wenn der Dienst es erlaubt)
  SF.logoToData = function (url) {
    if (/^data:/.test(url)) return loadImg(url).then(square);
    return fetch(url, { mode: 'cors' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.blob();
    }).then(SF.logoFromBlob).catch(function () {
      return loadImg(url, true).then(square);
    });
  };
})();
