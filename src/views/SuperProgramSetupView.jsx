// ─── SUPER PROGRAMMI (SP) SETUP ───────────────────────────────────────────────
// Sceglie un SP, la variante della fase forza e i 1RM; genera in un colpo tutti
// i blocchi concatenati. Cluster: set standard documentato per la fase forza.

import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { SospendiRiprendi } from "../components/SospendiRiprendi.jsx";
import { avanzamentoProtocollo, etichettaAvanzamento } from "../lib/progressoProtocollo.js";
import {
  generaSessioniSuperProgram, SP_PROGRAMS, getSP, spExercises, spVariants, SP_TIPI,
  spClusterOptions, spBBClusters, spMassClusters,
} from "../lib/scheduleSuperProgram.js";
import { MASS_ACCESSORI_CONSIGLIATI } from "../lib/scheduleIpertrofia.js";
import { KRATOS_TEMPLATES, ATLANTE_TEMPLATES, ARES_TEMPLATES } from "../lib/scheduleKratos.js";
import { CondSlotPicker } from "../components/CondSlotPicker.jsx";
import { COND_WORKOUTS } from "../data/conditioning.js";

const ALL_TPL = [...KRATOS_TEMPLATES, ...ATLANTE_TEMPLATES, ...ARES_TEMPLATES];
const SP_TEMPLATE = { kratos: "t3_base", atlante: "atl_1", ares: "ares_t4" };
const GIORNO_LBL = ["Giorno 1", "Giorno 2", "Giorno 3", "Giorno 4", "Giorno 5", "Giorno 6", "Giorno 7"];

const card = { background: "#1C1C1F", borderRadius: 14, padding: 14, border: "1px solid #2A2A2E", marginBottom: 12 };
const btnPrimary = { width: "100%", background: "#CFEF32", color: "#242428", border: "none", borderRadius: 12, padding: "14px", fontWeight: 800, fontSize: 15, cursor: "pointer", fontFamily: "inherit", marginTop: 4 };
const btnGhost = { background: "transparent", color: "#888", border: "none", padding: "11px 0", cursor: "pointer", fontSize: 13, fontWeight: 600, fontFamily: "inherit" };
const inputStyle = { background: "#141416", border: "1px solid #3A3A40", borderRadius: 8, padding: "9px 11px", color: "#fff", fontSize: 14, fontFamily: "inherit", outline: "none" };
const sectionLabel = { fontSize: 12, color: "#A1A1AA", marginBottom: 8, fontWeight: 600 };

