// =============================================================================
//  bausteine.js – Zeichenteile: 3D-Fläche, Höhenlinien, Pfeile, Matrizen, Netz
// =============================================================================
//  Alle Teile zeichnen in ein Rechteck r = {x, y, w, h} im 1600×900-Raster.
//  So passen sie klein in den Überblick und groß in die einzelnen Themen.
// =============================================================================

const VIOLETT = [0, 0, 0];

// Farbe zu Gradient, Jacobi, Hesse und den vier Verfahren
function aktualisiereViolett() {
  const v = dunkelModus ? [176, 132, 214] : [122, 74, 150];
  VIOLETT.splice(0, 3, ...v);
}

function verfahrenFarbe(art) {
  return { gd: FARBE.senf, momentum: FARBE.gruen, adam: FARBE.blau, newton: VIOLETT }[art];
}

function mische(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function rgb(c, alpha) {
  return `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${alpha === undefined ? 1 : alpha})`;
}

function schreibe(s, x, y, groesse, farbe, opt) {
  const o = opt || {};
  noStroke();
  fill(...farbe);
  textFont(o.mono ? MONO : o.titel ? TITEL : SCHRIFT);
  textStyle(o.fett ? BOLD : NORMAL);
  textSize(groesse);
  textAlign(o.h || LEFT, o.v || CENTER);
  text(s, x, y);
  textStyle(NORMAL);
}

function schreibeAbsatz(s, x, y, breite, groesse, farbe, zeilen) {
  textFont(SCHRIFT);
  textStyle(NORMAL);
  textSize(groesse);
  let ty = y;
  for (const z of umbrechen(s, breite).slice(0, zeilen || 12)) {
    schreibe(z, x, ty, groesse, farbe, { v: TOP });
    ty += groesse * 1.32;
  }
  return ty;
}

function pfeil(x1, y1, x2, y2, farbe, dicke, kopf) {
  const l = Math.hypot(x2 - x1, y2 - y1);
  if (l < 1.5) {
    return;
  }
  const k = Math.min(kopf || 11, l * 0.6);
  const ux = (x2 - x1) / l;
  const uy = (y2 - y1) / l;
  stroke(...farbe);
  strokeWeight(dicke || 3);
  line(x1, y1, x2 - ux * k * 0.7, y2 - uy * k * 0.7);
  noStroke();
  fill(...farbe);
  triangle(x2, y2, x2 - ux * k - uy * k * 0.5, y2 - uy * k + ux * k * 0.5, x2 - ux * k + uy * k * 0.5, y2 - uy * k - ux * k * 0.5);
}

function punkt(x, y, d, farbe) {
  stroke(...FARBE.flaeche);
  strokeWeight(2);
  fill(...farbe);
  circle(x, y, d);
}

function feld(r) {
  stroke(...FARBE.linie);
  strokeWeight(1);
  fill(...FARBE.papier);
  rect(r.x, r.y, r.w, r.h, 4);
}

// Umrechnung Ebene → Rechteck; gleich: gleicher Maßstab auf beiden Achsen
function ebene(r, bx, by) {
  return {
    r,
    zu: (x, y) => [r.x + ((x - bx[0]) / (bx[1] - bx[0])) * r.w, r.y + r.h - ((y - by[0]) / (by[1] - by[0])) * r.h],
    von: (px, py) => [bx[0] + ((px - r.x) / r.w) * (bx[1] - bx[0]), by[0] + ((r.y + r.h - py) / r.h) * (by[1] - by[0])],
    bx,
    by,
  };
}

function innen(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

// Zeichnen auf ein Rechteck begrenzen. push/pop statt clipRechteck aus basis.js:
// p5 merkt sich sonst Farben, die drawingContext.restore() schon verworfen hat.
function ausschnitt(x, y, w, h) {
  push();
  drawingContext.beginPath();
  drawingContext.rect(x, y, w, h);
  drawingContext.clip();
}

function ausschnittEnde() {
  pop();
}

// Zahl mit Komma, ohne „−0,00“
function zahl(v, stellen) {
  return fKomma(Math.abs(v) < 0.5 * Math.pow(10, -stellen) ? 0 : v, stellen);
}

function linienzug(punkte, farbe, dicke, alpha, zu) {
  const c = drawingContext;
  c.save();
  c.strokeStyle = rgb(farbe, alpha);
  c.lineWidth = dicke;
  c.lineJoin = "round";
  c.beginPath();
  punkte.forEach((p, i) => {
    if (i === 0) {
      c.moveTo(p[0], p[1]);
    } else {
      c.lineTo(p[0], p[1]);
    }
  });
  if (zu) {
    c.closePath();
  }
  c.stroke();
  c.restore();
}

// -----------------------------------------------------------------------------
// Höhenlinien (Marching Squares, je Funktion und Ausschnitt einmal berechnet)
// -----------------------------------------------------------------------------
const linienSpeicher = {};

function hoehenSegmente(schluessel, f, bx, by, stufen, n) {
  if (linienSpeicher[schluessel]) {
    return linienSpeicher[schluessel];
  }
  const wert = [];
  for (let i = 0; i <= n; i++) {
    wert.push([]);
    for (let j = 0; j <= n; j++) {
      wert[i].push(f(bx[0] + ((bx[1] - bx[0]) * i) / n, by[0] + ((by[1] - by[0]) * j) / n));
    }
  }
  const erg = stufen.map((s) => {
    const seg = [];
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const e = [
          [i, j, wert[i][j] - s],
          [i + 1, j, wert[i + 1][j] - s],
          [i + 1, j + 1, wert[i + 1][j + 1] - s],
          [i, j + 1, wert[i][j + 1] - s],
        ];
        const pkt = [];
        for (let k = 0; k < 4; k++) {
          const a = e[k];
          const b = e[(k + 1) % 4];
          if (a[2] > 0 !== b[2] > 0) {
            const t = a[2] / (a[2] - b[2]);
            pkt.push([(a[0] + (b[0] - a[0]) * t) / n, (a[1] + (b[1] - a[1]) * t) / n]);
          }
        }
        for (let k = 0; k + 1 < pkt.length; k += 2) {
          seg.push([...pkt[k], ...pkt[k + 1]]);
        }
      }
    }
    return seg;
  });
  linienSpeicher[schluessel] = erg;
  return erg;
}

