// =============================================================================
//  Optimierungsverfahren · Gradient, Lernrate, Jacobi, Hesse, Optimierer
// =============================================================================
//  Dateien
//    basis.js       gemeinsame Grundlage (Layout, Farben, Kopfzeile, UI-Helfer)
//    themen.js      die sechs Themen der Leiste
//    mathe.js       Funktionen, Ableitungen, Verfahren (ohne p5)
//    bausteine.js   3D-Fläche, Höhenlinien, Pfeile, Matrizen, Netz
//    ui.js          Knöpfe, Regler, Auswahllisten
//    sketch.js      Ablauf, Themen zeichnen, Erklärungen (diese Datei)
//
//  Bedienung
//    Leertaste anhalten / abspielen     R  von vorne
//    →         ein Schritt                        E  zum Ende (Rennen)
//    Maus      Punkte ziehen, 3D-Flächen drehen, Startpunkt anklicken
// =============================================================================

const APP_TITEL = "Optimierungsverfahren beim Machine Learning";

// -----------------------------------------------------------------------------
// Zustand
// -----------------------------------------------------------------------------
let thema = "ueberblick";
let laeuft = true;
let zeit = 0; // läuft nur, solange nicht angehalten ist (Sekunden)
let zieht = null; // was die Maus gerade zieht
let drehung = 0.6;
let hesseDrehung = 0.45;

// Gradient: der Punkt schaut sich um und geht dann einen Schritt bergab
const GRAD_STARTS = [[-1.3, 1.6], [1.8, 0.9], [-1.9, -0.3], [1.2, -1.7]];
let gradNr = 0;
let gradWeg = gradientenWeg(GRAD_STARTS[0]);
let gradK = 0; // Schritt, Nachkommateil = Animation
let gradHalt = null;
let gradPunkt = GRAD_STARTS[0].slice();
let jacPunkt = [0.5, 0.4];
let jacRadius = 0.5; // Regler
let hessePunkt = [-0.9, -0.2];
let hesseHand = false; // Punkt wurde von Hand gesetzt

// Lernrate
let lernStart = KURVE.start;
let lernAn = { klein: true, passend: true, gross: true, eigen: false };
let lernFokus = "passend";
let eigeneEta = 1.2;
let lernLaeufe = {};
let lernK = 0; // Schritt, Nachkommateil = Animation
const LERN_ENDE = 24;
let lernHalt = null; // Einzelschritt: hier anhalten

// Newton-Verfahren
let newtonKurve = "schief";
let newtonStart = NEWTON_KURVEN.schief.start;
let newtonWeg = newtonLauf(NEWTON_KURVEN.schief, NEWTON_KURVEN.schief.start);
let newtonK = 0;
let newtonHalt = null;

// Rennen
let landschaft = "banane";
let rennAn = { gd: true, momentum: true, adam: true, newton: true };
let rennFaktor = 1;
let rennStart = LANDSCHAFTEN.banane.start.slice();
let rennLaeufe = {};
let rennK = 0;
let rennHalt = null;

// für den Überblick: immer Startwerte, unabhängig von den Einstellungen der Themen
const UEB_LERN = LERNRATEN.map((e) => ({ farbe: e.farbe, name: e.name, eta: e.eta, w: lernLauf(KURVE.start, e.eta).w }));
const UEB_NEWTON = newtonLauf(NEWTON_KURVEN.schief, NEWTON_KURVEN.schief.start);

function setup() {
  ladeSchriften();
  const [cw, ch] = zeichenflaeche();
  cnv = createCanvas(cw, ch);
  S = width / W;
  lernNeu();
  rennNeu();
  erstelleUi();
  cnv.parent(huelle);
  layoutUi();
}

function nachFehler() {
  laeuft = false;
}

function draw() {
  try {
    aktualisiereViolett();
    logik(Math.min(0.05, deltaTime / 1000));
    zeichneRahmen(() => {
      zeichneStatusZeile(statusText());
      cursor(ARROW);
      THEMA_ZEICHNEN[thema]();
    });
    aktualisiereUi();
  } catch (err) {
    behandleFehler(err);
  }
}

// =============================================================================
// Ablauf
// =============================================================================
// Tempo in Schritten je Sekunde: erst langsam, später im Zeitraffer
function tempo(k) {
  return Math.max(2.2, 0.55 * k);
}

function logik(dt) {
  if (!laeuft) {
    return;
  }
  zeit += dt;
  if (thema === "ueberblick" || (thema === "gradient" && zieht !== "grad")) {
    gradLaufen(dt);
  }
  if (thema === "newton") {
    newtonK = Math.min(newtonWeg.n, newtonK + dt * 0.28);
    if (newtonHalt !== null && newtonK >= newtonHalt) {
      newtonK = newtonHalt;
      newtonHalt = null;
      laeuft = false;
    }
    if (newtonK >= newtonWeg.n) {
      laeuft = false;
    }
  }
  if (thema === "hesse" && !hesseHand) {
    hessePunkt = hesseBahn();
  }
  if (thema === "lernrate") {
    lernK = Math.min(LERN_ENDE, lernK + dt * 0.75);
    if (lernHalt !== null && lernK >= lernHalt) {
      lernK = lernHalt;
      lernHalt = null;
      laeuft = false;
    }
    if (lernK >= LERN_ENDE) {
      laeuft = false;
    }
  }
  if (thema === "rennen") {
    rennK = Math.min(rennEnde(), rennK + dt * tempo(rennK));
    if (rennHalt !== null && rennK >= rennHalt) {
      rennK = rennHalt;
      rennHalt = null;
      laeuft = false;
    }
    if (rennK >= rennEnde()) {
      laeuft = false;
    }
  }
}

// Ein Schritt hat zwei Teile: umschauen (bis 0,6), dann bergab gehen (ab 0,7)
const UMSCHAUEN = 0.6;
const LOSGEHEN = 0.7;

function gradLaufen(dt) {
  gradK += dt * 0.28;
  if (gradHalt !== null && gradK >= gradHalt) {
    gradK = gradHalt;
    gradHalt = null;
    laeuft = false;
  }
  if (gradK >= GRAD_SCHRITTE + 0.95) {
    // unten angekommen: nächster Startpunkt
    gradNr = (gradNr + 1) % GRAD_STARTS.length;
    gradNeu(GRAD_STARTS[gradNr]);
  }
  gradOrt();
}

function gradNeu(start) {
  gradWeg = gradientenWeg(start);
  gradK = 0;
  gradHalt = null;
  gradOrt();
}

