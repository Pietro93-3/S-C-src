import { describe, it, expect } from "vitest";
import { cosaPrevede, prossimaSeduta } from "./lib/prossimaSeduta.js";

const peso = { nome: "Squat", serie: [] };
const fin = { nome: "Finisher — Tripla", condData: { condId: "fin-1", categoria: "finisher" } };
const cai = { nome: "Corsa variabile", condData: { condId: "x", categoria: "cai" } };

describe("giorno di riposo: cosa arriva dopo", () => {
  it("dice cosa c'è, e con una voce sola il suo nome", () => {
    expect(cosaPrevede([peso, peso, peso, fin])).toBe("3 esercizi + finisher");
    expect(cosaPrevede([peso, cai])).toBe("1 esercizio + Corsa variabile");
    expect(cosaPrevede([cai])).toBe("Corsa variabile");
  });
  it("prende la prima seduta dopo, saltando i giorni vuoti", () => {
    const s = { "2027-01-09": { sessione: [cai] }, "2027-01-01": { sessione: [] }, "2027-01-02": { sessione: [peso, peso] }, "2026-12-29": { sessione: [peso] } };
    expect(prossimaSeduta(s, "2026-12-31", "2026-12-31")).toEqual({ chiave: "2027-01-02", quando: "Sabato", cosa: "2 esercizi" });
    expect(prossimaSeduta(s, "2026-12-31", "2027-01-01")).toBe(null);
    expect(prossimaSeduta(s, "2027-01-01", "2027-01-01").quando).toBe("Domani");
    expect(prossimaSeduta(s, "2027-01-02", "2026-12-31").quando).toBe("Sabato 9 gennaio");
    expect(prossimaSeduta(s, "2027-01-09", "2026-12-31")).toBe(null);
  });
});
