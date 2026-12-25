// =============================================================================
//  mathe.js – Funktionen, Ableitungen und Optimierungsverfahren (ohne p5)
// =============================================================================

// --- Gradient: eine schräg liegende Schüssel ----------------------------------
const SCHUESSEL = {
  bereich: 2.2,
  f: (x, y) => 0.3 * x * x + 0.55 * y * y + 0.25 * x * y,
  g: (x, y) => [0.6 * x + 0.25 * y, 1.1 * y + 0.25 * x],
};

// --- Hesse: Fläche mit Kuppe, Mulde und zwei Sattelpunkten ----------------------
const KOPPLUNG = 0.18;
const WELLE = {
  bereich: 1.75,
  f: (x, y) => (x * x * x) / 3 - x + (y * y * y) / 3 - y + KOPPLUNG * x * y,
  g: (x, y) => [x * x - 1 + KOPPLUNG * y, y * y - 1 + KOPPLUNG * x],
  h: (x, y) => [
    [2 * x, KOPPLUNG],
    [KOPPLUNG, 2 * y],
  ],
};

// Eigenwerte (λ₁ ≤ λ₂) und Eigenvektoren einer symmetrischen 2×2-Matrix
function eigen2(m) {
  const mitte = (m[0][0] + m[1][1]) / 2;
  const d = Math.hypot((m[0][0] - m[1][1]) / 2, m[0][1]);
  const winkel2 = 0.5 * Math.atan2(2 * m[0][1], m[0][0] - m[1][1]); // zum größeren Eigenwert
  return {
    werte: [mitte - d, mitte + d],
    vektoren: [
      [-Math.sin(winkel2), Math.cos(winkel2)],
      [Math.cos(winkel2), Math.sin(winkel2)],
    ],
  };
}

// Art der Krümmung an einer Stelle
function kruemmungsArt(werte) {
  if (werte[1] < 0) {
    return "kuppe";
  }
  if (werte[0] > 0) {
    return "mulde";
  }
  return "sattel";
}

// Newton-Schritt −H⁻¹·∇f
function newtonSchritt(g, h) {
  const det = h[0][0] * h[1][1] - h[0][1] * h[1][0];
  if (Math.abs(det) < 1e-12) {
    return null;
  }
  return [-(h[1][1] * g[0] - h[0][1] * g[1]) / det, -(h[0][0] * g[1] - h[1][0] * g[0]) / det];
}

function stationaer(fn, x, y) {
  for (let i = 0; i < 40; i++) {
    const s = newtonSchritt(fn.g(x, y), fn.h(x, y));
    x += s[0];
    y += s[1];
  }
  return [x, y];
}

const STATIONAER = [
  { art: "kuppe", name: "lokales Maximum", p: stationaer(WELLE, -1, -1) },
  { art: "mulde", name: "lokales Minimum", p: stationaer(WELLE, 1, 1) },
  { art: "sattel", name: "Sattelpunkt", p: stationaer(WELLE, 1, -1) },
  { art: "sattel", name: "Sattelpunkt", p: stationaer(WELLE, -1, 1) },
];

// --- Jacobi: Abbildung der Ebene in die Ebene -----------------------------------
const ABBILDUNG = {
  bereich: 1.5,
  F: (x, y) => [x + 0.45 * Math.sin(1.3 * y), y + 0.2 * x * x],
  J: (x, y) => [
    [1, 0.585 * Math.cos(1.3 * y)],
    [0.4 * x, 1],
  ],
};

function matVek(m, v) {
  return m.map((z) => z.reduce((s, a, i) => s + a * v[i], 0));
}

function matMal(a, b) {
  return a.map((z) => b[0].map((_, j) => z.reduce((s, v, k) => s + v * b[k][j], 0)));
}

