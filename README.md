# Shopfloor Studio

Web-App für den wöchentlichen Shopfloor: Inhalte eingeben, Screenshots einfügen und markieren, im Browser mit animierten Übergängen präsentieren und als PowerPoint (.pptx) herunterladen.

## Starten

- **Über GitHub Pages:** die Seite im Browser öffnen (Chrome oder Edge).
- **Lokal:** `index.html` per Doppelklick öffnen. Es wird nichts installiert und kein Internet gebraucht.

## Ablauf jeden Freitag

1. **+ Neuer Shopfloor** → „Vorwoche übernehmen“ (Datum ist automatisch der nächste Freitag, frei änderbar).
2. Links einen Themenblock wählen, rechts Punkte eintippen (Enter = nächster Punkt).
   - Markierung pro Punkt: → normal · ! Achtung · ✓ erledigt · i Info
   - Screenshot: Folie anklicken und **Strg+V**, oder Datei hineinziehen.
   - **✎ Markieren:** Rahmen, Kreis, Pfeil, Textmarker, Text, Zuschneiden.
   - **Kommentar auf der Folie** erscheint als Hinweis-Kasten.
3. Auslastung: Wochenwerte eintragen (Schnell-Eingabe „78 85 92 …“) → animiertes Diagramm, „Kommentar vorschlagen“ formuliert den Text.
4. Personalstatus: Gruppen + Anzahl → animierte Kennzahlen.
5. **▶ Präsentieren** (→/Leertaste/Klick weiter, ← zurück, Esc beenden) oder **⬇ PowerPoint**.

Stil (Blueprint / Tiefblau) und **❄ Weihnachtsmodus** sind pro Shopfloor wählbar.

## Daten

Alle Inhalte (Texte, Namen, Screenshots) werden **nur im Browser** gespeichert (IndexedDB) und nie hochgeladen. In dieses Repository gehört nur die leere App.
Unter **Sichern / Archiv** lässt sich alles als `.json` sichern und auf einem anderen PC wieder laden.

## Technik

Reines HTML/CSS/JavaScript ohne Build-Schritt. PowerPoint-Export mit [PptxGenJS](https://github.com/gitbrent/PptxGenJS) (MIT) und [JSZip](https://github.com/Stuk/jszip) (MIT/GPLv3), beide lokal unter `vendor/`. Der Export ergänzt Morph-Übergänge (PowerPoint 2019 / Microsoft 365, ältere Versionen zeigen „Verblassen“).
