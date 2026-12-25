# Optimierungsverfahren beim Machine Learning · Gradient, Lernrate, Jacobi, Hesse

Wie findet ein neuronales Netz seine Gewichte? Diese Lernsituation zeigt es als Animation: Ein Punkt läuft auf einer Fehlerlandschaft bergab. Der **Gradient** sagt, wohin. Die **Lernrate** bestimmt, wie weit. Die **Hesse-Matrix** beschreibt die Krümmung, und die **Jacobi-Matrix** steckt hinter der Backpropagation.

Erstellt für den Unterricht an der Jakob-Preh-Schule ([bsnes.de](https://www.bsnes.de)) im Fach Konzepte der KI (KoKI).

**Live-Version:** [Hier direkt anschauen](https://flowthetensor.github.io/LS-Optimierungsverfahren/) (sobald GitHub Pages aktiviert ist)

---

## Die sieben Themen

| Thema | Was man sieht | Kernaussage |
|---|---|---|
| **1 · Überblick** | Gradient, Lernrate, Jacobi, Hesse, Newton-Verfahren und die Kettenregel im Netz nebeneinander | ein Klick auf ein Feld öffnet das Thema |
| **2 · Gradient** | der Punkt schaut sich um und geht dann Schritt für Schritt bergab (3D-Fläche und Höhenkarte) | gelernt wird gegen den Gradienten |
| **3 · Lernrate** | drei Lernraten auf derselben Fehlerkurve, jeder Schritt nachgerechnet | zu klein bleibt hängen, zu groß springt hin und her |
| **4 · Jacobi-Matrix** | Kreis wird zur Ellipse (Radius per Regler), Kettenregel im Netz 2 → 3 → 3 → 1 | kein Optimierungsverfahren, sondern das Werkzeug der Backpropagation |
| **5 · Hesse-Matrix** | Rundgang über Kuppe, Sattel und Mulde; angestupste Kugeln zeigen die Krümmung | Steigung null heißt noch nicht Minimum |
| **6 · Newton-Verfahren** | Schmiegeparabel an der Fehlerkurve, darunter die Tangente an die Steigung | Parabel anlegen, zum Scheitel springen, wiederholen |
| **7 · Optimierer-Rennen** | Gradientenabstieg, Momentum, Adam und Newton auf vier Landschaften | jedes Verfahren hat Stärken und Schwächen |

## Lernrate

```
w neu = w − η · Steigung
```

| Lernrate | Startwert der Simulation | Ergebnis bei Start w = 0,35 |
|---|---|---|
| klein | η = 0,20 | bleibt im lokalen Minimum |
| passend | η = 0,85 | kommt über den Buckel ins tiefste Minimum |
| zu groß | η = 2,35 | springt zwischen den Hängen hin und her |
| eigene | 0,02 … 3 | selbst ausprobieren |

Die Werte passen nur zu dieser Kurve und diesem Startpunkt. Bei echten Netzen sind übliche Lernraten viel kleiner.

## Newton-Verfahren

```
w neu = w − Steigung / Krümmung          viele Gewichte:  w ← w − H⁻¹·∇f
```

| Kurve | Was passiert |
|---|---|
| Schiefe Schüssel | wenige Schritte bis zum Minimum, die Parabel passt immer besser |
| Parabel | ein einziger Schritt genügt |
| Zwei Täler mit Buckel | Start am Buckel: Newton landet auf dem Maximum, weil dort die Steigung auch null ist |

## Optimierer-Rennen

| Landschaft | typisches Problem |
|---|---|
| Bananental (Rosenbrock) | flacher, gebogener Talboden: der einfache Abstieg braucht Tausende Schritte |
| Lange Schüssel | Zickzack, wie bei nicht normierten Merkmalen |
| Sattelpunkt | Newton springt auf den Sattel und bleibt dort stehen |
| Zwei Täler | vom Startpunkt aus erreicht nur Momentum das tiefere Tal |

## Bedienung

| Aktion | Wirkung |
|---|---|
| **Leertaste** | anhalten / abspielen |
| **R** | von vorne |
| **→** | ein einzelner Schritt (Gradient, Lernrate, Newton, Rennen) |
| **E** | zum Ende springen (Rennen) |
| Klick auf Kurve oder Karte | anderer Startpunkt |
| Ziehen | Punkte verschieben, 3D-Flächen drehen |
| Mond / Sonne | dunkles oder helles Farbschema, gilt für alle Lernsituationen |

## Ideen für den Unterricht

- **Vorhersagen:** Animation bei Schritt 0 anhalten. Wo landen Rot, Grün und Blau? Erst zeichnen lassen, dann abspielen.
- **Nachrechnen:** Mit „Schritt“ weitergehen und die Rechnung im Kasten selbst auf Papier machen.
- **Startpunkt:** Rechts vom tiefsten Tal starten. Warum reicht dort auch die kleine Lernrate für das tiefste Minimum?
- **Sattelpunkt:** Den Punkt bei der Hesse-Matrix auf einen Sattel ziehen. Warum genügt „Steigung = 0“ nicht?
- **Newton gegen Gradientenabstieg:** Newton braucht im Bananental 6 Schritte. Warum trainiert man große Netze trotzdem nicht so? (1 Million Gewichte: Hesse-Matrix mit 1 Billion Einträgen)
- **Normieren:** Was hat die lange Schüssel mit nicht normierten Messwerten zu tun?

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html`, `style.css` | Seite und Gestaltung im Corporate Design der Schule |
| `basis.js` | gemeinsame Grundlage der KI-Lernsituationen (hier zusätzlich: Leiste kann „Thema“ statt „Beispiel“ heißen) |
| `themen.js` | die sieben Themen |
| `mathe.js` | Funktionen, Ableitungen, Verfahren, ohne p5 |
| `bausteine.js` | 3D-Fläche, Höhenlinien, Pfeile, Matrizen, Netz |
| `ui.js`, `sketch.js` | Bedienelemente, Ablauf, Zeichnen, Erklärtexte |

Lernraten ändern: Liste `LERNRATEN` in `mathe.js`. Neue Landschaft: Eintrag in `LANDSCHAFTEN` mit Funktion `f`, Gradient `g`, Hesse-Matrix `h`, Startpunkt und Lernraten.

## Lokal starten

Ordner in VS Code öffnen und `index.html` mit Live Server starten. p5.js liegt bei; ohne Internet werden Systemschriften verwendet.

## Technische Hinweise

- Alle Wege werden vorab berechnet, die Animation blättert nur. Im Rennen läuft sie nach den ersten Schritten im Zeitraffer.
- Die Landschaften sind Rechenbeispiele mit zwei Gewichten und ohne Mini-Batches. Echte Netze haben Tausende bis Milliarden Gewichte.
- Die Anregung zum Aufbau des Überblicks stammt aus einer Animation von @mathemetica (Instagram). Code, Grafik und Texte sind neu erstellt.

## Lizenz

[![CC BY 4.0](https://img.shields.io/badge/Lizenz-CC%20BY%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by/4.0/deed.de)

**Optimierungsverfahren beim Machine Learning** von **Christoph Rothaug, Jakob-Preh-Schule Bad Neustadt**, steht unter der Lizenz [Creative Commons Namensnennung 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/deed.de). Der vollständige Lizenztext steht in der Datei [`LICENSE`](LICENSE).

Du darfst das Material (Quellcode, Texte, Aufgaben und Grafiken) kopieren, weitergeben und verändern, auch kommerziell. Dafür musst du

- den Urheber nennen: *Christoph Rothaug, Jakob-Preh-Schule Bad Neustadt*,
- auf die Lizenz verlinken: <https://creativecommons.org/licenses/by/4.0/deed.de>,
- angeben, ob du etwas verändert hast.

Vorschlag für die Namensnennung: *„Optimierungsverfahren beim Machine Learning“ von Christoph Rothaug, Jakob-Preh-Schule Bad Neustadt, CC BY 4.0, https://github.com/FlowTheTensor/LS-Optimierungsverfahren*

**Ausgenommen** von dieser Lizenz sind:

| Bestandteil | Rechte |
|---|---|
| `libraries/p5.min.js` | [p5.js](https://p5js.org), GNU LGPL 2.1 |
| `assets/logo-jps.png`, `assets/logo-jps-hell.png` | Logo der Jakob-Preh-Schule – alle Rechte bei der Schule |
| Schriften Quicksand, Inter, JetBrains Mono | über Google Fonts eingebunden, SIL Open Font License 1.1 |