// größter Abstand zwischen F(Kreis) und der linearen Näherung J(Kreis)
function groessteLuecke(x, y, r) {
  const m = ABBILDUNG.F(x, y);
  const J = ABBILDUNG.J(x, y);
  let max = 0;
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * 2 * Math.PI;
    const d = [r * Math.cos(a), r * Math.sin(a)];
    const p = ABBILDUNG.F(x + d[0], y + d[1]);
    const l = matVek(J, d);
    max = Math.max(max, Math.hypot(p[0] - m[0] - l[0], p[1] - m[1] - l[1]));
  }
  return max;
}

// --- kleines Netz 2 → 3 → 3 → 1 (tanh) für die Kettenregel -----------------------
const NETZ = {
  W1: [
    [0.9, -0.5],
    [-0.4, 0.8],
    [0.6, 0.7],
  ],
  W2: [
    [0.8, -0.6, 0.3],
    [-0.5, 0.9, 0.4],
    [0.2, 0.5, -0.9],
  ],
  v: [[0.9, -0.7, 0.8]],
};

function netzRechnen(x) {
  const h1 = matVek(NETZ.W1, x).map(Math.tanh);
  const h2 = matVek(NETZ.W2, h1).map(Math.tanh);
  const y = matVek(NETZ.v, h2).map(Math.tanh);
  const mitAbl = (W, h) => W.map((z, i) => z.map((w) => w * (1 - h[i] * h[i])));
  const J1 = mitAbl(NETZ.W1, h1);
  const J2 = mitAbl(NETZ.W2, h2);
  const Jy = mitAbl(NETZ.v, y);
  return { x, h1, h2, y, J1, J2, Jy, gesamt: matMal(matMal(Jy, J2), J1) };
}

// =============================================================================
//  Landschaften für das Optimierer-Rennen
//  lr: passende Lernrate je Verfahren (bei „passend ×1“)
// =============================================================================
const LANDSCHAFTEN = {
  banane: {
    name: "Bananental (Rosenbrock)",
    x: [-2, 2],
    y: [-3.6, 3],
    f: (x, y) => (1 - x) * (1 - x) + 100 * (y - x * x) * (y - x * x),
    g: (x, y) => [-2 * (1 - x) - 400 * x * (y - x * x), 200 * (y - x * x)],
    h: (x, y) => [
      [2 - 400 * y + 1200 * x * x, -400 * x],
      [-400 * x, 200],
    ],
    start: [-1.2, 1],
    minima: [[1, 1]],
    lr: { gd: 0.001, momentum: 0.0004, adam: 0.03 },
    stufen: [0.5, 2, 6, 16, 40, 90, 180, 340, 600, 1000, 1600, 2500],
    text: "Das Tal ist schnell gefunden, aber sein Boden ist fast eben und gebogen. Der einfache Abstieg kriecht hier in winzigen Schritten.",
  },
  schuessel: {
    name: "Lange Schüssel",
    x: [-2.2, 2.2],
    y: [-1.6, 1.6],
    f: (x, y) => 0.5 * (x * x + 20 * y * y),
    g: (x, y) => [x, 20 * y],
    h: () => [
      [1, 0],
      [0, 20],
    ],
    start: [-1.9, 1.1],
    minima: [[0, 0]],
    lr: { gd: 0.085, momentum: 0.02, adam: 0.12 },
    stufen: [0.1, 0.4, 1, 2, 3.5, 5.5, 8, 11, 15, 20, 26],
    text: "In einer Richtung steil, in der anderen flach. So sieht der Fehler aus, wenn die Merkmale nicht normiert sind. Der Abstieg läuft im Zickzack.",
  },
  sattel: {
    name: "Sattelpunkt",
    x: [-2, 2],
    y: [-1.8, 1.8],
    f: (x, y) => 0.5 * x * x - 0.5 * y * y + 0.25 * y * y * y * y,
    g: (x, y) => [x, y * y * y - y],
    h: (x, y) => [
      [1, 0],
      [0, 3 * y * y - 1],
    ],
    start: [1.6, 0.02],
    minima: [
      [0, 1],
      [0, -1],
    ],
    lr: { gd: 0.15, momentum: 0.05, adam: 0.06 },
    stufen: [-0.22, -0.15, -0.08, 0, 0.1, 0.25, 0.5, 0.85, 1.3, 1.9],
    text: "In der Mitte ist die Steigung null, aber dort ist kein Minimum. Das Newton-Verfahren springt genau dorthin und bleibt hängen.",
  },
  taeler: {
    name: "Zwei Täler",
    x: [-2, 2],
    y: [-1.6, 1.6],
    f: (x, y) => 0.25 * x * x * x * x - 0.5 * x * x + 0.15 * x + 0.5 * y * y,
    g: (x, y) => [x * x * x - x + 0.15, y],
    h: (x) => [
      [3 * x * x - 1, 0],
      [0, 1],
    ],
    start: [1.8, 1.2],
    minima: [[-1.0671, 0]],
    lokal: [[0.9149, 0]],
    lr: { gd: 0.15, momentum: 0.06, adam: 0.08 },
    stufen: [-0.38, -0.3, -0.2, -0.1, 0, 0.12, 0.3, 0.6, 1, 1.6, 2.4],
    text: "Rechts liegt nur ein lokales Minimum, links das tiefere. Wer rechts startet, kann dort hängen bleiben. Mit Schwung geht es manchmal weiter.",
  },
};

