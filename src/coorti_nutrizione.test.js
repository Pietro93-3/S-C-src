// Tre anni di vita simulata (docs/nutrizione-adattiva/coorti.mjs): il corpo finto non usa
// le formule dell'app. Qui ci sono solo le soglie sotto cui qualcosa si è rotto.
import { describe, it, expect } from "vitest";
import { stimaAdattiva } from "./lib/tdeeAdattivo.js";
import { giorniPrima } from "./lib/dateKeys.js";
import { PERSONE, vivi, misura, caricaLib } from "../docs/nutrizione-adattiva/coorti.mjs";

const OGGI = "2027-06-30", profile = { sex: "M", age: 30, weight: 80, heightCm: 180, attivita: "moderato" };
const cibo = kcal => [{ kcal, carb: kcal * 0.45 / 4, prot: 150, gras: 70 }];

describe("tre anni di cut, mantenimento e bulk", async () => {
  const lib = await caricaLib();
  for (const modo of ["consiglio", "fase"]) for (const p of PERSONE) {
    it(`${modo}: ${p.nome}`, () => {
      const vite = [1, 2].map(seme => vivi(p, lib, { seme, modo })), m = misura(vite);
      expect(m.err).toBeLessThan(150);
      expect(m.peso).toBeLessThan(0.6);
      expect(m.contro).toBeLessThan(20);                 // mesi in cui il peso va dalla parte sbagliata
      for (const v of vite) expect(Math.abs(v.at(-1).peso / p.kg - 1)).toBeLessThan(p.solo ? 0.5 : 0.25);
      if (p.solo) for (const v of vite) expect(v.at(-1).peso).toBeLessThan(p.kg);
    }, 20000);
  }
});

describe("i guasti trovati", () => {
  it("dopo sei mesi la storia vecchia non tira più indietro il peso", () => {
    const foodLog = {}, bwLog = {};
    for (let i = 0; i < 400; i++) { const k = giorniPrima(OGGI, 399 - i); bwLog[k] = { kg: Math.max(80, 100 - i * 0.1) }; foodLog[k] = cibo(i < 200 ? 2000 : 2700); }
    const s = stimaAdattiva({ foodLog, bwLog, profile, oggiKey: OGGI });
    expect(s.anomalie).toHaveLength(0);
    expect(s.pesoTrend).toBeCloseTo(80, 0);
    expect(Math.abs(s.tdee - 2700)).toBeLessThan(80);
  });
  it("la colazione di oggi non fa crollare la stima", () => {
    const foodLog = {}, bwLog = {};
    for (let i = 0; i < 60; i++) { const k = giorniPrima(OGGI, 59 - i); bwLog[k] = { kg: 80 }; foodLog[k] = cibo(2700); }
    const piena = stimaAdattiva({ foodLog, bwLog, profile, oggiKey: OGGI });
    const mattina = stimaAdattiva({ foodLog: { ...foodLog, [OGGI]: cibo(300) }, bwLog, profile, oggiKey: OGGI });
    expect(mattina.tdee).toBe(piena.tdee);
    expect(mattina.pesoTrend).toBe(piena.pesoTrend);
  });
  it("tornando dopo mesi senza dati riparte dal peso di adesso", () => {
    const foodLog = {}, bwLog = {};
    for (let i = 0; i < 150; i++) { if (i > 40 && i < 130) continue; const k = giorniPrima(OGGI, 149 - i); bwLog[k] = { kg: i <= 40 ? 80 : 92 }; foodLog[k] = cibo(2700); }
    expect(stimaAdattiva({ foodLog, bwLog, profile, oggiKey: OGGI }).pesoTrend).toBeGreaterThan(91);
  });
  it("un diario smesso da un mese abbassa la fiducia", () => {
    const foodLog = {}, bwLog = {};
    for (let i = 0; i < 120; i++) { const k = giorniPrima(OGGI, 119 - i); bwLog[k] = { kg: 80 }; if (i < 85) foodLog[k] = cibo(2700); }
    expect(stimaAdattiva({ foodLog, bwLog, profile, oggiKey: OGGI }).confidenza).toBeLessThan(35);
  });
});
