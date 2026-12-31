// ─── CREA UN CARDIO: CBI O CAI ────────────────────────────────────────────────
// Ogni fase è una riga con − e +. Toccandola si apre e si cambia tutto: ritmo, se va
// a tempo, a metri o a tocco, il valore scritto a mano, il nome, l'ordine.
import { useState } from "react";
import { MEZZI_CIRCUITO, CARDIO_INTENSITIES } from "../data/cardio.js";
import { MODELLO, INTENSITA, PREP, RITMI, FASE_NOME_MAX, normale, valida, eCostante, nomeFase, pesoFase, tappeFasi, testoDurata, testoMisura, testoTotale, nomeProposto, passoTempo, passoMetri } from "../lib/fasi.js";
import { NOME_MAX } from "../lib/mieiCircuiti.js";
import { CampoNumero } from "./CampoNumero.jsx";
import { ui, typeUi, tabularNums, TAP_MIN } from "../lib/tokens.js";

// Il profilo dell'allenamento: alto e arancione dove si spinge. `attiva` = la fase
// in corso nel cronometro.
export function ProfiloFasi({ tappe, mezzo, attiva = null, altezza = 64 }) {
  const alto = { forte: 1, medio: 0.66, costante: 0.55, fermo: 0.12 };
  return (
    <div role="img" aria-label={`${tappe.length} fasi`} style={{ display: "flex", alignItems: "flex-end", gap: tappe.length > 40 ? 1 : 3, height: altezza }}>
      {tappe.map((t, i) => (
        <div key={i} style={{
          flex: `${pesoFase(t, mezzo)} 1 0`, minWidth: 1, height: altezza * (alto[t.tipo] || 0.32), borderRadius: tappe.length > 24 ? 2 : 4,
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
const Scelta = ({ titolo, children, sotto = 20 }) => (
  <div style={{ marginBottom: sotto }}>
    <div style={{ ...typeUi.meta, color: ui.t2, marginBottom: 8 }}>{titolo}</div>
    <div role="radiogroup" aria-label={titolo} style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{children}</div>
  </div>
);
const campo = { display: "block", width: "100%", boxSizing: "border-box", marginTop: 6, minHeight: 48, padding: "0 14px", background: ui.card2, border: "none", borderRadius: 12, color: ui.t1, fontSize: 15, fontFamily: "inherit" };
const testuale = { minHeight: TAP_MIN, padding: 0, background: "none", border: "none", color: ui.t2, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };
const tratteggio = { width: "100%", minHeight: TAP_MIN, background: "transparent", border: "1px dashed rgba(255,255,255,0.16)", borderRadius: 14, color: ui.t1, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };

// `onApri`: la riga si tocca per aprirla. Senza meno/più (fase a tocco) resta il testo.
function Passo({ label, dove = "", testo, meno, piu, primo, aperta, onApri, fissa }) {
  const b = on => ({ width: TAP_MIN, height: TAP_MIN, flexShrink: 0, borderRadius: 12, border: "none", background: "#26282D", color: ui.t1, fontSize: 20, cursor: "pointer", fontFamily: "inherit", opacity: on ? 1 : 0.35 });
  const riga = { flex: 1, minWidth: 0, minHeight: TAP_MIN, padding: 0, fontSize: 15, color: ui.t1, textAlign: "left", overflowWrap: "anywhere" };
  const valore = { minWidth: 66, textAlign: "center", fontSize: 17, fontWeight: 600, color: ui.t1, ...tabularNums };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4, minHeight: 58, borderTop: primo ? "none" : `1px solid ${ui.hairline}` }}>
      {onApri
        ? <button onClick={onApri} aria-expanded={aperta} aria-label={`Personalizza ${label}${dove}`} style={{ ...riga, background: "none", border: "none", cursor: "pointer", fontFamily: "inherit" }}>
            {label} <span aria-hidden="true" style={{ color: ui.t2, display: "inline-block", transform: aperta ? "rotate(90deg)" : "none" }}>›</span>
          </button>
        : <span style={{ ...riga, minHeight: 0 }}>{label}</span>}
      {!fissa && <button onClick={meno || undefined} disabled={!meno} aria-label={`${label}${dove}: meno`} style={b(meno)}>−</button>}
      <span aria-live="polite" style={valore}>{testo}</span>
      {!fissa && <button onClick={piu || undefined} disabled={!piu} aria-label={`${label}${dove}: più`} style={b(piu)}>+</button>}
    </div>
  );
}

const MAX_SEC = 14400;
const MISURE = [["sec", "A tempo"], ["m", "A metri"], ["libera", "A tocco"]];
const PARTENZA = { sec: { sec: 60 }, m: { m: 400 }, libera: { libera: true } };

// `f` null = fase facoltativa spenta (riscaldamento, defaticamento)
function Fase({ f, tipo, dove = "", onChange, primo, aperta, onApri, etichetta, ritmi, facoltativa, min = 5, azioni }) {
  const misura = !f ? "sec" : f.m != null ? "m" : f.libera ? "libera" : "sec";
  const cambia = p => onChange({ ...f, ...p });
  const conMisura = k => { const { sec, m, libera, ...resto } = f; onChange({ ...resto, ...(k === misura ? { sec, m, libera } : PARTENZA[k]) }); }; // eslint-disable-line no-unused-vars
  const label = f?.nome?.trim() || etichetta || nomeFase(f || { tipo });
  const v = f?.[misura] || 0;
  const passo = misura === "m" ? passoMetri : passoTempo;
  const lim = misura === "m" ? { min: 25, max: 100000 } : { min, max: MAX_SEC };
  const meno = !f ? null : v > lim.min ? () => cambia({ [misura]: passo(v, -1, lim) }) : facoltativa ? () => onChange(null) : null;
  const piu = !f ? () => onChange({ tipo, sec: 60 }) : v < lim.max ? () => cambia({ [misura]: passo(v, 1, lim) }) : null;
  const tempo = (min, sec) => cambia({ sec: Math.min(MAX_SEC, Math.round((Number(min) || 0) * 60 + (Number(sec) || 0))) });
  const etich = { flex: 1, minWidth: 0, ...typeUi.meta, color: ui.t2 };
  return (
    <>
      <Passo label={label} dove={dove} primo={primo} fissa={misura === "libera"} aperta={aperta}
        testo={!f ? "no" : testoMisura({ sec: 0, ...f })} meno={meno} piu={piu}
        onApri={() => { if (!f) onChange({ tipo, sec: 300 }); onApri(); }} />
      {aperta && f && (
        <div style={{ padding: "6px 0 14px" }}>
          {ritmi && (
            <Scelta titolo="Ritmo" sotto={14}>
              {Object.entries(RITMI).map(([id, nome]) => <Chip key={id} on={f.tipo === id} onClick={() => cambia({ tipo: id })}>{nome}</Chip>)}
            </Scelta>
          )}
          <Scelta titolo="Quando finisce" sotto={14}>
            {MISURE.map(([id, nome]) => <Chip key={id} on={misura === id} onClick={() => misura !== id && conMisura(id)}>{nome}</Chip>)}
          </Scelta>
          <div style={{ ...typeUi.meta, color: ui.t2, margin: "-4px 0 14px" }}>
            {misura === "sec" ? "Il cronometro passa da solo alla fase dopo." : misura === "m" ? "Quando hai fatto i metri tocchi Fatto, e il tempo resta segnato." : "Dura finché non tocchi Fatto, e il tempo resta segnato."}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {misura === "sec" && <>
              <label style={etich}>Minuti<CampoNumero value={Math.floor((f.sec || 0) / 60)} onChange={e => tempo(e.target.value, (f.sec || 0) % 60)} style={campo} /></label>
              <label style={etich}>Secondi<CampoNumero value={(f.sec || 0) % 60} onChange={e => tempo(Math.floor((f.sec || 0) / 60), e.target.value)} style={campo} /></label>
            </>}
            {misura === "m" && <label style={etich}>Metri<CampoNumero value={f.m || 0} onChange={e => cambia({ m: Math.min(100000, Math.round(Number(e.target.value) || 0)) })} style={campo} /></label>}
          </div>
          <label style={{ display: "block", ...typeUi.meta, color: ui.t2, marginTop: misura === "libera" ? 0 : 14 }}>Nome della fase
            <input value={f.nome || ""} maxLength={FASE_NOME_MAX} placeholder={nomeFase({ tipo: f.tipo })} onChange={e => cambia({ nome: e.target.value })} style={campo} />
          </label>
          {azioni && <div style={{ display: "flex", gap: 24, marginTop: 8 }}>{azioni}</div>}
        </div>
      )}
    </>
  );
}

const senza = (l, i) => l.filter((_, k) => k !== i);
const suDiUno = (l, i) => { const n = [...l]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n; };

export function FormFasi({ iniziale, onSalva, onAnnulla }) {
  const [cfg, setCfg] = useState(() => normale(iniziale.cfg || MODELLO[iniziale.tipo || "cai"]));
  const [nome, setNome] = useState(iniziale.nome || "");
  const [intensita, setIntensita] = useState(iniziale.cardio || INTENSITA[cfg.tipo]);
  const [aperta, setAperta] = useState(null);      // la fase aperta: "r", "d", "0.1"
  const up = p => setCfg(c => ({ ...c, ...p }));
  const costante = eCostante(cfg);
  const blocco = (i, p) => up({ blocchi: cfg.blocchi.map((b, k) => (k === i ? { ...b, ...p } : b)) });
  // Cambiando forma si riparte dal modello, tenendo mezzo e tipo
  const forma = f => { const { riscaldamento, blocchi, defaticamento } = MODELLO[f]; up({ riscaldamento, blocchi, defaticamento }); setAperta(null); };
  const tipo = t => { up({ tipo: t }); setIntensita(INTENSITA[t]); if (!iniziale.id && costante !== (t === "cbi")) forma(t); };
  const apri = k => ({ aperta: aperta === k, onApri: () => setAperta(aperta === k ? null : k) });
  const scheda = { background: ui.card, borderRadius: 18, padding: "4px 14px", marginBottom: 10 };
  const ok = valida(cfg), prep = cfg.prep ?? PREP;

  return (
    <div>
      <button onClick={onAnnulla} style={{ ...testuale, color: ui.accent, fontSize: 15 }}>‹ Annulla</button>
      <h1 style={{ ...typeUi.title, fontSize: 20, color: ui.t1, margin: "4px 0 18px" }}>{iniziale.id ? "Modifica" : "Nuovo cardio"}</h1>

      <Scelta titolo="Tipo">
        <Chip on={cfg.tipo === "cbi"} onClick={() => tipo("cbi")}>CBI · facile</Chip>
        <Chip on={cfg.tipo === "cai"} onClick={() => tipo("cai")}>CAI · intenso</Chip>
      </Scelta>
      <Scelta titolo="Con cosa">
        {MEZZI_CIRCUITO.map(t => <Chip key={t.id} on={cfg.mezzo === t.id} onClick={() => up({ mezzo: t.id })}>{t.label}</Chip>)}
      </Scelta>
      <Scelta titolo="Come" sotto={12}>
        <Chip on={costante} onClick={() => !costante && forma("cbi")}>Ritmo costante</Chip>
        <Chip on={!costante} onClick={() => costante && forma("cai")}>Veloce e lento</Chip>
      </Scelta>
      <div style={{ ...typeUi.meta, color: ui.t2, marginBottom: 12 }}>Tocca il nome di una fase per cambiarla: tempo, metri, ritmo, nome.</div>

      {costante ? (
        <div style={scheda}><Fase primo etichetta="Durata" min={300} f={cfg.blocchi[0].fasi[0]} onChange={f => blocco(0, { fasi: [f] })} {...apri("0.0")} /></div>
      ) : (
        <>
          <div style={scheda}><Fase primo facoltativa tipo="riscaldamento" f={cfg.riscaldamento} onChange={riscaldamento => up({ riscaldamento })} {...apri("r")} /></div>
          {cfg.blocchi.map((b, i) => {
            const piu = cfg.blocchi.length > 1, di = piu ? `, blocco ${i + 1}` : "";
            const fasi = l => blocco(i, { fasi: l });
            return (
              <div key={i} style={{ ...scheda, paddingBottom: 10 }}>
                {piu && (
                  <div style={{ display: "flex", alignItems: "center", gap: 20, minHeight: TAP_MIN }}>
                    <span style={{ flex: 1, fontSize: 15, fontWeight: 650, color: ui.t1 }}>Blocco {i + 1}</span>
                    {i > 0 && <button onClick={() => { up({ blocchi: suDiUno(cfg.blocchi, i) }); setAperta(null); }} aria-label={`Sposta su blocco ${i + 1}`} style={testuale}>Sposta su</button>}
                    <button onClick={() => { up({ blocchi: senza(cfg.blocchi, i) }); setAperta(null); }} aria-label={`Togli blocco ${i + 1}`} style={testuale}>Togli</button>
                  </div>
                )}
                <Passo primo={!piu} label="Volte" dove={di} testo={b.volte} meno={b.volte > 1 ? () => blocco(i, { volte: b.volte - 1 }) : null} piu={b.volte < 50 ? () => blocco(i, { volte: b.volte + 1 }) : null} />
                {b.fasi.map((f, k) => (
                  <Fase key={k} ritmi dove={di} f={f} onChange={n => fasi(b.fasi.map((x, j) => (j === k ? n : x)))} {...apri(`${i}.${k}`)}
                    azioni={b.fasi.length > 1 && <>
                      {k > 0 && <button onClick={() => { fasi(suDiUno(b.fasi, k)); setAperta(`${i}.${k - 1}`); }} style={testuale}>Sposta su</button>}
                      <button onClick={() => { fasi(senza(b.fasi, k)); setAperta(null); }} style={{ ...testuale, color: ui.red }}>Togli questa fase</button>
                    </>} />
                ))}
                {b.volte > 1 && b.fasi.length > 1 && (
                  <button role="switch" aria-checked={!!b.senzaFine} onClick={() => blocco(i, { senzaFine: !b.senzaFine })}
                    style={{ ...testuale, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, width: "100%", minHeight: 54, borderTop: `1px solid ${ui.hairline}`, fontWeight: 400, fontSize: 15, color: ui.t1, textAlign: "left" }}>
                    Salta «{nomeFase(b.fasi.at(-1)).toLowerCase()}» l'ultima volta
                    <span aria-hidden="true" style={{ flexShrink: 0, width: 46, height: 28, borderRadius: 14, background: b.senzaFine ? ui.accent : "#34373D", position: "relative" }}>
                      <span style={{ position: "absolute", top: 3, left: b.senzaFine ? 21 : 3, width: 22, height: 22, borderRadius: 11, background: b.senzaFine ? "#1A1A00" : ui.t1 }} />
                    </span>
                  </button>
                )}
                {b.fasi.length < 8 && <button onClick={() => { fasi([...b.fasi, { tipo: "lento", sec: 60 }]); setAperta(`${i}.${b.fasi.length}`); }} aria-label={`Aggiungi una fase${di}`} style={{ ...tratteggio, marginTop: 4 }}>+ Aggiungi una fase</button>}
              </div>
            );
          })}
          {cfg.blocchi.length < 10 && (
            <button onClick={() => { up({ blocchi: [...cfg.blocchi, structuredClone(cfg.blocchi.at(-1))] }); setAperta(null); }} style={{ ...tratteggio, marginBottom: 10 }}>+ Aggiungi un altro blocco</button>
          )}
          <div style={scheda}><Fase primo facoltativa tipo="defaticamento" f={cfg.defaticamento} onChange={defaticamento => up({ defaticamento })} {...apri("d")} /></div>
        </>
      )}
      <div style={scheda}>
        <Passo primo label="Conto alla rovescia" testo={testoDurata(prep)} meno={prep > 5 ? () => up({ prep: prep - 5 }) : null} piu={prep < 60 ? () => up({ prep: prep + 5 }) : null} />
      </div>

      <div style={{ background: ui.card, borderRadius: 18, padding: "16px 14px", margin: "18px 0" }}>
        <ProfiloFasi tappe={tappeFasi(cfg)} mezzo={cfg.mezzo} />
        <div style={{ display: "flex", justifyContent: "space-between", gap: 16, marginTop: 12, fontSize: 15, color: ui.t2 }}>
          <span style={{ flexShrink: 0 }}>In tutto</span><span style={{ color: ui.t1, fontWeight: 700, textAlign: "right", ...tabularNums }}>{testoTotale(cfg)}</span>
        </div>
      </div>

      <Scelta titolo="Nei Progressi conta come cardio">
        {CARDIO_INTENSITIES.map(x => <Chip key={x.id} on={intensita === x.id} onClick={() => setIntensita(x.id)}>{x.label}</Chip>)}
      </Scelta>
      <label style={{ display: "block", ...typeUi.meta, color: ui.t2 }}>Nome
        <input value={nome} maxLength={NOME_MAX} placeholder={nomeProposto(cfg)} onChange={e => setNome(e.target.value)} style={campo} />
      </label>
      {!ok && <div role="status" style={{ marginTop: 14, fontSize: 13, color: "#F0883E" }}>Una fase è a zero: scrivi quanto dura, oppure toglila.</div>}
      <button disabled={!ok} onClick={() => onSalva({ id: iniziale.id, nome: nome.trim() || nomeProposto(cfg), mode: "fasi", cfg, esercizi: [], cardio: intensita })}
        style={{ width: "100%", minHeight: 52, marginTop: 18, borderRadius: 14, border: "none", background: ui.accent, color: "#1A1A00", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", opacity: ok ? 1 : 0.4 }}>Salva</button>
    </div>
  );
}
