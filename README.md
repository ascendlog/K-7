# K-7

Programmieren lernen mit einem kleinen Roboter in 3D: Befehle zusammensetzen, starten, zusehen.
Läuft im Browser, ohne Konto, ohne Werbung, ohne Tracking. Der Spielstand bleibt auf dem Gerät.

## Spielarten

- **Missionen:** 18 Level mit Befehlen und Schleifen
- **Fehlersuche:** 14 kaputte Programme reparieren
- **Baumodus:** eigene Level auf 7×7 Feldern bauen, die App prüft, ob sie lösbar sind (6 Speicherplätze)
- **Schaltzentrale:** 14 Aufträge mit Wenn-dann-Regeln
- **Werkstatt:** 14 Aufträge mit Sprungdüse, Greifer und Laser

Jede Spielart beginnt beim ersten Mal mit einem kurzen Tutorial (wiederholbar über **?**).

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
| `js/engine.js` | Spiellogik und Prüfung, ob ein Level lösbar ist |
| `js/build.js` | Baumodus |
| `js/scene.js` | 3D-Darstellung |
| `js/main.js` | Bedienung und Menü |
| `vendor/` | [three.js](https://threejs.org) (MIT-Lizenz) |

## Lokal testen

```bash
python3 -m http.server      # dann http://localhost:8000 öffnen
node --test test/*.test.mjs # prüft, dass alle Level lösbar sind
```
