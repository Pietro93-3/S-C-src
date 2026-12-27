import { describe, it, expect } from "vitest";
import { tabellaMetodo } from "./lib/tabelleMetodi.js";

const PROFILE = { squat1rm: 114, bench1rm: 88, dead1rm: 141, military1rm: 55 };
const RMS = { squat: 114, bench: 88, dead: 141, military: 55 };
const build = (ex, extra = {}) => tabellaMetodo({ ex, rms: RMS, profile: PROFILE, settimanaIdx: 0, ...extra });

describe("tabellaMetodo — struttura comune", () => {
  const metodi = [
    ["evat", { tipo: "evat", lift: "squat" }, {}],
    ["605", { tipo: "605", lift: "bench" }, { protocolState: { sixRM: { bench: 72.5 } } }],
    ["5/3/1", { tipo: "percentuale_531", lift: "squat" }, {}],
    ["russianBear", { tipo: "russianBear", lift: "squat" }, {}],
    ["tsbo", { tipo: "tsbo", lift: "bench" }, {}],
    ["pyr7", { tipo: "pyr7", lift: "squat" }, {}],
    ["wave6", { tipo: "wave6", lift: "squat" }, {}],
  ];

  it.each(metodi)("%s produce una tabella completa e coerente", (_nome, ex, extra) => {
    const t = build(ex, extra);
    expect(t).not.toBe(null);
    expect(t.titolo).toBeTruthy();
    expect(t.righe.length).toBeGreaterThan(1);
    // ogni riga ha tante celle quante le intestazioni
    t.righe.forEach(r => expect(r.celle.length).toBe(t.intestazioni.length));
    // nessuna cella vuota
    t.righe.forEach(r => r.celle.forEach(c => expect(String(c).length).toBeGreaterThan(0)));
  });

  it("evidenzia la riga della settimana corrente", () => {
    expect(build({ tipo: "evat", lift: "squat" }, { settimanaIdx: 3 }).rigaCorrente).toBe(3);
  });

  it("non produce tabelle per gli esercizi senza metodo", () => {
    expect(build({ tipo: "standard", lift: "squat" })).toBe(null);
    expect(build({ tipo: undefined })).toBe(null);
    expect(tabellaMetodo({ ex: null })).toBe(null);
  });

  it("non produce tabelle quando manca il massimale", () => {
    expect(tabellaMetodo({ ex: { tipo: "evat", lift: "squat" }, rms: {}, profile: {} })).toBe(null);
  });
});

describe("tabellaMetodo — EVAt", () => {
  it("riproduce le sei settimane della progressione", () => {
    const t = build({ tipo: "evat", lift: "squat" });
    expect(t.righe.length).toBe(6);
    expect(t.righe[0].celle).toEqual(["80", "80", "80", "80", "80", "80"]);
    expect(t.righe[5].celle).toEqual(["92.5", "90", "87.5", "85", "82.5", "80"]);
    expect(t.sottotitolo).toContain("+2.5 kg");
    expect(t.sottotitolo).toContain("2'30''-3'");
  });
});

describe("tabellaMetodo — 605", () => {
  it("usa il 6RM reale quando è stato inserito", () => {
    const t = build({ tipo: "605", lift: "bench" }, { protocolState: { sixRM: { bench: 72.5 } } });
    expect(t.righe[0].celle).toEqual(["72.5", "67.5", "62.5", "57.5"]);
    expect(t.sottotitolo).toContain("6RM 72.5 kg");
    expect(t.sottotitolo).not.toContain("stimato");
  });

  it("senza 6RM stima dal 1RM e lo dichiara", () => {
    const t = build({ tipo: "605", lift: "bench" });
    expect(t.sottotitolo).toContain("stimato");
    // 88 / 1.2 = 73.3 → 73.5, mai il 1RM stesso
    expect(t.righe[0].celle[0]).toBe("73.5");
    expect(t.righe[0].celle[0]).not.toBe("88");
  });

  it("indica il recupero 2'-4', uguale per tutte le varianti", () => {
    const leggero = build({ tipo: "605", lift: "bench" }, { protocolState: { sixRM: { bench: 70 } } });
    const pesante = build({ tipo: "605", lift: "squat" }, { protocolState: { sixRM: { squat: 200 } } });
    expect(leggero.sottotitolo).toContain("rec 2'-4'");
    expect(pesante.sottotitolo).toContain("rec 2'-4'");
  });

  it("avvisa che il calo delle ripetizioni è atteso", () => {
    const t = build({ tipo: "605", lift: "bench" }, { protocolState: { sixRM: { bench: 72.5 } } });
    expect(t.nota).toMatch(/cedimento tecnico/);
    expect(t.nota).toMatch(/calino/);
    expect(t.nota).toMatch(/non un peggioramento/);
  });

  it("la variante dipende dal 6RM, non è fissa", () => {
    const leggero = build({ tipo: "605", lift: "bench" }, { protocolState: { sixRM: { bench: 70 } } });
    const pesante = build({ tipo: "605", lift: "squat" }, { protocolState: { sixRM: { squat: 150 } } });
    expect(leggero.sottotitolo).toContain("−5 kg a serie");
    expect(pesante.sottotitolo).toContain("−15 kg a serie");
  });

  it("i carichi salgono di seduta in seduta", () => {
    const t = build({ tipo: "605", lift: "bench" }, { protocolState: { sixRM: { bench: 72.5 } } });
    const primi = t.righe.map(r => Number(r.celle[0]));
    for (let i = 1; i < primi.length; i++) expect(primi[i]).toBeGreaterThan(primi[i - 1]);
  });
});

describe("tabellaMetodo — altri metodi", () => {
  it("il 5/3/1 copre le quattro settimane e parte dal Training Max", () => {
    const t = build({ tipo: "percentuale_531", lift: "squat" });
    expect(t.righe.length).toBe(4);
    expect(t.sottotitolo).toContain("102.5");   // 90% di 114
  });

  it("Wave6 ripete la stessa onda due volte", () => {
    const t = build({ tipo: "wave6", lift: "squat" });
    const c = t.righe[0].celle;
    expect(c.length).toBe(6);
    expect(c.slice(0, 3)).toEqual(c.slice(3, 6));
  });

  it("Pyr7 è simmetrica attorno alla serie centrale", () => {
    const c = build({ tipo: "pyr7", lift: "squat" }).righe[0].celle;
    expect(c.length).toBe(7);
    expect(c[0]).toBe(c[6]);
    expect(c[1]).toBe(c[5]);
    expect(c[2]).toBe(c[4]);
  });

  it("TS-BO parte dal massimale di panca piana", () => {
    const t = build({ tipo: "tsbo", lift: "bench" });
    expect(t.sottotitolo).toContain("bench press 88");
  });
});
