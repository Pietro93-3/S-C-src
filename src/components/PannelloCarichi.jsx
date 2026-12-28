// ─── CARICHI DI RIFERIMENTO (a scomparsa) ─────────────────────────────────────
// Otto percentuali in due file da quattro: sul telefono stanno tutte sotto il
// nome dell'esercizio senza spingere le serie fuori dallo schermo. Chiuso, resta
// una riga col numero che conta. I calcoli stanno in lib/carichiRiferimento.js.
import { ui, font, tabularNums, TAP_MIN } from "../lib/tokens.js";
import { etichettaFonte } from "../lib/carichiRiferimento.js";
import { IconChevron } from "./icons.jsx";

const dataIt = k => new Date(k + "T00:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" });
const kgIt = n => String(n).replace(".", ",");

const MANCA = {
  peso: "Inserisci il peso corporeo nel profilo: serve per calcolare la zavorra.",
  serie: "Carichi di riferimento: registra una serie fino a 12 ripetizioni e compaiono qui.",
};

export function PannelloCarichi({ dati, pesoCorporeo, aperto, onToggle }) {
  if (!dati) return null;
  if (dati.manca) {
    return <div style={{ padding: "0 16px 12px", fontSize: 13, lineHeight: 1.45, color: ui.t2 }}>{MANCA[dati.manca]}</div>;
  }
  const { fonte, data, zavorra, righe } = dati;
  const dettagli = [
    etichettaFonte(fonte) + (fonte === "storico" ? ` del ${dataIt(data)}` : ""),
    zavorra ? `zavorra (peso ${kgIt(pesoCorporeo)} kg)` : null,
  ].filter(Boolean).join(" · ");

  return (
    <div style={{ padding: "0 12px 12px" }}>
      <button onClick={onToggle} aria-expanded={aperto}
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, width: "100%", minHeight: TAP_MIN, padding: "4px", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
        <span style={{ minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 13, fontWeight: 600, color: ui.t1 }}>Carichi di riferimento</span>
          <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 1 }}>{dettagli}</span>
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, flexShrink: 0, color: ui.accent, fontSize: 15, fontWeight: 700, ...tabularNums }}>
          {zavorra ? "+" : ""}{kgIt(righe[0].kg)} kg
          <span style={{ display: "inline-flex", color: ui.t2, transform: aperto ? "rotate(180deg)" : "none", transition: "transform 0.15s" }}><IconChevron size={13} /></span>
        </span>
      </button>
      {aperto && (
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
      )}
    </div>
  );
}
