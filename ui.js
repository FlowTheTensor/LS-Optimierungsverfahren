// =============================================================================
//  ui.js – HTML-Bedienelemente über der Zeichenfläche
// =============================================================================
//  Positionen im logischen 1600×900-Raster (Helfer in basis.js).
//  gruppe[thema] enthält die Elemente, die nur bei diesem Thema sichtbar sind.
// =============================================================================
const gruppe = { gradient: [], jacobi: [], hesse: [], lernrate: [], newton: [], rennen: [] };

const LERNFAKTOREN = [
  ["viel zu klein · × 0,1", "0.1"],
  ["klein · × 0,5", "0.5"],
  ["passend · × 1", "1"],
  ["groß · × 2", "2"],
  ["zu groß · × 4", "4"],
];

function erstelleUi() {
  erstelleHuelle();
  erstelleBeispielReiter(themaWechseln);
  for (const id of Object.keys(ui.beispiele)) {
    ui.beispiele[id].attribute("title", SZENARIEN[id].untertitel);
  }
  ui.lauf = knopf(1216, 12, 160, "", laufUmschalten, "kopf");
  ui.neu = knopf(1384, 12, 152, "↺ Von vorne (R)", vonVorne, "kopf");

  // --- Gradient ----------------------------------------------------------------
  ui.gradSchritt = knopf(44, 836, 180, "Schritt ▶ (→)", einzelSchritt, "dunkel");
  gruppe.gradient.push(ui.gradSchritt);

  // --- Jacobi-Matrix: Radius des Kreises ------------------------------------------
  ui.radius = platziere(createSlider(0.1, 0.9, jacRadius, 0.01), 540, 678, 220);
  ui.radius.input(() => {
    jacRadius = Number(ui.radius.value());
  });
  ui.radius.changed(() => ui.radius.elt.blur());
  gruppe.jacobi.push(ui.radius);

  // --- Hesse-Matrix: Stationen ------------------------------------------------------
  ui.stationen = [
    [0, "Kuppe"],
    [2, "Sattel"],
    [1, "Mulde"],
  ].map(([i, name], n) => {
    const el = knopf(44 + n * 130, 838, 120, name, () => hesseZu(i), "kopf");
    gruppe.hesse.push(el);
    return [i, el];
  });
  ui.rundgang = knopf(434, 838, 190, "▶ Rundgang", vonVorne, "primaer");
  gruppe.hesse.push(ui.rundgang);

  // --- Newton-Verfahren ----------------------------------------------------------
  ui.newtonKurve = auswahl(1120, 402, 438, Object.keys(NEWTON_KURVEN).map((k) => [NEWTON_KURVEN[k].name, k]), newtonKurve, (v) => {
    newtonKurve = v;
    newtonStart = NEWTON_KURVEN[v].start;
    newtonNeu();
  });
  ui.newtonSchritt = knopf(1058, 448, 244, "Schritt ▶ (→)", einzelSchritt, "dunkel");
  ui.newtonStart = knopf(1314, 448, 244, "Startpunkt zurück", () => {
    newtonStart = NEWTON_KURVEN[newtonKurve].start;
    newtonNeu();
  });
  gruppe.newton.push(platziere(createSpan("Kurve"), 1058, 402, 60), ui.newtonKurve, ui.newtonSchritt, ui.newtonStart);

  // --- Lernrate ----------------------------------------------------------------
  const l = gruppe.lernrate;
  ui.kaestLern = {};
  LERNRATEN.forEach((e, i) => {
    ui.kaestLern[e.id] = kaestchen(1058, 394 + i * 34, 250, `${e.name}: η = ${fKomma(e.eta, 2)}`, true, (an) => {
      lernAn[e.id] = an;
      lernFokusPruefen();
    });
    l.push(ui.kaestLern[e.id]);
  });
  ui.kaestLern.eigen = kaestchen(1058, 496, 210, "eigene Lernrate", false, (an) => {
    lernAn.eigen = an;
    if (an) {
      lernFokus = "eigen";
    }
    lernFokusPruefen();
  });
  l.push(ui.kaestLern.eigen);
  ui.eta = platziere(createSlider(0.02, 3, 1.2, 0.01), 1270, 502, 196);
  ui.eta.input(() => {
    eigeneEta = Number(ui.eta.value());
    lernAn.eigen = true;
    lernFokus = "eigen";
    lernNeu();
  });
  ui.eta.changed(() => ui.eta.elt.blur());
  l.push(ui.eta);
  ui.fokus = {};
  for (const id of ["klein", "passend", "gross", "eigen"]) {
    const y = { klein: 392, passend: 426, gross: 460, eigen: 0 }[id];
    if (id !== "eigen") {
      ui.fokus[id] = knopf(1420, y, 138, "nachrechnen", () => {
        lernAn[id] = true;
        lernFokus = id;
      }, "klein");
      l.push(ui.fokus[id]);
    }
  }
  ui.lernSchritt = knopf(1058, 548, 244, "Schritt ▶ (→)", einzelSchritt, "dunkel");
  ui.lernStart = knopf(1314, 548, 244, "Startpunkt zurück", () => {
    lernStart = KURVE.start;
    lernNeu();
  });
  l.push(ui.lernSchritt, ui.lernStart);

  // --- Rennen --------------------------------------------------------------------
  const n = gruppe.rennen;
  ui.landschaft = auswahl(960, 344, 250, Object.keys(LANDSCHAFTEN).map((k) => [LANDSCHAFTEN[k].name, k]), landschaft, (v) => {
    landschaft = v;
    rennStart = LANDSCHAFTEN[v].start.slice();
    rennNeu();
  });
  ui.faktor = auswahl(1330, 344, 230, LERNFAKTOREN, "1", (v) => {
    rennFaktor = Number(v);
    rennNeu();
  });
  n.push(platziere(createSpan("Landschaft"), 876, 344, 84), ui.landschaft, platziere(createSpan("Lernrate η"), 1240, 344, 90), ui.faktor);
  let kx = 876;
  for (const art of Object.keys(VERFAHREN)) {
    const b = { gd: 190, momentum: 134, adam: 92, newton: 180 }[art];
    n.push(kaestchen(kx, 386, b, VERFAHREN[art].name, true, (an) => {
      rennAn[art] = an;
    }));
    kx += b + 12;
  }
  ui.rennSchritt = knopf(876, 426, 214, "Schritt ▶ (→)", einzelSchritt, "dunkel");
  ui.rennEnde = knopf(1102, 426, 214, "Zum Ende springen (E)", rennZumEnde);
  ui.rennStart = knopf(1328, 426, 232, "Startpunkt zurück", () => {
    rennStart = LANDSCHAFTEN[landschaft].start.slice();
    rennNeu();
  });
  n.push(ui.rennSchritt, ui.rennEnde, ui.rennStart);
}

// wird in jedem Frame aufgerufen
function aktualisiereUi() {
  beschrifte(ui.lauf, laeuft ? "❚❚ Anhalten" : "▶ Abspielen");
  klasse(ui.lauf, "aktiv", !laeuft);
  aktualisiereBeispielReiter(thema, false);
  for (const id of Object.keys(gruppe)) {
    for (const el of gruppe[id]) {
      const soll = id === thema ? "" : "none";
      if (el.elt.style.display !== soll) {
        el.elt.style.display = soll;
      }
    }
  }
  for (const id of Object.keys(ui.kaestLern)) {
    if (ui.kaestLern[id].checked() !== !!lernAn[id]) {
      ui.kaestLern[id].checked(!!lernAn[id]);
    }
  }
  for (const [i, el] of ui.stationen) {
    klasse(el, "aktiv", STATIONAER[i].art === stationHier());
  }
  for (const id of Object.keys(ui.fokus)) {
    klasse(ui.fokus[id], "kopf", true);
    klasse(ui.fokus[id], "aktiv", lernFokus === id);
  }
}