function gradOrt() {
  const k = Math.min(GRAD_SCHRITTE, Math.floor(gradK));
  const a = gradWeg[k];
  const b = gradWeg[Math.min(GRAD_SCHRITTE, k + 1)];
  const t = weich(begrenzen((gradK - k - LOSGEHEN) / (1 - LOSGEHEN), 0, 1));
  gradPunkt = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

// Ecken des bisherigen Weges, zuletzt der aktuelle Punkt
function gradSpur() {
  return [...gradWeg.slice(0, Math.min(GRAD_SCHRITTE, Math.floor(gradK)) + 1), gradPunkt];
}

function gradPhase() {
  if (gradK >= GRAD_SCHRITTE) {
    return "unten";
  }
  return gradK - Math.floor(gradK) < LOSGEHEN ? "schauen" : "gehen";
}

function newtonNeu() {
  newtonWeg = newtonLauf(NEWTON_KURVEN[newtonKurve], newtonStart);
  newtonK = 0;
  newtonHalt = null;
  laeuft = true;
}

// Rundgang: Kuppe → Sattel → Mulde → Sattel; an jeder Station wird angehalten
const RUNDGANG = [0, 2, 1, 3];
const HALT = 6;
const WEG = 2;

function hesseBahn() {
  const n = Math.floor(zeit / (HALT + WEG)) % 4;
  const t = weich(begrenzen((zeit % (HALT + WEG) - HALT) / WEG, 0, 1));
  const a = STATIONAER[RUNDGANG[n]].p;
  const b = STATIONAER[RUNDGANG[(n + 1) % 4]].p;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

// Art der Station, an der der Punkt gerade steht (sonst null)
function stationHier() {
  const s = STATIONAER.find((q) => Math.hypot(hessePunkt[0] - q.p[0], hessePunkt[1] - q.p[1]) < 0.01);
  return s ? s.art : null;
}

function hesseZu(i) {
  hessePunkt = STATIONAER[i].p.slice();
  hesseHand = true;
  zeit = 0;
  laeuft = true;
}

function themaWechseln(id) {
  thema = id;
  SZ = SZENARIEN[id];
  zieht = null;
  vonVorne();
}

function laufUmschalten() {
  if (!laeuft && ((thema === "lernrate" && lernK >= LERN_ENDE) || (thema === "newton" && newtonK >= newtonWeg.n) || (thema === "rennen" && rennK >= rennEnde()))) {
    vonVorne();
    return;
  }
  lernHalt = null;
  rennHalt = null;
  gradHalt = null;
  newtonHalt = null;
  laeuft = !laeuft;
}

function vonVorne() {
  zeit = 0;
  lernK = 0;
  rennK = 0;
  lernHalt = null;
  rennHalt = null;
  hesseHand = false;
  newtonK = 0;
  newtonHalt = null;
  gradNr = 0;
  gradNeu(GRAD_STARTS[0]);
  jacPunkt = [0.5, 0.4];
  hessePunkt = hesseBahn();
  laeuft = true;
}

function einzelSchritt() {
  if (thema === "lernrate" && lernK < LERN_ENDE) {
    lernHalt = Math.floor(lernK + 1e-6) + 1;
    laeuft = true;
  } else if (thema === "gradient" && gradK < GRAD_SCHRITTE) {
    gradHalt = Math.floor(gradK + 1e-6) + 1;
    laeuft = true;
  } else if (thema === "newton" && newtonK < newtonWeg.n) {
    newtonHalt = Math.floor(newtonK + 1e-6) + 1;
    laeuft = true;
  } else if (thema === "rennen" && rennK < rennEnde()) {
    rennHalt = Math.floor(rennK + 1e-6) + 1;
    laeuft = true;
  }
}

function lernNeu() {
  lernLaeufe = {};
  for (const e of LERNRATEN) {
    lernLaeufe[e.id] = lernLauf(lernStart, e.eta);
  }
  lernLaeufe.eigen = lernLauf(lernStart, eigeneEta);
  lernK = 0;
  lernHalt = null;
  laeuft = true;
}

function lernFokusPruefen() {
  if (!lernAn[lernFokus]) {
    lernFokus = Object.keys(lernAn).find((id) => lernAn[id]) || lernFokus;
  }
}

function lernFarbe(id) {
  const e = LERNRATEN.find((l) => l.id === id);
  return e ? FARBE[e.farbe] : VIOLETT;
}

function rennNeu() {
  rennLaeufe = {};
  for (const art of Object.keys(VERFAHREN)) {
    rennLaeufe[art] = optimiere(LANDSCHAFTEN[landschaft], art, rennStart, rennFaktor);
  }
  rennK = 0;
  rennHalt = null;
  laeuft = true;
}

function rennEnde() {
  let n = 1;
  for (const art of Object.keys(VERFAHREN)) {
    if (rennAn[art]) {
      n = Math.max(n, rennLaeufe[art].n);
    }
  }
  return n;
}

function rennZumEnde() {
  rennK = rennEnde();
  rennHalt = null;
  laeuft = false;
}

function statusText() {
  if (thema === "ueberblick") {
    return "Auf ein Feld klicken, um das Thema groß zu öffnen · Leertaste hält die Animation an";
  }
  if (thema === "gradient") {
    return "Punkt in der Höhenkarte ziehen: anderer Startpunkt · 3D-Fläche mit der Maus drehen";
  }
  if (thema === "lernrate") {
    return "Auf die Kurve klicken: anderer Startpunkt · nach jedem Schritt wird die Steigung neu bestimmt";
  }
  if (thema === "newton") {
    return "Auf die Fehlerkurve klicken: anderer Startpunkt · Leertaste hält die Animation an";
  }
  if (thema === "jacobi") {
    return "Punkt im Eingangsraum ziehen · Radius mit dem Regler einstellen · R: Verzerrung noch einmal zeigen";
  }
  if (thema === "hesse") {
    return "Der Rundgang hält an den vier Stellen mit Steigung null · Punkt in der Höhenkarte ziehen · 3D-Fläche mit der Maus drehen";
  }
  return `${LANDSCHAFTEN[landschaft].name} · Schritt ${tausender(Math.floor(rennK))} · in die Karte klicken: anderer Startpunkt`;
}

// =============================================================================
// Teilbilder, die im Überblick und im Thema vorkommen
// =============================================================================
function bildSchuessel(r, dreh) {
  // Beim Drehen darf eine Ecke nicht aus dem Feld ragen
  ausschnitt(r.x, r.y, r.w, r.h);
  const k = kamera(r, SCHUESSEL.bereich, 0.34, 3.2, dreh, 0.66);
  zeichneFlaeche(k, SCHUESSEL, 22);
  const [x, y] = gradPunkt;
  const h = SCHUESSEL.f(x, y);
  const g = SCHUESSEL.g(x, y);
  const l = Math.hypot(...g);
  // Höhenlinie durch den Punkt
  const ring = [];
  for (let i = 0; i < 80; i++) {
    const a = (i / 80) * 2 * Math.PI;
    const s = Math.sqrt(h / Math.max(1e-9, SCHUESSEL.f(Math.cos(a), Math.sin(a))));
    ring.push(k.zu(s * Math.cos(a), s * Math.sin(a), h));
  }
  linienzug(ring, FARBE.senf, 3, 1, true);
  const [mx, my] = k.zu(0, 0, 0);
  punkt(mx, my, 11, FARBE.text);
  const spur = gradSpur().map((p) => k.zu(p[0], p[1], SCHUESSEL.f(...p)));
  linienzug(spur, FARBE.akzent, 2.6, 0.75);
  noStroke();
  fill(...FARBE.akzent);
  for (const p of spur) {
    circle(p[0], p[1], 7);
  }
  const [px, py] = k.zu(x, y, h);
  if (l > 0.06) {
    const z = (0.32 + 0.3 * l) / l; // Richtung zählt, auch kurze Pfeile bleiben sichtbar
    pfeil(px, py, ...k.zu(x + g[0] * z, y + g[1] * z, h + l * l * z), FARBE.senf, 4.5, 15);
    pfeil(px, py, ...k.zu(x - g[0] * z * 0.7, y - g[1] * z * 0.7, h - l * l * z * 0.7), FARBE.gruen, 4.5, 15);
  }
  punkt(px, py, 16, FARBE.akzent);
  ausschnittEnde();
}

function bildSchuesselKarte(r, winkel, gross) {
  feld(r);
  const b = SCHUESSEL.bereich;
  const e = ebene(r, [-b, b], [-b, b]);
  ausschnitt(r.x, r.y, r.w, r.h);
  zeichneHoehenlinien("schuessel3d", e, SCHUESSEL.f, [0.08, 0.3, 0.65, 1.15, 1.8, 2.6, 3.6, 4.8], 70);
  const [x, y] = gradPunkt;
  const g = SCHUESSEL.g(x, y);
  const [px, py] = e.zu(x, y);
  const [mx, my] = e.zu(0, 0);
  punkt(mx, my, gross ? 11 : 8, FARBE.text);
  linienzug(gradSpur().map((p) => e.zu(...p)), FARBE.akzent, gross ? 2.4 : 1.6, 0.75);
  noStroke();
  fill(...FARBE.akzent);
  for (const p of gradSpur()) {
    circle(...e.zu(...p), gross ? 7 : 4);
  }
  const l = Math.hypot(...g);
  const ms = l > 0.06 ? ((gross ? 24 : 12) + (gross ? 20 : 8) * l) / l : 0;
  const lu = gross ? 48 : 22;
  noFill();
  stroke(...FARBE.blass);
  strokeWeight(1);
  circle(px, py, lu * 2);
  pfeil(px, py, px + lu * Math.cos(winkel), py - lu * Math.sin(winkel), FARBE.text, gross ? 2.6 : 2, 9);
  pfeil(px, py, px - g[0] * ms, py + g[1] * ms, FARBE.gruen, gross ? 4 : 3);
  pfeil(px, py, px + g[0] * ms, py - g[1] * ms, FARBE.senf, gross ? 4 : 3);
  punkt(px, py, gross ? 15 : 10, FARBE.akzent);
  ausschnittEnde();
  return e;
}

// Blickrichtung u: eine volle Drehung, die beim steilsten Abstieg endet
function richtungsWinkel() {
  const g = SCHUESSEL.g(...gradPunkt);
  const ziel = Math.atan2(-g[1], -g[0]);
  const teil = gradK - Math.floor(gradK);
  return ziel - 2 * Math.PI * (1 - weich(begrenzen(teil / UMSCHAUEN, 0, 1)));
}

// Abbildung nur zum Anteil t ausgeführt: 0 = unverändert, 1 = ganz verzerrt
function teilF(p, t) {
  const q = ABBILDUNG.F(...p);
  return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])];
}

function teilJ(p, t) {
  return ABBILDUNG.J(...p).map((z, i) => z.map((v, j) => (i === j ? 1 : 0) * (1 - t) + t * v));
}

function abbildungsKreis(p, rad, linear, t) {
  const m = teilF(p, t);
  const J = teilJ(p, t);
  const liste = [];
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * 2 * Math.PI;
    const d = [rad * Math.cos(a), rad * Math.sin(a)];
    if (linear) {
      const l = matVek(J, d);
      liste.push([m[0] + l[0], m[1] + l[1]]);
    } else {
      liste.push(teilF([p[0] + d[0], p[1] + d[1]], t));
    }
  }
  return liste;
}

function bildEingang(r, p, rad) {
  feld(r);
  const b = ABBILDUNG.bereich;
  const e = ebene(r, [-b, b], [-b, b]);
  ausschnitt(r.x, r.y, r.w, r.h);
  for (let i = -6; i <= 6; i++) {
    const v = i * 0.25;
    linienzug([e.zu(v, -b), e.zu(v, b)], FARBE.neutral, 1, 0.55);
    linienzug([e.zu(-b, v), e.zu(b, v)], FARBE.neutral, 1, 0.55);
  }
  const [px, py] = e.zu(...p);
  stroke(...FARBE.senf);
  strokeWeight(3);
  fill(...FARBE.senf, 45);
  circle(px, py, (2 * rad * r.w) / (2 * b));
  punkt(px, py, 12, FARBE.akzent);
  ausschnittEnde();
  return e;
}

function bildAusgang(r, p, rad, lupe, t) {
  feld(r);
  const m = teilF(p, t);
  const weit = lupe ? Math.max(0.25, rad * 1.65) : 2.1;
  const mitte = lupe ? m : [0, 0.25];
  const e = ebene(r, [mitte[0] - weit, mitte[0] + weit], [mitte[1] - weit, mitte[1] + weit]);
  ausschnitt(r.x, r.y, r.w, r.h);
  if (!lupe) {
    const b = ABBILDUNG.bereich;
    for (let i = -6; i <= 6; i++) {
      const a = [];
      const c = [];
      for (let j = -14; j <= 14; j++) {
        a.push(e.zu(...teilF([i * 0.25, (j / 14) * b], t)));
        c.push(e.zu(...teilF([(j / 14) * b, i * 0.25], t)));
      }
      linienzug(a, FARBE.neutral, 1, 0.55);
      linienzug(c, FARBE.neutral, 1, 0.55);
    }
  }
  linienzug(abbildungsKreis(p, rad, false, t).map((q) => e.zu(...q)), FARBE.senf, 3, 1, true);
  drawingContext.setLineDash([7, 5]);
  linienzug(abbildungsKreis(p, rad, true, t).map((q) => e.zu(...q)), FARBE.blau, 2.2, 1, true);
  drawingContext.setLineDash([]);
  const [px, py] = e.zu(...m);
  if (lupe) {
    const J = teilJ(p, t);
    pfeil(px, py, ...e.zu(m[0] + J[0][0] * rad, m[1] + J[1][0] * rad), FARBE.blau, 3.4);
    pfeil(px, py, ...e.zu(m[0] + J[0][1] * rad, m[1] + J[1][1] * rad), FARBE.blau, 3.4);
  }
  punkt(px, py, 12, FARBE.akzent);
  ausschnittEnde();
  return e;
}

const ART_TEXT = {
  kuppe: ["Kuppe", "beide Eigenwerte negativ: in jede Richtung bergab gekrümmt"],
  mulde: ["Mulde", "beide Eigenwerte positiv: in jede Richtung bergauf gekrümmt"],
  sattel: ["Sattel", "ein Eigenwert negativ, einer positiv: mal bergab, mal bergauf"],
};

function krFarbe(wert) {
  return wert < 0 ? FARBE.akzent : FARBE.blau;
}

let welleSchilder = []; // zuletzt gezeichnete Schilder (Rechtecke)

function bildWelle(r, dreh, p, gross) {
  const k = kamera(r, WELLE.bereich, 0.62, 0, dreh, 0.6);
  zeichneFlaeche(k, WELLE, gross ? 26 : 22);
  // Krümmung in den beiden Hauptrichtungen
  const e = eigen2(WELLE.h(...p));
  const h0 = WELLE.f(...p);
  const g = WELLE.g(...p);
  e.vektoren.forEach((v, i) => {
    const bogen = [];
    for (let j = -10; j <= 10; j++) {
      const t = j * 0.05;
      const d = [v[0] * t, v[1] * t];
      bogen.push(k.zu(p[0] + d[0], p[1] + d[1], h0 + g[0] * d[0] + g[1] * d[1] + 0.5 * e.werte[i] * t * t));
    }
    linienzug(bogen, krFarbe(e.werte[i]), gross ? 6 : 4.5, 1);
  });
  // Probe an den Stellen mit Steigung null: kleine Kugeln anstupsen
  if (Math.hypot(...g) < 0.03) {
    const u = (zeit % 2.4) / 2.4;
    e.vektoren.forEach((v, i) => {
      const d = e.werte[i] < 0 ? 0.08 + 0.62 * u * u : 0.5 * Math.exp(-3 * u) * Math.cos(9 * u);
      for (const seite of [-1, 1]) {
        const q = [p[0] + seite * d * v[0], p[1] + seite * d * v[1]];
        punkt(...k.zu(q[0], q[1], WELLE.f(...q)), gross ? 12 : 8, krFarbe(e.werte[i]));
      }
    });
  }
  punkt(...k.zu(p[0], p[1], h0), gross ? 16 : 13, VIOLETT);
  // Schilder stehen im Raum: Jedes steckt auf einem Stab senkrecht über seinem
  // Punkt, alle in gleicher Höhe. So drehen sie sich mit und liegen nie übereinander.
  const schildHoehe = gross ? 2.2 : 2.5;
  const vonHinten = STATIONAER.slice().sort((a, b) => k.tiefe(...b.p) - k.tiefe(...a.p));
  welleSchilder = [];
  for (const s of vonHinten) {
    const [x, y] = k.zu(s.p[0], s.p[1], WELLE.f(...s.p));
    const [sx, sy] = k.zu(s.p[0], s.p[1], schildHoehe);
    const f = s.art === "kuppe" ? FARBE.akzent : s.art === "mulde" ? FARBE.blau : VIOLETT;
    stroke(...f);
    strokeWeight(1.6);
    line(x, y, sx, sy);
    noFill();
    strokeWeight(2);
    circle(x, y, 11);
    const groesse = gross ? 14 : 11.5;
    textFont(SCHRIFT);
    textStyle(BOLD);
    textSize(groesse);
    const b = textWidth(s.name) + (gross ? 18 : 10);
    const h = gross ? 26 : 19;
    fill(...FARBE.flaeche, 235);
    strokeWeight(1.4);
    rect(sx - b / 2, sy - h / 2, b, h, 6);
    schreibe(s.name, sx, sy + 1, groesse, f, { h: CENTER, fett: true });
    welleSchilder.push({ x: sx - b / 2, y: sy - h / 2, w: b, h });
  }
}