const VERFAHREN = {
  gd: { name: "Gradientenabstieg", formel: "x ← x − η·∇f" },
  momentum: { name: "Momentum", formel: "v ← 0,9·v − η·∇f ;  x ← x + v" },
  adam: { name: "Adam", formel: "Schwung + eigene Schrittweite je Gewicht" },
  newton: { name: "Newton-Verfahren", formel: "x ← x − H⁻¹·∇f" },
};

const MAX_SCHRITTE = 40000;
const ZIEL_ABSTAND = 0.01;

// rechnet ein Verfahren komplett durch und liefert alle Punkte
//  status: "ziel" | "lokal" | "sattel" | "weg" (divergiert) | "ende" (Schrittgrenze)
function optimiere(land, art, start, faktor) {
  const xs = [start[0]];
  const ys = [start[1]];
  let [x, y] = start;
  let v = [0, 0];
  let m = [0, 0];
  let q = [0, 0];
  const eta = art === "newton" ? 1 : land.lr[art] * faktor;
  const nahe = (liste) => (liste || []).some((p) => Math.hypot(x - p[0], y - p[1]) < ZIEL_ABSTAND);
  let status = "ende";
  let ruhig = 0;
  for (let k = 1; k <= MAX_SCHRITTE; k++) {
    const g = land.g(x, y);
    let s;
    if (art === "gd") {
      s = [-eta * g[0], -eta * g[1]];
    } else if (art === "momentum") {
      v = [0.9 * v[0] - eta * g[0], 0.9 * v[1] - eta * g[1]];
      s = v;
    } else if (art === "adam") {
      m = m.map((a, i) => 0.9 * a + 0.1 * g[i]);
      q = q.map((a, i) => 0.999 * a + 0.001 * g[i] * g[i]);
      const m1 = 1 - Math.pow(0.9, k);
      const q1 = 1 - Math.pow(0.999, k);
      s = m.map((a, i) => (-eta * (a / m1)) / (Math.sqrt(q[i] / q1) + 1e-8));
    } else {
      s = newtonSchritt(g, land.h(x, y));
      if (!s) {
        status = "sattel";
        break;
      }
    }
    x += s[0];
    y += s[1];
    if (!isFinite(x) || !isFinite(y) || Math.hypot(x, y) > 1e3) {
      status = "weg";
      break;
    }
    xs.push(x);
    ys.push(y);
    // am Ziel, wenn der Punkt mehrere Schritte lang dort bleibt (Schwung!)
    const steil = Math.hypot(...land.g(x, y));
    const still = Math.hypot(s[0], s[1]) < 0.002;
    if (nahe(land.minima) && still) {
      status = "ziel";
      break;
    }
    if (nahe(land.lokal) && still) {
      status = "lokal";
      break;
    }
    // steht still, obwohl kein Minimum in der Nähe ist
    ruhig = steil < 1e-9 ? ruhig + 1 : 0;
    if (ruhig > 3) {
      status = "sattel";
      break;
    }
  }
  // Punkte zum Zeichnen: nur wo sich sichtbar etwas bewegt
  const bx = land.x[1] - land.x[0];
  const by = land.y[1] - land.y[0];
  const sicht = [0];
  for (let i = 1; i < xs.length; i++) {
    const l = sicht[sicht.length - 1];
    if (i < 40 || Math.hypot((xs[i] - xs[l]) / bx, (ys[i] - ys[l]) / by) > 0.004) {
      sicht.push(i);
    }
  }
  return { art, xs, ys, sicht, n: xs.length - 1, status };
}

