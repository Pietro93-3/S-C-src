import { describe, it, expect } from "vitest";
import {
  MICRONUTRIENTI, MICRO_IDS, getMicro, microDelGruppo, GRUPPI_MICRO,
  riferimento, totaliMicro, statoMicro, percentualeMicro, haMicro,
} from "./lib/micronutrienti.js";
import { riscalaVoce, livelloVita, vitaAltezza, incrocioPesoVita } from "./lib/nutrizione.js";

describe("catalogo micronutrienti", () => {
  it("ogni voce ha id, etichetta, unità e un gruppo valido", () => {
    const gruppi = GRUPPI_MICRO.map(g => g.id);
    MICRONUTRIENTI.forEach(m => {
      expect(m.id).toBeTruthy();
      expect(m.label).toBeTruthy();
      expect(["g", "mg", "mcg"]).toContain(m.unita);
      expect(gruppi).toContain(m.gruppo);
    });
  });
  it("non ci sono id duplicati", () => {
    expect(new Set(MICRO_IDS).size).toBe(MICRO_IDS.length);
  });
  it("ogni voce ha almeno un riferimento o un limite, o è puramente informativa", () => {
    MICRONUTRIENTI.forEach(m => {
      const hasQualcosa = m.rif != null || m.max != null || m.diffM != null;
      // monoinsaturi, polinsaturi e polioli non hanno soglie: è corretto
      if (!["monoinsaturi", "polinsaturi", "polioli"].includes(m.id)) {
        expect(hasQualcosa).toBe(true);
      }
    });
  });
  it("ogni gruppo contiene almeno una voce", () => {
    GRUPPI_MICRO.forEach(g => expect(microDelGruppo(g.id).length).toBeGreaterThan(0));
  });
});

describe("riferimenti per sesso", () => {
  it("distingue uomo e donna dove serve", () => {
    expect(riferimento(getMicro("ferro"), "M").rif).toBe(8);
    expect(riferimento(getMicro("ferro"), "F").rif).toBe(18);
    expect(riferimento(getMicro("vitC"), "M").rif).toBe(90);
    expect(riferimento(getMicro("vitC"), "F").rif).toBe(75);
  });
  it("usa lo stesso valore quando non c'è differenza", () => {
    expect(riferimento(getMicro("calcio"), "M").rif).toBe(1000);
    expect(riferimento(getMicro("calcio"), "F").rif).toBe(1000);
  });
  it("espone il limite superiore dove esiste", () => {
    expect(riferimento(getMicro("ferro"), "M").max).toBe(45);
    expect(riferimento(getMicro("sale")).max).toBe(5);
  });
});

describe("totali giornalieri", () => {
  const voci = [
    { nome: "Spinaci", fibra: 4.4, ferro: 5.4, calcio: 198, vitC: 56 },
    { nome: "Avena", fibra: 10, ferro: 4.7, magnesio: 177 },
    { nome: "Riso", kcal: 350 },   // nessun micro
  ];
  it("somma solo i valori compilati", () => {
    const t = totaliMicro(voci);
    expect(t.fibra).toBe(14.4);
    expect(t.ferro).toBe(10.1);
    expect(t.calcio).toBe(198);
    expect(t.magnesio).toBe(177);
    expect(t.zinco).toBeUndefined();
  });
  it("con nessuna voce non inventa zeri", () => {
    expect(totaliMicro([])).toEqual({});
    expect(totaliMicro()).toEqual({});
  });
  it("riconosce se una voce ha micronutrienti", () => {
    expect(haMicro(voci[0])).toBe(true);
    expect(haMicro(voci[2])).toBe(false);
  });
});

