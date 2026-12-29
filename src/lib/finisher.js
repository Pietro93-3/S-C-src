// ─── FINISHER: LEGGERE GLI ESERCIZI, CONTARE SERIE E RIPETIZIONI ──────────────
// Un finisher nel catalogo è scritto a parole: "4 round:", "20 Russian Twist",
// "30" Hollow Hold", "10-9-8-…-1". Qui quel testo diventa una struttura — quanti
// giri, quali esercizi, quanta dose per giro — e i giri segnati nel diario
// diventano serie e ripetizioni per i progressi.
//
// Nel diario si salva solo  ex.finisher = { fatti, tot?, dosi?, ts }  cioè cosa
// ha fatto l'utente. Tutto il resto si rilegge dal catalogo: se domani si
// corregge uno schema, anche le sedute passate lo mostrano intero.
import { COND_WORKOUTS } from "../data/conditioning.js";
import { giorniPrima } from "./dateKeys.js";

export const FINISHER_COLORE = "#CFEF32";
export const FINISHER_FONDO = "#12140C";
export const GIRI_MAX = 30;

const CATALOGO = new Map(COND_WORKOUTS.map(w => [w.id, w]));

export const eFinisher = ex => ex?.condData?.categoria === "finisher";

// Il nome senza il lato: "Side Plank SX" e "Side Plank destra" sono lo stesso
// esercizio, e nei progressi devono sommarsi.
const senzaLato = n => n.replace(/\s+(sinistr[ao]|destr[ao]|sx|dx)$/i, "").trim();

// Il muscolo di ogni movimento. Quasi tutto qui è addome, e groupOf non si può
// usare: "Hanging Leg Raise" contiene "leg" e finirebbe sulle gambe.
function gruppoDi(nome) {
  if (/\bsquat\b|burpee|lunge|affond/i.test(nome)) return "Legs";
  if (/push.?up|piegament/i.test(nome)) return "Chest";
  if (/jumping jack/i.test(nome)) return null;   // cardio: non allena un gruppo
  if (/dead hang/i.test(nome)) return "Back";
  return "Core";
}

const UNITA = { '"': "sec", "”": "sec", "'": "min", "’": "min", m: "m" };
const conDose = (n, u) => (UNITA[u] === "min" ? { tipo: "sec", dose: n * 60 }
  : UNITA[u] === "sec" ? { tipo: "sec", dose: n }
  : u === "m" ? { tipo: "m", dose: n } : { tipo: "reps", dose: n });

