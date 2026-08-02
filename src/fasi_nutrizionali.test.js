import { describe, it, expect } from "vitest";
import { calcolaFase, verificaAndamento, progressoFase, suggerimentoAggiustamento, FASI, LIMITE_KCAL_KG, MIN_GRASSI_G_KG } from "./lib/fasiNutrizionali.js";

const UOMO = { tdee: 2640, pesoKg: 64.7, sesso: "M" };

describe("surplus per livello di esperienza", () => {
  it("si stringe passando da neofita ad avanzato", () => {
    const n = calcolaFase({ faseId: "massa", livello: "neofita", ...UOMO });
    const i = calcolaFase({ faseId: "massa", livello: "intermedio", ...UOMO });
    const a = calcolaFase({ faseId: "massa", livello: "avanzato", ...UOMO });
    expect(n.scostamento).toBeGreaterThan(i.scostamento);
    expect(i.scostamento).toBeGreaterThan(a.scostamento);
    expect(n.scostamento).toBe(400);   // media di 300-500
    expect(i.scostamento).toBe(250);   // media di 200-300
    expect(a.scostamento).toBe(150);   // media di 100-200
  });

  it("espone l'intervallo utile, non solo il punto medio", () => {
    const n = calcolaFase({ faseId: "massa", livello: "neofita", ...UOMO });
    expect(n.intervallo).toEqual([2940, 3140]);   // tdee +300 / +500
  });

  it("attende un aumento di peso più lento per gli avanzati", () => {
    const n = calcolaFase({ faseId: "massa", livello: "neofita", ...UOMO });
    const a = calcolaFase({ faseId: "massa", livello: "avanzato", ...UOMO });
    expect(n.trendKgSett[1]).toBeGreaterThan(a.trendKgSett[1]);
  });
});

describe("pavimento calorico", () => {
  it("non scende sotto 25 kcal/kg per un uomo", () => {
    const c = calcolaFase({ faseId: "minicut", tdee: 1900, pesoKg: 80, sesso: "M" });
    expect(c.kcal).toBe(2000);           // 80 × 25
    expect(c.correttaAlLimite).toBe(true);
    expect(c.avvisi[0].livello).toBe("alto");
  });

  it("non scende sotto 22 kcal/kg per una donna", () => {
    const c = calcolaFase({ faseId: "minicut", tdee: 1600, pesoKg: 55, sesso: "F" });
    expect(c.kcal).toBe(1210);           // 55 × 22
    expect(c.correttaAlLimite).toBe(true);
  });

  it("non interviene quando il calcolo sta già sopra il limite", () => {
    const c = calcolaFase({ faseId: "definizione", ...UOMO });
    expect(c.correttaAlLimite).toBe(false);
    expect(c.kcal).toBeGreaterThan(c.limite);
  });

  it("usa il limite maschile come riferimento se il sesso non è indicato", () => {
    const c = calcolaFase({ faseId: "minicut", tdee: 1500, pesoKg: 80 });
    expect(c.limite).toBe(2000);
  });
});

describe("macro delle fasi", () => {
  it("i macro sommano alle calorie della fase", () => {
    FASI.forEach(f => {
      const c = calcolaFase({ faseId: f.id, ...UOMO });
      const somma = c.macro.carb * 4 + c.macro.prot * 4 + c.macro.gras * 9;
      expect(Math.abs(somma - c.kcal)).toBeLessThanOrEqual(5);
    });
  });

  it("alza le proteine in deficit rispetto alla massa", () => {
    const massa = calcolaFase({ faseId: "massa", ...UOMO });
    const cut = calcolaFase({ faseId: "definizione", ...UOMO });
    const mini = calcolaFase({ faseId: "minicut", ...UOMO });
    expect(cut.protPerKg).toBeGreaterThan(massa.protPerKg);
    expect(mini.protPerKg).toBeGreaterThan(cut.protPerKg);
  });

  it("non porta mai i grassi sotto 0,5 g/kg", () => {
    FASI.forEach(f => {
      const c = calcolaFase({ faseId: f.id, tdee: 1500, pesoKg: 90, sesso: "M" });
      expect(c.macro.gras).toBeGreaterThanOrEqual(Math.round(90 * MIN_GRASSI_G_KG));
    });
  });

  it("non produce mai carboidrati negativi", () => {
    FASI.forEach(f => {
      const c = calcolaFase({ faseId: f.id, tdee: 1400, pesoKg: 95, sesso: "M" });
      expect(c.macro.carb).toBeGreaterThanOrEqual(0);
    });
  });
});