function balkenEigenwerte(x, y, b, werte, h) {
  const mitte = x + b / 2;
  stroke(...FARBE.text);
  strokeWeight(1.2);
  line(mitte, y - 4, mitte, y + h * 2 + 12);
  werte.forEach((w, i) => {
    noStroke();
    fill(...krFarbe(w));
    const l = begrenzen(w / 2.6, -1, 1) * (b / 2);
    rect(Math.min(mitte, mitte + l), y + i * (h + 8), Math.abs(l), h);
  });
}

function zeichneSpur(e, lauf, k, farbe, dicke, punkteZeigen) {
  const kk = Math.min(lauf.n, k);
  const ganz = Math.floor(kk);
  const liste = [];
  for (const i of lauf.sicht) {
    if (i > ganz) {
      break;
    }
    liste.push(e.zu(lauf.xs[i], lauf.ys[i]));
  }
  const n = Math.min(lauf.n, ganz + 1);
  const t = weich(kk - ganz);
  const q = e.zu(lauf.xs[ganz] + (lauf.xs[n] - lauf.xs[ganz]) * t, lauf.ys[ganz] + (lauf.ys[n] - lauf.ys[ganz]) * t);
  const ecken = liste.slice();
  liste.push(q);
  linienzug(liste, farbe, dicke, 0.9);
  if (punkteZeigen) {
    noStroke();
    fill(...farbe);
    for (const p of ecken.slice(0, 60)) {
      circle(p[0], p[1], 6);
    }
  }
  punkt(q[0], q[1], 14, farbe);
}

function stern(x, y, r) {
  stroke(...FARBE.text);
  strokeWeight(1);
  fill(...FARBE.senf);
  beginShape();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const l = i % 2 ? r * 0.45 : r;
    vertex(x + l * Math.cos(a), y + l * Math.sin(a));
  }
  endShape(CLOSE);
}

function bildLandschaft(r, id) {
  const l = LANDSCHAFTEN[id];
  feld(r);
  const e = ebene(r, l.x, l.y);
  ausschnitt(r.x, r.y, r.w, r.h);
  zeichneHoehenlinien("land-" + id, e, l.f, l.stufen, 320);
  ausschnittEnde();
  return e;
}

// =============================================================================
// Thema 1: Überblick
// =============================================================================
// zwei Reihen mit je drei gleich großen Feldern
const UEB_FELDER = [
  ["Gradient · Richtung", "gradient"],
  ["Lernrate · Schrittweite", "lernrate"],
  ["Jacobi-Matrix · Verzerrung", "jacobi"],
  ["Hesse-Matrix · Krümmung", "hesse"],
  ["Newton-Verfahren · zum Scheitel springen", "newton"],
  ["Anwendung: Kettenregel im neuronalen Netz", "jacobi"],
].map(([titel, ziel], i) => ({ x: 24 + (i % 3) * 523, y: 84 + Math.floor(i / 3) * 408, w: 506, h: 392, titel, ziel }));

function formelKopf(p, formel, abb, farbe) {
  schreibe(formel, p.x + p.w / 2, p.y + 52, 15, FARBE.text, { mono: true, h: CENTER });
  schreibe(abb, p.x + p.w / 2, p.y + 74, 13, farbe, { mono: true, h: CENTER });
}

function zeichneUeberblick() {
  for (const p of UEB_FELDER) {
    panel(p);
    if (innen(p, mausX(), mausY())) {
      noFill();
      stroke(...FARBE.akzent);
      strokeWeight(1.6);
      rect(p.x, p.y, p.w, p.h, 12);
      cursor(HAND);
    }
  }
  const [a, l, b, c, d, e] = UEB_FELDER;
  uebGradient(a);
  uebLernrate(l);
  uebJacobi(b);
  uebHesse(c);
  uebNewton(d);
  uebNetz(e);
}

function uebGradient(p) {
  formelKopf(p, "∇f = [ ∂f/∂x₁ , … , ∂f/∂xₙ ]ᵀ", "f: n Eingänge → 1 Zahl", FARBE.senf);
  bildSchuessel({ x: p.x + 8, y: p.y + 92, w: 316, h: 284 }, 0.6);
  bildSchuesselKarte({ x: p.x + 340, y: p.y + 96, w: 148, h: 148 }, richtungsWinkel(), false);
  const g = SCHUESSEL.g(...gradPunkt);
  const tx = p.x + 340;
  schreibe(`|∇f| = ${zahl(Math.hypot(...g), 2)}`, tx, p.y + 266, 14, FARBE.senf, { mono: true, fett: true });
  const ty = schreibeAbsatz("orange: steilster Anstieg", tx, p.y + 284, 152, 13, FARBE.senf);
  schreibeAbsatz("grün: Gegenrichtung, dorthin geht der Lernschritt", tx, ty + 5, 152, 13, FARBE.gruen);
}

function uebLernrate(p) {
  formelKopf(p, "w ← w − η · Steigung", "η = Lernrate", FARBE.grau);
  const r = { x: p.x + 28, y: p.y + 100, w: p.w - 52, h: 188 };
  const e = ebene(r, KURVE.x, KURVE.y);
  pfeil(r.x, r.y + r.h, r.x, r.y - 6, FARBE.text, 1.6, 9);
  pfeil(r.x, r.y + r.h, r.x + r.w + 6, r.y + r.h, FARBE.text, 1.6, 9);
  schreibe("Fehler", r.x + 8, r.y, 12, FARBE.grau);
  schreibe("Gewicht w", r.x + r.w, r.y + r.h + 14, 12, FARBE.grau, { h: RIGHT });
  ausschnitt(r.x, r.y - 6, r.w + 6, r.h + 6);
  linienzug(kurvenPunkte(e, (w) => fehlerKurve(w)[0], ...KURVE.x), FARBE.text, 2.8, 1);
  // alle drei Wege gleichzeitig; nach zwölf Schritten von vorne
  const k = Math.min(12, (zeit * 0.75) % 14);
  const ganz = Math.floor(k);
  const t = weich(k - ganz);
  for (const lauf of UEB_LERN) {
    const f = FARBE[lauf.farbe];
    const ort = (i) => e.zu(lauf.w[i], fehlerKurve(lauf.w[i])[0]);
    for (let i = 0; i < ganz; i++) {
      const alter = ganz - 1 - i;
      pfeil(...ort(i), ...ort(i + 1), mische(FARBE.flaeche, f, alter < 5 ? 1 : 0.35), 2.2, 9);
    }
    const [x1, y1] = ort(ganz);
    const [x2, y2] = ort(ganz + 1);
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t;
    pfeil(x1, y1, x, y, f, 2.2, 9);
    punkt(x, y, 12, f);
  }
  ausschnittEnde();
  const urteil = ["bleibt im lokalen Minimum", "findet das tiefste Tal", "springt hin und her"];
  UEB_LERN.forEach((lauf, i) => {
    const y = p.y + 326 + i * 23;
    noStroke();
    fill(...FARBE[lauf.farbe]);
    circle(p.x + 92, y, 11);
    schreibe(`η ${lauf.name}:`, p.x + 106, y, 13.5, FARBE[lauf.farbe], { fett: true });
    schreibe(urteil[i], p.x + 206, y, 13.5, FARBE.text);
  });
}

function uebJacobi(p) {
  formelKopf(p, "J = [ ∂Fᵢ/∂xⱼ ]   (m × n)", "F: n Eingänge → m Ausgänge", FARBE.blau);
  const jp = [0.5, 0.4];
  const rad = 0.5;
  const verzerrt = weich(begrenzen((zeit % 8) / 2.5, 0, 1)); // Gitter wird alle 8 s neu verzerrt
  const d = 142;
  const y = p.y + 98;
  bildEingang({ x: p.x + 14, y, w: d, h: d }, jp, rad);
  pfeil(p.x + 161, y + d / 2, p.x + 191, y + d / 2, FARBE.text, 2.2, 10);
  schreibe("F", p.x + 174, y + d / 2 - 16, 15, FARBE.text, { mono: true, h: CENTER, fett: true });
  bildAusgang({ x: p.x + 196, y, w: d, h: d }, jp, rad, false, verzerrt);
  bildAusgang({ x: p.x + 350, y, w: d, h: d }, jp, rad, true, verzerrt);
  schreibe("Eingang", p.x + 14 + d / 2, y + d + 14, 13, FARBE.grau, { h: CENTER });
  schreibe("Ausgang", p.x + 196 + d / 2, y + d + 14, 13, FARBE.grau, { h: CENTER });
  schreibe("Lupe", p.x + 350 + d / 2, y + d + 14, 13, FARBE.grau, { h: CENTER });
  schreibe("J =", p.x + 24, p.y + 323, 15, FARBE.text, { mono: true });
  zeichneMatrix(ABBILDUNG.J(...jp), p.x + 58, p.y + 293, 62, 30, 14, FARBE.blau);
  schreibe("orange: Kreis nach der Abbildung", p.x + 214, p.y + 311, 13.5, FARBE.senf);
  schreibe("blau: Näherung nur mit J", p.x + 214, p.y + 335, 13.5, FARBE.blau);
}

function uebHesse(p) {
  formelKopf(p, "H = [ ∂²f/∂xᵢ∂xⱼ ]   (n × n)", "f: n Eingänge → 1 Zahl", VIOLETT);
  const hp = hesseBahn();
  bildWelle({ x: p.x + 6, y: p.y + 98, w: p.w - 12, h: 206 }, 0.45, hp, false);
  const H = WELLE.h(...hp);
  const ew = eigen2(H).werte;
  schreibe("H =", p.x + 18, p.y + 346, 15, FARBE.text, { mono: true });
  zeichneMatrix(H, p.x + 52, p.y + 318, 58, 28, 14, VIOLETT);
  balkenEigenwerte(p.x + 190, p.y + 324, 70, ew, 16);
  schreibe("rot: bergab", p.x + 274, p.y + 334, 13, FARBE.akzent);
  schreibe("blau: bergauf", p.x + 274, p.y + 358, 13, FARBE.blau);
  schreibe(`λ₁ = ${zahl(ew[0], 2)}`, p.x + 382, p.y + 322, 13, FARBE.text, { mono: true });
  schreibe(`λ₂ = ${zahl(ew[1], 2)}`, p.x + 382, p.y + 344, 13, FARBE.text, { mono: true });
  schreibe(`hier: ${ART_TEXT[kruemmungsArt(ew)][0]}`, p.x + 382, p.y + 368, 14, FARBE.text, { fett: true });
}

