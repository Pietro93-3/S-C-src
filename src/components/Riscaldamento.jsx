// ─── RISCALDAMENTO E DISCHI (a scomparsa) ─────────────────────────────────────
// Una riga sotto i carichi di riferimento, finché non si comincia. I calcoli
// stanno in lib/riscaldamento.js.
import { ui, tabularNums, TAP_MIN } from "../lib/tokens.js";
import { IconChevron } from "./icons.jsx";

const kgIt = n => String(n).replace(".", ",");
// Colori e proporzioni dei dischi da gara: si riconoscono prima di leggere
const DISCO = {
  25: ["#D64541", 32], 20: ["#3B6FD4", 32], 15: ["#E2B33C", 28], 10: ["#3FA65A", 23],
  5: ["#E9EAEC", 17], 2.5: ["#8B9199", 13], 1.25: ["#8B9199", 10], 0.5: ["#8B9199", 8],
};
const barra = w => <span style={{ width: w, height: 4, background: "#63686F" }} />;

function Bilanciere({ dischi }) {
  return (
    <span aria-hidden="true" style={{ display: "inline-flex", alignItems: "center", gap: 2, height: 32, flexShrink: 0 }}>
      {barra(10)}
      {dischi.map((d, i) => <span key={i} style={{ width: d >= 10 ? 7 : 5, height: DISCO[d][1], borderRadius: 2, background: DISCO[d][0] }} />)}
      {barra(7)}
    </span>
  );
}

function Riga({ r, zavorra }) {
  const peso = zavorra ? (r.kg ? `+${kgIt(r.kg)}` : "Corpo") : kgIt(r.kg);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 42, borderTop: `1px solid ${ui.hairline}`, ...tabularNums }}>
      <span style={{ width: zavorra ? "auto" : 92, flexShrink: 0, fontSize: 15, fontWeight: r.lavoro ? 700 : 600, color: r.lavoro ? ui.accent : ui.t1 }}>
        {peso}{r.reps ? ` × ${r.reps}` : ""}
      </span>
      {!zavorra && r.dischi && (
        <>
          <span style={{ flex: 1, minWidth: 0, fontSize: 13, lineHeight: 1.35, color: ui.t2 }}>
            {r.dischi.length ? r.dischi.map(kgIt).join(" + ") : "solo bilanciere"}
            {r.resto > 0 && <span style={{ color: "#F0883E" }}> (mancano {kgIt(r.resto)} kg)</span>}
          </span>
          <Bilanciere dischi={r.dischi} />
        </>
      )}
    </div>
  );
}

export function Riscaldamento({ dati, aperto, onToggle }) {
  if (!dati) return null;
  const { zavorra, obiettivo, quante, righe } = dati;
  const arrivo = `${zavorra ? "+" : ""}${kgIt(obiettivo)} kg`;
  return (
    <div style={{ padding: "0 12px 12px" }}>
      <button onClick={onToggle} aria-expanded={aperto}
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, width: "100%", minHeight: TAP_MIN, padding: 4, background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
        <span style={{ minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 13, fontWeight: 600, color: ui.t1 }}>{zavorra ? "Riscaldamento" : "Riscaldamento e dischi"}</span>
          <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 1 }}>
            {quante ? `${quante} serie prima di ${arrivo}` : arrivo}{aperto && !zavorra ? " · dischi per lato" : ""}
          </span>
        </span>
        <span style={{ display: "inline-flex", flexShrink: 0, color: ui.t2, transform: aperto ? "rotate(180deg)" : "none", transition: "transform 0.15s" }}><IconChevron size={13} /></span>
      </button>
      {aperto && <div style={{ padding: "4px 4px 0" }}>{righe.map((r, i) => <Riga key={i} r={r} zavorra={zavorra} />)}</div>}
    </div>
  );
}
