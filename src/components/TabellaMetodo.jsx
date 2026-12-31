// ─── TABELLA DEL METODO (a scomparsa) ─────────────────────────────────────────
// Mostra la progressione completa del metodo, con la riga corrente evidenziata:
// serve a vedere a colpo d'occhio dove si è nel ciclo e cosa arriva dopo.
import { IconChevron } from "./icons.jsx";

const LIME = "#CFEF32";
const virgole = t => String(t).replace(/(\d)\.(\d)/g, "$1,$2");

export function TabellaMetodo({ dati, aperta, onToggle }) {
  if (!dati) return null;
  const { titolo, sottotitolo, intestazioni, righe, rigaCorrente, nota } = dati;

  return (
    <div style={{ padding: "0 12px 4px" }}>
      <button onClick={onToggle} aria-expanded={aperta}
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, width: "100%", minHeight: 40, padding: 0, background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left", fontSize: 13, lineHeight: 1.4, color: "#A3A9B1", fontVariantNumeric: "tabular-nums" }}>
        <span style={{ minWidth: 0 }}>
          <span style={{ fontWeight: 600, color: "#F2F3F5" }}>{titolo.split(" · ")[0]}</span>{sottotitolo && ` · ${virgole(sottotitolo)}`}
        </span>
        <span style={{ color: "#8B9199", transform: aperta ? "rotate(180deg)" : "none", display: "inline-flex", transition: "transform 0.15s", flexShrink: 0 }}>
          <IconChevron size={13} />
        </span>
      </button>

      {aperta && (
        <div style={{ background: "#0d0d0f", borderRadius: 10, padding: "4px 0 10px", marginBottom: 6 }}>
          <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
            <table style={{ borderCollapse: "collapse", width: "100%", minWidth: intestazioni.length > 5 ? 340 : "auto" }}>
              <thead>
                <tr>
                  <th style={{ position: "sticky", left: 0, background: "#0d0d0f", fontSize: 13, color: "#8B9199", fontWeight: 700, textAlign: "left", padding: "4px 8px 5px 14px" }} />
                  {intestazioni.map((h, i) => (
                    <th key={i} style={{ fontSize: 13, color: "#8B9199", fontWeight: 700, padding: "4px 6px 5px" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {righe.map((r, i) => {
                  const corrente = i === rigaCorrente;
                  return (
                    <tr key={i} style={{ background: corrente ? "rgba(207,239,50,0.09)" : "transparent" }}>
                      <td style={{ position: "sticky", left: 0, background: corrente ? "#1a1c10" : "#0d0d0f", fontSize: 13, fontWeight: 700, color: corrente ? LIME : "#8B9199", padding: "5px 8px 5px 14px", whiteSpace: "nowrap" }}>
                        {corrente ? "▸ " : ""}{r.etichetta}
                      </td>
                      {r.celle.map((c, j) => (
                        <td key={j} style={{ fontSize: 13, color: corrente ? "#F2F3F5" : "#A3A9B1", fontWeight: corrente ? 700 : 400, textAlign: "center", padding: "5px 6px", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                          {virgole(c)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {nota && (
            <div style={{ fontSize: 13, color: "#8B9199", lineHeight: 1.5, padding: "7px 14px 0" }}>{virgole(nota)}</div>
          )}
        </div>
      )}
    </div>
  );
}