// =============================================================================
//  Lernrate: Fehlerkurve mit einem Gewicht w
//  Kurve durch Stützpunkte [w, Fehler, Steigung] (kubische Hermite-Kurve):
//  lokales Minimum bei 1,9 · Buckel bei 3,3 · tiefstes Minimum bei 5,9
// =============================================================================
const STUETZEN = [
  [-1, 9.9, -3.2],
  [0, 8.35, -0.35],
  [0.45, 8.15, -0.7],
  [1.15, 6.2, -4],
  [1.9, 4.6, 0],
  [3.3, 5.6, 0],
  [4.5, 3.4, -2.2],
  [5.9, 1.6, 0],
  [7.2, 2.4, 1.1],
  [8.2, 3.3, 0.3],
  [10, 6.1, 2.4],
  [11.5, 10.3, 3.2],
];
const KURVE = { x: [-0.4, 10.8], y: [0, 10], start: 0.35, lokal: 1.9, buckel: 3.3, global: 5.9 };

// liefert [Fehler, Steigung] an der Stelle w
function fehlerKurve(w) {
  const n = STUETZEN.length;
  if (w <= STUETZEN[0][0] || w >= STUETZEN[n - 1][0]) {
    const s = w <= STUETZEN[0][0] ? STUETZEN[0] : STUETZEN[n - 1];
    return [s[1] + s[2] * (w - s[0]), s[2]];
  }
  let i = 0;
  while (w > STUETZEN[i + 1][0]) {
    i++;
  }
  const [a, fa, ma] = STUETZEN[i];
  const [b, fb, mb] = STUETZEN[i + 1];
  const h = b - a;
  const t = (w - a) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    (2 * t3 - 3 * t2 + 1) * fa + (t3 - 2 * t2 + t) * h * ma + (3 * t2 - 2 * t3) * fb + (t3 - t2) * h * mb,
    ((6 * t2 - 6 * t) * (fa - fb)) / h + (3 * t2 - 4 * t + 1) * ma + (3 * t2 - 2 * t) * mb,
  ];
}

const LERN_SCHRITTE = 60;

// Gradientenabstieg mit einem Gewicht: w ← w − η · Steigung
function lernLauf(start, eta) {
  const w = [start];
  let ruheAb = -1;
  for (let k = 0; k < LERN_SCHRITTE; k++) {
    const x = w[k];
    w.push(x - eta * fehlerKurve(x)[1]);
  }
  const ende = w[LERN_SCHRITTE];
  let art = "pendelt";
  for (const ziel of ["lokal", "global"]) {
    if (Math.abs(ende - KURVE[ziel]) < 0.06 && Math.abs(w[LERN_SCHRITTE - 1] - ende) < 0.02) {
      art = ziel;
      ruheAb = w.findIndex((_, i) => w.slice(i).every((v) => Math.abs(v - KURVE[ziel]) < 0.06));
    }
  }
  const schluss = w.slice(-12);
  const einRichtung = schluss.every((v, i) => i === 0 || v >= schluss[i - 1]) || schluss.every((v, i) => i === 0 || v <= schluss[i - 1]);
  if (art === "pendelt" && Math.abs(fehlerKurve(ende)[1]) < 1e-3) {
    art = "steht";
  } else if (art === "pendelt" && einRichtung) {
    art = "langsam";
  }
  return { eta, w, art, ruheAb };
}

