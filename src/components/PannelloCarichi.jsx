// ─── CARICHI DI RIFERIMENTO (a scomparsa) ─────────────────────────────────────
// Otto percentuali in due file da quattro: sul telefono stanno tutte sotto il
// nome dell'esercizio senza spingere le serie fuori dallo schermo. Chiuso, resta
// un tasto col numero che conta. I calcoli stanno in lib/carichiRiferimento.js.
import { ui, font, tabularNums } from "../lib/tokens.js";
import { etichettaFonte } from "../lib/carichiRiferimento.js";
import { Tasto } from "./Tasto.jsx";

const dataIt = k => new Date(k + "T00:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" });
const kgIt = n => String(n).replace(".", ",");

const MANCA = {
  peso: "Inserisci il peso corporeo nel profilo: serve per calcolare la zavorra.",
  serie: "Carichi di riferimento: registra una serie fino a 12 ripetizioni e compaiono qui.",
};

export function TastoCarichi({ dati, aperto, onToggle }) {
  if (!dati || dati.manca) return null;
  const max = `${dati.zavorra ? "+" : ""}${kgIt(dati.righe[0].kg)}`;
  return (
    <Tasto aperto={aperto} onClick={onToggle} etichetta={`Carichi di riferimento: massimale ${max} kg`}>
      <span style={{ color: ui.t2 }}>Max</span><span style={{ color: ui.accent, fontWeight: 700 }}>{max}</span>
    </Tasto>
  );
}

export function PannelloCarichi({ dati, pesoCorporeo, aperto }) {
  if (!dati) return null;
  if (dati.manca) {
    return <div style={{ padding: "0 16px 12px", fontSize: 13, lineHeight: 1.45, color: ui.t2 }}>{MANCA[dati.manca]}</div>;
  }
  if (!aperto) return null;
  const { fonte, data, zavorra, righe } = dati;
  const dettagli = [
    etichettaFonte(fonte) + (fonte === "storico" ? ` del ${dataIt(data)}` : ""),
    zavorra ? `zavorra (peso ${kgIt(pesoCorporeo)} kg)` : null,
  ].filter(Boolean).join(" · ");

  return (
    <div style={{ padding: "0 16px 12px" }}>
      <div style={{ fontSize: 13, color: ui.t2 }}>Carichi di riferimento · {dettagli}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 6, marginTop: 6, textAlign: "center" }}>
        {righe.map(({ pct, rm, kg }) => (
          <div key={pct} data-pct={pct}
            style={{ background: ui.card2, borderRadius: 12, padding: "9px 0", boxShadow: pct === 100 ? `inset 0 0 0 1px ${ui.accent}` : "none", ...tabularNums }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: ui.accent }}>{pct}%</div>
            <div style={{ fontFamily: font.displayFamily, fontSize: 20, fontWeight: 500, lineHeight: 1.25, color: ui.t1 }}>{kgIt(kg)}</div>
            <div style={{ fontSize: 13, color: ui.t2 }}>{pct === 100 ? "" : "≈ "}{rm}RM</div>
          </div>
        ))}
      </div>
    </div>
  );
}
