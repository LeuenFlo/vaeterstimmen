# Gestaltung: Richtlinien, Vorbilder, Werkzeuge

Gesammelt am 28. Dezember 2026. Rechts steht, was die Seite daraus macht.

| Richtlinie | Umsetzung |
| --- | --- |
| [Core Web Vitals](https://web.dev/articles/defining-core-web-vitals-thresholds): LCP bis 2,5 s, INP bis 200 ms, CLS bis 0,1 | Jedes Kapitel ist fertiges HTML, Stimmen laden danach |
| [WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/): Ziele ab 24 × 24 px, sichtbarer Fokus, Ziehen nie als einziger Weg | Ziele meist 44 px, nichts muss gezogen werden |
| [Apple Design Tips](https://developer.apple.com/design/tips): Ziele ab 44 × 44 pt | Hauptmenü unten am Handy, in Daumennähe |
| [Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines): Zustand in der Adresse, echte Links, wenig und abbrechbare Bewegung | Vers und Autor stehen in der Adresse, Bewegung nur als Antwort auf eine Handlung |
| [Dark Mode, Nielsen Norman Group](https://www.nngroup.com/topic/readability/): Nutzer denken dabei ans System | Folgt dem System, lässt sich aber umstellen |
| [CSS Wrapped 2026](https://chrome.dev/css-wrapped-2026/) | View Transitions, Popover, `:has()`, `light-dark()`, `text-wrap: pretty` |

## Leiser Rand

- Der Lesetext steht allein, am Rand liegt je Stimme ein Punkt.
- Kommentarstellen (Werke zu diesem Buch, Feld `g`) stehen vor Rückgriffen (der Vers in einem anderen Werk). Am Rand sind sie kräftig und blass, auf den Jahrhunderten voll und leer. Rückgriffe sind eingeklappt, sobald es im Jahrhundert eine Kommentarstelle gibt. Getrennt wird je Stelle: Wer beides hat, steht zweimal. Punkte zählen Väter, die Zahlen darunter Stellen.
- Ein Vers öffnet direkt seinen Überblick. Der Vers gleitet an seinen Platz, dieselben Punkte wandern auf ihre Jahrhunderte (gut 0,6 s).
- Zurück bewegt sich nichts: Der Vers erscheint zuerst, der Text ringsum folgt.
- Schritt für Schritt: Bibeltext, dann der Vers in der Mitte und links nur die Jahrhunderte mit ihren Punkten, dann ein Jahrhundert mit Vätern und Werken, dann eine Stimme im ganzen Kapitel. Erst jetzt rückt der Vers nach oben. Die Stelle zum Vers ist golden, der Text davor und danach blasser.
- „Nur Text“ blendet den Baum aus. Am Handy ist der Baum die Übersicht und der Text eine eigene Ansicht.
- Werke lesen sich im selben Aufbau: links die Kapitel, rechts der Text.
- Die Startseite ist ein Regal: 27 gleiche Felder in zwei Reihen, die genau einen Bildschirm füllen. Am Handy eine scrollbare Liste mit großen Zeilen.
- Beim ersten Besuch der Startseite kommt zuerst eine Einladung zum Film, genau einen Bildschirm groß. Er startet nur auf Klick, wird vorher nicht geladen und führt am Ende von selbst zu den Büchern. Danach steht er unten auf der Startseite. Wer direkt bei einem Kapitel ankommt, wird nicht aufgehalten.
- Ein Buch wächst beim Antippen zur Seite mit einem Feld je Kapitel. Bücher mit nur einem Kapitel öffnen direkt den Text.
- „Väter“ öffnet neun Spalten, eine je Jahrhundert, gefüllt mit einem Punkt pro Stimme, am Handy neun Zeilen. Ein Tipp öffnet nur dieses Jahrhundert, je Vater ein Feld.
- Der Kopf ist der Pfad: Buch, Kapitel, Vers. Jedes Feld führt eine Ebene zurück. Am Handy stehen dort nur ein Pfeil zurück und die Stelle.
- „Als PDF“ steht leise unter den Zahlen eines Verses. Ein Klick öffnet den Bericht mit allen Stellen in einem neuen Tab, Kommentarstellen zuerst. Er entsteht im Browser (`docs/bericht.js`, PDFKit in `docs/pdf/`), ab 31 Stellen mit einem statt zwei Sätzen Umgebung.
- Links und rechts vom Text liegen das vorige und das nächste Kapitel, am Handy als Pfeile im Kopf.
- Unter dem geöffneten Vers steht klein die Ausgabe, mit Griechisch auch SBLGNT. Ein Klick führt zu den Quellen mit allen Lizenzen.
- Das i beim griechischen Text erklärt in einem Fenster kurz den SBLGNT und die Unterschiede zu Nestle-Aland. Derselbe Text steht auf der Quellenseite.
- Wer am Gerät Bewegung reduziert, bekommt keine Übergänge.

Vorbilder: Sefaria (Vers antippen, Kommentare dazu), NeuBible (Ruhe und Typografie), Reader's Bibles (Text ohne Ablenkung).

## Prüfen

- Tempo, Zugänglichkeit, Auffindbarkeit: `npx lighthouse <Adresse>`
- Zugänglichkeit im Detail: [axe-core](https://github.com/dequelabs/axe-core), Regeln bis WCAG 2.2 AA
- Beides ersetzt keinen Test mit echten Menschen.

## Eigener Stil

Linien teilen die Fläche, sonst nichts: keine Karten, keine Schatten, keine runden Ecken. Dunkle Linien trennen Bereiche, helle trennen Einträge. Ein Punkt steht immer für einen Autor, Gold immer für „hier bist du“. Bücher und Kapitel sind in den Logofarben gefüllt, in 21 feinen Tönen von Weiß über Glas bis Lapis: je kräftiger, desto mehr Väter pro Vers (Bücher: ab 20 volles Lapis; Kapitel: verglichen im eigenen Buch, das stärkste ist volles Lapis). Farben: Glas, Lapis und Gold. Schriften: Marcellus nach römischen Inschriften, Gentium für deutschen und griechischen Lesetext, Instrument Sans für die Bedienung.
