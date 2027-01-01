import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, cleanup, fireEvent, screen, act } from "@testing-library/react";
import { rigaCircuito } from "./lib/rigaCircuito.js";
import { voltePerCircuito, ordineSoliti } from "./lib/circuitiSoliti.js";
import { oggiChiave, giorniPrima } from "./lib/dateKeys.js";

describe("le righe dei circuiti si scrivono tutte allo stesso modo", () => {
  it.each([
    ["10' riscaldamento", "Riscaldamento: 10 min"],
    ["400 metri corsa", "Corsa 400 m"],
    ["Corsa 400m", "Corsa 400 m"],
    ["45 minuti AMRAP", "AMRAP 45 min"],
    ["Protocollo: 3-5 round.", "3–5 giri"],
    ["KB Swing × 10 + Burpees × 10", "Kettlebell Swing × 10 + Burpees × 10"],
    ["Forte 1', 2', 3', 4', 3', 2', 1'", "Forte 1', 2', 3', 4', 3', 2', 1'"],
    ["800 m camminata o corsa lenta", "800 m camminata o corsa lenta"],
  ])("%s", (da, a) => expect(rigaCircuito(da)).toBe(a));
});

describe("i circuiti che si fanno", () => {
  const fa = n => giorniPrima(oggiChiave(), n);
  const c = (id, altro = {}) => ({ nome: id, condData: { condId: id, categoria: "cbi" }, serie: [], ...altro });
  const sessions = {
    [fa(3)]: { sessione: [c("cbi-4", { runData: { sec: 1800 } })] }, [fa(1)]: { sessione: [c("cbi-4", { runData: { sec: 2400 } })] },
    [fa(2)]: { sessione: [c("cai-2")] }, [giorniPrima(oggiChiave(), -2)]: { sessione: [c("cai-3", { fatto: true })] },
  };
  it("contano solo i giorni finiti, e il cronometro non raddoppia", () => {
    const v = voltePerCircuito(sessions, { [fa(1)]: [{ cond: { id: "cbi-4" }, mode: "amrap" }], [fa(5)]: [{ cond: { id: "wc-1" }, mode: "fortime" }] });
    expect(ordineSoliti(v)).toEqual(["cbi-4", "wc-1"]);
    expect(v["cbi-4"]).toMatchObject({ volte: 2, data: fa(1), min: 40 });
  });
});

describe("schermata Condizionamento", () => {
  beforeEach(() => { localStorage.clear(); window.__scErrori = []; });
  afterEach(cleanup);
  it("una sezione aperta alla volta, e Spinbike lascia solo quelli da bici", async () => {
    const { AppContext } = await import("./store/AppContext.jsx");
    const { ConditioningView } = await import("./views/ConditioningView.jsx");
    const ctx = { setView() {}, selectedDay: null, todayKeyNow: oggiChiave, mieiCircuiti: [], salvaCircuito() {}, sessions: {}, timerWodLog: {}, wodLog: {}, conditioningModal: null };
    render(<AppContext.Provider value={ctx}><ConditioningView /></AppContext.Provider>);
    const sez = n => screen.getByRole("button", { name: new RegExp(`^${n}`) });
    expect(screen.queryByText("I soliti")).toBe(null);
    act(() => { fireEvent.click(sez("Lento")); });
    expect(screen.getByText("Cardio LSS")).toBeTruthy();
    act(() => { fireEvent.click(sez("Intenso")); });
    expect(screen.queryByText("Cardio LSS")).toBe(null);
    expect(screen.getByText("Ripetute 400 m")).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: "Spinbike" }));
    expect(screen.queryByText("Ripetute 400 m")).toBe(null);
    expect(screen.getByText("Spin 40/20")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^WOD/ })).toBe(null);
  });
});
