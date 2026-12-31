import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, cleanup, fireEvent } from "@testing-library/react";
import { ExercisesView } from "./views/ExercisesView.jsx";
import { AppContext } from "./store/AppContext.jsx";

// ExercisesView legge setView dal contesto: basta uno stub.
const wrap = (ui, sessions = {}) => render(
  <AppContext.Provider value={{ setView: () => {}, sessions }}>{ui}</AppContext.Provider>
);

// Una riga: il nome dell'esercizio e, in scelta multipla, il + o il suo posto
const righe = (container) => [...container.querySelectorAll("button")].filter(b => b.style.minHeight === "44px" && b.firstElementChild?.firstElementChild?.style.fontSize === "15px");

beforeEach(() => { cleanup(); localStorage.clear(); });

describe("selettore esercizi", () => {
  it("in scelta singola un tocco conferma subito, con un solo nome", () => {
    const onConferma = vi.fn();
    const { container } = wrap(<ExercisesView selezione="singola" onConferma={onConferma} onChiudi={() => {}} />);
    const r = righe(container);
    expect(r.length).toBeGreaterThan(0);
    fireEvent.click(r[0]);
    expect(onConferma).toHaveBeenCalledTimes(1);
    expect(onConferma.mock.calls[0][0]).toHaveLength(1);
  });

  it("in scelta multipla accumula e conferma solo col pulsante", () => {
    const onConferma = vi.fn();
    const { container, getByText } = wrap(<ExercisesView selezione="multi" onConferma={onConferma} onChiudi={() => {}} />);
    const r = righe(container);
    fireEvent.click(r[0]);
    fireEvent.click(r[1]);
    // toccare le righe non conferma
    expect(onConferma).not.toHaveBeenCalled();
    fireEvent.click(getByText("Aggiungi 2 esercizi"));
    expect(onConferma).toHaveBeenCalledTimes(1);
    expect(onConferma.mock.calls[0][0]).toHaveLength(2);
  });

  it("ritoccare una riga la deseleziona", () => {
    const onConferma = vi.fn();
    const { container, getByText } = wrap(<ExercisesView selezione="multi" onConferma={onConferma} onChiudi={() => {}} />);
    const r = righe(container);
    fireEvent.click(r[0]);
    fireEvent.click(r[1]);
    fireEvent.click(r[0]);
    expect(getByText("Aggiungi 1 esercizio")).toBeTruthy();
  });

  it("senza niente di scelto non c'è un pulsante da premere", () => {
    const { container, queryByText } = wrap(<ExercisesView onConferma={() => {}} onChiudi={() => {}} />);
    expect(queryByText(/^Aggiungi/)).toBeNull();
    fireEvent.click(righe(container)[1]); fireEvent.click(righe(container)[0]);
    // I numeri dicono in che ordine entrano nel diario
    expect(righe(container).slice(0, 2).map(b => b.textContent.at(-1))).toEqual(["2", "1"]);
  });

  it("si apre sui soliti, con l'ultima volta accanto; senza diario sulle gambe", () => {
    const g = n => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
    const s = (kg, reps) => ({ kg, reps, ts: 1 }), sess = serie => ({ sessione: [{ nome: "Stacco da terra", serie }] });
    const { container } = wrap(<ExercisesView onConferma={() => {}} onChiudi={() => {}} />, { [g(1)]: sess([s("100", "8"), s("102.5", "5")]), [g(6)]: sess([s("120", "3")]) });
    expect(righe(container).map(b => b.textContent)).toEqual(["Deadlift102,5 kg × 5 · ieri+"]);
    cleanup();
    const v = wrap(<ExercisesView onConferma={() => {}} onChiudi={() => {}} />);
    expect(v.queryByText("Soliti")).toBeNull();
    expect(v.getByText("Fondamentali")).toBeTruthy();
  });

  it("quello che non c'è si crea dalla ricerca, ed è già scelto", () => {
    const { getByLabelText, getByText, queryByText } = wrap(<ExercisesView onConferma={() => {}} onChiudi={() => {}} />);
    const cerca = t => fireEvent.change(getByLabelText("Cerca un esercizio"), { target: { value: t } });
    cerca("bench press"); expect(queryByText(/^Crea/)).toBeNull();
    cerca("Macchina di Gigi");
    fireEvent.click(getByText("Crea «Macchina di Gigi»")); fireEvent.click(getByLabelText("Crea in Schiena"));
    expect(JSON.parse(localStorage.getItem("pb_custom_exercises"))).toEqual([{ name: "Macchina di Gigi", group: "Back" }]);
    getByText("Aggiungi 1 esercizio");
  });

  it("la sezione «I miei» resta raggiungibile anche in selezione", () => {
    const { getByText } = wrap(<ExercisesView selezione="multi" onConferma={() => {}} onChiudi={() => {}} />);
    fireEvent.click(getByText("I miei"));
    expect(getByText("I tuoi esercizi")).toBeTruthy();
  });
});
