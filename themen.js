// =============================================================================
//  themen.js – die sieben Themen in der roten Leiste
// =============================================================================
const LEISTEN_TITEL = "Thema";

const SZENARIEN = {
  ueberblick: {
    name: "Überblick",
    untertitel: "Richtung, Schrittweite, Verzerrung und Krümmung: die Bausteine der Optimierung auf einen Blick",
  },
  gradient: {
    name: "Gradient",
    untertitel: "In welche Richtung geht es am steilsten bergauf – und damit in der Gegenrichtung bergab?",
  },
  lernrate: {
    name: "Lernrate",
    untertitel: "Wie groß darf ein Schritt sein? Drei Lernraten auf derselben Fehlerkurve",
  },
  jacobi: {
    name: "Jacobi-Matrix",
    untertitel: "Viele Eingänge, viele Ausgänge: die Kettenregel im neuronalen Netz",
  },
  hesse: {
    name: "Hesse-Matrix",
    untertitel: "Krümmung: Kuppe, Mulde oder Sattel?",
  },
  newton: {
    name: "Newton-Verfahren",
    untertitel: "Parabel anlegen, zum Scheitel springen, wiederholen",
  },
  rennen: {
    name: "Optimierer-Rennen",
    untertitel: "Gradientenabstieg, Momentum, Adam und Newton-Verfahren im Vergleich",
  },
};

let SZ = SZENARIEN.ueberblick;
