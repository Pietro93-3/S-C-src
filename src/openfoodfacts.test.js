import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { mappaProdotto, porzione, barcodeValido, grammiDaTesto, cercaProdotto, svuotaCache, prodottoInCache } from "./lib/openFoodFacts.js";

// Risposta reale dell'API per un prodotto ricco di micronutrienti (Gerblé Sésame),
// ridotta ai campi che usiamo. I valori di OFF sono in grammi: le vitamine e i
// minerali vanno convertiti in mg/mcg.
const RISPOSTA = {
  status: 1,
  product: {
    code: "3175680011480",
    product_name: "Sésame",
    brands: "Gerblé, Nutrition & Santé",
    quantity: "230 g",
    serving_size: "2 biscuits (16 g)",
    nutriments: {
      "energy-kcal_100g": 467, carbohydrates_100g: 64, proteins_100g: 10, fat_100g: 18,
      "saturated-fat_100g": 2, fiber_100g: 4.6, sugars_100g: 17,
      salt_100g: 0.38, sodium_100g: 0.152,
      magnesium_100g: 0.144, "vitamin-pp_100g": 0.0037, "vitamin-e_100g": 0.0085,
    },
  },
};

describe("barcodeValido", () => {
  it("accetta EAN-13, EAN-8 e UPC", () => {
    expect(barcodeValido("3017620422003")).toBe(true);
    expect(barcodeValido("40111213")).toBe(true);
    expect(barcodeValido("012345678905")).toBe(true);
  });
  it("rifiuta codici non numerici o di lunghezza sbagliata", () => {
    ["", "12345", "abcdefghijklm", "301762042200x", null, undefined].forEach(c => {
      expect(barcodeValido(c)).toBe(false);
    });
  });
});

describe("mappaProdotto", () => {
  it("normalizza nome, marca e valori di base", () => {
    const p = mappaProdotto(RISPOSTA.product);
    expect(p.nome).toBe("Sésame");
    expect(p.marca).toBe("Gerblé");          // solo la prima marca
    expect(p.per100.kcal).toBe(467);
    expect(p.completo).toBe(true);
  });

  it("converte i micronutrienti nell'unità giusta", () => {
    const p = mappaProdotto(RISPOSTA.product).per100;
    expect(p.fibra).toBe(4.6);        // g resta g
    expect(p.sale).toBe(0.38);        // g resta g
    expect(p.sodio).toBe(152);        // 0.152 g → mg
    expect(p.magnesio).toBe(144);     // 0.144 g → mg
    expect(p.vitB3).toBe(3.7);        // 0.0037 g → mg
    expect(p.vitE).toBe(8.5);         // 0.0085 g → mg
  });

  it("conta i micronutrienti trovati", () => {
    expect(mappaProdotto(RISPOSTA.product).nMicro).toBe(8);
  });

  it("non inventa micronutrienti assenti dalla scheda", () => {
    const p = mappaProdotto(RISPOSTA.product).per100;
    expect(p.ferro).toBeUndefined();
    expect(p.vitC).toBeUndefined();
  });

  it("preferisce il nome italiano quando c'è", () => {
    const p = mappaProdotto({ ...RISPOSTA.product, product_name_it: "Biscotti al sesamo" });
    expect(p.nome).toBe("Biscotti al sesamo");
  });

  it("converte i kJ in kcal quando mancano le kcal dirette", () => {
    const p = mappaProdotto({ ...RISPOSTA.product, nutriments: { energy_100g: 2252 } });
    expect(p.per100.kcal).toBe(538);
  });

  it("segnala come incompleto un prodotto senza valori energetici", () => {
    expect(mappaProdotto({ ...RISPOSTA.product, nutriments: {} }).completo).toBe(false);
  });

  it("scarta un prodotto senza nome", () => {
    expect(mappaProdotto({ ...RISPOSTA.product, product_name: "" })).toBe(null);
    expect(mappaProdotto(null)).toBe(null);
  });

  it("azzera i valori non validi invece di propagare NaN", () => {
    const p = mappaProdotto({ ...RISPOSTA.product, nutriments: { "energy-kcal_100g": 200, proteins_100g: "n/d", fat_100g: -5 } });
    expect(p.per100.prot).toBe(0);
    expect(p.per100.gras).toBe(0);
  });
});

