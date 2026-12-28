// ─── CREA UN CARDIO: CBI O CAI ────────────────────────────────────────────────
import { useState } from "react";
import { CARDIO_TYPES } from "../data/cardio.js";
import { MODELLO, INTENSITA, eCostante, tappeFasi, totaleFasi, testoDurata, nomeProposto, passoTempo } from "../lib/fasi.js";
import { NOME_MAX } from "../lib/mieiCircuiti.js";
import { ui, typeUi, tabularNums, TAP_MIN } from "../lib/tokens.js";

// Il profilo dell'allenamento: alto e arancione dove si spinge. `attiva` = la fase
// in corso nel cronometro.
export function ProfiloFasi({ tappe, attiva = null, altezza = 64 }) {
  const alto = { forte: 1, costante: 0.55 };
  return (
    <div role="img" aria-label={`${tappe.length} fasi`} style={{ display: "flex", alignItems: "flex-end", gap: tappe.length > 40 ? 1 : 3, height: altezza }}>
      {tappe.map((t, i) => (
        <div key={i} style={{
          flex: `${t.sec} 1 0`, minWidth: 1, height: altezza * (alto[t.tipo] || 0.32), borderRadius: tappe.length > 24 ? 2 : 4,
          background: attiva != null && i > attiva ? "#2A2D32" : t.tipo === "forte" ? (attiva != null && i < attiva ? "#8A5128" : "#F0883E") : attiva === i ? ui.accent : "#66751F",
        }} />
      ))}
    </div>
  );
}

const Chip = ({ on, children, ...p }) => (
  <button {...p} role="radio" aria-checked={on}
    style={{ minHeight: TAP_MIN, padding: "0 15px", borderRadius: 999, border: "none", background: on ? ui.accent : ui.card2, color: on ? "#1A1A00" : ui.t2, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>{children}</button>
);
const Scelta = ({ titolo, children }) => (
  <div style={{ marginBottom: 20 }}>
    <div style={{ ...typeUi.meta, color: ui.t2, marginBottom: 8 }}>{titolo}</div>
    <div role="radiogroup" aria-label={titolo} style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{children}</div>
  </div>
);
function Passo({ label, dove = "", testo, meno, piu, primo }) {
  const b = on => ({ width: TAP_MIN, height: TAP_MIN, borderRadius: 12, border: "none", background: "#26282D", color: ui.t1, fontSize: 20, cursor: "pointer", fontFamily: "inherit", opacity: on ? 1 : 0.35 });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4, minHeight: 58, borderTop: primo ? "none" : `1px solid ${ui.hairline}` }}>
      <span style={{ flex: 1, fontSize: 15, color: ui.t1 }}>{label}</span>
      <button onClick={meno} disabled={!meno} aria-label={`${label}${dove}: meno`} style={b(meno)}>−</button>
      <span aria-live="polite" style={{ minWidth: 66, textAlign: "center", fontSize: 17, fontWeight: 600, color: ui.t1, ...tabularNums }}>{testo}</span>
      <button onClick={piu} disabled={!piu} aria-label={`${label}${dove}: più`} style={b(piu)}>+</button>
    </div>
  );
}
const Tempo = ({ label, dove, sec, onChange, min = 5, max = 3600, zero, primo }) => (
  <Passo label={label} dove={dove} primo={primo} testo={sec ? testoDurata(sec) : zero || "0"}
    meno={sec > min ? () => onChange(min === 0 && sec <= 60 ? 0 : passoTempo(sec, -1, { min, max })) : null}
    piu={sec < max ? () => onChange(min === 0 && sec < 60 ? 60 : passoTempo(sec, 1, { min, max })) : null} />
);

