import { describe, it, expect } from "vitest";
import { sessionsToArray, estimated1RMUpTo } from "./lib/progressStats.js";

describe("serie Peak nei Progressi", () => {
  it("le serie loggate nel Peak (mirror in sessione) contano per l'1RM stimato", () => {
    const sessions = {
      "2026-07-08": {
        fromHybrid: true,
        tipoHybrid: "operator_peak",
        serieLog: [{ _id: "a", kg: "140", reps: "3" }, { _id: "b", kg: "150", reps: "1" }],
        sessione: [{
          nome: "Stacco da terra", lift: "dead", tipo: "operator_peak",
          serie: [
            { _id: "a", kg: "140", reps: "3", eseguita: true },
            { _id: "b", kg: "150", reps: "1", eseguita: true },
          ],
        }],
      },
    };
    const arr = sessionsToArray(sessions);
    expect(arr.length).toBe(1);
    const est = estimated1RMUpTo(arr, "2026-07-09");
    expect(est.dead).toBeGreaterThanOrEqual(154); // Epley 140×3 = 154
  });

  it("una sessione Peak vuota (sessione: []) resta esclusa senza errori", () => {
    const sessions = {
      "2026-07-08": { fromHybrid: true, tipoHybrid: "operator_peak", serieLog: [], sessione: [] },
    };
    expect(sessionsToArray(sessions).length).toBe(0);
  });
});