describe("porzione", () => {
  const per100 = mappaProdotto(RISPOSTA.product).per100;
  it("scala macro e micronutrienti sulla quantità", () => {
    const p = porzione(per100, 50);
    expect(p.kcal).toBe(234);          // 467 / 2
    expect(p.magnesio).toBe(72);       // 144 / 2
    expect(p.vitE).toBe(4.25);
  });
  it("a 100 g restituisce i valori originali", () => {
    expect(porzione(per100, 100).kcal).toBe(467);
  });
  it("con quantità nulla o assente azzera tutto", () => {
    expect(porzione(per100, 0).kcal).toBe(0);
    expect(porzione(null, 50).kcal).toBe(0);
  });
});

describe("grammiDaTesto", () => {
  it("estrae la quantità dalle porzioni di Open Food Facts", () => {
    expect(grammiDaTesto("30 g")).toBe(30);
    expect(grammiDaTesto("250ml")).toBe(250);
    expect(grammiDaTesto("2 biscuits (16 g)")).toBe(16);
    expect(grammiDaTesto("12,5 g")).toBe(12.5);
  });
  it("ritorna 0 quando non c'è nulla di riconoscibile", () => {
    expect(grammiDaTesto("")).toBe(0);
    expect(grammiDaTesto("una tazza")).toBe(0);
    expect(grammiDaTesto(null)).toBe(0);
  });
});

describe("cercaProdotto — rete simulata", () => {
  // La cache vive in localStorage: nei test va fornito.
  beforeEach(() => {
    const store = new Map();
    vi.stubGlobal("localStorage", {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: k => store.delete(k),
    });
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it("trova il prodotto e lo mette in cache", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, status: 200, json: async () => RISPOSTA })));
    const r = await cercaProdotto("3175680011480");
    expect(r.ok).toBe(true);
    expect(r.prodotto.nome).toBe("Sésame");
    expect(r.daCache).toBe(false);
    expect(prodottoInCache("3175680011480")).toBeTruthy();
  });

  it("alla seconda ricerca risponde dalla cache senza chiamare la rete", async () => {
    const spia = vi.fn(async () => ({ ok: true, status: 200, json: async () => RISPOSTA }));
    vi.stubGlobal("fetch", spia);
    await cercaProdotto("3175680011480");
    const r2 = await cercaProdotto("3175680011480");
    expect(r2.daCache).toBe(true);
    expect(spia).toHaveBeenCalledTimes(1);
  });

  it("rifiuta un codice non valido senza interrogare la rete", async () => {
    const spia = vi.fn();
    vi.stubGlobal("fetch", spia);
    const r = await cercaProdotto("123");
    expect(r.ok).toBe(false);
    expect(spia).not.toHaveBeenCalled();
  });

  it("gestisce il prodotto non censito", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 404, json: async () => ({ status: 0 }) })));
    const r = await cercaProdotto("3175680011480");
    expect(r.ok).toBe(false);
    expect(r.errore).toMatch(/a mano/);
  });

  it("gestisce la rete irraggiungibile", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("network"); }));
    const r = await cercaProdotto("3175680011480");
    expect(r.ok).toBe(false);
    expect(r.errore).toMatch(/a mano/);
  });

  it("segnala un prodotto censito ma privo di valori nutrizionali", async () => {
    const vuoto = { status: 1, product: { ...RISPOSTA.product, nutriments: {} } };
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, status: 200, json: async () => vuoto })));
    const r = await cercaProdotto("3175680011480");
    expect(r.ok).toBe(false);
    expect(r.errore).toMatch(/senza valori nutrizionali/);
  });
});