describe("fasi al mantenimento", () => {
  it("diet break, mantenimento e ricomposizione non alterano le calorie", () => {
    ["dietbreak", "mantenimento", "ricomposizione"].forEach(id => {
      expect(calcolaFase({ faseId: id, ...UOMO }).scostamento).toBe(0);
    });
  });
  it("la ricomposizione tiene le proteine più alte del mantenimento", () => {
    const r = calcolaFase({ faseId: "ricomposizione", ...UOMO });
    const m = calcolaFase({ faseId: "mantenimento", ...UOMO });
    expect(r.protPerKg).toBeGreaterThan(m.protPerKg);
  });
});

describe("reverse diet", () => {
  it("risale a scaglioni e si ferma al mantenimento", () => {
    const valori = [1, 2, 3, 4, 5, 6, 7].map(s => calcolaFase({ faseId: "reverse", ...UOMO, settimanaReverse: s }).kcal);
    for (let i = 1; i < valori.length; i++) expect(valori[i]).toBeGreaterThanOrEqual(valori[i - 1]);
    expect(valori[0]).toBeLessThan(UOMO.tdee);
    expect(valori[valori.length - 1]).toBe(UOMO.tdee);
  });
});

describe("verificaAndamento", () => {
  const massa = calcolaFase({ faseId: "massa", livello: "intermedio", ...UOMO });
  const cut = calcolaFase({ faseId: "definizione", ...UOMO });

  it("riconosce un andamento in linea", () => {
    expect(verificaAndamento({ calcolo: massa, trendRealeKgSett: 0.22 }).stato).toBe("in linea");
  });
  it("segnala un aumento troppo rapido in massa", () => {
    const v = verificaAndamento({ calcolo: massa, trendRealeKgSett: 0.7 });
    expect(v.stato).toBe("sopra");
    expect(v.testo).toMatch(/grasso/);
  });
  it("segnala una perdita troppo rapida in definizione", () => {
    const v = verificaAndamento({ calcolo: cut, trendRealeKgSett: -1.5 });
    expect(v.stato).toBe("sotto");
    expect(v.testo).toMatch(/massa magra/);
  });
  it("non si pronuncia senza un andamento reale", () => {
    expect(verificaAndamento({ calcolo: massa, trendRealeKgSett: null })).toBe(null);
  });
});

describe("dati mancanti", () => {
  it("non calcola nulla senza fabbisogno o peso", () => {
    expect(calcolaFase({ faseId: "massa", tdee: 0, pesoKg: 70 })).toBe(null);
    expect(calcolaFase({ faseId: "massa", tdee: 2000, pesoKg: 0 })).toBe(null);
    expect(calcolaFase({ faseId: "inesistente", tdee: 2000, pesoKg: 70 })).toBe(null);
  });
});

