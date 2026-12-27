import { describe, it, expect } from "vitest";
import {
  FASCE_BF, ANDATURE, fasciaDi, centroFascia, massaGrassaKg,
  tettoMobilizzazione, ritmoMassimoPctSett, ritmoSurplusPctSett, ritmoConsigliato,
  BF_TROPPO_ALTA_PER_SURPLUS,
} from "./lib/ritmoGrasso.js";

describe("Fasce di grasso corporeo", () => {
  it("coprono l'intervallo senza buchi né sovrapposizioni", () => {
    for (const sesso of ["M", "F"]) {
      const f = FASCE_BF[sesso];
      for (let i = 1; i < f.length; i++) {
        expect(f[i].min, `${sesso} fascia ${i}`).toBe(f[i - 1].max + 1);
      }
    }
  });

  it("ogni fascia ha etichetta e descrizione", () => {
    for (const sesso of ["M", "F"]) {
      for (const f of FASCE_BF[sesso]) {
        expect(f.label.length).toBeGreaterThan(2);
        expect(f.desc.length).toBeGreaterThan(10);
      }
    }
  });

  it("fasciaDi trova la fascia giusta e non esce dai bordi", () => {
    expect(fasciaDi(10, "M").label).toBe("8–12 %");
    expect(fasciaDi(30, "F").label).toBe("29–33 %");
    expect(fasciaDi(1, "M").label).toBe("3–4 %");     // sotto la prima
    expect(fasciaDi(90, "M").label).toBe("40 % +");   // sopra l'ultima
    expect(fasciaDi(null, "M")).toBeNull();
    expect(fasciaDi("boh", "M")).toBeNull();
  });

  it("il centro di una fascia sta dentro la fascia", () => {
    for (const f of FASCE_BF.M) {
      const c = centroFascia(f);
      expect(c).toBeGreaterThanOrEqual(f.min);
      expect(c).toBeLessThanOrEqual(f.max);
    }
  });
});

describe("Tetto di mobilizzazione", () => {
  it("massa grassa: peso per percentuale", () => {
    expect(massaGrassaKg({ pesoKg: 80, bfPct: 20 })).toBeCloseTo(16, 6);
  });

  it("nessuna risposta se manca un dato o è assurdo", () => {
    expect(massaGrassaKg({ pesoKg: 0, bfPct: 20 })).toBeNull();
    expect(massaGrassaKg({ pesoKg: 80, bfPct: 0 })).toBeNull();
    expect(massaGrassaKg({ pesoKg: 80, bfPct: 80 })).toBeNull();
    expect(tettoMobilizzazione({ pesoKg: 80 })).toBeNull();
    expect(ritmoMassimoPctSett({ bfPct: 20 })).toBeNull();
  });

  it("30 kcal al giorno per kg di grasso", () => {
    expect(tettoMobilizzazione({ pesoKg: 80, bfPct: 20 })).toBeCloseTo(480, 6);
  });

  // I tre casi che giustificano la scelta della formula al posto della tabella:
  // devono cadere sulle raccomandazioni note senza che nessuno le abbia scritte.
  it("riproduce le raccomandazioni note per magro, medio e sovrappeso", () => {
    const magro  = ritmoMassimoPctSett({ pesoKg: 78,  bfPct: 10 });
    const medio  = ritmoMassimoPctSett({ pesoKg: 80,  bfPct: 20 });
    const grosso = ritmoMassimoPctSett({ pesoKg: 100, bfPct: 35 });
    expect(magro).toBeCloseTo(0.27, 2);
    expect(medio).toBeCloseTo(0.55, 2);
    expect(grosso).toBeCloseTo(0.95, 2);
  });

  it("cresce col grasso, a parità di peso", () => {
    const p = 85;
    const r = [8, 15, 22, 30, 38].map(bf => ritmoMassimoPctSett({ pesoKg: p, bfPct: bf }));
    for (let i = 1; i < r.length; i++) expect(r[i]).toBeGreaterThan(r[i - 1]);
  });
});