function uebNewton(p) {
  const s = newtonStand(NEWTON_KURVEN.schief, UEB_NEWTON, (zeit * 0.28) % (UEB_NEWTON.n + 0.8));
  schreibe("w ← w − H⁻¹·∇f", p.x + 52, p.y + 54, 16, VIOLETT, { mono: true, fett: true });
  schreibe(s.fertig ? "am Minimum ✓" : `Schritt ${s.k + 1}`, p.x + p.w - 24, p.y + 54, 15, s.fertig ? FARBE.gruen : FARBE.text, { fett: true, h: RIGHT });
  bildNewton({ x: p.x + 52, y: p.y + 86, w: 420, h: 188 }, s);
  ["1 Parabel anlegen", "2 Zum Scheitel", "3 Zurück zur Kurve"].forEach((z, i) => {
    schreibe(z, p.x + 20 + i * 166, p.y + 322, 14, s.phase === i ? VIOLETT : FARBE.grau, { fett: s.phase === i });
  });
  schreibeAbsatz("Keine Lernrate nötig und wenige Schritte. Aber jeder Schritt braucht die Hesse-Matrix: bei großen Netzen zu teuer.", p.x + 20, p.y + 342, p.w - 40, 13, FARBE.grau);
}

function uebNetz(p) {
  const n = ueberblickNetz();
  const ph = (zeit / 5) % 1;
  zeichneNetzbild({ x: p.x + 48, y: p.y + 44, w: 410, h: 162 }, n, ph, false);
  schreibe(ph < 0.48 ? "vorwärts: rechnen" : "rückwärts: Ableitungen malnehmen", p.x + p.w / 2, p.y + 222, 14, ph < 0.48 ? FARBE.text : FARBE.senf, { h: CENTER, fett: true });
  zeichneKettenregel(p.x + 74, p.y + 246, 25, n, false);
  schreibe("Backpropagation nimmt die Jacobi-Matrizen von hinten nach vorne mal.", p.x + p.w / 2, p.y + 368, 13, FARBE.grau, { h: CENTER });
}

function ueberblickNetz() {
  const s = Math.floor(zeit / 5);
  return netzRechnen([0.8 * Math.cos(s * 1.3 + 0.4), 0.8 * Math.sin(s * 1.9 - 0.9)]);
}

// ∂y/∂x = ∂y/∂h₂ · J₂ · J₁ als Farbkästchen
function zeichneKettenregel(x, y, g, n, gross) {
  const teile = [
    [n.gesamt, "∂y/∂x", "1×2"],
    [n.Jy, "∂y/∂h₂", "1×3"],
    [n.J2, "J₂", "3×3"],
    [n.J1, "J₁", "3×2"],
  ];
  const luecke = gross ? 38 : 34;
  let px = x;
  teile.forEach(([m, name, groesse], i) => {
    const b = m[0].length * g;
    const h = m.length * g;
    zeichneKaestchen(m, px, y + (3 * g - h) / 2, g, gross);
    schreibe(`${name}  ${groesse}`, px + b / 2, y + 3 * g + (gross ? 18 : 13), gross ? 13 : 11, FARBE.grau, { mono: true, h: CENTER });
    px += b;
    if (i < 3) {
      schreibe(i === 0 ? "=" : "·", px + luecke / 2, y + 1.5 * g, 20, FARBE.text, { mono: true, h: CENTER });
    }
    px += luecke;
  });
}

// =============================================================================
// Thema 2: Gradient
// =============================================================================
const P_G3D = { x: 24, y: 84, w: 820, h: 800, titel: "Fehlerfläche: Höhe = Fehler, Grundfläche = zwei Gewichte" };
const P_RECHTS = { x: 860, y: 84, w: 716, h: 230, titel: "" };
const P_GKARTE = { x: 860, y: 330, w: 350, h: 400, titel: "Höhenkarte von oben" };
const P_GWERTE = { x: 1226, y: 330, w: 350, h: 400, titel: "Rechnung am Punkt" };
const P_GKURVE = { x: 860, y: 746, w: 716, h: 138, titel: "Steigung in jede Richtung" };
const R_GKARTE = { x: 880, y: 382, w: 310, h: 310 };

