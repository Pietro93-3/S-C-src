import { describe, it, expect } from "vitest";
import { parseEmom } from "./lib/schedule.js";

describe("parseEmom", () => {
  it("riconosce il formato dei protocolli", () => {
    expect(parseEmom([{ serie: 1, reps: "EMOM 4' · 5 reps" }])).toEqual({ minuti: 4, reps: 5 });
    expect(parseEmom([{ serie: 1, reps: "EMOM 6' · 12 reps" }])).toEqual({ minuti: 6, reps: 12 });
  });

  it("tollera separatori e spaziature diverse", () => {
    expect(parseEmom([{ serie: 1, reps: "EMOM 5' - 6 reps" }])).toEqual({ minuti: 5, reps: 6 });
    expect(parseEmom([{ serie: 1, reps: "EMOM 5': 6 rep" }])).toEqual({ minuti: 5, reps: 6 });
    expect(parseEmom([{ serie: 1, reps: "emom 10 8 reps" }])).toEqual({ minuti: 10, reps: 8 });
  });

  it("non scambia per EMOM gli schemi normali", () => {
    expect(parseEmom([{ serie: 3, reps: "8-10" }])).toBe(null);
    expect(parseEmom([{ serie: 1, reps: "Max" }])).toBe(null);
    expect(parseEmom([{ serie: 1, reps: "6" }])).toBe(null);
  });

  it("richiede un solo gruppo: uno schema misto non è un EMOM", () => {
    expect(parseEmom([{ serie: 1, reps: "EMOM 4' · 5 reps" }, { serie: 2, reps: "8-10" }])).toBe(null);
  });

  it("rifiuta valori impossibili", () => {
    expect(parseEmom([{ serie: 1, reps: "EMOM 0' · 5 reps" }])).toBe(null);
    expect(parseEmom([{ serie: 1, reps: "EMOM 90' · 5 reps" }])).toBe(null);
    expect(parseEmom([{ serie: 1, reps: "EMOM 5' · 0 reps" }])).toBe(null);
  });

  it("regge input assenti o malformati", () => {
    expect(parseEmom(null)).toBe(null);
    expect(parseEmom([])).toBe(null);
    expect(parseEmom([{}])).toBe(null);
  });
});
