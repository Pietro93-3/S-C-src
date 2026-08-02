import { describe, it, expect } from "vitest";
import { fabbisognoReale, pendenza, metabolismoBasale, macroConsigliati, totaliRicetta, analisiPeriodo, mediaMobilePeso, rimanentiPerPasto, PASTI_DEFAULT } from "./lib/nutrizione.js";

const key = (offset) => {
  const x = new Date(2026, 6, 24);
  x.setDate(x.getDate() + offset);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
const OGGI = key(0);
// Oscillazioni realistiche di acqua/glicogeno: la retta di tendenza deve ignorarle
const RUMORE = [0.3, -0.4, 0.1, 0.5, -0.2, 0.0, -0.5, 0.4, 0.2, -0.3, 0.1, 0.3, -0.4, 0.2, 0.0, -0.1, 0.4, -0.3, 0.1, 0.2, -0.2];

function scenario({ kcal = 2400, kgIniziale = 65, deltaKg = 0, giorni = 21 } = {}) {
  const foodLog = {}, bwLog = {};
  for (let i = 0; i < giorni; i++) {
    const k = key(-(giorni - 1) + i);
    foodLog[k] = [{ kcal, carb: 300, prot: 130, gras: 70 }];
    bwLog[k] = { kg: kgIniziale + (deltaKg * i / (giorni - 1)) + RUMORE[i % RUMORE.length] };
  }
  return { foodLog, bwLog };
}

describe("pendenza (regressione lineare)", () => {
  it("trova la pendenza di una retta perfetta", () => {
    expect(pendenza([{ x: 0, y: 0 }, { x: 1, y: 2 }, { x: 2, y: 4 }])).toBe(2);
  });
  it("ritorna 0 con meno di due punti", () => {
    expect(pendenza([{ x: 1, y: 5 }])).toBe(0);
  });
});

describe("fabbisognoReale", () => {
  it("stima un fabbisogno superiore alle kcal mangiate quando il peso cala", () => {
    const { foodLog, bwLog } = scenario({ kcal: 2400, deltaKg: -0.6 });
    const r = fabbisognoReale({ foodLog, bwLog, oggiKey: OGGI });
    expect(r.pronto).toBe(true);
    // 2400 + 0.6*7700/21 ≈ 2620, tolleranza per il rumore
    expect(r.kcalStimate).toBeGreaterThan(2550);
    expect(r.kcalStimate).toBeLessThan(2700);
    expect(r.trendKgSett).toBeLessThan(0);
  });

  it("con peso stabile stima un fabbisogno pari alle kcal medie", () => {
    const { foodLog, bwLog } = scenario({ kcal: 2400, deltaKg: 0 });
    const r = fabbisognoReale({ foodLog, bwLog, oggiKey: OGGI });
    expect(Math.abs(r.kcalStimate - 2400)).toBeLessThan(60);
  });

  it("stima un fabbisogno inferiore quando il peso sale", () => {
    const { foodLog, bwLog } = scenario({ kcal: 3000, deltaKg: 0.7 });
    const r = fabbisognoReale({ foodLog, bwLog, oggiKey: OGGI });
    expect(r.kcalStimate).toBeLessThan(3000);
    expect(r.trendKgSett).toBeGreaterThan(0);
  });

  it("non espone il dato con pochi giorni di pasti registrati", () => {
    const { bwLog } = scenario({});
    const foodLog = { [key(0)]: [{ kcal: 2000 }], [key(-1)]: [{ kcal: 2100 }] };
    const r = fabbisognoReale({ foodLog, bwLog, oggiKey: OGGI });
    expect(r.pronto).toBe(false);
    expect(r.motivo).toMatch(/giorni/);
  });

  it("non espone il dato con poche pesate", () => {
    const { foodLog } = scenario({});
    const bwLog = { [key(0)]: { kg: 65 }, [key(-5)]: { kg: 65.4 } };
    const r = fabbisognoReale({ foodLog, bwLog, oggiKey: OGGI });
    expect(r.pronto).toBe(false);
    expect(r.motivo).toMatch(/pesate/);
  });

  it("esclude dalla media i giorni senza pasti registrati", () => {
    const { foodLog, bwLog } = scenario({ kcal: 2400, deltaKg: 0 });
    // svuota metà giorni: la media deve restare 2400, non dimezzarsi
    Object.keys(foodLog).forEach((k, i) => { if (i % 2) foodLog[k] = []; });
    const r = fabbisognoReale({ foodLog, bwLog, oggiKey: OGGI });
    expect(r.kcalMedie).toBe(2400);
    expect(r.giorniKcal).toBeLessThan(21);
  });

  it("ignora i dati fuori dalla finestra scelta", () => {
    const { foodLog, bwLog } = scenario({ giorni: 21 });
    const r14 = fabbisognoReale({ foodLog, bwLog, oggiKey: OGGI, finestra: 14 });
    expect(r14.giorniKcal).toBe(14);
    expect(r14.finestra).toBe(14);
  });
});

describe("calcoli di base", () => {
  it("Mifflin-St Jeor riproduce il valore atteso", () => {
    // 64,7 kg · 168 cm · 33 anni · M → 1537
    expect(metabolismoBasale({ pesoKg: 64.7, altezzaCm: 168, eta: 33, sesso: "M" })).toBe(1537);
  });
  it("i macro consigliati sommano alle kcal obiettivo", () => {
    const m = macroConsigliati({ kcal: 2400, pesoKg: 65 });
    expect(Math.abs(m.carb * 4 + m.prot * 4 + m.gras * 9 - 2400)).toBeLessThanOrEqual(30);
    expect(m.prot).toBe(130); // 2 g/kg
  });
});

describe("totaliRicetta", () => {
  const r = {
    nome: "Pancake", porzioni: 2,
    ingredienti: [
      { nome: "Avena", kcal: 370, carb: 60, prot: 13, gras: 7 },
      { nome: "Albume", kcal: 100, carb: 2, prot: 22, gras: 0 },
    ],
  };
  it("somma gli ingredienti e divide per le porzioni", () => {
    const t = totaliRicetta(r);
    expect(t.totale.kcal).toBe(470);
    expect(t.perPorzione).toEqual({ kcal: 235, carb: 31, prot: 17.5, gras: 3.5 });
  });
  it("tratta porzioni assenti o non valide come una sola", () => {
    expect(totaliRicetta({ ...r, porzioni: 0 }).perPorzione.kcal).toBe(470);
    expect(totaliRicetta({ ...r, porzioni: undefined }).perPorzione.kcal).toBe(470);
  });
  it("regge una ricetta vuota", () => {
    expect(totaliRicetta({ ingredienti: [] }).totale.kcal).toBe(0);
    expect(totaliRicetta(null).perPorzione.kcal).toBe(0);
  });
});

describe("analisiPeriodo", () => {
  function scenarioAnalisi() {
    const foodLog = {}, bwLog = {}, sessions = {};
    for (let i = 0; i < 30; i++) {
      const k = key(-29 + i);
      const allen = i % 3 === 0;
      if (i % 10 !== 9) foodLog[k] = [{ kcal: allen ? 2600 : 2200, carb: 280, prot: 130, gras: 70 }];
      bwLog[k] = { kg: 65 - 0.4 * i / 29 };
      if (allen) sessions[k] = { sessione: [{ nome: "Squat" }] };
    }
    return { foodLog, bwLog, sessions };
  }

  it("esclude i giorni non registrati dalle medie", () => {
    const a = analisiPeriodo({ ...scenarioAnalisi(), oggiKey: OGGI, giorni: 30 });
    expect(a.giorniLoggati).toBe(27);
    expect(a.macroMedi.prot).toBe(130);   // non diluito dai giorni vuoti
  });

  it("confronta i giorni di allenamento con quelli di riposo", () => {
    const a = analisiPeriodo({ ...scenarioAnalisi(), oggiKey: OGGI, giorni: 30 });
    expect(a.confrontoAllenamento.allenamento).toBe(2600);
    expect(a.confrontoAllenamento.riposo).toBe(2200);
    expect(a.confrontoAllenamento.differenza).toBe(400);
  });

  it("non confronta allenamento e riposo senza abbastanza giorni per lato", () => {
    const foodLog = { [key(0)]: [{ kcal: 2000 }], [key(-1)]: [{ kcal: 2100 }] };
    const a = analisiPeriodo({ foodLog, bwLog: {}, sessions: {}, oggiKey: OGGI, giorni: 30 });
    expect(a.confrontoAllenamento).toBe(null);
  });

  it("calcola l'aderenza all'obiettivo entro il 10%", () => {
    const foodLog = {};
    for (let i = 0; i < 10; i++) foodLog[key(-i)] = [{ kcal: i < 6 ? 2400 : 3000 }];
    const a = analisiPeriodo({ foodLog, bwLog: {}, sessions: {}, oggiKey: OGGI, giorni: 30, obiettivo: 2400 });
    expect(a.aderenza.dentro).toBe(6);
    expect(a.aderenza.totale).toBe(10);
    expect(a.aderenza.pct).toBe(60);
  });

  it("calcola le proteine per kg sull'ultimo peso disponibile", () => {
    const foodLog = {}, bwLog = {};
    for (let i = 0; i < 10; i++) { foodLog[key(-i)] = [{ kcal: 2000, prot: 130 }]; bwLog[key(-i)] = { kg: 65 }; }
    const a = analisiPeriodo({ foodLog, bwLog, sessions: {}, oggiKey: OGGI, giorni: 30 });
    expect(a.protPerKg).toBe(2);
  });

  it("con un periodo vuoto non inventa numeri", () => {
    const a = analisiPeriodo({ foodLog: {}, bwLog: {}, sessions: {}, oggiKey: OGGI, giorni: 30 });
    expect(a.giorniLoggati).toBe(0);
    expect(a.trendKgSett).toBe(null);
    expect(a.protPerKg).toBe(null);
    expect(a.confrontoAllenamento).toBe(null);
  });
});

describe("mediaMobilePeso", () => {
  const key = i => { const x = new Date(2026, 6, 15 + i); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
  // Peso che oscilla di ±0.6 kg attorno a 65: la media deve restare stabile
  const RUM = [0.4, -0.5, 0.2, 0.6, -0.3, 0.1, -0.4, 0.5, 0.2, -0.2];
  const bwLog = {};
  RUM.forEach((r, i) => { bwLog[key(i)] = { kg: Math.round((65 + r) * 10) / 10 }; });

  it("smorza le oscillazioni giornaliere", () => {
    const m = mediaMobilePeso(bwLog, 7);
    const ultimi = m.slice(-4).map(p => p.media);
    // le medie finali stanno tutte vicinissime a 65, mentre i pesi oscillano
    ultimi.forEach(v => expect(Math.abs(v - 65)).toBeLessThan(0.2));
    const pesi = m.slice(-4).map(p => p.kg);
    expect(Math.max(...pesi) - Math.min(...pesi)).toBeGreaterThan(0.5);
  });

  it("il primo punto coincide col peso, non avendo storia dietro", () => {
    const m = mediaMobilePeso(bwLog, 7);
    expect(m[0].media).toBe(m[0].kg);
    expect(m[0].n).toBe(1);
  });

  it("usa al massimo le pesate della finestra", () => {
    const m = mediaMobilePeso(bwLog, 7);
    m.forEach(p => expect(p.n).toBeLessThanOrEqual(7));
    expect(m[m.length - 1].n).toBe(7);
  });

  it("funziona anche se non ti pesi tutti i giorni", () => {
    const rado = { "2026-07-01": { kg: 65 }, "2026-07-05": { kg: 65.4 }, "2026-07-20": { kg: 66 } };
    const m = mediaMobilePeso(rado, 7);
    expect(m.length).toBe(3);
    expect(m[2].n).toBe(1);   // il 20 luglio è isolato: nessun'altra pesata nei 7 giorni
  });

  it("senza pesate ritorna una serie vuota", () => {
    expect(mediaMobilePeso({}, 7)).toEqual([]);
  });
});

describe("rimanentiPerPasto", () => {
  it("divide le calorie residue sui pasti ancora vuoti", () => {
    const r = rimanentiPerPasto({ voci: [{ pasto: "Colazione", kcal: 600 }], obiettivoKcal: 2400 });
    expect(r.rimanenti).toBe(1800);
    expect(r.pastiVuoti).toBe(3);
    expect(r.perPasto).toBe(600);
    expect(r.prossimoPasto).toBe("Pranzo");
  });

  it("segnala lo sforamento invece di mostrare valori negativi", () => {
    const r = rimanentiPerPasto({ voci: [{ pasto: "Colazione", kcal: 2600 }], obiettivoKcal: 2400 });
    expect(r.rimanenti).toBe(0);
    expect(r.sforate).toBe(200);
    expect(r.perPasto).toBe(0);
  });

  it("a giornata completa non propone più nulla", () => {
    const voci = PASTI_DEFAULT.map(p => ({ pasto: p, kcal: 500 }));
    const r = rimanentiPerPasto({ voci, obiettivoKcal: 2400 });
    expect(r.pastiVuoti).toBe(0);
    expect(r.prossimoPasto).toBe(null);
  });
});
