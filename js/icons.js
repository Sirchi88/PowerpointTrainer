/* Linien-Symbole (24x24, nur Striche) – werden in der Präsentation "gezeichnet". */
window.SF = window.SF || {};
SF.ICONS = {
  flag:      { label: 'Start / Einleitung', d: 'M5 21V4M5 4h11l-2 4 2 4H5' },
  broom:     { label: 'Ordnung & Sauberkeit', d: 'M14.5 3.5l-4.2 7.3M8.2 9.6l5.2 3-1.1 2.1c-.9 1.6-1.6 3.6-1.8 5.8l-7.2-4.2c1.8-1.2 3.2-2.8 4.1-4.4zM6.6 15.7l-1.4 2.4M9.2 17.2l-1.1 2.2' },
  sparkle:   { label: 'Sauber / Glanz', d: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z' },
  clock:     { label: 'Arbeitszeit / Situation', d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2' },
  calendar:  { label: 'Kalender', d: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M8 14h2M14 14h2M8 17h2' },
  chart:     { label: 'Auslastung / Programm', d: 'M4 20h16M6 20v-6M10 20V9M14 20v-8M18 20V5' },
  trend:     { label: 'Trend', d: 'M3 17l6-6 4 4 8-8M15 7h6v6' },
  folder:    { label: 'Projekte', d: 'M3 7h6l2 2h10v10H3zM3 7V5h6' },
  cabinet:   { label: 'Schaltschrank', d: 'M5 3h14v18H5zM12 3v18M8.5 10v3M15.5 10v3M7 21v1M17 21v1' },
  bolt:      { label: 'Elektro', d: 'M13 2L5 13h6l-1 9 8-11h-6z' },
  helmet:    { label: 'Arbeitssicherheit', d: 'M3 17h18M4 17a8 8 0 0 1 16 0M12 9V6M9 9.5V7M15 9.5V7M3 17v2h18v-2' },
  shield:    { label: 'Sicherheit', d: 'M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6zM8.5 12l2.5 2.5 4.5-5' },
  org:       { label: 'Organisation / Struktur', d: 'M9 3h6v4H9zM3 17h6v4H3zM15 17h6v4h-6zM12 7v5M6 17v-5h12v5' },
  users:     { label: 'Personal', d: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.6-3.6 3.2-6 6.5-6s5.9 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14c2 .7 3.2 2.8 3.5 6' },
  userplus:  { label: 'Externe / Neu', d: 'M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3.5 20c.6-3.6 3.2-6 6.5-6 1.5 0 2.8.5 3.9 1.3M18 14v6M15 17h6' },
  bulb:      { label: 'Verbesserung / Idee', d: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.3 1 2.1h5c0-.8.4-1.6 1-2.1A6 6 0 0 0 12 3z' },
  info:      { label: 'Allgemeines', d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5v.5' },
  megaphone: { label: 'Ankündigung', d: 'M3 10v4h3l7 4V6L6 10zM16 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11' },
  wrench:    { label: 'Instandhaltung', d: 'M14.5 6.5a4 4 0 0 0 5 5L21 13l-8 8-2-2 6.5-6.5M14.5 6.5L13 5l-8 8 6 6M14.5 6.5L18 3' },
  gear:      { label: 'Technik / Prozess', d: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1' },
  truck:     { label: 'Lieferung', d: 'M2 6h12v10H2zM14 10h4l3 3v3h-7M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z' },
  target:    { label: 'Ziele', d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01' },
  check:     { label: 'Erledigt', d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12.5l2.7 2.7L16.5 9' },
  alert:     { label: 'Achtung', d: 'M12 3l10 18H2zM12 10v5M12 18v.01' },
  star:      { label: 'Stern / Highlight', d: 'M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z' },
  tree:      { label: 'Weihnachten', d: 'M12 2l1 2-1 .5-1-.5zM12 5l5 6h-3l4 5h-3l3 4H6l3-4H6l4-5H7zM12 20v2' },
  gift:      { label: 'Geschenk', d: 'M3 9h18v4H3zM5 13h14v8H5zM12 9v12M12 9C10 5 7 5 7 7s3 2 5 2c2 0 5 0 5-2s-3-2-5 2' },
  heart:     { label: 'Team / Danke', d: 'M12 20s-8-4.6-8-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.8C20 15.4 12 20 12 20z' },
  chat:      { label: 'Fragen / Feedback', d: 'M4 5h16v11H9l-5 4zM8 10h8M8 13h5' }
};

SF.icon = function (name, cls) {
  const ic = SF.ICONS[name] || SF.ICONS.info;
  return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="' + ic.d + '"/></svg>';
};

/* Symbol als PNG rendern (für den PowerPoint-Export). */
SF.iconPng = function (name, color, size) {
  size = size || 256;
  const ic = SF.ICONS[name] || SF.ICONS.info;
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24"><path d="' + ic.d +
    '" fill="none" stroke="' + color + '" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  return new Promise(function (res) {
    const img = new Image();
    img.onload = function () {
      const c = document.createElement('canvas'); c.width = c.height = size;
      c.getContext('2d').drawImage(img, 0, 0, size, size);
      res(c.toDataURL('image/png'));
    };
    img.onerror = function () { res(null); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
};
