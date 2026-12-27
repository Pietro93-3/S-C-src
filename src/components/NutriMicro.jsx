// ─── MICRONUTRIENTI ───────────────────────────────────────────────────────────
// Due pezzi: i campi facoltativi da compilare quando si registra un alimento,
// e il riepilogo giornaliero confrontato con le assunzioni di riferimento.
import { CampoNumero } from "./CampoNumero.jsx";
import { useState } from "react";
import { IconChevron } from "./icons.jsx";
import {
  GRUPPI_MICRO, MICRONUTRIENTI, microDelGruppo, getMicro,
  riferimento, statoMicro, percentualeMicro,
} from "../lib/micronutrienti.js";

const LIME = "#CFEF32", VERDE = "#3FB950", ARANCIO = "#F0883E", ROSSO = "#F85149";
const card = { background: "#141416", border: "1px solid #2A2A2E", borderRadius: 14 };
const field = { background: "#0A0A0B", border: "1px solid #3A3A40", borderRadius: 8, color: "#fff", fontSize: 16, padding: "8px 9px", fontFamily: "inherit", boxSizing: "border-box", width: "100%" };
const lbl = { fontSize: 11.5, color: "#71717A", marginBottom: 3 };

const COLORE = { sotto: ARANCIO, ok: VERDE, oltre: ROSSO };

// ── Campi facoltativi nel form di inserimento ────────────────────────────────
export function CampiMicro({ valori, onChange }) {
  const [aperto, setAperto] = useState(false);
  const compilati = MICRONUTRIENTI.filter(m => Number(valori?.[m.id]) > 0).length;

  return (
    <div style={{ marginBottom: 12 }}>
      <button type="button" onClick={() => setAperto(v => !v)}
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", background: "transparent", border: "1px solid #2A2A2E", borderRadius: 10, padding: "9px 12px", cursor: "pointer", fontFamily: "inherit" }}>
        <span style={{ fontSize: 12, color: "#A1A1AA" }}>
          Altri valori nutrizionali
          {compilati > 0 && <span style={{ color: LIME }}> · {compilati} compilati</span>}
        </span>
        <span style={{ color: "#555", transform: aperto ? "rotate(180deg)" : "none", display: "inline-flex" }}><IconChevron size={13} /></span>
      </button>

      {aperto && (
        <div style={{ marginTop: 10 }}>
          <div style={{ fontSize: 12, color: "#5f5e5a", lineHeight: 1.5, marginBottom: 10 }}>
            Tutti facoltativi: compila solo quelli che ti interessano. Si riscalano con la quantità come kcal e macro.
          </div>
          {GRUPPI_MICRO.map(g => (
            <div key={g.id} style={{ marginBottom: 12 }}>
              <div style={{ ...lbl, textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 700, color: "#71717A" }}>{g.label}</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 7 }}>
                {microDelGruppo(g.id).map(m => (
                  <div key={m.id}>
                    <div style={{ ...lbl, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={m.label}>
                      {m.label.replace(/^(B\d+) · .*/, "$1")} <span style={{ color: "#4a4a4a" }}>{m.unita}</span>
                    </div>
                    <CampoNumero step="any"
                      value={valori?.[m.id] ?? ""} onChange={e => onChange(m.id, e.target.value)}
                      style={field} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Riepilogo giornaliero rispetto ai riferimenti ────────────────────────────
export function RiepilogoMicro({ totali, sesso = "M" }) {
  const [aperto, setAperto] = useState(false);
  const presenti = MICRONUTRIENTI.filter(m => Number(totali?.[m.id]) > 0);

  if (!presenti.length) return null;

  const fuori = presenti.filter(m => statoMicro(m.id, totali[m.id], sesso) === "oltre").length;

  return (
    <div style={{ ...card, marginBottom: 12, overflow: "hidden" }}>
      <button onClick={() => setAperto(v => !v)}
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", background: "transparent", border: "none", padding: "11px 13px", cursor: "pointer", fontFamily: "inherit" }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: LIME, textTransform: "uppercase", letterSpacing: 0.5 }}>
          Altri nutrienti
          <span style={{ fontWeight: 400, color: "#555", fontSize: 11.5, textTransform: "none", letterSpacing: 0 }}>
            {" "}· {presenti.length} tracciati{fuori > 0 ? ` · ${fuori} oltre il limite` : ""}
          </span>
        </span>
        <span style={{ color: "#555", transform: aperto ? "rotate(180deg)" : "none", display: "inline-flex" }}><IconChevron size={13} /></span>
      </button>

      {aperto && (
        <div style={{ padding: "0 13px 12px" }}>
          {GRUPPI_MICRO.map(g => {
            const righe = presenti.filter(m => m.gruppo === g.id);
            if (!righe.length) return null;
            return (
              <div key={g.id} style={{ marginTop: 10 }}>
                <div style={{ ...lbl, textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 700, marginBottom: 6 }}>{g.label}</div>
                {righe.map(m => {
                  const v = totali[m.id];
                  const { rif, max } = riferimento(m, sesso);
                  const stato = statoMicro(m.id, v, sesso);
                  const pct = percentualeMicro(m.id, v, sesso);
                  const target = rif ?? max;
                  return (
                    <div key={m.id} style={{ marginBottom: 8 }}>
                      <div style={{ display: "flex", alignItems: "baseline", fontSize: 11.5 }}>
                        <span style={{ color: "#ededed", flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.label}</span>
                        <span style={{ fontFamily: "var(--font-display)", fontSize: 13, color: COLORE[stato] || "#e8e8e8" }}>
                          {v}<span style={{ fontSize: 11.5, color: "#5f5e5a" }}> {m.unita}</span>
                        </span>
                        {target != null && (
                          <span style={{ fontSize: 11.5, color: "#5f5e5a", marginLeft: 5, whiteSpace: "nowrap" }}>
                            / {target} {rif == null ? "max" : ""}
                          </span>
                        )}
                      </div>
                      {target != null && (
                        <div style={{ height: 3, background: "#1f1f22", borderRadius: 2, marginTop: 3, overflow: "hidden" }}>
                          <div style={{ width: `${Math.min(100, pct)}%`, height: "100%", background: COLORE[stato] || "#3A3A40", borderRadius: 2 }} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}

          <div style={{ fontSize: 11.5, color: "#5f5e5a", lineHeight: 1.55, marginTop: 12, borderTop: "1px solid #1f1f22", paddingTop: 8 }}>
            Riferimenti per un adulto sano, distinti per sesso dove serve. Variano con età, attività e condizioni
            personali: sono un metro di paragone, non una prescrizione. I totali contano solo gli alimenti in cui
            hai compilato quel valore, quindi sono per difetto.
          </div>
        </div>
      )}
    </div>
  );
}