function leggiEsercizio(riga) {
  const perLato = /\bper lato\b/i.test(riga);
  const t = riga.replace(/\bper lato\b/i, "").replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").replace(/\.$/, "").trim();
  // "20 Sit-up", "30" Plank", "20 m Bear Crawl"
  let m = t.match(/^(\d+)\s*(?:(["”'’])|(m)\b)?\s+(.+)$/);
  if (m) return { nome: m[4], perLato, ...conDose(Number(m[1]), m[2] || m[3]) };
  // "Plank 30"", "Farmer Carry 40 m", "Hollow Rock ×20"
  m = t.match(/^(\D+?)\s+[×x]?\s*(\d+)\s*(["”'’]|m\b)?$/);
  if (m) return { nome: m[1], perLato, ...conDose(Number(m[2]), m[3]) };
  return /^[A-Z]/.test(t) ? { nome: t, perLato, tipo: "reps", dose: null } : null;
}

// Righe che descrivono il protocollo e non un movimento.
const NON_ESERCIZIO = /^(protocollo|riposo|riposa|per tempo|per ogni|senza pause|preparazione|chiusura|completa|alterna|minuto|ripetere|obiettivo|scala|regole)/i;

// → { giri, giriMin, aperto, formato, esercizi: [{ nome, base, gruppo, tipo, perLato, dosi }] } o null
// `dosi` è la dose di ogni giro previsto; oltre, vale l'ultima.
export function leggiFinisher(condData) {
  const schema = CATALOGO.get(condData?.condId)?.schema || condData?.schema || [];
  const righe = schema.flatMap(r => String(r).split("·")).map(r => r.trim().replace(/:$/, "")).filter(Boolean);
  if (!righe.length) return null;
  const testo = righe.join(" \n ");

  let giri = null, giriMin = null, aperto = false, formato = null, ridiscendi = false;
  const emom = testo.match(/ogni minuto per\s*(\d+)/i);
  const alternato = /minuto (dis)?pari/i.test(testo);
  const tabata = testo.match(/\b(\d+)["”]\s*\/\s*(\d+)["”]/);
  const scala = righe.map(r => r.match(/^\d+(?:-\d+){3,}$/)?.[0]).find(Boolean)?.split("-").map(Number);
  const crescente = testo.match(/\+(\d+) ogni giro fino a (\d+)/i);

  const letti = [];
  for (const r of righe) {
    const round = r.match(/(\d+)(?:\s*[-–]\s*(\d+))?\s*round/i);
    if (round && !/riposo/i.test(r)) {
      giriMin = Number(round[1]); giri = Number(round[2] || round[1]);
      if (NON_ESERCIZIO.test(r) || /round$/i.test(r) || /^×/.test(r)) continue;
    }
    if (/^amrap/i.test(r)) { aperto = true; formato = r.trim(); continue; }
    if (/^poi ridiscendi/i.test(r)) { ridiscendi = true; continue; }
    if (/^\+/.test(r) || /^×/.test(r) || /round/i.test(r) || /^ogni minuto/i.test(r) || /^\d+ minuti$/i.test(r)) continue;
    if (/^\d+["”]\s*\/|^tabata/i.test(r) || /^\d+(-\d+){3,}$/.test(r)) continue;
    const finale = r.match(/^poi:\s*(.+)$/i);
    if (!finale && NON_ESERCIZIO.test(r)) continue;
    const e = leggiEsercizio(finale ? finale[1] : r);
    if (e) letti.push({ ...e, finale: !!finale });
  }
  if (!letti.length) return null;

  // Lo stesso movimento ripetuto con dosi diverse è una piramide: 20", poi 40".
  // Nel Tabata invece le due "Plank laterale" sono i due lati, a pari dose.
  const esercizi = [];
  for (const e of letti) {
    if (tabata && e.dose == null) { e.tipo = "sec"; e.dose = Number(tabata[1]); }
    const gia = esercizi.find(x => x.nome === e.nome && x.dosi[0] !== e.dose && !e.finale);
    if (gia) gia.dosi.push(e.dose);
    else esercizi.push({ nome: e.nome, base: senzaLato(e.nome), gruppo: gruppoDi(e.nome), tipo: e.tipo, perLato: e.perLato, finale: e.finale, dosi: [e.dose] });
  }

  const ricorrenti = esercizi.filter(e => !e.finale).length;
  const piramide = Math.max(...esercizi.map(e => e.dosi.length));
  if (scala) {
    giri = scala.length; formato = `${scala[0]}→${scala.at(-1)}`;
    for (const e of esercizi) e.dosi = scala;
  } else if (crescente) {
    giri = Number(crescente[2]); formato = `+${crescente[1]} a giro`;
    for (const e of esercizi) e.dosi = Array.from({ length: giri }, (_, i) => e.dosi[0] + i * Number(crescente[1]));
  } else if (piramide > 1) {
    formato = "piramide";
    if (ridiscendi) for (const e of esercizi) e.dosi = [...e.dosi, ...e.dosi.slice(0, -1).reverse()];
    giri = Math.max(...esercizi.map(e => e.dosi.length));
  } else if (emom) {
    giri = Math.floor(Number(emom[1]) / ricorrenti); formato = `EMOM ${emom[1]}'`;
  } else if (alternato) {
    giri = Math.floor(Number(testo.match(/(\d+) minuti/i)?.[1] || 10) / 2); formato = `EMOM ${giri * 2}'`;
  } else if (tabata) {
    formato = `Tabata ${tabata[1]}/${tabata[2]}`;
    // "8 round" alternando due esercizi sono 4 giri di coppia
    if (/\balterna\b/i.test(testo) && giri) giri = Math.floor(giri / ricorrenti);
  }
  if (aperto) giri = null;
  else if (!giri) giri = 1;
  if (scala || crescente || piramide > 1 || emom || alternato || tabata) giriMin = giri;

  // Un movimento di chiusura si fa una volta sola, all'ultimo giro.
  for (const e of esercizi) if (e.finale) e.dosi = [...Array(giri - 1).fill(0), e.dosi[0]];

  // "10 ripetizioni per esercizio" nella versione avanzata di Ab Triad
  const avanzata = String(condData?.versioneTesto || "").match(/^(\d+) ripetizioni per esercizio/i);
  if (avanzata) for (const e of esercizi) if (e.tipo === "reps") e.dosi = e.dosi.map(() => Number(avanzata[1]));

  return { giri, giriMin: giriMin ?? giri, aperto, formato, esercizi: esercizi.map(({ finale, ...e }) => ({ ...e, finale })) };
}

// Dose di un esercizio in un giro (da 0), con l'eventuale correzione dell'utente.
// Il lato è già contato due volte: "20 per lato" sono 40 ripetizioni.
export function doseNelGiro(e, giro, corretta) {
  if (e.finale && giro !== e.dosi.length - 1) return 0;
  const d = corretta ?? (giro < e.dosi.length ? e.dosi[giro] : e.dosi.at(-1));
  return d == null ? null : d * (e.perLato ? 2 : 1);
}

export const doseVariabile = e => e.finale || new Set(e.dosi).size > 1;

// Quante caselle mostrare: i giri previsti, quelli aggiunti a mano, quelli fatti.
export function giriMostrati(letto, fin) {
  return Math.min(GIRI_MAX, Math.max(letto.giri ?? 4, fin?.tot || 0, fin?.fatti || 0));
}

// I giri che il cronometro sa già. null = non lo sa (nessun giro toccato).
export function giriDalTimer(condData, { mode, giri } = {}) {
  const letto = leggiFinisher(condData);
  if (!letto) return null;
  // EMOM e Tabata si salvano solo a lavoro finito
  if (mode === "emom" || mode === "tabata") return letto.giri;
  const contati = (giri || []).filter(g => g.completo).length;
  return contati ? Math.min(GIRI_MAX, contati) : mode === "fortime" && letto.giri === 1 ? 1 : null;
}

// Le serie svolte, esercizio per esercizio. null se i giri non sono mai stati
// segnati (finisher messi in diario prima che esistesse questa scheda): chi
// chiama decide cosa farne. Con zero giri torna un elenco senza serie.
export function serieFinisher(ex) {
  if (!eFinisher(ex) || !ex.finisher) return null;
  const letto = leggiFinisher(ex.condData);
  if (!letto) return null;
  const fatti = Math.min(GIRI_MAX, Number(ex.finisher.fatti) || 0);
  return letto.esercizi.map((e, i) => {
    const serie = [];
    for (let g = 0; g < fatti; g++) {
      const d = doseNelGiro(e, g, ex.finisher.dosi?.[i]);
      if (d === 0) continue;
      serie.push({ [e.tipo]: d });
    }
    return { nome: e.base, gruppo: e.gruppo, serie };
  });
}

export function totaliFinisher(ex) {
  const t = { serie: 0, reps: 0, sec: 0, m: 0 };
  for (const e of serieFinisher(ex) || []) for (const s of e.serie) {
    t.serie++; t.reps += s.reps || 0; t.sec += s.sec || 0; t.m += s.m || 0;
  }
  return t;
}

export const fmtDurata = s => (s < 60 ? `${s}"` : `${Math.floor(s / 60)}'${s % 60 ? String(s % 60).padStart(2, "0") + '"' : ""}`);

// Per i progressi: ogni esercizio con serie, ripetizioni, secondi e metri.
export function eserciziFinisher(sessionsArr = [], { giorni = 28, todayKey } = {}) {
  const dal = giorniPrima(todayKey, giorni - 1);
  const out = new Map();
  for (const s of sessionsArr) {
    if (s.date < dal || (todayKey && s.date > todayKey)) continue;
    for (const ex of s.sessione || []) for (const e of serieFinisher(ex) || []) {
      if (!e.serie.length) continue;
      const k = e.nome.toLowerCase();
      const v = out.get(k) || { nome: e.nome, serie: 0, reps: 0, sec: 0, metri: 0 };
      for (const x of e.serie) { v.serie++; v.reps += x.reps || 0; v.sec += x.sec || 0; v.metri += x.m || 0; }
      out.set(k, v);
    }
  }
  return [...out.values()].sort((a, b) => b.serie - a.serie || a.nome.localeCompare(b.nome));
}