function SPGestione({ onClose }) {
  const { spState, setSpState, sessions, setSessions, setView } = useAppContext();
  const [conferma, setConferma] = useState(false);
  const sp = getSP(spState.spId);
  const tot = spState.durataSettimane || sp?.weeks || 12;
  const oggi = new Date().toISOString().slice(0, 10);
  const diff = Math.floor((new Date(oggi + "T12:00:00") - new Date(spState.startDate + "T12:00:00")) / 86400000);
  const settimana = Math.min(Math.max(Math.floor(diff / 7) + 1, 1), tot);
  const avanz = avanzamentoProtocollo(sessions, { tipi: SP_TIPI, startDate: spState.startDate, tot });
  const pct = diff < 0 ? 0 : avanz.pct;

  const rimuovi = () => {
    const end = new Date(spState.startDate + "T12:00:00");
    end.setDate(end.getDate() + tot * 7);
    const endStr = end.toISOString().slice(0, 10);
    setSessions(prev => {
      const n = { ...prev };
      Object.keys(n).forEach(k => { if (SP_TIPI.includes(n[k]?.tipoHybrid) && k >= oggi && k < endStr) delete n[k]; });
      return n;
    });
    setSpState(null); onClose();
  };

  return (
    <div>
      <div style={{ fontSize: 10, fontWeight: 800, color: "#71717A", textTransform: "uppercase", letterSpacing: 1, marginBottom: 14 }}>Super Programma attivo</div>
      <div style={{ background: "#141416", border: "1px solid #2A2A2E", borderRadius: 14, padding: "18px 18px" }}>
        <div style={{ fontSize: 18, fontWeight: 800, color: "#fff", marginBottom: 3 }}>{sp?.nome}</div>
        {diff < 0 ? <div style={{ fontSize: 13, color: "#58A6FF" }}>Inizia il {spState.startDate}</div>
          : <div style={{ fontSize: 13, color: "#A1A1AA" }}>Settimana <span style={{ color: "#CFEF32", fontWeight: 700 }}>{settimana}</span> di {tot}</div>}
        <div style={{ margin: "14px 0" }}>
          <div style={{ height: 4, background: "#242428", borderRadius: 2, overflow: "hidden" }}><div style={{ width: `${pct}%`, height: "100%", background: "#CFEF32", borderRadius: 2 }} /></div>
          <div style={{ fontSize: 10, color: "#5f5e5a", marginTop: 4 }}>{etichettaAvanzamento(avanz)}</div>
        </div>
        {sp && <div style={{ fontSize: 11.5, color: "#71717A", lineHeight: 1.6, marginBottom: 14 }}>{sp.desc}</div>}
        <button onClick={() => { setView("calendar"); onClose(); }} style={{ width: "100%", background: "#CFEF32", color: "#1a1a00", border: "none", borderRadius: 10, padding: "13px", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>Vai al diario</button>
      </div>
      <SospendiRiprendi state={spState} setState={setSpState} tipi={SP_TIPI} />
      <div style={{ marginTop: 16 }}>
        <button onClick={() => { if (conferma) rimuovi(); else setConferma(true); }}
          style={{ width: "100%", background: conferma ? "rgba(248,81,73,0.12)" : "transparent", border: conferma ? "1px solid rgba(248,81,73,0.4)" : "none", borderRadius: 10, color: conferma ? "#F85149" : "#555", fontSize: 12, fontWeight: conferma ? 700 : 400, cursor: "pointer", fontFamily: "inherit", padding: conferma ? "12px" : "8px" }}>
          {conferma ? "Confermi? Le sessioni future dell'SP verranno rimosse (i log passati restano)" : "Rimuovi Super Programma"}
        </button>
      </div>
    </div>
  );
}

export function SuperProgramSetupView({ spId: initialId, onClose }) {
  const { spState, setSpState, setSessions, profile, setView } = useAppContext();
  const [spId, setSpId] = useState(initialId || "sp1_kratos");
  const [variant, setVariant] = useState(null);
  const [clusterIdx, setClusterIdx] = useState(0);
  const [bbIdx, setBbIdx] = useState(1);
  const [bbCbiId, setBbCbiId] = useState(null);
  const [massIdx, setMassIdx] = useState(0);
  const [massAccessori, setMassAccessori] = useState(["Trazioni", "Dip"]);
  const [condOverrides, setCondOverrides] = useState({});
  const [riferimenti, setRiferimenti] = useState({});
  const [startDow, setStartDow] = useState(0);
  const [step, setStep] = useState(0);

  if (spState) return <SPGestione onClose={onClose} />;

  const sp = getSP(spId);
  const variants = spVariants(sp);
  const activeVariant = variant || variants[0][0];
  const clusterOpts = spClusterOptions(sp);
  const clOpt = clusterOpts[Math.min(clusterIdx, clusterOpts.length - 1)];
  const bbClusters = spBBClusters();
  const massClusters = spMassClusters();
  const hasBase = sp.phases.some(p => p.type === "base");
  const hasMass = sp.phases.some(p => p.type === "ipertrofia");
  const tpl = ALL_TPL.find(t => t.id === SP_TEMPLATE[sp.family]);
  const esercizi = spExercises(sp, {
    clusterEx: clOpt.ex,
    massCluster: hasMass ? massClusters[massIdx] : null,
    massAccessori: hasMass ? massAccessori : [],
  });

  const avvia = () => {
    const refs = {};
    esercizi.forEach(nome => { const v = Number(riferimenti[nome]); if (v > 0) refs[nome] = v; });
    const today = new Date();
    const todayDow = (today.getDay() + 6) % 7;
    const daysUntil = (startDow - todayDow + 7) % 7;
    const startD = new Date(today); startD.setDate(startD.getDate() + daysUntil);
    const state = {
      tipo: "superprog", spId, strengthVariant: activeVariant,
      strengthCluster: clOpt.value,
      ...(hasBase ? { bbCluster: bbClusters[bbIdx], bbCbiId: bbCbiId || "cbi-1" } : {}),
      ...(hasMass ? { massCluster: massClusters[massIdx], massAccessori } : {}),
      condOverrides,
      riferimenti: refs, pesoCorporeo: Number(profile?.weight) || 0,
      startDate: startD.toISOString().slice(0, 10), durataSettimane: sp.weeks, startDow,
    };
    setSessions(prev => ({ ...prev, ...generaSessioniSuperProgram(state) }));
    setSpState(state); setView("calendar"); onClose();
  };

  // ── Step 1: variante + 1RM + start ──
  if (step === 1) return (
    <div>
      <div style={{ fontSize: 20, fontWeight: 900, color: "#fff", marginBottom: 4 }}>{sp.nome}</div>
      <div style={{ fontSize: 12.5, color: "#71717A", marginBottom: 16, lineHeight: 1.6 }}>{sp.desc}</div>

      {variants.length > 1 && (
        <>
          <div style={sectionLabel}>Variante fase forza</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
            {variants.map(([id, label]) => (
              <button key={id} onClick={() => setVariant(id)}
                style={{ padding: "9px 14px", borderRadius: 10, border: `1px solid ${activeVariant === id ? "#CFEF32" : "#3A3A40"}`, background: activeVariant === id ? "rgba(207,240,50,0.12)" : "#242428", color: activeVariant === id ? "#CFEF32" : "#aaa", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
                {label}
              </button>
            ))}
          </div>
        </>
      )}

      <div style={sectionLabel}>Cluster fase forza</div>
      {clusterOpts.map((c, i) => (
        <button key={i} onClick={() => setClusterIdx(i)}
          style={{ display: "flex", gap: 10, padding: "10px 12px", marginBottom: 6, background: clusterIdx === i ? "rgba(207,240,50,0.08)" : "#1C1C1F", border: `2px solid ${clusterIdx === i ? "#CFEF32" : "#2A2A2E"}`, borderRadius: 10, cursor: "pointer", textAlign: "left", width: "100%", fontFamily: "inherit", boxSizing: "border-box", alignItems: "center" }}>
          <div style={{ width: 13, height: 13, borderRadius: "50%", flexShrink: 0, border: `2px solid ${clusterIdx === i ? "#CFEF32" : "#444"}`, background: clusterIdx === i ? "#CFEF32" : "transparent" }} />
          <div style={{ fontSize: 12, fontWeight: 700, color: "#ddd", lineHeight: 1.4 }}>{c.label}</div>
        </button>
      ))}

      {hasBase && (
        <>
          <div style={{ ...sectionLabel, marginTop: 14 }}>Blocco Base · cluster FR</div>
          {bbClusters.map((c, i) => (
            <button key={i} onClick={() => setBbIdx(i)}
              style={{ display: "flex", gap: 10, padding: "9px 12px", marginBottom: 5, background: bbIdx === i ? "rgba(207,240,50,0.08)" : "#1C1C1F", border: `2px solid ${bbIdx === i ? "#CFEF32" : "#2A2A2E"}`, borderRadius: 10, cursor: "pointer", textAlign: "left", width: "100%", fontFamily: "inherit", boxSizing: "border-box", alignItems: "center" }}>
              <div style={{ width: 12, height: 12, borderRadius: "50%", flexShrink: 0, border: `2px solid ${bbIdx === i ? "#CFEF32" : "#444"}`, background: bbIdx === i ? "#CFEF32" : "transparent" }} />
              <div style={{ fontSize: 11.5, fontWeight: 700, color: "#ddd" }}>{c.join(" / ")}</div>
            </button>
          ))}
          <div style={{ ...sectionLabel, marginTop: 10 }}>Blocco Base · CBI (giorni 2·4·6)</div>
          <CondSlotPicker label="CBI 30-120'" cats={["cbi", "cai"]} suggested="cbi-1" value={bbCbiId} onChange={setBbCbiId} />
        </>
      )}

      {hasMass && (
        <>
          <div style={{ ...sectionLabel, marginTop: 14 }}>Ipertrofia · cluster Mass</div>
          {massClusters.map((c, i) => (
            <button key={i} onClick={() => setMassIdx(i)}
              style={{ display: "flex", gap: 10, padding: "9px 12px", marginBottom: 5, background: massIdx === i ? "rgba(207,240,50,0.08)" : "#1C1C1F", border: `2px solid ${massIdx === i ? "#CFEF32" : "#2A2A2E"}`, borderRadius: 10, cursor: "pointer", textAlign: "left", width: "100%", fontFamily: "inherit", boxSizing: "border-box", alignItems: "center" }}>
              <div style={{ width: 12, height: 12, borderRadius: "50%", flexShrink: 0, border: `2px solid ${massIdx === i ? "#CFEF32" : "#444"}`, background: massIdx === i ? "#CFEF32" : "transparent" }} />
              <div style={{ fontSize: 11.5, fontWeight: 700, color: "#ddd" }}>{c.join(" / ")}</div>
            </button>
          ))}
          <div style={{ ...sectionLabel, marginTop: 10 }}>Ipertrofia · accessori (G6)</div>
          <div style={{ ...card, marginBottom: 10 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {MASS_ACCESSORI_CONSIGLIATI.map(a => {
                const sel = massAccessori.includes(a);
                return (
                  <button key={a} onClick={() => setMassAccessori(p => sel ? p.filter(x => x !== a) : [...p, a])}
                    style={{ background: sel ? "rgba(207,240,50,0.12)" : "#141416", border: `1px solid ${sel ? "#CFEF32" : "#3A3A40"}`, borderRadius: 6, color: sel ? "#CFEF32" : "#999", fontSize: 11, padding: "4px 8px", cursor: "pointer", fontFamily: "inherit" }}>
                    {sel ? "✓ " : "+ "}{a}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      <div style={{ ...sectionLabel, marginTop: 14 }}>Fase forza · sessioni di condizionamento</div>
      <div style={{ fontSize: 11.5, color: "#71717A", marginBottom: 10, lineHeight: 1.5 }}>
        Resta il consigliato; puoi sostituirlo con un altro workout della libreria.
      </div>
      {(tpl?.cond || []).map(c => {
        const suggested = c.rotate ? c.rotate[0] : c.id;
        const isCai = (COND_WORKOUTS.find(w => w.id === suggested)?.categoria) === "cai";
        const rotNote = c.rotate && !condOverrides[String(c.off)] ? ` · ruota tra ${c.rotate.length}` : "";
        return (
          <CondSlotPicker key={c.off}
            label={`${GIORNO_LBL[c.off]}${c.dur ? ` · ${c.dur}` : ""}${c.sameDay ? " · 2ª sessione" : ""}${rotNote}`}
            cats={isCai ? ["cai", "cbi", "wc"] : ["cbi", "cai"]}
            suggested={suggested}
            value={condOverrides[String(c.off)] || null}
            onChange={(id) => setCondOverrides(p => { const n = { ...p }; if (id) n[String(c.off)] = id; else delete n[String(c.off)]; return n; })}
            suggestedLabel={c.rotate ? "consigliato (rotazione)" : "consigliato"}
          />
        );
      })}

      <div style={{ ...sectionLabel, marginTop: 14 }}>Massimali (1RM) · facoltativi</div>
      <div style={{ fontSize: 11.5, color: "#71717A", marginBottom: 8, lineHeight: 1.5 }}>Usa il carico di riferimento degli ultimi 30 giorni. Zavorrati: 1RM totale (corpo + zavorra).</div>
      <div style={card}>
        {esercizi.map(nome => (
          <div key={nome} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: "1px solid #1e1e22" }}>
            <span style={{ flex: 1, fontSize: 13, color: "#ddd" }}>{nome}</span>
            <input type="number" inputMode="decimal" value={riferimenti[nome] || ""} onChange={e => setRiferimenti(p => ({ ...p, [nome]: e.target.value }))} placeholder="—" style={{ ...inputStyle, width: 64, textAlign: "right" }} />
            <span style={{ fontSize: 12, color: "#555", width: 20 }}>kg</span>
          </div>
        ))}
      </div>

      <div style={sectionLabel}>Inizio settimana (Giorno 1)</div>
      <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
        {[{ val: 0, label: "Lunedì" }, { val: 1, label: "Martedì" }].map(o => (
          <button key={o.val} onClick={() => setStartDow(o.val)} style={{ flex: 1, padding: "12px", borderRadius: 10, border: `1px solid ${startDow === o.val ? "#CFEF32" : "#3A3A40"}`, background: startDow === o.val ? "rgba(207,240,50,0.12)" : "#242428", cursor: "pointer", fontFamily: "inherit", textAlign: "center" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: startDow === o.val ? "#CFEF32" : "#aaa" }}>{o.label}</div>
          </button>
        ))}
      </div>

      <div style={{ background: "#0d0d0f", border: "1px solid #2A2A2E", borderRadius: 8, padding: "10px 14px", marginBottom: 14, fontSize: 11.5, color: "#71717A", lineHeight: 1.6 }}>
        Test AMRAP @85% a fine di ogni blocco da 6 settimane. Progressione forzata: +2,5-5 kg ai 1RM tra i blocchi.
      </div>

      <button onClick={avvia} style={btnPrimary}>Avvia {sp.nome} ({sp.weeks} sett.) ▶</button>
      <button onClick={() => setStep(0)} style={{ ...btnGhost, display: "block", width: "100%", textAlign: "center", marginTop: 2 }}>← Indietro</button>
    </div>
  );

  // ── Step 0: scelta SP ──
  const famColor = { kratos: "#2DD4BF", atlante: "#58A6FF", ares: "#F85149" };
  return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 700, color: "#CFEF32", letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 }}>Protocollo</div>
      <div style={{ fontSize: 26, fontWeight: 900, color: "#fff", letterSpacing: -0.5, marginBottom: 2 }}>SUPER PROGRAMMI</div>
      <div style={{ fontSize: 13, color: "#71717A", marginBottom: 16, lineHeight: 1.5 }}>
        Programmi periodizzati completi (12-36 sett) che concatenano più blocchi in sequenza.
      </div>

      {["kratos", "atlante", "ares"].map(fam => (
        <div key={fam} style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: famColor[fam], textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 6 }}>{fam}</div>
          {SP_PROGRAMS.filter(s => s.family === fam).map(s => (
            <button key={s.id} onClick={() => { setSpId(s.id); setVariant(null); }}
              style={{ display: "block", width: "100%", textAlign: "left", padding: "11px 14px", marginBottom: 6, background: spId === s.id ? "rgba(207,240,50,0.08)" : "#1C1C1F", border: `2px solid ${spId === s.id ? "#CFEF32" : "#2A2A2E"}`, borderRadius: 12, cursor: "pointer", fontFamily: "inherit", boxSizing: "border-box" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <span style={{ fontSize: 14, fontWeight: 800, color: "#fff" }}>{s.nome}</span>
                <span style={{ fontSize: 11, color: "#71717A", fontWeight: 700 }}>{s.weeks} sett.</span>
              </div>
              <div style={{ fontSize: 11.5, color: "#888", marginTop: 3, lineHeight: 1.4 }}>{s.desc}</div>
            </button>
          ))}
        </div>
      ))}

      <button onClick={() => setStep(1)} style={btnPrimary}>Continua →</button>
      <button onClick={onClose} style={{ ...btnGhost, display: "block", width: "100%", textAlign: "center", marginTop: 2 }}>← Indietro</button>
    </div>
  );
}
