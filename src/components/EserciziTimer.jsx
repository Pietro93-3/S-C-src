// ─── ESERCIZI DEL TIMER ───────────────────────────────────────────────────────
// Lista da comporre prima di partire, e la stessa lista da leggere durante. In un
// EMOM è divisa per minuti (lib/emom.js).
import { CampoNumero } from "./CampoNumero.jsx";
import { useState } from "react";
import { testoEn } from "../lib/nomiEsercizi.js";
import { nomeMinuto } from "../lib/emom.js";
import { ui, TAP_MIN } from "../lib/tokens.js";

const campo = { background: ui.inset, border: "none", borderRadius: 12, color: ui.t1, fontSize: 15, padding: "11px 12px", fontFamily: "inherit", boxSizing: "border-box" };

function Aggiungi({ onAdd, dove }) {
  const [nome, setNome] = useState("");
  const [reps, setReps] = useState("");
  const ok = !!nome.trim();
  const add = () => {
    if (!ok) return;
    onAdd({ nome: nome.trim(), reps: Number(reps) > 0 ? Number(reps) : null });
    setNome(""); setReps("");
  };
  return (
    <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
      <CampoNumero intero placeholder="reps" aria-label={`Ripetizioni${dove}`} value={reps} onChange={e => setReps(e.target.value)} style={{ ...campo, width: 72 }} />
      <input type="text" placeholder="es. Pull-up" aria-label={`Esercizio${dove}`} value={nome} onChange={e => setNome(e.target.value)} onKeyDown={e => { if (e.key === "Enter") add(); }} style={{ ...campo, flex: 1, minWidth: 0 }} />
      <button onClick={add} disabled={!ok} aria-label={`Aggiungi esercizio${dove}`}
        style={{ minWidth: TAP_MIN, minHeight: TAP_MIN, background: ok ? ui.accent : ui.inset, border: "none", borderRadius: 12, color: ok ? "#1A1A00" : ui.t3, fontWeight: 700, fontSize: 17, cursor: ok ? "pointer" : "default", fontFamily: "inherit" }}>+</button>
    </div>
  );
}

function Righe({ lista, onRimuovi }) {
  return lista.map((e, i) => (
    <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, minHeight: TAP_MIN, borderBottom: `1px solid ${ui.hairline}` }}>
      <span style={{ fontSize: 15, fontWeight: 700, color: ui.accent, minWidth: 34, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{e.reps ? `${e.reps}×` : "—"}</span>
      <span style={{ flex: 1, minWidth: 0, fontSize: 15, color: ui.t1, overflowWrap: "anywhere" }}>{testoEn(e.nome)}</span>
      <button onClick={() => onRimuovi(i)} aria-label={`Rimuovi ${testoEn(e.nome)}`} style={{ width: TAP_MIN, height: TAP_MIN, background: "none", border: "none", color: ui.t3, fontSize: 15, cursor: "pointer", padding: 0 }}>✕</button>
    </div>
  ));
}

export function EditorEsercizi({ esercizi, onChange }) {
  return (
    <>
      <Righe lista={esercizi} onRimuovi={i => onChange(esercizi.filter((_, j) => j !== i))} />
      <Aggiungi dove="" onAdd={e => onChange([...esercizi, e])} />
    </>
  );
}

// `minuti`: [[esercizi del minuto 1], [minuto 2], …]
export function EditorMinuti({ minuti, cfg, onChange }) {
  const cambia = (m, lista) => onChange(minuti.map((g, k) => (k === m ? lista : g)));
  const solo = minuti.length === 1;
  return (
    <>
      <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.45, marginBottom: 12 }}>
        {solo ? `Quelli che aggiungi si fanno tutti in ogni ${(cfg.emomIntSec ?? 60) === 60 ? "minuto" : "intervallo"}.` : `Si fanno in ordine e poi si ricomincia, fino a ${cfg.emomRounds} round.`}
      </div>
      {minuti.map((g, m) => (
        <div key={m} style={solo ? undefined : { background: ui.card, borderRadius: 18, padding: "12px 14px 14px", marginBottom: 10 }}>
          {!solo && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 32 }}>
              <span style={{ fontSize: 15, fontWeight: 650, color: ui.t1 }}>{nomeMinuto(m, cfg)}{!g.length && <span style={{ fontWeight: 400, color: ui.t2 }}> · riposo</span>}</span>
              <button onClick={() => onChange(minuti.filter((_, k) => k !== m))} style={{ minHeight: TAP_MIN, margin: "-6px -6px -6px 0", padding: "0 6px", background: "none", border: "none", color: ui.t2, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>Togli</button>
            </div>
          )}
          <Righe lista={g} onRimuovi={i => cambia(m, g.filter((_, j) => j !== i))} />
          <Aggiungi dove={solo ? "" : `, ${nomeMinuto(m, cfg).toLowerCase()}`} onAdd={e => cambia(m, [...g, e])} />
        </div>
      ))}
      {minuti.length < cfg.emomRounds && (
        <button onClick={() => onChange([...minuti, []])}
          style={{ width: "100%", minHeight: TAP_MIN, marginTop: solo ? 14 : 2, background: "transparent", border: "1px dashed rgba(255,255,255,0.16)", borderRadius: 14, color: ui.t1, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
          + Aggiungi un {(cfg.emomIntSec ?? 60) === 60 ? "minuto" : "intervallo"} diverso
        </button>
      )}
    </>
  );
}

const Voce = ({ e }) => (
  <div style={{ display: "flex", gap: 8, padding: "4px 0", fontSize: 13 }}>
    <span style={{ fontWeight: 700, color: ui.accent, minWidth: 32, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{e.reps ? `${e.reps}×` : "·"}</span>
    <span style={{ color: ui.t1 }}>{testoEn(e.nome)}</span>
  </div>
);

export function ListaEsercizi({ esercizi, minuti, cfg }) {
  return (
    <div style={{ marginTop: 16, background: ui.inset, borderRadius: 14, padding: "13px 14px", textAlign: "left" }}>
      {minuti?.length > 1
        ? minuti.map((g, m) => (
          <div key={m} style={{ marginTop: m ? 8 : 0 }}>
            <div style={{ fontSize: 13, color: ui.t2 }}>{nomeMinuto(m, cfg)}{g.length ? "" : " · riposo"}</div>
            {g.map((e, i) => <Voce key={i} e={e} />)}
          </div>
        ))
        : esercizi.map((e, i) => <Voce key={i} e={e} />)}
    </div>
  );
}