describe("progressoFase", () => {
  const key = d => { const x = new Date(2026, 6, 4 + d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
  const OGGI = key(20);
  const massa = calcolaFase({ faseId: "massa", livello: "intermedio", ...UOMO });

  // 21 pesate da 64.7 con +0.06 kg al giorno (≈ +0.42 kg a settimana)
  const bwLog = {};
  for (let i = 0; i <= 20; i++) bwLog[key(i)] = { kg: Math.round((64.7 + 0.06 * i) * 10) / 10 };

  it("conta le settimane dalla partenza", () => {
    const p = progressoFase({ bwLog, faseDal: key(0), oggiKey: OGGI, calcolo: massa });
    expect(p.giorni).toBe(20);
    expect(p.settimane).toBe(3);
  });

  it("misura peso iniziale, attuale e differenza", () => {
    const p = progressoFase({ bwLog, faseDal: key(0), oggiKey: OGGI, calcolo: massa });
    expect(p.pesoIniziale).toBe(64.7);
    expect(p.pesoAttuale).toBe(65.9);
    expect(p.deltaKg).toBe(1.2);
  });

  it("calcola l'andamento reale della fase", () => {
    const p = progressoFase({ bwLog, faseDal: key(0), oggiKey: OGGI, calcolo: massa });
    expect(p.trendKgSett).toBeGreaterThan(0.35);
    expect(p.trendKgSett).toBeLessThan(0.5);
  });

  it("indica dove si dovrebbe essere secondo la fase", () => {
    const p = progressoFase({ bwLog, faseDal: key(0), oggiKey: OGGI, calcolo: massa });
    // 64.7 + 0.15/0.3 kg a settimana per ~2.9 settimane
    expect(p.attesoOra[0]).toBeCloseTo(65.1, 1);
    expect(p.attesoOra[1]).toBeCloseTo(65.6, 1);
    expect(p.pesoAttuale).toBeGreaterThan(p.attesoOra[1]);   // sta salendo troppo
  });

  it("ignora le pesate precedenti alla partenza", () => {
    const conPrima = { ...bwLog, "2026-06-01": { kg: 60 } };
    const p = progressoFase({ bwLog: conPrima, faseDal: key(0), oggiKey: OGGI, calcolo: massa });
    expect(p.pesoIniziale).toBe(64.7);
    expect(p.pesate).toBe(21);
  });

  it("segnala quando si supera la durata consigliata", () => {
    const minicut = calcolaFase({ faseId: "minicut", ...UOMO });
    const p = progressoFase({ bwLog, faseDal: "2026-01-01", oggiKey: OGGI, calcolo: minicut });
    expect(p.oltreDurata).toBe(true);
  });

  it("non si pronuncia senza data di partenza", () => {
    expect(progressoFase({ bwLog, faseDal: null, oggiKey: OGGI, calcolo: massa })).toBe(null);
    expect(progressoFase({ bwLog, faseDal: "boh", oggiKey: OGGI, calcolo: massa })).toBe(null);
  });

  it("spiega cosa manca con meno di due pesate", () => {
    const p = progressoFase({ bwLog: { [key(0)]: { kg: 64.7 } }, faseDal: key(0), oggiKey: OGGI, calcolo: massa });
    expect(p.pronto).toBe(false);
    expect(p.motivo).toMatch(/pesata/);
  });
});

describe("suggerimentoAggiustamento", () => {
  const massa = calcolaFase({ faseId: "massa", livello: "intermedio", ...UOMO });   // atteso +0.15/+0.3
  const cut = calcolaFase({ faseId: "definizione", ...UOMO });                       // atteso -0.65/-0.32
  const P = (settimane, trendKgSett) => ({ pronto: true, settimane, trendKgSett });

  it("in massa, se sali troppo propone di ridurre", () => {
    const s = suggerimentoAggiustamento({ calcolo: massa, prog: P(4, 0.6), kcalAttuali: 2850 });
    expect(s.serve).toBe(true);
    expect(s.delta).toBe(-200);
    expect(s.nuoveKcal).toBe(2650);
  });

  it("in massa, se il peso è fermo propone di aumentare", () => {
    const s = suggerimentoAggiustamento({ calcolo: massa, prog: P(4, 0), kcalAttuali: 2850 });
    expect(s.delta).toBeGreaterThan(0);
  });

  it("in definizione, se perdi poco propone di ridurre", () => {
    const s = suggerimentoAggiustamento({ calcolo: cut, prog: P(4, -0.1), kcalAttuali: 2080 });
    expect(s.serve).toBe(true);
    expect(s.delta).toBeLessThan(0);
    expect(s.testo).toMatch(/perdendo meno/);
  });

  it("in definizione, se perdi troppo in fretta propone di aumentare", () => {
    const s = suggerimentoAggiustamento({ calcolo: cut, prog: P(4, -1.5), kcalAttuali: 2080 });
    expect(s.delta).toBeGreaterThan(0);
    expect(s.testo).toMatch(/massa magra/);
  });

  it("non corregge quando l'andamento è in linea", () => {
    expect(suggerimentoAggiustamento({ calcolo: massa, prog: P(4, 0.22), kcalAttuali: 2850 }).serve).toBe(false);
  });

  it("non corregge prima di due settimane", () => {
    const s = suggerimentoAggiustamento({ calcolo: massa, prog: P(1, 0.8), kcalAttuali: 2850 });
    expect(s.serve).toBe(false);
    expect(s.motivo).toMatch(/glicogeno/);
  });

  it("la correzione è di 100 o 200 kcal, mai di più", () => {
    [0.35, 0.6, 1.2, -0.5].forEach(t => {
      const s = suggerimentoAggiustamento({ calcolo: massa, prog: P(4, t), kcalAttuali: 2850 });
      if (s.serve) expect([100, 200]).toContain(Math.abs(s.delta));
    });
  });

  it("non scende sotto il pavimento calorico nemmeno correggendo", () => {
    const s = suggerimentoAggiustamento({ calcolo: cut, prog: P(4, -0.1), kcalAttuali: cut.limite + 50 });
    expect(s.serve).toBe(false);
    expect(s.motivo).toMatch(/limite di sicurezza/);
  });

  it("non si pronuncia senza progresso misurato", () => {
    expect(suggerimentoAggiustamento({ calcolo: massa, prog: null, kcalAttuali: 2850 })).toBe(null);
    expect(suggerimentoAggiustamento({ calcolo: massa, prog: { pronto: false }, kcalAttuali: 2850 })).toBe(null);
  });
});
