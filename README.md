# Väterstimmen

Das Neue Testament, Vers für Vers mit den Kirchenvätern auf Deutsch, dazu alle ihre Werke zum Lesen. Online unter https://vaeterstimmen.ch/. Eine statische Webseite ohne Server, die fertige Seite liegt in `docs/`. Gestaltung und Richtlinien: [GESTALTUNG.md](GESTALTUNG.md).

## Veröffentlichen mit GitHub Pages

*Settings → Pages → Deploy from a branch → `main`, Ordner `/docs`.* Im kostenlosen GitHub-Tarif muss das Repository dafür öffentlich sein (*Settings → General → Danger Zone → Change visibility*).

## Lokal ansehen

```
python3 -m http.server -d docs
```

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `docs/buecher.json` | 27 Bücher, je Kapitel Verszahl und Autoren pro Vers |
| `docs/autoren.json` | Autoren mit Todesjahr, Sprache, Verszahl je Kapitel |
| `docs/b/<buch>.json` | Bibeltext deutsch und griechisch, Zahl der Autoren je Vers |
| `docs/v/<buch>-<kapitel>.json` | Väterstellen des Kapitels, nur Verweise und kurze Sätze |
| `docs/k/<n>.json`, `docs/kapitel.json` | alle Kapitel der Väter in Paketen, und welches Paket bei welchem Kapitel beginnt |
| `docs/a/<autor>.json` | Werke eines Autors: `[Sammlung, Werk, erstes Kapitel, Kapiteltitel, Link]` |
| `docs/w/<buch>-<kapitel>.json` | Suchtext zu `v`, gleiche Reihenfolge |
| `werkzeug/vorstellungen.txt` | längere Vorstellungen, abgeglichen mit Wikipedia: `Name|Artikel|Text` |
| `docs/<buch>/<kapitel>/index.html` | fertige Seite je Kapitel, ebenso `<buch>/`, `autoren/` und `autor/…` |
| `docs/app.js`, `docs/stil.css`, `docs/sw.js` | Bedienung, Gestaltung, Offline-Speicher. Von Hand bearbeiten |
| `docs/film/` | der Film zur Einladung auf der Startseite: `film.mp4`, `film-klein.mp4` fürs Handy, zwei Standbilder. Der Browser merkt sich unter `vs.film`, dass er vorgeschlagen wurde |
| `werkzeug/bauen.py` | erzeugt die Daten neu aus den Quellen |
| `werkzeug/na28.py` | zieht aus dem Apparat des SBLGNT alle Abweichungen von NA28 nach `na28.json`: für die Liste `na28/` und das Schild am griechischen Wort im geöffneten Vers |
| `werkzeug/seiten.mjs` | erzeugt die HTML-Seiten. Nach jeder Änderung an Daten, Stil oder Skript ausführen: `node werkzeug/seiten.mjs` |

Felder einer Stelle: `a` Autor (Zeile in `autoren.json`), `w` Werk, `k` Kapitel, `u` Link, `g` 1 = Werk legt dieses Buch aus, `i` Nummer des Kapitels, `p` Absatz, `n` und `j` Werk und Kapitel beim Autor, `v` Liste aus `[Vers, Markierung von, bis, Rang, kurzer Satz]`.

Quellen für `bauen.py`: `git clone https://github.com/nico-ht/kirchenvaeter-werke werkzeug/quellen/vaeter` und `git clone https://github.com/LogosBible/SBLGNT werkzeug/quellen/sblgnt`.

## Quellen und Lizenzen

- **Leonberger Bibel (NA28)**, © 2017 verlag causa mundi, CC BY-NC-ND 4.0, Text unverändert.
- **The Greek New Testament: SBL Edition**, © 2010 Society of Biblical Literature and Logos Bible Software, CC BY 4.0, Apparatzeichen entfernt.
- **Väterstellen**: [Die ersten Christen](https://erste-christen.de), [nico-ht/kirchenvaeter-werke](https://github.com/nico-ht/kirchenvaeter-werke), Stand 2026-12-27, CC BY-NC-SA 4.0. Nach Versen und Werken geordnet, Fußnoten mit Bibelstellen weggelassen, die bearbeiteten Daten stehen unter derselben Lizenz.
- **Schriften**: Marcellus, Instrument Sans, Gentium Book Plus, SIL Open Font License 1.1.

Wegen dieser Lizenzen ist nur nicht kommerzielle Nutzung erlaubt.

Lebensdaten und Kurzbeschreibungen der Autoren sind ergänzt und nicht einzeln geprüft. Die Texte in `vorstellungen.txt` sind mit den genannten Wikipedia-Artikeln abgeglichen (Stand April 2025).

## Übersetzungen

Voreingestellt ist die Menge 1939 (`STD` in `docs/app.js`, `werkzeug/seiten.mjs` und `werkzeug/bibeln.py`), ihr Text steht direkt in `docs/b/`. In den Einstellungen stehen auch Leonberger, Zürcher 1931, Elberfelder 1905, Luther 1912 und die Vulgata Clementina zur Wahl. Ihre Texte liegen in `docs/u/<Übersetzung>/<Buch>.json` und entstehen mit `werkzeug/bibeln.py`; dort stehen auch die Quellen. Abweichende Verszählungen sind an die Leonberger angepasst, damit die Väter beim richtigen Vers stehen.