function zeichneGradient() {
  panel(P_G3D);
  bildSchuessel({ x: 44, y: 150, w: 780, h: 600 }, drehung);
  schreibe("● Punkt = aktuelle Gewichte", 48, 140, 14, FARBE.akzent, { fett: true });
  schreibe("→ Gradient ∇f: steilster Anstieg", 48, 162, 14, FARBE.senf, { fett: true });
  schreibe("→ −∇f: steilster Abstieg, dorthin geht der Punkt", 48, 184, 14, FARBE.gruen, { fett: true });
  const phase = gradPhase();
  const nr = Math.min(GRAD_SCHRITTE, Math.floor(gradK)) + 1;
  const [kopf, satz] = {
    schauen: [`Schritt ${nr}: umschauen`, "Der schwarze Pfeil in der Höhenkarte dreht sich einmal rundum und sucht den steilsten Weg nach unten."],
    gehen: [`Schritt ${nr}: bergab gehen`, "Der Punkt geht ein Stück in Richtung −∇f. Danach wird neu geschaut, denn die Richtung ändert sich."],
    unten: ["Unten angekommen", "Der Gradient ist fast null: In keine Richtung geht es noch spürbar bergab. Gleich kommt ein neuer Startpunkt."],
  }[phase];
  schreibe(kopf, 48, 772, 19, phase === "schauen" ? FARBE.text : FARBE.gruen, { titel: true, fett: true });
  schreibeAbsatz(satz, 48, 790, 772, 14, FARBE.grau, 2);
  schreibe("Oranger Ring: überall gleicher Fehler. Er wird mit jedem Schritt kleiner.", 240, 852, 13, FARBE.senf);

  P_RECHTS.titel = "Was sagt der Gradient?";
  panel(P_RECHTS);
  zeichneErklaerText(P_RECHTS, {
    text:
      "Der Gradient sammelt für jedes Gewicht die Steigung des Fehlers. Als Pfeil zeigt er immer in die Richtung, in der der Fehler am schnellsten wächst. Beim Lernen geht man deshalb genau in die Gegenrichtung. " +
      "Der Pfeil steht immer senkrecht auf der Höhenlinie. Im Minimum ist er null: Dort geht es in keine Richtung mehr bergab.",
    zeilen: 5,
    formeln: ["Fehler      f(w₁, w₂) = 0,3·w₁² + 0,55·w₂² + 0,25·w₁·w₂", "Gradient    ∇f = [ 0,6·w₁ + 0,25·w₂ ;  1,1·w₂ + 0,25·w₁ ]", "Lernschritt w ← w − η·∇f     (Lernrate hier η = 0,7)"],
  }, 10);

  panel(P_GKARTE);
  const w = richtungsWinkel();
  bildSchuesselKarte(R_GKARTE, w, true);
  schreibe("Punkt ziehen", R_GKARTE.x + R_GKARTE.w / 2, 711, 12, FARBE.blass, { h: CENTER });
  if (innen(R_GKARTE, mausX(), mausY())) {
    cursor(HAND);
  }

  panel(P_GWERTE);
  const [x, y] = gradPunkt;
  const g = SCHUESSEL.g(x, y);
  const l = Math.hypot(...g);
  const du = g[0] * Math.cos(w) + g[1] * Math.sin(w);
  const zeilen = [
    ["w₁", zahl(x, 2), FARBE.text],
    ["w₂", zahl(y, 2), FARBE.text],
    ["Fehler f", zahl(SCHUESSEL.f(x, y), 2), FARBE.text],
    ["∂f/∂w₁", zahl(g[0], 2), FARBE.senf],
    ["∂f/∂w₂", zahl(g[1], 2), FARBE.senf],
    ["|∇f| (Länge)", zahl(l, 2), FARBE.senf],
  ];
  zeilen.forEach(([n, v, f], i) => {
    const zy = 390 + i * 32;
    schreibe(n, 1246, zy, 15, FARBE.grau);
    schreibe(v, 1552, zy, 17, f, { mono: true, fett: true, h: RIGHT });
  });
  stroke(...FARBE.linie);
  strokeWeight(1);
  line(1246, 580, 1556, 580);
  schreibe("Schwarzer Pfeil: Blickrichtung u", 1246, 602, 13, FARBE.text, { fett: true });
  schreibe("Steigung dort  ∇f · u", 1246, 630, 14, FARBE.grau);
  schreibe(zahl(du, 2), 1552, 630, 17, FARBE.text, { mono: true, fett: true, h: RIGHT });
  const an = l > 0.02 ? du / l : 0;
  schreibeAbsatz(
    l <= 0.06 ? "Im Minimum ist die Steigung in jede Richtung null." : an > 0.95 ? "Fast genau in Gradientenrichtung: steiler geht es nicht." : an < -0.95 ? "Fast genau gegen den Gradienten: steilster Abstieg." : Math.abs(an) < 0.12 ? "Quer zum Gradienten: entlang der Höhenlinie, Steigung etwa null." : an > 0 ? "Es geht bergauf, aber nicht auf dem steilsten Weg." : "Es geht bergab, aber nicht auf dem steilsten Weg.",
    1246, 656, 310, 13.5, FARBE.grau
  );

  // Steigung über dem Winkel
  panel(P_GKURVE);
  const kx = 940;
  const kb = 610;
  const ky = 826;
  const kh = 30;
  stroke(...FARBE.blass);
  strokeWeight(1);
  line(kx, ky, kx + kb, ky);
  const kurve = [];
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * 2 * Math.PI;
    kurve.push([kx + (i / 120) * kb, ky - ((g[0] * Math.cos(a) + g[1] * Math.sin(a)) / Math.max(l, 0.3)) * kh]);
  }
  linienzug(kurve, FARBE.text, 2.2, 0.8);
  const wa = ((w % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const ga = ((Math.atan2(g[1], g[0]) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const zuX = (a) => kx + (a / (2 * Math.PI)) * kb;
  if (l > 0.02) {
    punkt(zuX(ga), ky - (l / Math.max(l, 0.3)) * kh, 11, FARBE.senf);
    punkt(zuX((ga + Math.PI) % (2 * Math.PI)), ky + (l / Math.max(l, 0.3)) * kh, 11, FARBE.gruen);
  }
  punkt(zuX(wa), ky - (du / Math.max(l, 0.3)) * kh, 13, FARBE.text);
  schreibe("bergauf", kx - 10, ky - 24, 12, FARBE.senf, { h: RIGHT });
  schreibe("bergab", kx - 10, ky + 24, 12, FARBE.gruen, { h: RIGHT });
  ["0°", "90°", "180°", "270°", "360°"].forEach((s, i) => schreibe(s, kx + (i / 4) * kb, 870, 12, FARBE.grau, { h: CENTER }));
}

// =============================================================================
// Thema 3: Lernrate (nach der Handzeichnung aus dem Unterricht)
// =============================================================================
const P_LKURVE = { x: 24, y: 84, w: 1000, h: 580, titel: "Fehlerkurve mit einem Gewicht w" };
const P_LVERLAUF = { x: 24, y: 680, w: 1000, h: 204, titel: "Fehler nach jedem Schritt" };
const P_LERKL = { x: 1040, y: 84, w: 536, h: 250, titel: "" };
const P_LEINST = { x: 1040, y: 350, w: 536, h: 244, titel: "Lernrate η wählen" };
const P_LRECHNUNG = { x: 1040, y: 610, w: 536, h: 274, titel: "" };
const R_LERN = { x: 84, y: 178, w: 916, h: 430 };

function lernEbene() {
  return ebene(R_LERN, KURVE.x, KURVE.y);
}

function lernAktive() {
  return Object.keys(lernAn).filter((id) => lernAn[id]);
}

function zeichneLernrate() {
  const e = lernEbene();
  panel(P_LKURVE);

  // Balken oben: Länge = Größe der Lernrate (wie an der Tafel)
  let bx = 84;
  for (const id of lernAktive()) {
    const eta = lernLaeufe[id].eta;
    const f = lernFarbe(id);
    const b = 24 + eta * 82;
    stroke(...f);
    strokeWeight(3);
    line(bx, 146, bx + b, 146);
    line(bx, 138, bx, 154);
    line(bx + b, 138, bx + b, 154);
    schreibe(`η = ${zahl(eta, 2)}`, bx + b + 8, 147, 13, f, { mono: true, fett: true });
    bx += b + 104;
  }

  // Achsen
  pfeil(R_LERN.x, R_LERN.y + R_LERN.h, R_LERN.x, R_LERN.y - 12, FARBE.text, 2);
  pfeil(R_LERN.x, R_LERN.y + R_LERN.h, R_LERN.x + R_LERN.w + 8, R_LERN.y + R_LERN.h, FARBE.text, 2);
  schreibe("Gewicht w", R_LERN.x + R_LERN.w, R_LERN.y + R_LERN.h + 22, 14, FARBE.text, { h: RIGHT, fett: true });
  push();
  translate(56, R_LERN.y + R_LERN.h / 2);
  rotate(-HALF_PI);
  schreibe("Fehler", 0, 0, 14, FARBE.text, { h: CENTER, fett: true });
  pop();

  ausschnitt(R_LERN.x, R_LERN.y - 14, R_LERN.w + 10, R_LERN.h + 14);
  // waagerechte Tangenten: dort ist die Steigung null
  for (const s of [KURVE.lokal, KURVE.buckel, KURVE.global]) {
    const [x, y] = e.zu(s, fehlerKurve(s)[0]);
    stroke(...FARBE.neutral);
    strokeWeight(2);
    gestrichelt(true);
    line(x - 64, y, x + 64, y);
    gestrichelt(false);
  }
  const kurve = [];
  for (let i = 0; i <= 240; i++) {
    const w = KURVE.x[0] + ((KURVE.x[1] - KURVE.x[0]) * i) / 240;
    kurve.push(e.zu(w, fehlerKurve(w)[0]));
  }
  linienzug(kurve, FARBE.text, 3.4, 1);
  ausschnittEnde();

  const beschriftung = (w, s, dy) => {
    const [x, y] = e.zu(w, fehlerKurve(w)[0]);
    schreibe(s, x, y + dy, 13, FARBE.grau, { h: CENTER });
  };
  beschriftung(KURVE.lokal, "lokales Minimum", 28);
  beschriftung(KURVE.buckel, "Buckel", -22);
  beschriftung(KURVE.global, "tiefstes Minimum", 28);

  // Wege
  const ganz = Math.floor(lernK);
  const teil = lernK - ganz;
  ausschnitt(R_LERN.x, R_LERN.y - 14, R_LERN.w + 10, R_LERN.h + 14);
  const reihenfolge = lernAktive().sort((a) => (a === lernFokus ? 1 : -1));
  for (const id of reihenfolge) {
    const l = lernLaeufe[id];
    const f = lernFarbe(id);
    const ort = (k) => e.zu(l.w[k], fehlerKurve(l.w[k])[0]);
    // ältere Pfeile verblassen, damit das Pendeln lesbar bleibt
    for (let k = 0; k < ganz; k++) {
      const alter = ganz - 1 - k;
      const a = alter < 5 ? 1 : Math.max(0.22, 1 - (alter - 4) * 0.12);
      const [x1, y1] = ort(k);
      const [x2, y2] = ort(k + 1);
      pfeil(x1, y1, x2, y2, mische(FARBE.flaeche, f, a), 3, 12);
    }
    let [px, py] = ort(ganz);
    if (ganz < LERN_ENDE && teil > 0) {
      // erst Tangente anlegen, dann springen
      if (id === lernFokus && teil < 0.55) {
        const m = fehlerKurve(l.w[ganz])[1];
        const [tx1, ty1] = e.zu(l.w[ganz] - 0.7 / Math.hypot(1, m * 0.55), 0);
        const [tx2, ty2] = e.zu(l.w[ganz] + 0.7 / Math.hypot(1, m * 0.55), 0);
        const dy = (m * (0.7 / Math.hypot(1, m * 0.55)) * R_LERN.h) / (KURVE.y[1] - KURVE.y[0]);
        stroke(...f);
        strokeWeight(2.4);
        gestrichelt(true);
        line(tx1, py + dy, tx2, py - dy);
        gestrichelt(false);
      }
      const t = weich(begrenzen((teil - 0.4) / 0.6, 0, 1));
      const [zx, zy] = ort(ganz + 1);
      if (t > 0.02) {
        pfeil(px, py, px + (zx - px) * t, py + (zy - py) * t, f, 3, 12);
        px += (zx - px) * t;
        py += (zy - py) * t;
      }
    }
    punkt(px, py, id === lernFokus ? 18 : 14, f);
  }
  ausschnittEnde();
  const [sx] = e.zu(lernStart, 0);
  schreibe("▲ Start", sx, R_LERN.y + R_LERN.h + 22, 13, FARBE.grau, { h: CENTER });
  if (innen(R_LERN, mausX(), mausY())) {
    cursor(HAND);
  }

  zeichneLernVerlauf(ganz);
  zeichneLernErklaerung(ganz);
  panel(P_LEINST);
  schreibe(`η = ${zahl(eigeneEta, 2)}`, 1478, 511, 14, VIOLETT, { mono: true, fett: true });
  zeichneLernRechnung(ganz);
}

function zeichneLernVerlauf(ganz) {
  const p = P_LVERLAUF;
  panel(p);
  const r = { x: p.x + 60, y: p.y + KOPF_H + 16, w: p.w - 90, h: p.h - KOPF_H - 50 };
  stroke(...FARBE.blass);
  strokeWeight(1);
  line(r.x, r.y + r.h, r.x + r.w, r.y + r.h);
  line(r.x, r.y, r.x, r.y + r.h);
  const zu = (k, w) => [r.x + (k / LERN_ENDE) * r.w, r.y + r.h - (begrenzen(fehlerKurve(w)[0], 0, 10) / 10) * r.h];
  for (const id of lernAktive()) {
    const l = lernLaeufe[id];
    const f = lernFarbe(id);
    const liste = [];
    for (let k = 0; k <= ganz; k++) {
      liste.push(zu(k, l.w[k]));
    }
    linienzug(liste, f, 2.4, 1);
    noStroke();
    fill(...f);
    for (const q of liste) {
      circle(q[0], q[1], 7);
    }
  }
  schreibe("0", r.x - 8, r.y + r.h, 12, FARBE.grau, { h: RIGHT });
  schreibe("10", r.x - 8, r.y + 2, 12, FARBE.grau, { h: RIGHT });
  for (let k = 0; k <= LERN_ENDE; k += 4) {
    schreibe(String(k), r.x + (k / LERN_ENDE) * r.w, r.y + r.h + 13, 12, FARBE.grau, { h: CENTER });
  }
  schreibe("Schritt", r.x + r.w, p.y + 18, 13, FARBE.grau, { h: RIGHT });
}

function lernUrteil(l) {
  if (l.art === "lokal") {
    return `Bleibt ab Schritt ${l.ruheAb} im lokalen Minimum. Die Schritte sind zu kurz, um über den Buckel zu kommen. Das tiefere Tal dahinter wird nie gefunden.`;
  }
  if (l.art === "global") {
    return `Kommt über den Buckel und erreicht nach ${l.ruheAb} Schritten das tiefste Minimum. Die Schritte werden dort von selbst kleiner, weil die Steigung abnimmt.`;
  }
  if (l.art === "langsam") {
    return `Die Schritte sind so klein, dass das Lernen auch nach ${LERN_SCHRITTE} Schritten noch nicht fertig ist. Das kostet viel Rechenzeit.`;
  }
  if (l.art === "steht") {
    return "Hier ist die Steigung null, also bleibt das Verfahren stehen, obwohl kein Minimum erreicht ist.";
  }
  const enden = l.w.slice(-20);
  if (Math.max(...enden) - Math.min(...enden) < 1.2) {
    return "Findet ein Tal, trifft den Boden aber nicht: Der Punkt springt immer wieder von einer Seite auf die andere.";
  }
  return "Springt über die Täler hinweg von Hang zu Hang und kommt nicht zur Ruhe. Der Fehler sinkt nicht dauerhaft.";
}

function zeichneLernErklaerung(ganz) {
  const l = lernLaeufe[lernFokus];
  const e = LERNRATEN.find((x) => x.id === lernFokus);
  const p = P_LERKL;
  p.titel = `Lernrate ${e ? e.name : "selbst gewählt"} · Schritt ${ganz}`;
  panel(p);
  const ty = schreibeAbsatz("Die Steigung sagt, in welche Richtung es bergab geht. Der Sprung ist Lernrate η mal Steigung: Wo die Kurve flach ist, bleibt er auch mit großer Lernrate kurz.", p.x + 16, p.y + 46, p.w - 32, 14.5, FARBE.grau);
  const fertig = lernK >= Math.min(LERN_ENDE, l.ruheAb > 0 ? l.ruheAb : 7);
  const ty2 = schreibeAbsatz(
    fertig ? lernUrteil(l) : "Beobachte den hervorgehobenen Punkt: erst wird die Tangente angelegt, dann folgt der Sprung.",
    p.x + 16, ty + 10, p.w - 32, 14.5, fertig ? lernFarbe(lernFokus) : FARBE.text
  );
  schreibeAbsatz("Welche Lernrate passt, hängt von Kurve und Startpunkt ab. Probiere einen anderen Start aus!", p.x + 16, ty2 + 10, p.w - 32, 13.5, FARBE.blass);
}

function zeichneLernRechnung(ganz) {
  const p = P_LRECHNUNG;
  const l = lernLaeufe[lernFokus];
  const k = Math.min(ganz, LERN_ENDE - 1);
  const w = l.w[k];
  const [f, m] = fehlerKurve(w);
  const neu = l.w[k + 1];
  const farbe = lernFarbe(lernFokus);
  p.titel = `Schritt ${k + 1} nachgerechnet`;
  panel(p);
  schreibe("w neu  =  w − η · Steigung", p.x + 20, p.y + 58, 17, FARBE.text, { mono: true, fett: true });
  const zeilen = [
    ["Gewicht w", zahl(w, 2)],
    ["Fehler dort", zahl(f, 2)],
    ["Steigung der Tangente", zahl(m, 2)],
    ["Lernrate η", zahl(l.eta, 2)],
    ["Sprung  −η · Steigung", zahl(neu - w, 2)],
  ];
  zeilen.forEach(([n, v], i) => {
    const y = p.y + 88 + i * 25;
    schreibe(n, p.x + 20, y, 14, FARBE.grau);
    schreibe(v, p.x + 300, y, 15, FARBE.text, { mono: true, h: RIGHT });
  });
  const klammer = (v) => (v < 0 ? `(${zahl(v, 2)})` : zahl(v, 2));
  schreibe(`w neu = ${zahl(w, 2)} − ${zahl(l.eta, 2)} · ${klammer(m)} = ${zahl(neu, 2)}`, p.x + 20, p.y + 228, 15, farbe, { mono: true, fett: true });
  const neuF = fehlerKurve(neu)[0];
  schreibe(`Fehler ${zahl(f, 2)} → ${zahl(neuF, 2)}  ${neuF <= f + 0.005 ? "kleiner oder gleich ✓" : "größer geworden ✗"}`, p.x + 20, p.y + 254, 14, neuF <= f + 0.005 ? FARBE.gruen : FARBE.akzent);
}

// =============================================================================
// Thema 4: Jacobi-Matrix
// =============================================================================
const P_JEIN = { x: 24, y: 84, w: 402, h: 440, titel: "Eingangsraum" };
const P_JAUS = { x: 442, y: 84, w: 402, h: 440, titel: "Ausgangsraum nach F" };
const P_JLUPE = { x: 24, y: 540, w: 402, h: 344, titel: "Lupe" };
const P_JWERTE = { x: 442, y: 540, w: 402, h: 344, titel: "Jacobi-Matrix am Punkt" };
const P_JNETZ = { x: 860, y: 330, w: 716, h: 554, titel: "Kettenregel im neuronalen Netz" };
const R_JEIN = { x: 45, y: 134, w: 360, h: 360 };

function zeichneJacobi() {
  const rad = jacRadius;
  const verzerrt = weich(begrenzen(zeit / 2.5, 0, 1)); // einmal beim Öffnen und mit R
  panel(P_JEIN);
  bildEingang(R_JEIN, jacPunkt, rad);
  schreibe("Punkt ziehen", 225, 509, 12, FARBE.blass, { h: CENTER });
  if (innen(R_JEIN, mausX(), mausY())) {
    cursor(HAND);
  }
  panel(P_JAUS);
  bildAusgang({ x: 463, y: 134, w: 360, h: 360 }, jacPunkt, rad, false, verzerrt);
  panel(P_JLUPE);
  bildAusgang({ x: 90, y: 586, w: 270, h: 270 }, jacPunkt, rad, true, verzerrt);
  panel(P_JWERTE);
  schreibe("J =", 464, 622, 19, FARBE.text, { mono: true });
  zeichneMatrix(ABBILDUNG.J(...jacPunkt), 512, 586, 84, 36, 18, FARBE.blau);
  const luecke = groessteLuecke(jacPunkt[0], jacPunkt[1], rad);
  schreibe("Radius r", 464, 686, 14, FARBE.grau);
  schreibe(zahl(rad, 2), 820, 686, 16, FARBE.text, { mono: true, h: RIGHT });
  schreibe("größte Abweichung", 464, 712, 14, FARBE.grau);
  schreibe(zahl(luecke, 3), 820, 712, 16, FARBE.text, { mono: true, h: RIGHT });
  schreibe("── wirklicher Verlauf F", 464, 744, 14, FARBE.senf, { fett: true });
  schreibe("- - Näherung nur mit J", 464, 768, 14, FARBE.blau, { fett: true });
  schreibeAbsatz("Zieh den Regler nach links: Je kleiner der Kreis, desto besser passt die Näherung. Halber Radius, ungefähr ein Viertel der Abweichung.", 464, 792, 356, 13.5, FARBE.grau);

  P_RECHTS.titel = "Was sagt die Jacobi-Matrix?";
  panel(P_RECHTS);
  zeichneErklaerText(P_RECHTS, {
    text:
      "Hat eine Funktion mehrere Ausgänge, gehört zu jedem Ausgang ein eigener Gradient. Untereinander geschrieben ergeben sie die Jacobi-Matrix. Sie sagt, wie sich kleine Änderungen am Eingang auf alle Ausgänge auswirken. " +
      "Sie ist selbst kein Optimierungsverfahren, sondern das Werkzeug dahinter: Backpropagation rechnet mit ihr.",
    zeilen: 5,
    formeln: ["F(x + Δx) ≈ F(x) + J · Δx", "Zeile i = Ausgang i,  Spalte j = Eingang j"],
  }, 10);

  panel(P_JNETZ);
  const n = ueberblickNetz();
  const ph = (zeit / 5) % 1;
  const bild = zeichneNetzbild({ x: 890, y: 384, w: 656, h: 218 }, n, ph, true);
  ["Eingang x", "Schicht h₁", "Schicht h₂", "Ausgang y"].forEach((s, i) => schreibe(s, bild.xs[i], 382, 13, FARBE.grau, { h: CENTER }));
  schreibe(ph < 0.48 ? "vorwärts: Werte ausrechnen" : "rückwärts: Schicht für Schicht mit der Jacobi-Matrix malnehmen", 1218, 624, 15, ph < 0.48 ? FARBE.text : FARBE.senf, { h: CENTER, fett: true });
  zeichneKettenregel(894, 654, 46, n, true);
  schreibeAbsatz(
    "Jede Schicht hat ihre eigene Jacobi-Matrix. Malgenommen ergeben sie die Wirkung des Eingangs auf den Ausgang. Beim Training geht es am Ende noch einen Schritt weiter bis zu den Gewichten.",
    880, 832, 680, 13.5, FARBE.grau, 3
  );
}

// =============================================================================
// Thema 5: Hesse-Matrix
// =============================================================================
const P_H3D = { x: 24, y: 84, w: 820, h: 800, titel: "Fläche mit Kuppe, Mulde und zwei Sattelpunkten" };
const P_HKARTE = { x: 860, y: 330, w: 350, h: 554, titel: "Höhenkarte von oben" };
const P_HWERTE = { x: 1226, y: 330, w: 350, h: 554, titel: "Krümmung am Punkt" };
const R_HKARTE = { x: 880, y: 382, w: 310, h: 310 };

function zeichneHesse() {
  panel(P_H3D);
  bildWelle({ x: 44, y: 136, w: 780, h: 640 }, hesseDrehung, hessePunkt, true);
  const steil = Math.hypot(...WELLE.g(...hessePunkt));
  const hier = kruemmungsArt(eigen2(WELLE.h(...hessePunkt)).werte);
  const [kopf, satz] =
    steil < 0.03
      ? {
          kuppe: ["Station Kuppe", "Kugeln angestupst: Alle rollen weg. In jede Richtung geht es bergab, das ist ein Maximum."],
          mulde: ["Station Mulde", "Kugeln angestupst: Alle kommen zurück. In jede Richtung geht es bergauf, das ist ein Minimum."],
          sattel: ["Station Sattel", "Die blauen Kugeln kommen zurück, die roten rollen weg. Es ist weder ein Minimum noch ein Maximum."],
        }[hier]
      : hesseHand
        ? ["Freie Stelle", "Hier ist die Steigung nicht null. Die Bögen zeigen die Krümmung: rot = bergab, blau = bergauf gekrümmt."]
        : ["Unterwegs zur nächsten Station", "Achte auf die Bögen: Wechselt einer von Rot nach Blau, dreht sich dort die Krümmung um."];
  schreibe(kopf, 48, 778, 19, VIOLETT, { titel: true, fett: true });
  schreibeAbsatz(satz, 48, 796, 772, 14, FARBE.grau, 2);

  P_RECHTS.titel = "Was sagt die Hesse-Matrix?";
  panel(P_RECHTS);
  zeichneErklaerText(P_RECHTS, {
    text:
      "Die Hesse-Matrix enthält die zweiten Ableitungen: Sie beschreibt, wie sich die Steigung ändert, also die Krümmung. Ihre Eigenwerte λ₁ und λ₂ sind die kleinste und die größte Krümmung. " +
      "Ist der Gradient null, verrät erst die Krümmung, ob man in einem Minimum, auf einem Maximum oder auf einem Sattelpunkt steht.",
    zeilen: 5,
    formeln: ["f(x, y) = x³/3 − x + y³/3 − y + 0,18·x·y", "H = [ 2x  0,18 ;  0,18  2y ]", "Newton-Schritt  −H⁻¹·∇f :  nutzt Steigung und Krümmung"],
  }, 10);

  panel(P_HKARTE);
  feld(R_HKARTE);
  const b = WELLE.bereich;
  const e = ebene(R_HKARTE, [-b, b], [-b, b]);
  ausschnitt(R_HKARTE.x, R_HKARTE.y, R_HKARTE.w, R_HKARTE.h);
  zeichneHoehenlinien("welle", e, WELLE.f, [-1.4, -1.1, -0.8, -0.5, -0.2, 0, 0.2, 0.5, 0.8, 1.1, 1.4, 1.7], 80);
  const H = WELLE.h(...hessePunkt);
  const ew = eigen2(H);
  const [px, py] = e.zu(...hessePunkt);
  ew.vektoren.forEach((v, i) => {
    stroke(...krFarbe(ew.werte[i]));
    strokeWeight(4);
    line(px - v[0] * 30, py + v[1] * 30, px + v[0] * 30, py - v[1] * 30);
  });
  punkt(px, py, 15, VIOLETT);
  for (const s of STATIONAER) {
    const [x, y] = e.zu(...s.p);
    noFill();
    stroke(...FARBE.text);
    strokeWeight(2);
    circle(x, y, 13);
  }
  ausschnittEnde();
  if (innen(R_HKARTE, mausX(), mausY())) {
    cursor(HAND);
  }
  schreibe("○ hier ist der Gradient null", 880, 712, 13, FARBE.text);
  schreibeAbsatz(
    "Bei Netzen mit vielen Gewichten sind Sattelpunkte viel häufiger als schlechte lokale Minima: Es genügt eine einzige Richtung, in die es noch bergab geht.",
    880, 736, 310, 13.5, FARBE.grau
  );

  panel(P_HWERTE);
  schreibe("H =", 1246, 418, 19, FARBE.text, { mono: true });
  zeichneMatrix(H, 1292, 382, 88, 36, 18, VIOLETT);
  schreibe(`λ₁ = ${zahl(ew.werte[0], 2)}`, 1246, 500, 17, krFarbe(ew.werte[0]), { mono: true, fett: true });
  schreibe(`λ₂ = ${zahl(ew.werte[1], 2)}`, 1246, 530, 17, krFarbe(ew.werte[1]), { mono: true, fett: true });
  balkenEigenwerte(1386, 489, 170, ew.werte, 22);
  const art = ART_TEXT[kruemmungsArt(ew.werte)];
  schreibe(art[0], 1246, 586, 24, FARBE.text, { titel: true, fett: true });
  let ty = schreibeAbsatz(art[1], 1246, 608, 310, 14, FARBE.grau);
  const g = WELLE.g(...hessePunkt);
  const l = Math.hypot(...g);
  schreibe(`Gradient |∇f| = ${zahl(l, 2)}`, 1246, ty + 24, 15, FARBE.senf, { mono: true });
  ty = schreibeAbsatz(
    l < 0.05
      ? kruemmungsArt(ew.werte) === "sattel"
        ? "Die Steigung ist null, aber es ist kein Minimum. In der roten Richtung geht es noch weiter bergab."
        : `Die Steigung ist null: Hier liegt ein lokales ${kruemmungsArt(ew.werte) === "kuppe" ? "Maximum" : "Minimum"}.`
      : "Die Steigung ist nicht null: Der Punkt würde sich noch bewegen.",
    1246, ty + 44, 310, 14, FARBE.grau
  );
  schreibeAbsatz("Aufwand: Bei 1 Million Gewichten hat H schon 1 Billion Einträge. Darum arbeitet man bei großen Netzen fast nur mit dem Gradienten.", 1246, 806, 310, 13, FARBE.blass);
}

// =============================================================================
// Thema 6: Newton-Verfahren (ein Gewicht)
// =============================================================================
const P_NKURVE = { x: 24, y: 84, w: 1000, h: 470, titel: "" };
const P_NSTEIG = { x: 24, y: 570, w: 1000, h: 314, titel: "Dasselbe von der Steigung aus gesehen: Nullstelle suchen" };
const P_NERKL = { x: 1040, y: 84, w: 536, h: 260, titel: "" };
const P_NEINST = { x: 1040, y: 360, w: 536, h: 136, titel: "Kurve und Ablauf" };
const P_NRECH = { x: 1040, y: 512, w: 536, h: 372, titel: "" };
const R_NKURVE = { x: 84, y: 146, w: 916, h: 370 };
const R_NSTEIG = { x: 84, y: 624, w: 916, h: 226 };

function newtonStand(kv, weg, kk) {
  const k = Math.min(weg.n, Math.floor(kk));
  const fertig = k >= weg.n;
  const w = weg.w[k];
  const t = fertig ? 0 : kk - k;
  return {
    kv,
    weg,
    k,
    fertig,
    w,
    neu: fertig ? w : weg.w[k + 1],
    t,
    f: kv.f(w),
    g: kv.g(w),
    h: kv.h(w),
    anlegen: weich(begrenzen(t / 0.35, 0, 1)), // Parabel wächst
    sprung: weich(begrenzen((t - 0.5) / 0.28, 0, 1)), // zum Scheitel
    fallen: weich(begrenzen((t - 0.8) / 0.2, 0, 1)), // auf die Kurve
    phase: fertig ? -1 : t < 0.42 ? 0 : t < 0.8 ? 1 : 2,
  };
}

// Fehlerkurve mit Schmiegeparabel, Scheitel und Punkt
function bildNewton(r, s) {
  const { kv, w, neu, t, anlegen, sprung, fallen } = s;
  const parabel = (x) => s.f + s.g * (x - w) + 0.5 * s.h * (x - w) * (x - w);
  const e = ebene(r, kv.x, kv.y);
  pfeil(r.x, r.y + r.h, r.x, r.y - 10, FARBE.text, 2);
  pfeil(r.x, r.y + r.h, r.x + r.w + 8, r.y + r.h, FARBE.text, 2);
  schreibe("Gewicht w", r.x + r.w, r.y + r.h + 20, 14, FARBE.text, { h: RIGHT, fett: true });
  achsenText("Fehler f", r);
  ausschnitt(r.x, r.y - 10, r.w, r.h + 10);
  linienzug(kurvenPunkte(e, kv.f, kv.x[0], kv.x[1]), FARBE.text, 3.4, 1);
  // frühere Stellen
  for (let i = 0; i < s.k; i++) {
    const [x, y] = e.zu(s.weg.w[i], kv.f(s.weg.w[i]));
    noStroke();
    fill(...FARBE.akzent, 110);
    circle(x, y, 11);
    schreibe(String(i), x, y - 16, 13, FARBE.grau, { h: CENTER, mono: true });
  }
  if (!s.fertig && t > 0) {
    const halb = 0.4 + anlegen * (kv.x[1] - kv.x[0]);
    linienzug(kurvenPunkte(e, parabel, w - halb, w + halb), VIOLETT, 3, 0.95);
    if (anlegen >= 1) {
      const [sx, sy] = e.zu(neu, parabel(neu));
      stroke(...VIOLETT);
      strokeWeight(1.8);
      gestrichelt(true);
      line(sx, sy, sx, r.y + r.h);
      line(sx, sy, ...e.zu(neu, kv.f(neu)));
      gestrichelt(false);
      noFill();
      strokeWeight(2.4);
      circle(sx, sy, 17);
      marke("Scheitel", begrenzen(sx, r.x + 44, r.x + r.w - 44), begrenzen(sy + (s.h < 0 ? -26 : 26), r.y + 6, r.y + r.h - 14), VIOLETT, CENTER);
    }
  }
  const xJetzt = w + (neu - w) * sprung;
  const yJetzt = s.f + (parabel(neu) - s.f) * sprung + (kv.f(neu) - parabel(neu)) * fallen;
  const [px, py] = e.zu(xJetzt, sprung < 1 ? parabel(xJetzt) : yJetzt);
  punkt(px, py, 18, FARBE.akzent);
  ausschnittEnde();
}

function zeichneNewton() {
  const s = newtonStand(NEWTON_KURVEN[newtonKurve], newtonWeg, newtonK);
  const { kv, w, neu, t, anlegen, sprung, fallen } = s;
  const xJetzt = w + (neu - w) * sprung;
  P_NKURVE.titel = `Fehlerkurve: ${kv.name}`;
  panel(P_NKURVE);
  bildNewton(R_NKURVE, s);
  if (innen(R_NKURVE, mausX(), mausY())) {
    cursor(HAND);
  }

  // --- unten: Steigung, Tangente und Nullstelle ---
  panel(P_NSTEIG);
  let gMax = 0.5;
  for (const x of newtonWeg.w) {
    gMax = Math.max(gMax, Math.abs(kv.g(x)) * 1.25);
  }
  const d = ebene(R_NSTEIG, kv.x, [-gMax, gMax]);
  const nullY = d.zu(0, 0)[1];
  pfeil(R_NSTEIG.x, R_NSTEIG.y + R_NSTEIG.h, R_NSTEIG.x, R_NSTEIG.y - 8, FARBE.text, 2);
  pfeil(R_NSTEIG.x, nullY, R_NSTEIG.x + R_NSTEIG.w + 8, nullY, FARBE.text, 2);
  achsenText("Steigung f ′", R_NSTEIG);
  schreibe("0", R_NSTEIG.x - 9, nullY, 13, FARBE.grau, { h: RIGHT });
  ausschnitt(R_NSTEIG.x, R_NSTEIG.y - 8, R_NSTEIG.w, R_NSTEIG.h + 16);
  linienzug(kurvenPunkte(d, kv.g, kv.x[0], kv.x[1]), FARBE.senf, 3.2, 1);
  if (!s.fertig && t > 0) {
    const [ax, ay] = d.zu(w, s.g);
    const [zx, zy] = d.zu(neu, 0);
    stroke(...VIOLETT);
    strokeWeight(3);
    line(ax, ay, ax + (zx - ax) * anlegen, ay + (zy - ay) * anlegen);
    if (anlegen >= 1) {
      noFill();
      strokeWeight(2.4);
      circle(zx, zy, 17);
    }
  }
  const gJetzt = s.g * (1 - sprung) + kv.g(neu) * fallen;
  punkt(...d.zu(xJetzt, s.fertig ? s.g : gJetzt), 15, FARBE.akzent);
  ausschnittEnde();
  schreibe("Tangente an die Steigung bis zur Nullstelle verlängern: dieselbe Stelle wie der Scheitel oben.", 84, 868, 13, FARBE.grau);

  zeichneNewtonText(s);
}

function kurvenPunkte(e, f, von, bis) {
  const a = Math.max(von, e.bx[0]);
  const b = Math.min(bis, e.bx[1]);
  const liste = [];
  for (let i = 0; i <= 160; i++) {
    const x = a + ((b - a) * i) / 160;
    liste.push(e.zu(x, f(x)));
  }
  return liste;
}

function achsenText(s, r) {
  push();
  translate(r.x - 32, r.y + r.h / 2);
  rotate(-HALF_PI);
  schreibe(s, 0, 0, 14, FARBE.text, { h: CENTER, fett: true });
  pop();
}

function zeichneNewtonText(s) {
  const p = P_NERKL;
  p.titel = s.fertig ? `Fertig nach ${newtonWeg.n} ${newtonWeg.n === 1 ? "Schritt" : "Schritten"}` : `So geht Newton · Schritt ${s.k + 1}`;
  panel(p);
  const teile = [
    "1  Parabel anlegen: gleiche Höhe, gleiche Steigung und gleiche Krümmung wie die Fehlerkurve an dieser Stelle.",
    "2  Zum Scheitel der Parabel springen. Den kann man direkt ausrechnen.",
    "3  Zurück auf die Fehlerkurve und dort von vorne beginnen.",
  ];
  let ty = p.y + 46;
  teile.forEach((z, i) => {
    ty = schreibeAbsatz(z, p.x + 16, ty, p.w - 32, 14.5, s.phase === i ? VIOLETT : FARBE.grau) + 7;
  });
  let urteil;
  if (s.fertig) {
    urteil = {
      minimum: newtonKurve === "parabel" ? "Die Kurve ist selbst eine Parabel. Darum passt sie genau, und ein Schritt genügt." : "Im Minimum. Je näher man kommt, desto besser passt die Parabel, desto genauer wird der Sprung.",
      maximum: "Auf dem Buckel gelandet! Hier ist die Steigung auch null, es ist aber ein Maximum. Newton sucht nur „Steigung null“.",
      weg: "Fast keine Krümmung: Der Scheitel liegt weit außerhalb, der nächste Sprung geht ins Leere.",
    }[newtonWeg.art];
  } else if (s.h < 0) {
    urteil = "Achtung: Die Krümmung ist negativ. Die Parabel ist nach unten offen, ihr Scheitel ist der höchste Punkt. Es geht bergauf!";
  } else {
    urteil = "Eine Lernrate braucht man nicht: Die Krümmung bestimmt, wie weit gesprungen wird.";
  }
  const farbe = s.fertig ? (newtonWeg.art === "minimum" ? FARBE.gruen : FARBE.akzent) : s.h < 0 ? FARBE.akzent : FARBE.text;
  schreibeAbsatz(urteil, p.x + 16, ty + 4, p.w - 32, 14.5, farbe);

  panel(P_NEINST);

  const q = P_NRECH;
  q.titel = s.fertig ? "Endstand" : `Schritt ${s.k + 1} nachgerechnet`;
  panel(q);
  schreibe("w neu = w − Steigung / Krümmung", q.x + 20, q.y + 58, 17, FARBE.text, { mono: true, fett: true });
  [
    ["Gewicht w", zahl(s.w, 3), FARBE.text],
    ["Fehler f(w)", zahl(s.f, 3), FARBE.text],
    ["Steigung f ′(w)", zahl(s.g, 3), FARBE.senf],
    ["Krümmung f ″(w)", zahl(s.h, 3), VIOLETT],
  ].forEach(([n, v, f], i) => {
    schreibe(n, q.x + 20, q.y + 92 + i * 27, 14.5, FARBE.grau);
    schreibe(v, q.x + 300, q.y + 92 + i * 27, 16, f, { mono: true, h: RIGHT, fett: true });
  });
  if (!s.fertig) {
    const kl = (v) => (v < 0 ? `(${zahl(v, 3)})` : zahl(v, 3));
    schreibe(`w neu = ${zahl(s.w, 3)} − ${kl(s.g)} / ${kl(s.h)} = ${zahl(s.neu, 3)}`, q.x + 20, q.y + 212, 15, VIOLETT, { mono: true, fett: true });
  }
  stroke(...FARBE.linie);
  strokeWeight(1);
  line(q.x + 16, q.y + 236, q.x + q.w - 16, q.y + 236);
  schreibe("Und mit vielen Gewichten?", q.x + 20, q.y + 258, 14.5, FARBE.text, { fett: true });
  schreibe("Steigung → Gradient ∇f     Krümmung → Hesse-Matrix H", q.x + 20, q.y + 283, 14, FARBE.grau);
  schreibe("w ← w − H⁻¹·∇f", q.x + 20, q.y + 309, 17, VIOLETT, { mono: true, fett: true });
  schreibeAbsatz("Aus der Parabel wird eine Schüssel, aus dem Teilen ein Gleichungssystem.", q.x + 20, q.y + 328, q.w - 40, 13.5, FARBE.grau);
}

// =============================================================================
// Thema 7: Optimierer-Rennen
// =============================================================================
const P_RKARTE = { x: 24, y: 84, w: 820, h: 800, titel: "" };
const P_RERKL = { x: 860, y: 84, w: 716, h: 200, titel: "" };
const P_REINST = { x: 860, y: 300, w: 716, h: 172, titel: "Einstellungen" };
const P_RTAB = { x: 860, y: 488, w: 716, h: 196, titel: "Zwischenstand" };
const P_RKURVE = { x: 860, y: 700, w: 716, h: 184, titel: "Fehler über dem Minimum (beide Achsen logarithmisch)" };
const R_RENNEN = { x: 44, y: 136, w: 780, h: 690 };

function zeichneRennen() {
  const land = LANDSCHAFTEN[landschaft];
  P_RKARTE.titel = `Fehlerlandschaft von oben: ${land.name}`;
  panel(P_RKARTE);
  const e = bildLandschaft(R_RENNEN, landschaft);
  ausschnitt(R_RENNEN.x, R_RENNEN.y, R_RENNEN.w, R_RENNEN.h);
  for (const m of land.minima) {
    stern(...e.zu(...m), 14);
  }
  for (const m of land.lokal || []) {
    const [x, y] = e.zu(...m);
    noFill();
    stroke(...FARBE.text);
    strokeWeight(2);
    circle(x, y, 16);
  }
  if (landschaft === "sattel") {
    const [x, y] = e.zu(0, 0);
    marke("Sattel", x, y + 24, FARBE.grau, CENTER);
  }
  for (const art of Object.keys(VERFAHREN)) {
    if (rennAn[art]) {
      zeichneSpur(e, rennLaeufe[art], rennK, verfahrenFarbe(art), 3, art === "newton");
    }
  }
  const [sx, sy] = e.zu(...rennStart);
  noFill();
  stroke(...FARBE.text);
  strokeWeight(2);
  circle(sx, sy, 22);
  ausschnittEnde();
  schreibe("Start", sx + (sx < R_RENNEN.x + 70 ? 16 : -16), sy + 2, 13, FARBE.text, { fett: true, h: sx < R_RENNEN.x + 70 ? LEFT : RIGHT });
  schreibe(`★ ${land.minima.length > 1 ? "Minima" : "tiefstes Minimum"}${land.lokal ? "   ○ lokales Minimum" : ""}   blaue Linien: kleiner Fehler   rote Linien: großer Fehler`, 44, 856, 13, FARBE.grau);
  if (innen(R_RENNEN, mausX(), mausY())) {
    cursor(HAND);
  }

  P_RERKL.titel = land.name;
  panel(P_RERKL);
  const ty = schreibeAbsatz(land.text, 876, 132, 684, 14.5, FARBE.text);
  schreibeAbsatz(
    "Momentum behält Schwung aus früheren Schritten. Adam passt zusätzlich die Schrittweite für jedes Gewicht an. Newton nutzt die Krümmung und braucht keine Lernrate, muss aber in jedem Schritt die Hesse-Matrix berechnen und das Gleichungssystem dazu lösen.",
    876, ty + 10, 684, 14, FARBE.grau
  );
  panel(P_REINST);

  // Tabelle
  panel(P_RTAB);
  schreibe("Verfahren", 876, 536, 12.5, FARBE.blass);
  schreibe("Schritte", 1150, 536, 12.5, FARBE.blass, { h: RIGHT });
  schreibe("Fehler f", 1290, 536, 12.5, FARBE.blass, { h: RIGHT });
  schreibe("Stand", 1320, 536, 12.5, FARBE.blass);
  Object.keys(VERFAHREN).forEach((art, i) => {
    const y = 564 + i * 30;
    const lauf = rennLaeufe[art];
    const f = verfahrenFarbe(art);
    const an = rennAn[art];
    const k = Math.min(lauf.n, Math.floor(rennK));
    noStroke();
    fill(f[0], f[1], f[2], an ? 255 : 70);
    circle(884, y, 13);
    schreibe(VERFAHREN[art].name, 900, y, 15, an ? FARBE.text : FARBE.blass, { fett: true });
    if (!an) {
      schreibe("ausgeblendet", 1320, y, 14, FARBE.blass);
      return;
    }
    schreibe(tausender(k), 1150, y, 15, FARBE.text, { mono: true, h: RIGHT });
    const wert = land.f(lauf.xs[k], lauf.ys[k]);
    schreibe(Math.abs(wert) >= 1e6 ? "riesig" : zahl(wert, 3), 1290, y, 15, FARBE.text, { mono: true, h: RIGHT });
    const fertig = rennK >= lauf.n;
    const [s, sf] = !fertig
      ? ["unterwegs …", FARBE.grau]
      : {
          ziel: ["am Minimum ✓", FARBE.gruen],
          lokal: ["im lokalen Minimum", FARBE.senf],
          sattel: ["steht, aber kein Minimum ✗", FARBE.akzent],
          weg: ["Lernrate zu groß: weg ✗", FARBE.akzent],
          ende: ["nach 40 000 Schritten offen ✗", FARBE.akzent],
        }[lauf.status];
    schreibe(s, 1320, y, 14, sf, { fett: fertig });
  });
  zeichneRennKurve(land);
}

function zeichneRennKurve(land) {
  const p = P_RKURVE;
  panel(p);
  const r = { x: p.x + 62, y: p.y + KOPF_H + 12, w: p.w - 84, h: p.h - KOPF_H - 44 };
  const tief = Math.min(...land.minima.map((m) => land.f(...m)));
  const lx = Math.log10(rennEnde() + 1);
  const oben = 3;
  const unten = -5;
  const zu = (k, f) => [r.x + (Math.log10(k + 1) / lx) * r.w, r.y + ((oben - begrenzen(Math.log10(Math.max(1e-9, f - tief)), unten, oben)) / (oben - unten)) * r.h];
  stroke(...FARBE.blass);
  strokeWeight(1);
  line(r.x, r.y + r.h, r.x + r.w, r.y + r.h);
  line(r.x, r.y, r.x, r.y + r.h);
  for (const [w, s] of [[1000, "1000"], [1, "1"], [0.001, "0,001"]]) {
    const y = zu(0, tief + w)[1];
    stroke(...FARBE.linie);
    line(r.x, y, r.x + r.w, y);
    schreibe(s, r.x - 7, y, 11.5, FARBE.grau, { h: RIGHT });
  }
  for (const k of [1, 10, 100, 1000, 10000]) {
    if (k <= rennEnde()) {
      schreibe(tausender(k), zu(k, 1)[0], r.y + r.h + 13, 11.5, FARBE.grau, { h: CENTER });
    }
  }
  schreibe("Schritt", p.x + p.w - 16, p.y + 18, 13, FARBE.grau, { h: RIGHT });
  for (const art of Object.keys(VERFAHREN)) {
    if (!rennAn[art]) {
      continue;
    }
    const l = rennLaeufe[art];
    const ende = Math.min(l.n, Math.floor(rennK));
    const liste = [];
    // Schritte im gleichen Abstand auf der logarithmischen Achse
    for (let k = 0; k <= ende; k = Math.max(k + 1, Math.floor(k * 1.02))) {
      liste.push(zu(k, land.f(l.xs[k], l.ys[k])));
    }
    const letzter = zu(ende, land.f(l.xs[ende], l.ys[ende]));
    liste.push(letzter);
    linienzug(liste, verfahrenFarbe(art), 2.4, 1);
    punkt(letzter[0], letzter[1], 10, verfahrenFarbe(art));
  }
}

const THEMA_ZEICHNEN = {
  ueberblick: zeichneUeberblick,
  gradient: zeichneGradient,
  lernrate: zeichneLernrate,
  jacobi: zeichneJacobi,
  hesse: zeichneHesse,
  newton: zeichneNewton,
  rennen: zeichneRennen,
};

// =============================================================================
// Maus und Tastatur
// =============================================================================
function mousePressed(ev) {
  if (ev && ev.target && cnv && ev.target !== cnv.elt) {
    return;
  }
  const mx = mausX();
  const my = mausY();
  if (thema === "ueberblick") {
    const p = UEB_FELDER.find((q) => innen(q, mx, my));
    if (p) {
      themaWechseln(p.ziel);
    }
  } else if (thema === "gradient") {
    zieht = innen(R_GKARTE, mx, my) ? "grad" : innen(P_G3D, mx, my) ? "dreh" : null;
  } else if (thema === "lernrate" && innen(R_LERN, mx, my)) {
    lernStart = begrenzen(lernEbene().von(mx, my)[0], KURVE.x[0], KURVE.x[1]);
    lernNeu();
  } else if (thema === "newton" && innen(R_NKURVE, mx, my)) {
    const kv = NEWTON_KURVEN[newtonKurve];
    newtonStart = begrenzen(ebene(R_NKURVE, kv.x, kv.y).von(mx, my)[0], kv.x[0], kv.x[1]);
    newtonNeu();
  } else if (thema === "jacobi") {
    zieht = innen(R_JEIN, mx, my) ? "jac" : null;
  } else if (thema === "hesse") {
    zieht = innen(R_HKARTE, mx, my) ? "hesse" : innen(P_H3D, mx, my) ? "dreh" : null;
  } else if (thema === "rennen" && innen(R_RENNEN, mx, my)) {
    const l = LANDSCHAFTEN[landschaft];
    rennStart = ebene(R_RENNEN, l.x, l.y).von(mx, my);
    rennNeu();
  }
  ziehen();
}

function mouseDragged() {
  if (zieht === "dreh") {
    const d = ((mouseX - pmouseX) / S) * 0.008;
    if (thema === "gradient") {
      drehung += d;
    } else {
      hesseDrehung += d;
    }
    return false;
  }
  ziehen();
  return zieht ? false : undefined;
}

function mouseReleased() {
  zieht = null;
}

function ziehen() {
  const auf = (r, b, rand) => {
    const p = ebene(r, [-b, b], [-b, b]).von(mausX(), mausY());
    return p.map((v) => begrenzen(v, -rand, rand));
  };
  if (zieht === "grad") {
    gradNeu(auf(R_GKARTE, SCHUESSEL.bereich, 1.9));
  } else if (zieht === "jac") {
    jacPunkt = auf(R_JEIN, ABBILDUNG.bereich, 1.2);
  } else if (zieht === "hesse") {
    hessePunkt = auf(R_HKARTE, WELLE.bereich, 1.7);
    hesseHand = true;
    for (const s of STATIONAER) {
      if (Math.hypot(hessePunkt[0] - s.p[0], hessePunkt[1] - s.p[1]) < 0.1) {
        hessePunkt = s.p.slice(); // rastet ein
      }
    }
  }
}

function keyPressed() {
  if (!tastaturFrei()) {
    return;
  }
  if (key === " ") {
    laufUmschalten();
    return false;
  }
  if (key === "r" || key === "R") {
    vonVorne();
  } else if (key === "e" || key === "E") {
    if (thema === "rennen") {
      rennZumEnde();
    }
  } else if (keyCode === 39 || key === "ArrowRight") {
    einzelSchritt();
    return false;
  }
}