// Die Linien ändern sich nicht. Darum werden sie einmal auf ein eigenes Bild
// gezeichnet und danach nur noch kopiert (sonst ruckelt es auf den Laptops).
const linienBild = {};

function zeichneHoehenlinien(schluessel, e, f, stufen, n) {
  const r = e.r;
  const ms = S * pixelDensity();
  const id = `${schluessel}|${r.w}|${r.h}`;
  const stand = `${ms}|${dunkelModus}`;
  if (!linienBild[id] || linienBild[id].stand !== stand) {
    const bild = document.createElement("canvas");
    bild.width = Math.ceil(r.w * ms);
    bild.height = Math.ceil(r.h * ms);
    const c = bild.getContext("2d");
    c.scale(ms, ms);
    c.lineWidth = 1.4;
    const seg = hoehenSegmente(schluessel, f, e.bx, e.by, stufen, n || 90);
    seg.forEach((liste, i) => {
      const t = seg.length > 1 ? i / (seg.length - 1) : 0;
      const farbe = t < 0.5 ? mische(FARBE.blau, FARBE.senf, t * 2) : mische(FARBE.senf, FARBE.akzent, t * 2 - 1);
      c.strokeStyle = rgb(farbe, 0.62);
      c.beginPath();
      for (const s of liste) {
        c.moveTo(s[0] * r.w, r.h - s[1] * r.h);
        c.lineTo(s[2] * r.w, r.h - s[3] * r.h);
      }
      c.stroke();
    });
    linienBild[id] = { bild, stand };
  }
  const bild = linienBild[id].bild;
  drawingContext.drawImage(bild, r.x, r.y, bild.width / ms, bild.height / ms);
}

// -----------------------------------------------------------------------------
// 3D-Fläche als Gitternetz (hinten zuerst gezeichnet)
// -----------------------------------------------------------------------------
function kamera(r, bereich, hoehe, zMitte, drehung, neigung) {
  const ms = Math.min(r.w / (bereich * 2.95), r.h / (bereich * 2.2));
  const ca = Math.cos(drehung);
  const sa = Math.sin(drehung);
  const sn = Math.sin(neigung);
  const cn = Math.cos(neigung);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  return {
    zu: (x, y, z) => [cx + ms * (x * ca - y * sa), cy - ms * (x * sa + y * ca) * sn - ms * hoehe * (z - zMitte) * cn],
    tiefe: (x, y) => x * sa + y * ca,
  };
}

function zeichneFlaeche(k, fn, n) {
  const b = fn.bereich;
  const gitter = [];
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i <= n; i++) {
    gitter.push([]);
    for (let j = 0; j <= n; j++) {
      const x = -b + (2 * b * i) / n;
      const y = -b + (2 * b * j) / n;
      const z = fn.f(x, y);
      min = Math.min(min, z);
      max = Math.max(max, z);
      gitter[i].push({ p: k.zu(x, y, z), z, t: k.tiefe(x, y) });
    }
  }
  const zellen = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const e = [gitter[i][j], gitter[i + 1][j], gitter[i + 1][j + 1], gitter[i][j + 1]];
      zellen.push({ e, t: e[0].t + e[2].t, z: (e[0].z + e[2].z) / 2 });
    }
  }
  zellen.sort((a, c) => c.t - a.t);
  const c = drawingContext;
  c.save();
  c.lineWidth = 0.8;
  c.lineJoin = "round";
  c.strokeStyle = rgb(FARBE.text, 0.38);
  const tief = mische(FARBE.flaeche, FARBE.blau, 0.42);
  const hoch = mische(FARBE.flaeche, FARBE.senf, 0.36);
  for (const z of zellen) {
    c.fillStyle = rgb(mische(tief, hoch, (z.z - min) / (max - min)), 0.93);
    c.beginPath();
    c.moveTo(...z.e[0].p);
    c.lineTo(...z.e[1].p);
    c.lineTo(...z.e[2].p);
    c.lineTo(...z.e[3].p);
    c.closePath();
    c.fill();
    c.stroke();
  }
  c.restore();
}

