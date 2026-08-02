import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, cleanup, fireEvent } from "@testing-library/react";
import { ExercisesView } from "./views/ExercisesView.jsx";
import { AppContext } from "./store/AppContext.jsx";

// ExercisesView legge setView dal contesto: basta uno stub.
const wrap = (ui) => render(
  <AppContext.Provider value={{ setView: () => {} }}>{ui}</AppContext.Provider>
);

// Le righe selezionabili sono i bottoni che iniziano con la casella 19×19.
const righe = (container) => [...container.querySelectorAll("button")].filter(b => {
  const sp = b.firstElementChild;
  return sp?.tagName === "SPAN" && (sp.getAttribute("style") || "").includes("width: 19px");
});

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

  it("senza selezione il pulsante non conferma nulla", () => {
    const onConferma = vi.fn();
    const { getByText } = wrap(<ExercisesView selezione="multi" onConferma={onConferma} onChiudi={() => {}} />);
    fireEvent.click(getByText("Seleziona gli esercizi"));
    expect(onConferma).not.toHaveBeenCalled();
  });

  it("fuori dalla selezione le righe non sono selezionabili", () => {
    const { container } = wrap(<ExercisesView />);
    expect(righe(container)).toHaveLength(0);
  });

  it("la sezione «I miei» resta raggiungibile anche in selezione", () => {
    const { getByText } = wrap(<ExercisesView selezione="multi" onConferma={() => {}} onChiudi={() => {}} />);
    fireEvent.click(getByText("I miei"));
    expect(getByText("I tuoi esercizi")).toBeTruthy();
  });
});
