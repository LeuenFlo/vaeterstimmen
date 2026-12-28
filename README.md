# Väterstimmen

Das Neue Testament, Vers für Vers mit deutschen Auszügen der Kirchenväter. Online unter https://leuenflo.github.io/vaeterstimmen/. Eine statische Webseite ohne Server, die fertige Seite liegt in `docs/`. Gestaltung und Richtlinien: [GESTALTUNG.md](GESTALTUNG.md).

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
| `docs/d/<buch>-<kapitel>.json` | Väterstellen des Kapitels als Auszüge |
| `docs/t/<n>.json` | lange Fassungen für „Im Zusammenhang“ |
| `docs/<buch>/<kapitel>/index.html` | fertige Seite je Kapitel, ebenso `autor/…` |
| `docs/app.js`, `docs/stil.css`, `docs/sw.js` | Bedienung, Gestaltung, Offline-Speicher. Von Hand bearbeiten |
| `werkzeug/bauen.py` | erzeugt die Daten neu aus den Quellen |
| `werkzeug/seiten.mjs` | erzeugt die HTML-Seiten. Nach jeder Änderung an Daten, Stil oder Skript ausführen: `node werkzeug/seiten.mjs` |

Felder einer Stelle: `a` Autor (Zeile in `autoren.json`), `w` Werk, `k` Kapitel, `u` Link, `g` 1 = Werk legt dieses Buch aus, `p` Nummer der langen Fassung, `v` Liste aus `[Vers, Auszug, Beginn, Markierung von, Markierung bis, gekürzt, Rang]`.

## Quellen und Lizenzen

- **Leonberger Bibel (NA28)**, © 2017 verlag causa mundi, CC BY-NC-ND 4.0, Text unverändert.
- **The Greek New Testament: SBL Edition**, © 2010 Society of Biblical Literature and Logos Bible Software, CC BY 4.0, Apparatzeichen entfernt.
- **Väterstellen**: [Die ersten Christen](https://erste-christen.de), [nico-ht/kirchenvaeter-werke](https://github.com/nico-ht/kirchenvaeter-werke), Stand 2026-12-27, CC BY-NC-SA 4.0. Nach Versen geordnet und gekürzt, die bearbeiteten Daten stehen unter derselben Lizenz.
- **Schriften**: Marcellus, Instrument Sans, Gentium Book Plus, SIL Open Font License 1.1.

Wegen dieser Lizenzen ist nur nicht kommerzielle Nutzung erlaubt.

Lebensdaten und Kurzbeschreibungen der Autoren sind ergänzt und nicht einzeln geprüft.