// -----------------------------------------------------------------------------
// Matrix mit eckigen Klammern; gibt die Breite zurück
// -----------------------------------------------------------------------------
function zeichneMatrix(m, x, y, zb, zh, groesse, farbe, stellen) {
  const breite = m[0].length * zb + 12;
  const hoehe = m.length * zh;
  noFill();
  stroke(...FARBE.text);
  strokeWeight(1.6);
  for (const [kx, d] of [[x, 6], [x + breite, -6]]) {
    line(kx, y, kx, y + hoehe);
    line(kx, y, kx + d, y);
    line(kx, y + hoehe, kx + d, y + hoehe);
  }
  m.forEach((z, i) => {
    z.forEach((v, j) => {
      schreibe(zahl(v, stellen === undefined ? 2 : stellen), x + 6 + (j + 0.92) * zb, y + (i + 0.5) * zh + 1, groesse, farbe, { mono: true, h: RIGHT });
    });
  });
  return breite;
}

// Matrix als Farbkästchen (rot = negativ, blau = positiv)
function zeichneKaestchen(m, x, y, g, zahlen) {
  let max = 0.001;
  for (const z of m) {
    for (const v of z) {
      max = Math.max(max, Math.abs(v));
    }
  }
  m.forEach((z, i) => {
    z.forEach((v, j) => {
      stroke(...FARBE.text);
      strokeWeight(1);
      fill(...mische(FARBE.flaeche, v < 0 ? FARBE.akzent : FARBE.blau, 0.12 + 0.6 * (Math.abs(v) / max)));
      rect(x + j * g, y + i * g, g, g);
      if (zahlen) {
        schreibe(zahl(v, 2), x + (j + 0.5) * g, y + (i + 0.5) * g + 1, g * 0.27, FARBE.text, { mono: true, h: CENTER });
      }
    });
  });
}

// -----------------------------------------------------------------------------
// Netz 2 → 3 → 3 → 1: erst läuft das Signal vor, dann die Ableitung zurück
//   phase 0 … 1: 0 … 0,45 vorwärts, 0,5 … 0,95 rückwärts
// -----------------------------------------------------------------------------
function zeichneNetzbild(r, n, phase, gross) {
  const schichten = [n.x, n.h1, n.h2, n.y];
  const xs = [0.1, 0.37, 0.64, 0.9].map((t) => r.x + r.w * t);
  const abstand = r.h / (gross ? 3.1 : 3);
  const pos = schichten.map((s, i) => s.map((_, j) => [xs[i], r.y + r.h / 2 + (j - (s.length - 1) / 2) * abstand]));
  const gew = [NETZ.W1, NETZ.W2, NETZ.v];
  const vor = phase < 0.48;
  const lauf = vor ? Math.min(1, phase / 0.45) * 3 : 3 - Math.min(1, (phase - 0.5) / 0.45) * 3;
  for (let s = 0; s < 3; s++) {
    gew[s].forEach((z, i) => {
      z.forEach((w, j) => {
        const f = w < 0 ? FARBE.akzent : FARBE.blau;
        const [x1, y1] = pos[s][j];
        const [x2, y2] = pos[s + 1][i];
        stroke(f[0], f[1], f[2], 150);
        strokeWeight(0.8 + Math.abs(w) * 2);
        line(x1, y1, x2, y2);
        if (lauf > s && lauf < s + 1) {
          const t = lauf - s;
          noStroke();
          fill(...(vor ? FARBE.text : FARBE.senf));
          circle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, gross ? 9 : 6);
        }
      });
    });
  }
  const d = gross ? 46 : 27;
  pos.forEach((s, i) => {
    s.forEach(([x, y], j) => {
      const v = schichten[i][j];
      stroke(...FARBE.text);
      strokeWeight(1.6);
      fill(...mische(FARBE.flaeche, v < 0 ? FARBE.akzent : FARBE.blau, 0.1 + 0.6 * Math.min(1, Math.abs(v))));
      circle(x, y, d);
      if (gross) {
        schreibe(zahl(v, 2), x, y + 1, 12.5, FARBE.text, { mono: true, h: CENTER });
      }
    });
  });
  return { xs, vor };
}
