// ─── UN GIORNO CON I SUOI ANELLI ──────────────────────────────────────────────
// Fuori i pesi: il verde si chiude serie dopo serie. Dentro il cardio (rosso) o un circuito a
// tempo (viola); da soli stanno sul bordo. In programma = anello lime spento.
// Lo usano il mese e la striscia della settimana. `anelli` è un testo, così le celle restano memoizzate.
import { ui } from "../lib/tokens.js";

const PREVISTO = "rgba(207,239,50,0.45)";
const VIOLA = "#B388FF"; // lontano dal verde anche in piccolo: il verde acqua di prima si confondeva
export const comeTesto = ({ pesi, cardio, circuito }) => [pesi, cardio, circuito].map(x => x ?? "").join("|");
const leggi = x => (x === "" || x === undefined ? null : x === "previsto" ? x : Number(x));

function Anello({ r, colore, quanto, da = 0 }) {
  const giro = 2 * Math.PI * r, cerchio = { cx: 20, cy: 20, r, fill: "none", strokeWidth: 3 };
  if (quanto === "previsto") return <circle {...cerchio} stroke={PREVISTO} strokeWidth={2} />;
  return <>
    {quanto < 1 && da === 0 && <circle {...cerchio} stroke={colore} strokeOpacity={0.28} />}
    {quanto > 0 && <circle {...cerchio} stroke={colore} strokeLinecap={quanto < 1 ? "round" : "butt"} strokeDasharray={`${giro * quanto} ${giro}`} transform={`rotate(${-90 + da * 360} 20 20)`} />}
  </>;
}

export function AnelloGiorno({ n, anelli = "||", fondo = "transparent", colore, peso = 400, lato = 34 }) {
  const [pesi, cardio, circuito] = anelli.split("|").map(leggi);
  const doppio = pesi != null && (cardio != null || circuito != null), r2 = doppio ? 13.7 : 18;
  return (
    <span data-anelli={anelli} style={{ position: "relative", width: lato, height: lato, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <svg viewBox="0 0 40 40" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
        {fondo !== "transparent" && <circle cx="20" cy="20" r={doppio ? 11.2 : 15} fill={fondo} />}
        {pesi != null && <Anello r={18} colore={ui.green} quanto={pesi} />}
        {cardio === 1 && circuito === 1
          ? <><Anello r={r2} colore={ui.red} quanto={0.5} /><Anello r={r2} colore={VIOLA} quanto={0.5} da={0.5} /></>
          : cardio != null ? <Anello r={r2} colore={ui.red} quanto={cardio} />
            : circuito != null && <Anello r={r2} colore={VIOLA} quanto={circuito} />}
      </svg>
      <span style={{ position: "relative", fontSize: doppio ? 13 : 15, fontWeight: peso, color: colore, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>{n}</span>
    </span>
  );
}

const VOCI = [["Pesi", ui.green], ["Cardio", ui.red], ["Circuiti", VIOLA], ["In programma", null]];
export const LegendaAnelli = () => (
  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "4px 14px", padding: "6px 0 2px", fontSize: 13, color: ui.t3 }}>
    {VOCI.map(([nome, c]) => (
      <span key={nome} style={{ display: "flex", alignItems: "center", gap: 5 }}>
        <span aria-hidden="true" style={{ width: 9, height: 9, boxSizing: "border-box", borderRadius: "50%", border: c ? `3px solid ${c}` : `2px solid ${PREVISTO}` }} />{nome}
      </span>
    ))}
  </div>
);