describe("Ritmo consigliato", () => {
  it("in definizione è negativo e sotto il tetto", () => {
    const r = ritmoConsigliato({ pesoKg: 90, bfPct: 25, direzione: "perdere", andatura: "standard" });
    expect(r.pctSett).toBeLessThan(0);
    expect(Math.abs(r.pctSett)).toBeLessThan(r.tettoPctSett);
    expect(Math.abs(r.pctSett)).toBeCloseTo(r.tettoPctSett * ANDATURE.standard.quota, 6);
  });

  it("le tre andature sono ordinate", () => {
    const base = { pesoKg: 90, bfPct: 25, direzione: "perdere" };
    const c = Math.abs(ritmoConsigliato({ ...base, andatura: "conservativo" }).pctSett);
    const s = Math.abs(ritmoConsigliato({ ...base, andatura: "standard" }).pctSett);
    const a = Math.abs(ritmoConsigliato({ ...base, andatura: "aggressivo" }).pctSett);
    expect(c).toBeLessThan(s);
    expect(s).toBeLessThan(a);
  });

  it("un'andatura sconosciuta ripiega su standard invece di rompersi", () => {
    const x = ritmoConsigliato({ pesoKg: 90, bfPct: 25, direzione: "perdere", andatura: "turbo" });
    const s = ritmoConsigliato({ pesoKg: 90, bfPct: 25, direzione: "perdere", andatura: "standard" });
    expect(x.pctSett).toBeCloseTo(s.pctSett, 6);
  });

  it("chi è molto asciutto riceve un avvertimento", () => {
    const r = ritmoConsigliato({ pesoKg: 70, bfPct: 6, direzione: "perdere" });
    expect(r.avviso).toMatch(/asciutto/i);
    expect(Math.abs(r.pctSett)).toBeLessThan(0.2);
  });

  it("senza grasso corporeo resta il valore prudente storico", () => {
    const r = ritmoConsigliato({ pesoKg: 80, direzione: "perdere" });
    expect(r.pctSett).toBe(-0.5);
    expect(r.tettoPctSett).toBeNull();
  });

  it("a mantenimento il ritmo è zero", () => {
    expect(ritmoConsigliato({ pesoKg: 80, bfPct: 18, direzione: "mantenere" }).pctSett).toBe(0);
  });

  describe("in salita", () => {
    it("è positivo e non dipende dal tetto del grasso", () => {
      const r = ritmoConsigliato({ pesoKg: 70, bfPct: 12, direzione: "aumentare" });
      expect(r.pctSett).toBeGreaterThan(0);
      expect(r.tettoPctSett).toBeNull();
    });

    it("rallenta man mano che il grasso sale, e a un certo punto lo dice", () => {
      const magro = ritmoSurplusPctSett({ bfPct: 12, sesso: "M" });
      const medio = ritmoSurplusPctSett({ bfPct: 22, sesso: "M" });
      const alto  = ritmoSurplusPctSett({ bfPct: 32, sesso: "M" });
      expect(magro).toBeGreaterThan(medio);
      expect(medio).toBeGreaterThan(alto);

      const r = ritmoConsigliato({ pesoKg: 95, bfPct: 26, sesso: "M", direzione: "aumentare" });
      expect(r.avviso).toMatch(/asciugare/i);
    });

    it("la soglia è più alta per le donne", () => {
      expect(BF_TROPPO_ALTA_PER_SURPLUS.F).toBeGreaterThan(BF_TROPPO_ALTA_PER_SURPLUS.M);
      const f = ritmoConsigliato({ pesoKg: 65, bfPct: 26, sesso: "F", direzione: "aumentare" });
      const m = ritmoConsigliato({ pesoKg: 65, bfPct: 26, sesso: "M", direzione: "aumentare" });
      expect(f.avviso).toBeNull();
      expect(m.avviso).not.toBeNull();
    });
  });

  it("la spiegazione cita i kg di grasso e la quota usata", () => {
    const r = ritmoConsigliato({ pesoKg: 80, bfPct: 20, direzione: "perdere", andatura: "standard" });
    expect(r.spiegazione).toContain("16,0 kg");
    expect(r.spiegazione).toContain("480 kcal");
    expect(r.spiegazione).toContain("65%");
  });
});
