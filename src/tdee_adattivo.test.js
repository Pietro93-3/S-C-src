import { describe, it, expect } from "vitest";
import {
  stimaAdattiva, suggerimentoCalorie, proiezionePeso, grigliaGiorni,
  pavimentoCalorico, densitaEnergetica, quotaGrasso, confidenza, classificaRegime, priorFormula,
} from "./lib/tdeeAdattivo.js";
import { giorniPrima } from "./lib/dateKeys.js";

const OGGI = "2026-08-03";
const PROFILO = { sex: "M", age: 30, weight: 85, heightCm: 180, attivita: "moderato" };

// ─── Generatore di utenti sintetici ───────────────────────────────────────────
// Il dispendio vero è noto per costruzione: è l'unico modo per verificare che
// il filtro lo ritrovi. Su dati reali il TDEE non è osservabile.

function generaUtente({
  giorni = 60,
  tdeeVero = 2600,
  kcalAlGiorno = 2100,
  pesoIniziale = 85,
  rumorePesoKg = 0.25,
  saltaPesate = 0,        // frazione di giorni senza pesata
  saltaCibo = 0,          // frazione di giorni senza diario
  spikeIdrico = null,     // { giorno, kg } — acqua che poi rientra
  outlier = null,         // { giorno, kg } — errore grossolano
  oggiKey = OGGI,
} = {}) {
  const foodLog = {}, bwLog = {};
  let L = pesoIniziale;
  let fm = pesoIniziale * 0.20;
  let seme = 12345;
  const rnd = () => (seme = (seme * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

  for (let i = 0; i < giorni; i++) {
    const k = giorniPrima(oggiKey, giorni - 1 - i);
    const kcal = typeof kcalAlGiorno === "function" ? kcalAlGiorno(i) : kcalAlGiorno;
    const tdee = typeof tdeeVero === "function" ? tdeeVero(i) : tdeeVero;

    const p = quotaGrasso(fm);
    const rho = p * 9440 + (1 - p) * 1816;
    const dL = (kcal - tdee) / rho;
    L += dL;
    fm = Math.max(3, fm + p * dL);

    if (rnd() >= saltaCibo) {
      foodLog[k] = [{
        id: "f" + i, pasto: "Pranzo", nome: "pasto", qta: "1",
        kcal, carb: Math.round(kcal * 0.45 / 4), prot: Math.round(kcal * 0.25 / 4), gras: Math.round(kcal * 0.30 / 9),
      }];
    }

    let acqua = 0;
    if (spikeIdrico && i >= spikeIdrico.giorno && i < spikeIdrico.giorno + 4) {
      acqua = spikeIdrico.kg * Math.pow(0.6, i - spikeIdrico.giorno);
    }
    let osservato = L + acqua + (rnd() - 0.5) * 2 * rumorePesoKg;
    if (outlier && i === outlier.giorno) osservato += outlier.kg;

    if (rnd() >= saltaPesate) {
      bwLog[k] = { kg: Math.round(osservato * 10) / 10, ts: Date.now() };
    }
  }
  return { foodLog, bwLog, pesoFinaleVero: L };
}

// ─── Fondamenta energetiche ───────────────────────────────────────────────────

describe("densità energetica del tessuto", () => {
  it("chi ha più massa grassa perde in proporzione più grasso", () => {
    expect(quotaGrasso(30)).toBeGreaterThan(quotaGrasso(10));
  });

  it("in surplus ρ è più basso: si deposita più massa magra", () => {
    const deficit = densitaEnergetica(17, -500);
    const surplus = densitaEnergetica(17, +500);
    expect(surplus).toBeLessThan(deficit);
  });

  it("la transizione fra deficit e surplus è continua, senza scalini", () => {
    const a = densitaEnergetica(17, -10);
    const b = densitaEnergetica(17, 0);
    const c = densitaEnergetica(17, +10);
    expect(Math.abs(a - b)).toBeLessThan(30);
    expect(Math.abs(b - c)).toBeLessThan(30);
  });

  it("resta dentro limiti fisiologici anche con ingressi assurdi", () => {
    expect(densitaEnergetica(0, 0)).toBeGreaterThanOrEqual(4000);
    expect(densitaEnergetica(1e6, -1e6)).toBeLessThanOrEqual(8800);
  });
});

// ─── Griglia ──────────────────────────────────────────────────────────────────

describe("griglia giornaliera", () => {
  it("non ha buchi: i giorni mancanti esistono con valori nulli", () => {
    const foodLog = { [OGGI]: [{ kcal: 2000, carb: 200, prot: 150, gras: 60 }] };
    const bwLog = { [giorniPrima(OGGI, 3)]: { kg: 80 } };
    const g = grigliaGiorni({ foodLog, bwLog, daKey: giorniPrima(OGGI, 4), aKey: OGGI });
    expect(g).toHaveLength(5);
    expect(g[0].key).toBe(giorniPrima(OGGI, 4));
    expect(g[4].key).toBe(OGGI);
    expect(g[1].peso).toBe(80);
    expect(g[2].peso).toBeNull();
  });

  it("un giorno senza pasti è mancante, NON zero calorie", () => {
    const g = grigliaGiorni({ foodLog: {}, bwLog: {}, daKey: giorniPrima(OGGI, 2), aKey: OGGI });
    expect(g.every(d => d.kcal === null)).toBe(true);
    expect(g.some(d => d.kcal === 0)).toBe(false);
  });
});

// ─── Recupero del dispendio vero ──────────────────────────────────────────────

describe("stimaAdattiva — ritrova il dispendio vero", () => {
  it("con un deficit costante recupera il TDEE entro 150 kcal", () => {
    const { foodLog, bwLog } = generaUtente({ giorni: 70, tdeeVero: 2600, kcalAlGiorno: 2100 });
    const r = stimaAdattiva({ foodLog, bwLog, profile: PROFILO, oggiKey: OGGI });

    expect(r.pronto).toBe(true);
    expect(Math.abs(r.tdee - 2600)).toBeLessThan(150);
  });

  it("a mantenimento il peso tendenziale resta piatto", () => {
    const { foodLog, bwLog } = generaUtente({ giorni: 70, tdeeVero: 2600, kcalAlGiorno: 2600 });
    const r = stimaAdattiva({ foodLog, bwLog, profile: PROFILO, oggiKey: OGGI });

    expect(Math.abs(r.pendenzaKgSett)).toBeLessThan(0.2);
    expect(r.regime).toBe("mantenimento");
  });

  it("in surplus riconosce la massa", () => {
    const { foodLog, bwLog } = generaUtente({ giorni: 70, tdeeVero: 2600, kcalAlGiorno: 3100 });
    const r = stimaAdattiva({ foodLog, bwLog, profile: PROFILO, oggiKey: OGGI });

    expect(r.pendenzaKgSett).toBeGreaterThan(0.1);
    expect(r.regime).toBe("massa");
  });

  it("il peso tendenziale segue la massa vera, non le pesate grezze", () => {
    const { foodLog, bwLog, pesoFinaleVero } =
      generaUtente({ giorni: 70, tdeeVero: 2600, kcalAlGiorno: 2100, rumorePesoKg: 0.6 });
    const r = stimaAdattiva({ foodLog, bwLog, profile: PROFILO, oggiKey: OGGI });

    expect(Math.abs(r.pesoTrend - pesoFinaleVero)).toBeLessThan(0.6);
  });

  it("insegue un cambio vero del metabolismo", () => {
    // dispendio che cala di 300 kcal a metà periodo
    const { foodLog, bwLog } = generaUtente({
      giorni: 90, kcalAlGiorno: 2400,
      tdeeVero: (i) => (i < 45 ? 2800 : 2500),
    });
    const r = stimaAdattiva({ foodLog, bwLog, profile: PROFILO, oggiKey: OGGI });

    expect(Math.abs(r.tdee - 2500)).toBeLessThan(200);
  });
});

// ─── Robustezza ───────────────────────────────────────────────────────────────

describe("stimaAdattiva — non si fa ingannare", () => {
  it("un carico di acqua che poi rientra non stravolge la stima", () => {
    const base = generaUtente({ giorni: 70, tdeeVero: 2600, kcalAlGiorno: 2100 });
    const conAcqua = generaUtente({
      giorni: 70, tdeeVero: 2600, kcalAlGiorno: 2100,
      spikeIdrico: { giorno: 60, kg: 1.6 },
    });

    const a = stimaAdattiva({ foodLog: base.foodLog, bwLog: base.bwLog, profile: PROFILO, oggiKey: OGGI });
    const b = stimaAdattiva({ foodLog: conAcqua.foodLog, bwLog: conAcqua.bwLog, profile: PROFILO, oggiKey: OGGI });

    // Una media a finestra leggerebbe +1,6 kg come grasso e crollerebbe di
    // centinaia di kcal: il compartimento fluidi lo assorbe.
    expect(Math.abs(a.tdee - b.tdee)).toBeLessThan(180);
  });

  it("una pesata assurda viene rifiutata e segnalata, non applicata", () => {
    const { foodLog, bwLog } = generaUtente({
      giorni: 70, tdeeVero: 2600, kcalAlGiorno: 2100,
      outlier: { giorno: 65, kg: 12 },      // errore di digitazione
    });
    const r = stimaAdattiva({ foodLog, bwLog, profile: PROFILO, oggiKey: OGGI });

    expect(r.anomalie.length).toBeGreaterThan(0);
    expect(r.pesoTrend).toBeLessThan(85);   // non è saltato di 12 kg
  });

  it("regge il 40% di pesate mancanti", () => {
    const { foodLog, bwLog } = generaUtente({
      giorni: 80, tdeeVero: 2600, kcalAlGiorno: 2100, saltaPesate: 0.4,
    });
    const r = stimaAdattiva({ foodLog, bwLog, profile: PROFILO, oggiKey: OGGI });

    expect(r.pronto).toBe(true);
    expect(Math.abs(r.tdee - 2600)).toBeLessThan(250);
  });

  it("i giorni senza diario non vengono contati come digiuni", () => {
    const { foodLog, bwLog } = generaUtente({
      giorni: 80, tdeeVero: 2600, kcalAlGiorno: 2100, saltaCibo: 0.25,
    });
    const r = stimaAdattiva({ foodLog, bwLog, profile: PROFILO, oggiKey: OGGI });

    // Se i buchi valessero zero kcal, il deficit apparente sarebbe enorme e la
    // stima crollerebbe ben sotto il vero.
    expect(r.tdee).toBeGreaterThan(2300);
  });

  it("la covarianza resta sana su una storia lunga", () => {
    const { foodLog, bwLog } = generaUtente({ giorni: 180, tdeeVero: 2600, kcalAlGiorno: 2400 });
    const r = stimaAdattiva({ foodLog, bwLog, profile: PROFILO, oggiKey: OGGI });

    expect(Number.isFinite(r.tdee)).toBe(true);
    expect(r.sd).toBeGreaterThan(0);
    expect(r.sd).toBeLessThan(400);
  });
});

// ─── Stati non pronti ─────────────────────────────────────────────────────────

describe("stimaAdattiva — dice perché non può rispondere", () => {
  it("senza pesate", () => {
    const r = stimaAdattiva({ foodLog: {}, bwLog: {}, profile: PROFILO, oggiKey: OGGI });
    expect(r.pronto).toBe(false);
    expect(r.motivo).toMatch(/pesata/i);
  });

  it("con troppa poca storia", () => {
    const { foodLog, bwLog } = generaUtente({ giorni: 6 });
    const r = stimaAdattiva({ foodLog, bwLog, profile: PROFILO, oggiKey: OGGI });
    expect(r.pronto).toBe(false);
    expect(r.motivo).toMatch(/giorni/i);
  });

  it("con pesate ma senza diario", () => {
    const { bwLog } = generaUtente({ giorni: 40 });
    const r = stimaAdattiva({ foodLog: {}, bwLog, profile: PROFILO, oggiKey: OGGI });
    expect(r.pronto).toBe(false);
    expect(r.motivo).toMatch(/pasti/i);
  });

  it("senza data", () => {
    expect(stimaAdattiva({}).pronto).toBe(false);
  });
});

// ─── Confidenza ───────────────────────────────────────────────────────────────

describe("confidenza", () => {
  it("un solo componente disastroso trascina giù il totale", () => {
    const buona = confidenza({ sdE: 60, coperturaPesate: 0.9, coperturaKcal: 0.95, madInnov: 0.5, giorni: 60 });
    const senzaPesate = confidenza({ sdE: 60, coperturaPesate: 0.02, coperturaKcal: 0.95, madInnov: 0.5, giorni: 60 });
    expect(buona).toBeGreaterThan(70);
    expect(senzaPesate).toBeLessThanOrEqual(25);
  });

  it("copertura del diario sotto il 50% mette un tetto rigido", () => {
    const c = confidenza({ sdE: 40, coperturaPesate: 1, coperturaKcal: 0.4, madInnov: 0, giorni: 90 });
    expect(c).toBeLessThanOrEqual(35);
  });

  it("resta sempre fra 0 e 100", () => {
    const estremi = [
      confidenza({ sdE: 0, coperturaPesate: 5, coperturaKcal: 5, madInnov: -1, giorni: 999 }),
      confidenza({ sdE: 9999, coperturaPesate: 0, coperturaKcal: 0, madInnov: 99, giorni: 0 }),
    ];
    for (const c of estremi) { expect(c).toBeGreaterThanOrEqual(0); expect(c).toBeLessThanOrEqual(100); }
  });

  it("cresce quando i dati sono più densi", () => {
    const scarsa = confidenza({ sdE: 150, coperturaPesate: 0.3, coperturaKcal: 0.6, madInnov: 1.5, giorni: 20 });
    const ricca = confidenza({ sdE: 60, coperturaPesate: 0.9, coperturaKcal: 1, madInnov: 0.4, giorni: 90 });
    expect(ricca).toBeGreaterThan(scarsa);
  });
});

// ─── Suggerimento calorico ────────────────────────────────────────────────────

describe("suggerimentoCalorie — progettato per stare fermo", () => {
  const stimaFinta = (patch = {}) => ({
    pronto: true, tdee: 2600, sd: 80, confidenza: 80,
    pesoTrend: 85, massaGrassa: 17, ...patch,
  });

  it("non cambia nulla per differenze insignificanti", () => {
    const r = suggerimentoCalorie({ stima: stimaFinta(), targetAttuale: 2580, ritmoPctSett: 0, profile: PROFILO });
    expect(r.cambia).toBe(false);
    expect(r.delta).toBe(0);
  });

  it("non fa salti oltre il limite di passo", () => {
    const r = suggerimentoCalorie({ stima: stimaFinta({ tdee: 4000 }), targetAttuale: 2000, ritmoPctSett: 0, profile: PROFILO });
    expect(Math.abs(r.delta)).toBeLessThanOrEqual(600);           // stima solida: al più il 30%
    const incerta = suggerimentoCalorie({ stima: stimaFinta({ tdee: 4000, confidenza: 45 }), targetAttuale: 2000, profile: PROFILO });
    expect(incerta.delta).toBe(160);
  });

  it("con confidenza bassa non tocca il target", () => {
    const r = suggerimentoCalorie({ stima: stimaFinta({ confidenza: 20 }), targetAttuale: 2000, ritmoPctSett: -0.5, profile: PROFILO });
    expect(r.cambia).toBe(false);
    expect(r.motivo).toMatch(/confidenza/i);
  });

  it("applica il pavimento di sicurezza e lo dichiara", () => {
    const r = suggerimentoCalorie({
      stima: stimaFinta({ tdee: 1900 }), targetAttuale: 2000,
      ritmoPctSett: -2, profile: PROFILO,     // obiettivo irrealistico
    });
    expect(r.target).toBeGreaterThanOrEqual(1500);
    expect(r.target).toBeGreaterThanOrEqual(pavimentoCalorico({ pesoKg: 85, tdee: 1900 }) - 10);
    if (r.cambia) expect(r.saturato).toBe(true);
  });

  it("il pavimento è più basso per le donne", () => {
    const stima = stimaFinta({ pesoTrend: 60, tdee: 1500 });
    const f = suggerimentoCalorie({ stima, targetAttuale: 1800, ritmoPctSett: -2, profile: { sex: "F" } });
    const m = suggerimentoCalorie({ stima, targetAttuale: 1800, ritmoPctSett: -2, profile: { sex: "M" } });
    expect(f.target).toBeLessThanOrEqual(m.target);
  });

  it("per dimagrire propone meno del dispendio", () => {
    const r = suggerimentoCalorie({ stima: stimaFinta(), targetAttuale: 2600, ritmoPctSett: -0.5, profile: PROFILO });
    expect(r.target).toBeLessThan(2600);
  });

  it("con stima non pronta non propone niente", () => {
    const r = suggerimentoCalorie({ stima: { pronto: false, motivo: "x" }, targetAttuale: 2000 });
    expect(r.cambia).toBe(false);
  });
});

// ─── Proiezione ───────────────────────────────────────────────────────────────

describe("proiezionePeso", () => {
  const stima = { pronto: true, tdee: 2600, sd: 80, pesoTrend: 85, massaGrassa: 17 };

  it("in deficit prevede un calo, con un intervallo attorno", () => {
    const p = proiezionePeso({ stima, kcalTarget: 2100, giorni: 30 });
    expect(p.peso).toBeLessThan(85);
    expect(p.min).toBeLessThan(p.peso);
    expect(p.max).toBeGreaterThan(p.peso);
  });

  it("il calo rallenta: il dispendio segue la massa", () => {
    const a = proiezionePeso({ stima, kcalTarget: 2100, giorni: 30 });
    const b = proiezionePeso({ stima, kcalTarget: 2100, giorni: 60 });
    const primi30 = 85 - a.peso;
    const secondi30 = a.peso - b.peso;
    expect(secondi30).toBeLessThan(primi30);
  });

  it("a mantenimento il peso resta fermo", () => {
    const p = proiezionePeso({ stima, kcalTarget: 2600, giorni: 30 });
    expect(Math.abs(p.peso - 85)).toBeLessThan(0.3);
  });

  it("senza stima non inventa", () => {
    expect(proiezionePeso({ stima: { pronto: false }, kcalTarget: 2000 })).toBeNull();
  });
});

// ─── Coerenza col resto dell'app ──────────────────────────────────────────────

describe("integrazione", () => {
  it("il prior parte dalla formula del profilo", () => {
    const p = priorFormula(PROFILO);
    expect(p).toBeGreaterThan(2500);
    expect(p).toBeLessThan(3200);
  });

  it("senza dati di profilo non inventa un prior", () => {
    expect(priorFormula({})).toBeNull();
  });

  it("classifica i regimi senza mai dichiarare ricomposizione", () => {
    expect(classificaRegime({ pendenzaPctSett: -0.5, bilancio: -400 })).toBe("definizione");
    expect(classificaRegime({ pendenzaPctSett: 0.3, bilancio: 300 })).toBe("massa");
    expect(classificaRegime({ pendenzaPctSett: 0.01, bilancio: 10 })).toBe("mantenimento");
  });

  it("la serie ha un punto per ogni giorno e chiavi locali crescenti", () => {
    const { foodLog, bwLog } = generaUtente({ giorni: 40 });
    const r = stimaAdattiva({ foodLog, bwLog, profile: PROFILO, oggiKey: OGGI });
    expect(r.serie).toHaveLength(r.giorni);
    expect(r.serie[r.serie.length - 1].key).toBe(OGGI);
    for (let i = 1; i < r.serie.length; i++) {
      expect(r.serie[i].key > r.serie[i - 1].key).toBe(true);
    }
  });

  it("non usa toISOString: la finestra non slitta col fuso", () => {
    // Con toISOString la mezzanotte italiana cade nel giorno prima e la serie
    // conterebbe un giorno in più.
    const { foodLog, bwLog } = generaUtente({ giorni: 30, oggiKey: "2026-06-15" });
    const r = stimaAdattiva({ foodLog, bwLog, profile: PROFILO, oggiKey: "2026-06-15" });
    expect(r.serie[r.serie.length - 1].key).toBe("2026-06-15");
    expect(r.giorni).toBe(30);
  });
});