export function FormFasi({ iniziale, onSalva, onAnnulla }) {
  const [cfg, setCfg] = useState(iniziale.cfg || MODELLO[iniziale.tipo || "cai"]);
  const [nome, setNome] = useState(iniziale.nome || "");
  const up = p => setCfg(c => ({ ...c, ...p }));
  const costante = eCostante(cfg);
  const blocco = (i, p) => up({ blocchi: cfg.blocchi.map((b, k) => (k === i ? { ...b, ...p } : b)) });
  // Cambiando forma si riparte dal modello, tenendo mezzo e tipo
  const forma = f => { const { riscaldamento, blocchi, defaticamento } = MODELLO[f]; up({ riscaldamento, blocchi, defaticamento }); };
  const scheda = { background: ui.card, borderRadius: 18, padding: "4px 14px", marginBottom: 10 };

  return (
    <div>
      <button onClick={onAnnulla} style={{ minHeight: TAP_MIN, padding: 0, background: "none", border: "none", color: ui.accent, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>‹ Annulla</button>
      <h1 style={{ ...typeUi.title, color: ui.t1, margin: "4px 0 18px" }}>{iniziale.id ? "Modifica" : "Nuovo cardio"}</h1>

      <Scelta titolo="Tipo">
        <Chip on={cfg.tipo === "cbi"} onClick={() => { up({ tipo: "cbi" }); if (!iniziale.id && !costante) forma("cbi"); }}>CBI · facile</Chip>
        <Chip on={cfg.tipo === "cai"} onClick={() => { up({ tipo: "cai" }); if (!iniziale.id && costante) forma("cai"); }}>CAI · intenso</Chip>
      </Scelta>
      <Scelta titolo="Con cosa">
        {CARDIO_TYPES.map(t => <Chip key={t.id} on={cfg.mezzo === t.id} onClick={() => up({ mezzo: t.id })}>{t.label}</Chip>)}
      </Scelta>
      <Scelta titolo="Come">
        <Chip on={costante} onClick={() => !costante && forma("cbi")}>Ritmo costante</Chip>
        <Chip on={!costante} onClick={() => costante && forma("cai")}>Veloce e lento</Chip>
      </Scelta>

      {costante ? (
        <div style={scheda}><Tempo primo label="Durata" sec={cfg.blocchi[0].lento} min={300} max={14400} onChange={lento => blocco(0, { lento })} /></div>
      ) : (
        <>
          <div style={scheda}><Tempo primo label="Riscaldamento" sec={cfg.riscaldamento} min={0} max={3600} zero="no" onChange={riscaldamento => up({ riscaldamento })} /></div>
          {cfg.blocchi.map((b, i) => {
            const di = cfg.blocchi.length > 1 ? `, blocco ${i + 1}` : "";
            return (
              <div key={i} style={{ ...scheda, paddingBottom: 6 }}>
                {di && (
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: TAP_MIN }}>
                    <span style={{ fontSize: 15, fontWeight: 650, color: ui.t1 }}>Blocco {i + 1}</span>
                    <button onClick={() => up({ blocchi: cfg.blocchi.filter((_, k) => k !== i) })} aria-label={`Togli blocco ${i + 1}`} style={{ minHeight: TAP_MIN, padding: 0, background: "none", border: "none", color: ui.t2, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>Togli</button>
                  </div>
                )}
                <Passo primo={!di} label="Volte" dove={di} testo={b.volte} meno={b.volte > 1 ? () => blocco(i, { volte: b.volte - 1 }) : null} piu={b.volte < 50 ? () => blocco(i, { volte: b.volte + 1 }) : null} />
                <Tempo label="Veloce" dove={di} sec={b.forte} max={2400} onChange={forte => blocco(i, { forte })} />
                <Tempo label="Lento" dove={di} sec={b.lento} max={2400} onChange={lento => blocco(i, { lento })} />
              </div>
            );
          })}
          {cfg.blocchi.length < 6 && (
            <button onClick={() => up({ blocchi: [...cfg.blocchi, { ...cfg.blocchi.at(-1) }] })}
              style={{ width: "100%", minHeight: TAP_MIN, marginBottom: 10, background: "transparent", border: "1px dashed rgba(255,255,255,0.16)", borderRadius: 14, color: ui.t1, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>+ Aggiungi un altro blocco</button>
          )}
          <div style={scheda}><Tempo primo label="Defaticamento" sec={cfg.defaticamento} min={0} max={3600} zero="no" onChange={defaticamento => up({ defaticamento })} /></div>
        </>
      )}

      <div style={{ background: ui.card, borderRadius: 18, padding: "16px 14px", margin: "18px 0" }}>
        <ProfiloFasi tappe={tappeFasi(cfg)} />
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, fontSize: 15, color: ui.t2 }}>
          <span>In tutto</span><span style={{ color: ui.t1, fontWeight: 700, ...tabularNums }}>{testoDurata(totaleFasi(cfg))}</span>
        </div>
        <div style={{ ...typeUi.meta, color: ui.t2, marginTop: 6 }}>Nei Progressi conta come cardio {cfg.tipo === "cbi" ? "facile" : "intenso"}.</div>
      </div>

      <label style={{ display: "block", ...typeUi.meta, color: ui.t2 }}>Nome
        <input value={nome} maxLength={NOME_MAX} placeholder={nomeProposto(cfg)} onChange={e => setNome(e.target.value)}
          style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 6, minHeight: 48, padding: "0 14px", background: ui.card2, border: "none", borderRadius: 12, color: ui.t1, fontSize: 15, fontFamily: "inherit" }} />
      </label>
      <button onClick={() => onSalva({ id: iniziale.id, nome: nome.trim() || nomeProposto(cfg), mode: "fasi", cfg, esercizi: [], cardio: INTENSITA[cfg.tipo] })}
        style={{ width: "100%", minHeight: 52, marginTop: 18, borderRadius: 14, border: "none", background: ui.accent, color: "#1A1A00", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Salva</button>
    </div>
  );
}
