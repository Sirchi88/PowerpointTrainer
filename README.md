# Shopfloor Studio

Web-App für den wöchentlichen Shopfloor: Inhalte eingeben, Screenshots einfügen und markieren, im Browser mit animierten Übergängen präsentieren und als PowerPoint (.pptx) herunterladen.

## Starten

- **Über GitHub Pages:** die Seite im Browser öffnen (Chrome oder Edge).
- **Lokal:** `index.html` per Doppelklick öffnen. Es wird nichts installiert und kein Internet gebraucht.

## Ablauf jeden Freitag

1. **+ Neuer Shopfloor** → „Vorwoche übernehmen“ oder eine **Vorlage** (Datum ist automatisch der nächste Freitag, frei änderbar).
2. **⟳ Screenshots:** alle neuen Screenshots auf einmal hineinziehen. Sie landen der Reihe nach auf den Plätzen der Vorwoche, mit gleichem Zuschnitt und gleichen Markierungen. Einzelne Bilder lassen sich mit „↻ Ersetzen“ austauschen.
3. Links einen Themenblock wählen, rechts Punkte eintippen (Enter = nächster Punkt).
   - Optionale **Überschrift** pro Punkt (z. B. „Mehrarbeit“) steht markant über dem Text.
   - Formatieren: **fett** (Strg+B), unterstrichen (Strg+U), kursiv, Farbe rot/gelb/grün/blau über die kleine Leiste am Feld.
   - Markierung pro Punkt: → normal · ! Achtung · ✓ erledigt · i Info
   - Screenshot: Folie anklicken und **Strg+V**, oder Datei hineinziehen.
   - **✎ Markieren:** Rahmen, Kreis, Pfeil, Textmarker, Text, Zuschneiden.
   - **Kommentar auf der Folie** erscheint als Hinweis-Kasten.
4. Auslastung: Wochenwerte eintragen (Schnell-Eingabe „78 85 92 …“) → animiertes Diagramm, „Kommentar vorschlagen“ formuliert den Text.
5. Personalstatus: Gruppen + Anzahl → animierte Kennzahlen.
6. **▶ Präsentieren** (→/Leertaste/Klick weiter, ← zurück, Esc beenden) oder **⬇ PowerPoint**.

Stil (Blueprint / Tiefblau) und **❄ Weihnachtsmodus** sind pro Shopfloor wählbar.

**Vorlagen:** Unter *Sichern / Archiv* → „Als Vorlage speichern“ (z. B. „Produktionssitzung“).
**Einstellungen:** Foto für die Titelfolie (rund zuschneiden), Kapitel-Intros automatisch weiterblättern (Standard 2 s, gilt auch in der PowerPoint).
**Handy:** Die App funktioniert auch am Smartphone. Oben wählt man den Themenblock, darunter wird bearbeitet, die Vorschau folgt darunter.

## Daten

Alle Inhalte (Texte, Namen, Screenshots) werden **nur im Browser** gespeichert (IndexedDB) und nie hochgeladen. In dieses Repository gehört nur die leere App.
Unter **Sichern / Archiv** lässt sich alles als `.json` sichern und auf einem anderen PC wieder laden.

## Technik

Reines HTML/CSS/JavaScript ohne Build-Schritt. PowerPoint-Export mit [PptxGenJS](https://github.com/gitbrent/PptxGenJS) (MIT) und [JSZip](https://github.com/Stuk/jszip) (MIT/GPLv3), beide lokal unter `vendor/`. Der Export ergänzt Morph-Übergänge (PowerPoint 2019 / Microsoft 365, ältere Versionen zeigen „Verblassen“).