describe("stato rispetto ai riferimenti", () => {
  it("segnala quando si è sotto il riferimento", () => {
    expect(statoMicro("fibra", 10)).toBe("sotto");
    expect(statoMicro("ferro", 5, "F")).toBe("sotto");
  });
  it("segnala quando si supera il limite di sicurezza", () => {
    expect(statoMicro("sale", 8)).toBe("oltre");
    expect(statoMicro("ferro", 50, "M")).toBe("oltre");
  });
  it("considera adeguato un valore dentro l'intervallo", () => {
    expect(statoMicro("calcio", 1200)).toBe("ok");
    expect(statoMicro("fibra", 30)).toBe("ok");
  });
  it("lo stesso valore può essere adeguato per un uomo e scarso per una donna", () => {
    expect(statoMicro("ferro", 10, "M")).toBe("ok");
    expect(statoMicro("ferro", 10, "F")).toBe("sotto");
  });
  it("la percentuale è limitata per non sfondare la barra", () => {
    expect(percentualeMicro("fibra", 12.5)).toBe(50);
    expect(percentualeMicro("fibra", 1000)).toBe(200);
  });
});

describe("riscalatura con i micronutrienti", () => {
  const v = { nome: "Avena", qta: "100 g", kcal: 370, carb: 60, prot: 13, gras: 7, fibra: 10, ferro: 4.7, vitB1: 0.76 };
  it("scala anche fibre, minerali e vitamine", () => {
    const meta = riscalaVoce(v, "50 g");
    expect(meta.kcal).toBe(185);
    expect(meta.fibra).toBe(5);
    expect(meta.ferro).toBe(2.35);
    expect(meta.vitB1).toBe(0.38);
  });
  it("non introduce micronutrienti che non c'erano", () => {
    const meta = riscalaVoce(v, "50 g");
    expect(meta.calcio).toBeUndefined();
  });
});

describe("circonferenza vita", () => {
  it("colloca la misura nelle fasce OMS, distinte per sesso", () => {
    expect(livelloVita(80, "M").id).toBe("basso");
    expect(livelloVita(96, "M").id).toBe("medio");
    expect(livelloVita(105, "M").id).toBe("alto");
    // la stessa misura pesa diversamente per una donna
    expect(livelloVita(84, "F").id).toBe("medio");
    expect(livelloVita(84, "M").id).toBe("basso");
  });

  it("calcola il rapporto vita/altezza", () => {
    expect(vitaAltezza(78, 168)).toBe(0.46);
    expect(vitaAltezza(90, 170)).toBe(0.53);
  });

  it("senza dati non si pronuncia", () => {
    expect(livelloVita(0, "M")).toBe(null);
    expect(vitaAltezza(78, 0)).toBe(null);
    expect(vitaAltezza(0, 168)).toBe(null);
  });
});

describe("incrocio peso / girovita", () => {
  const q = (peso, vita) => incrocioPesoVita({ trendPesoKgSett: peso, deltaVitaCm: vita, settimane: 4 });

  it("peso su e girovita fermo: massa magra", () => {
    const r = q(0.25, 0.1);
    expect(r.esito).toBe("buono");
    expect(r.testo).toMatch(/massa magra/);
  });
  it("peso su e girovita su: parte è grasso", () => {
    const r = q(0.25, 1.2);
    expect(r.esito).toBe("attenzione");
    expect(r.testo).toMatch(/riduci il surplus/i);
  });
  it("peso giù e girovita giù: sta funzionando", () => {
    expect(q(-0.4, -1.5).esito).toBe("buono");
  });
  it("peso giù e girovita fermo: rischio massa magra", () => {
    const r = q(-0.4, 0);
    expect(r.esito).toBe("attenzione");
    expect(r.testo).toMatch(/proteine/i);
  });
  it("peso fermo e girovita giù: ricomposizione", () => {
    expect(q(0.02, -1).id).toBe("ricomposizione");
  });
  it("tutto fermo: nessun cambiamento rilevante", () => {
    expect(q(0, 0).esito).toBe("neutro");
  });
  it("variazioni minime sono trattate come rumore, non come tendenza", () => {
    expect(q(0.05, 0.2).id).toBe("stabile");
  });
  it("senza dati non si pronuncia", () => {
    expect(incrocioPesoVita({ trendPesoKgSett: null, deltaVitaCm: 1, settimane: 4 })).toBe(null);
    expect(incrocioPesoVita({ trendPesoKgSett: 0.2, deltaVitaCm: null, settimane: 4 })).toBe(null);
  });
});