const LERNRATEN = [
  { id: "klein", name: "klein", eta: 0.2, farbe: "akzent" },
  { id: "passend", name: "passend", eta: 0.85, farbe: "gruen" },
  { id: "gross", name: "zu groß", eta: 2.35, farbe: "blau" },
];

// =============================================================================
//  Newton-Verfahren mit einem Gewicht: f Fehler, g Steigung, h Krümmung
//  An jeder Stelle wird eine Schmiegeparabel angelegt; ihr Scheitel ist das
//  nächste Gewicht: w ← w − g / h
// =============================================================================
const NEWTON_KURVEN = {
  schief: {
    name: "Schiefe Schüssel",
    x: [0, 10],
    y: [0, 9],
    start: 8.8,
    f: (w) => 0.35 * Math.exp(0.6 * (w - 4)) + 0.8 * Math.exp(-0.5 * (w - 4)) + 0.4,
    g: (w) => 0.21 * Math.exp(0.6 * (w - 4)) - 0.4 * Math.exp(-0.5 * (w - 4)),
    h: (w) => 0.126 * Math.exp(0.6 * (w - 4)) + 0.2 * Math.exp(-0.5 * (w - 4)),
  },
  parabel: {
    name: "Parabel",
    x: [0, 10],
    y: [0, 9],
    start: 1.2,
    f: (w) => 0.3 * (w - 6) * (w - 6) + 1,
    g: (w) => 0.6 * (w - 6),
    h: () => 0.6,
  },
  buckel: {
    name: "Zwei Täler mit Buckel",
    x: [0.8, 9.2],
    y: [0, 9],
    start: 5.8,
    f: (w) => 0.075 * Math.pow((w - 5) * (w - 5) - 6, 2) + 1,
    g: (w) => 0.3 * (w - 5) * ((w - 5) * (w - 5) - 6),
    h: (w) => 0.3 * (3 * (w - 5) * (w - 5) - 6),
  },
};

//  art: "minimum" | "maximum" | "weg" (Krümmung fast null oder Sprung aus dem Bild)
function newtonLauf(kurve, start) {
  const w = [start];
  let art = "weg";
  for (let k = 0; k < 12; k++) {
    const x = w[k];
    if (Math.abs(kurve.g(x)) < 0.002) {
      art = kurve.h(x) > 0 ? "minimum" : "maximum";
      break;
    }
    const neu = x - kurve.g(x) / kurve.h(x);
    if (!isFinite(neu) || neu < kurve.x[0] - 3 || neu > kurve.x[1] + 3) {
      break;
    }
    w.push(neu);
  }
  return { w, n: w.length - 1, art };
}

// Gradientenabstieg auf der Schüssel des Themas „Gradient“
const GRAD_ETA = 0.7;
const GRAD_SCHRITTE = 7;

function gradientenWeg(start) {
  const weg = [start.slice()];
  for (let k = 0; k < GRAD_SCHRITTE; k++) {
    const [x, y] = weg[k];
    const g = SCHUESSEL.g(x, y);
    weg.push([x - GRAD_ETA * g[0], y - GRAD_ETA * g[1]]);
  }
  return weg;
}

if (typeof module !== "undefined") {
  module.exports = { NEWTON_KURVEN, newtonLauf, gradientenWeg, fehlerKurve, lernLauf, LERNRATEN, KURVE, NETZ, SCHUESSEL, WELLE, ABBILDUNG, STATIONAER, LANDSCHAFTEN, VERFAHREN, eigen2, kruemmungsArt, optimiere, netzRechnen, groessteLuecke, matVek };
}
