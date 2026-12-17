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
  chat:      { label: 'Fragen / Feedback', d: 'M4 5h16v11H9l-5 4zM8 10h8M8 13h5' },
  list:      { label: 'Liste / Agenda', d: 'M8 3.5h8v3H8zM6 5H4.5v16h15V5H18M8 11h8M8 14.5h8M8 18h5' },
  next:      { label: 'Kommend / Weiter', d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM7 12h9.5M13 8l4 4-4 4' },
  gauge:     { label: 'Quote / Tacho', d: 'M3 16.5a9 9 0 1 1 18 0M12 16.5l4.5-5.5M5.5 16.5h1M17.5 16.5h1M12 7.5v1M7.2 9.6l.7.7M16.8 9.6l-.7.7M10 20h4' },
  support:   { label: 'Arbeitsvorbereitung / Support', d: 'M4 14v-2a8 8 0 0 1 16 0v2M3.5 14h3v5h-3zM17.5 14h3v5h-3zM20 19c0 1.7-1.8 2.5-4.5 2.5H13M9 9.5h6M9 12h4' },
  leader:    { label: 'Führungskräfte', d: 'M8 8.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM2.5 21v-2.5a5.5 5.5 0 0 1 11 0V21M8 13l1 1.6-1 3.2-1-3.2zM16 8l5-2.5v7L16 10zM16 8h-1.2v2H16' },
  robot:     { label: 'Mechanik / Aufbauzelle', d: 'M3 21h9M5 21v-2.5h5V21M7.5 18.5l3-7.5M10.5 11l6.5-3.5M10.5 11a1.4 1.4 0 1 0 0-.01M17 7.5l2.5 2.5M17 7.5l1-3.5M19.5 10l2-1M18 4l2 .5' },
  desk:      { label: 'Bedienpult', d: 'M3 12h18l-2.5-7h-13zM4.5 12v8M19.5 12v8M7.5 8h3M13 8h1M16 8h1M7 16h10M9 9.5h1.5' },
  wiring:    { label: 'Verdrahten', d: 'M2.5 18.5c4 0 4.5-7 9-7s4.5 7 9 7M17 11.5V8M21 11.5V8M16 8h6V5.5h-6zM19 5.5V3M2.5 15.5v6' },
  lent:      { label: 'Ausgeliehen', d: 'M9 8.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM3 21v-2.5a6 6 0 0 1 9.5-4.9M15 18h7M19 15l3 3-3 3' },
  growth:    { label: 'Qualifizierung', d: 'M8 8.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM2.5 21v-2.5a5.5 5.5 0 0 1 9-4.3M14 20l7-7M16 13h5v5' },
  apprentice:{ label: 'Azubi / Lernen', d: 'M12 7.5a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6zM3.5 11.5l8.5 2.8 8.5-2.8V20l-8.5 2.8L3.5 20zM12 14.3v8.5' },
  factory:   { label: 'Firma / Dienstleister', d: 'M2 21h20M3 21V11l5 3v-3l5 3v-3l5 3V4h3v17M6 17.5h2M11 17.5h2M16 17.5h2M18 4c.5-1.2 1.5-1.8 3-2' },
  handgear:  { label: 'Service', d: 'M2 14.5h3.5l3.5 2h5a1.5 1.5 0 0 0 0-3h-3M5.5 21l2.5-1.5h6.5l6.5-4.2a1.5 1.5 0 0 0-1.8-2.3L15 15M18 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM18 2v1.2M18 10.8V12M14.5 7h1.2M20.3 7h1.2' },
  recruit:   { label: 'Personaldienstleister', d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 1v4M12 19v4M1 12h4M19 12h4M12 12a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6zM8.3 16.5a3.7 3.7 0 0 1 7.4 0' },
  mop:       { label: 'Wischmopp', d: 'M15 2.5l-4.5 11M7.5 12.5l6.5 2.6M7.5 12.5l-3 7.5h11.5l-2-4.9M7 20l1.5-4M10.5 20l1-3.2M14 20l-.2-2.4' },
  traffic:   { label: 'Ampel / Bewertung', d: 'M8 2.5h8v19H8zM12 7.5a1.8 1.8 0 1 0 0-.01M12 12a1.8 1.8 0 1 0 0-.01M12 16.5a1.8 1.8 0 1 0 0-.01M8 5H5.5M8 10H5.5M18.5 5H16M18.5 10H16' }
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
