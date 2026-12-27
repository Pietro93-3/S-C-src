// ─── CLUSTER PICKER (condiviso tra i wizard) ──────────────────────────────────
// Un solo selettore esercizi inline per tutti i wizard dei protocolli: ricerca +
// categorie del catalogo + testo libero. Unifica i tre stili precedenti (slot,
// testo libero, ricerca) così l'interazione è identica ovunque, e scegliere dal
// catalogo evita i duplicati da testo libero ("Panca piana" vs "panca piana").
import { nomeEn, chiaveNome, corrisponde } from "../lib/nomiEsercizi.js";
import { useState } from "react";
import { EXERCISE_CATEGORIES, EXERCISE_LIBRARY } from "../data/exercises.jsx";

const card = { background: "#1C1C1F", borderRadius: 14, padding: 14, border: "1px solid #2A2A2E", marginBottom: 10 };
const inputStyle = { background: "#141416", border: "1px solid #3A3A40", borderRadius: 8, padding: "9px 11px", color: "#fff", fontSize: 14, fontFamily: "inherit", outline: "none" };

export function ClusterPicker({ esercizi, onChange, maxEx, maxH = 200, accent = "#CFEF32", placeholder = "Cerca o aggiungi esercizio..." }) {
  const [q, setQ] = useState("");
  const add = (nome) => {
    const n = chiaveNome(nome, EXERCISE_LIBRARY);
    if (!n || esercizi.includes(n)) return;
    if (maxEx && esercizi.length >= maxEx) return;
    onChange([...esercizi, n]);
    setQ("");
  };
  const remove = (nome) => onChange(esercizi.filter(e => e !== nome));

  return (
    <div style={{ ...card }}>
      {esercizi.length > 0 && (
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: accent, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 6 }}>
            Selezionati ({esercizi.length}{maxEx ? `/${maxEx}` : ""})
          </div>
          {esercizi.map(e => (
            <div key={e} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: "1px solid #2A2A2E" }}>
              <span style={{ fontSize: 13, color: "#ddd" }}>{nomeEn(e)}</span>
              <button onClick={() => remove(e)} style={{ background: "transparent", border: "none", color: "#F85149", cursor: "pointer", fontSize: 18, lineHeight: 1, padding: "0 4px", fontFamily: "inherit" }}>×</button>
            </div>
          ))}
        </div>
      )}
      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === "Enter" && add(q)}
          placeholder={placeholder} style={{ ...inputStyle, flex: 1 }} />
        {q.trim() && (
          <button onClick={() => add(q)} style={{ background: "#3FB950", color: "#fff", border: "none", borderRadius: 8, padding: "0 16px", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit", flexShrink: 0 }}>+</button>
        )}
      </div>
      <div style={{ maxHeight: maxH, overflowY: "auto", borderRadius: 8 }}>
        {Object.entries(EXERCISE_CATEGORIES).map(([cat, list]) => {
          const filtered = q.trim() ? list.filter(n => corrisponde(n, q)) : list;
          if (!filtered.length) return null;
          return (
            <div key={cat} style={{ marginBottom: 8 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.5, padding: "4px 0", position: "sticky", top: 0, background: "#1C1C1F", zIndex: 1 }}>{cat}</div>
              {filtered.map(nome => {
                const sel = esercizi.includes(nome);
                const disab = !sel && maxEx && esercizi.length >= maxEx;
                return (
                  <button key={nome} onClick={() => { if (sel) remove(nome); else if (!disab) add(nome); }}
                    style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "7px 6px", background: sel ? `${accent}14` : "transparent", border: "none", borderBottom: "1px solid #242428", cursor: disab ? "default" : "pointer", fontFamily: "inherit", textAlign: "left" }}>
                    <span style={{ width: 14, height: 14, borderRadius: 3, flexShrink: 0, border: `1.5px solid ${sel ? accent : "#3A3A40"}`, background: sel ? accent : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: "#000", fontWeight: 900 }}>{sel ? "✓" : ""}</span>
                    <span style={{ fontSize: 12.5, color: disab ? "#3A3A40" : sel ? accent : "#ccc" }}>{nomeEn(nome)}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
