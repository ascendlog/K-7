# K-7

Programmieren lernen mit einem kleinen Roboter in 3D: Befehle zusammensetzen, starten, zusehen.
Läuft im Browser, ohne Konto, ohne Werbung, ohne Tracking. Der Spielstand bleibt auf dem Gerät.

## Stand

- **Stufe 1 (fertig):** geführtes Tutorial, 8 Missionen, 6 Aufgaben zur Fehlersuche
- **Stufe 2:** Baumodus (eigene Level bauen)
- **Stufe 3:** Schaltzentrale mit Wenn-dann-Regeln
- **Stufe 4:** Werkstatt (K-7 ausrüsten)

## Online stellen (GitHub Pages)

1. Im Repo auf **Settings → Pages** gehen.
2. Bei **Source** "Deploy from a branch" wählen, Branch `main`, Ordner `/ (root)`, dann **Save**.
3. Nach ein paar Minuten ist die App unter `https://ascendlog.github.io/K-7/` erreichbar.

**Aufs Tablet:** Adresse in Chrome öffnen, Menü ⋮, "Zum Startbildschirm hinzufügen" bzw. "App installieren".

## Aufbau

| Datei | Inhalt |
|---|---|
| `js/levels.js` | alle Level als einfache Textkarten |
| `js/tutorials.js` | Texte und Schritte der Tutorials |
| `js/engine.js` | Spiellogik |
| `js/scene.js` | 3D-Darstellung |
| `js/main.js` | Bedienung und Menü |
| `vendor/` | [three.js](https://threejs.org) (MIT-Lizenz) |

## Lokal testen

```bash
python3 -m http.server      # dann http://localhost:8000 öffnen
node --test test/*.test.mjs # prüft, dass alle Level lösbar sind
```
