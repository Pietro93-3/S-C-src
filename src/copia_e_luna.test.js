import { describe, it, expect } from "vitest";
import { giorniDaCopiare } from "./lib/copiaGiorno.js";
import { faseLuna } from "./lib/luna.js";

const seduta = (nomi, fatta) => ({ sessione: nomi.map(nome => ({ nome, serie: [{ kg: "80", reps: "5", ...(fatta ? { ts: 1 } : { daFare: true }) }] })) });

describe("copia un giorno", () => {
  it("ogni allenamento una volta sola, prima i fatti dal più recente", () => {
    const A = ["Squat", "Panca Piana"], B = ["Stacco da terra"], C = ["Military Press"], D = ["Rematore"];
    const s = {
      "2026-12-20": seduta(A, true), "2026-12-22": seduta(B, true), "2026-12-24": seduta([...A].reverse(), true), "2026-12-26": seduta(D, false),
      "2027-01-02": seduta(A, false), "2027-01-04": seduta(C, false), "2027-01-06": seduta(C, false), "2026-12-31": seduta(["Curl"], true), "2027-01-08": { sessione: [] },
    };
    expect(giorniDaCopiare(s, "2026-12-31", "2026-12-31")).toEqual({
      fatti: [{ chiave: "2026-12-24", volte: 2 }, { chiave: "2026-12-22", volte: 1 }],
      altri: [{ chiave: "2027-01-04", volte: 0 }, { chiave: "2026-12-26", volte: 0 }],
    });
  });
});

describe("fase della luna", () => {
  it("torna con le lune conosciute, entro un giorno", () => {
    const giorno = 1 / 29.53;
    expect(Math.abs(faseLuna(new Date("2024-04-08T18:21Z")) - 1) % 1).toBeLessThan(giorno);      // eclissi di sole: nuova
    expect(Math.abs(faseLuna(new Date("2025-03-14T06:55Z")) - 0.5)).toBeLessThan(giorno);         // eclissi di luna: piena
  });
});
