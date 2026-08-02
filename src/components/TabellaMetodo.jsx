// ─── TABELLA DEL METODO (a scomparsa) ─────────────────────────────────────────
// Mostra la progressione completa del metodo, con la riga corrente evidenziata:
// serve a vedere a colpo d'occhio dove si è nel ciclo e cosa arriva dopo.
import { IconChevron } from "./icons.jsx";

const LIME = "#CFEF32";

export function TabellaMetodo({ dati, aperta, onToggle }) {
  if (!dati) return null;
  const { titolo, sottotitolo, intestazioni, righe, rigaCorrente, nota } = dati;

  return (
    <div style={{ borderBottom: "1px solid #1e1e22" }}>
      <button onClick={onToggle}
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", padding: "7px 14px", background: "#0d0d0f", border: "none", cursor: "pointer", fontFamily: "inherit" }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: LIME, letterSpacing: 0.5, textTransform: "uppercase", display: "flex", alignItems: "center", gap: 5, minWidth: 0 }}>
          {titolo}
          {sottotitolo && (
            <span style={{ fontWeight: 400, color: "#555", fontSize: 10, textTransform: "none", letterSpacing: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              · {sottotitolo}
            </span>
          )}
        </span>
        <span style={{ color: "#555", transform: aperta ? "rotate(180deg)" : "none", display: "inline-flex", transition: "transform 0.15s", flexShrink: 0 }}>
          <IconChevron size={13} />
        </span>
      </button>

      {aperta && (
        <div style={{ background: "#0d0d0f", padding: "0 0 10px" }}>
          <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
            <table style={{ borderCollapse: "collapse", width: "100%", minWidth: intestazioni.length > 5 ? 340 : "auto" }}>
              <thead>
                <tr>
                  <th style={{ position: "sticky", left: 0, background: "#0d0d0f", fontSize: 9, color: "#555", fontWeight: 700, textAlign: "left", padding: "4px 8px 5px 14px", textTransform: "uppercase", letterSpacing: 0.4 }} />
                  {intestazioni.map((h, i) => (
                    <th key={i} style={{ fontSize: 9, color: "#555", fontWeight: 700, padding: "4px 6px 5px", textTransform: "uppercase", letterSpacing: 0.4 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {righe.map((r, i) => {
                  const corrente = i === rigaCorrente;
                  return (
                    <tr key={i} style={{ background: corrente ? "rgba(207,239,50,0.09)" : "transparent" }}>
                      <td style={{ position: "sticky", left: 0, background: corrente ? "#1a1c10" : "#0d0d0f", fontSize: 10, fontWeight: 700, color: corrente ? LIME : "#777", padding: "5px 8px 5px 14px", whiteSpace: "nowrap" }}>
                        {corrente ? "▸ " : ""}{r.etichetta}
                      </td>
                      {r.celle.map((c, j) => (
                        <td key={j} style={{ fontSize: 11.5, color: corrente ? "#fff" : "#999", fontWeight: corrente ? 800 : 400, textAlign: "center", padding: "5px 6px", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                          {c}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {nota && (
            <div style={{ fontSize: 10, color: "#5f5e5a", lineHeight: 1.5, padding: "7px 14px 0" }}>{nota}</div>
          )}
        </div>
      )}
    </div>
  );
}
