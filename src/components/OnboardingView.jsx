// ─── ONBOARDING / NUOVO PROTOCOLLO ───────────────────────────────────────────
import { useState, useEffect, useMemo } from "react";
import { getProtocollo, protocolliPerFase, FASI_ORDINE } from "../data/protocols.js";
import { dayKey } from "../lib/schedule.js";
import { useAppContext } from "../store/AppContext.jsx";
import { sectionColor } from "../lib/tokens.js";
import {
  progressoProtocollo, quandoUltima, statoProtocollo,
  TIPI_PROTOCOLLO, appartienePerTipi, appartieneAProtocollo, fineProtocollo,
} from "../lib/progressoProtocollo.js";

// Giorni della settimana nell'ordine del picker
const GIORNI_LABEL = ["Lun","Mar","Mer","Gio","Ven","Sab","Dom"];

// Calcola la settimana corrente (1-based) da settimanaRipresa e un maxTot
function settimanaLabel(ps) {
  if (!ps?.protocolloId) return null;
  const proto = getProtocollo(ps.protocolloId);
  if (!proto) return null;
  const sett = (ps.settimanaRipresa || 0) + 1;
  return { sett, tot: proto.settimane, nome: proto.nome };
}

// Settimana corrente (1-based, limitata a tot) da una data di inizio
function settimanaDa(startDate, tot) {
  const diff = Math.max(0, Math.floor((new Date() - new Date(startDate)) / 86400000));
  return Math.min(tot, Math.floor(diff / 7) + 1);
}

// Determina se c'è un programma attivo (tradizionale, operator)
function activeProgram(protocolState, operatorState) {
  if (protocolState?.protocolloId) {
    const info = settimanaLabel(protocolState);
    if (info) return { tipo: "tradizionale", ...info, sospeso: !!protocolState.sospeso };
  }
  if (operatorState?.startDate && !operatorState.bilancioConsumato) {
    const tot = operatorState.durataSettimane || 4;
    return { tipo: "operator", nome: "Titano 3", sett: settimanaDa(operatorState.startDate, tot), tot, sospeso: false };
  }
  return null;
}

// Mini calendario settimanale per scegliere i giorni di allenamento
function WeekPicker({ selected, max, onChange }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6 }}>
      {GIORNI_LABEL.map(g => {
        const sel = selected.includes(g);
        const disabled = !sel && selected.length >= max;
        return (
          <button key={g} onClick={() => { if (!disabled) onChange(g); }}
            style={{
              display: "flex", flexDirection: "column", alignItems: "center",
              padding: "10px 0", borderRadius: 10,
              border: `1px solid ${sel ? "#CFEF32" : "#2A2A2E"}`,
              background: sel ? "rgba(207,240,50,0.15)" : "#141416",
              color: sel ? "#CFEF32" : disabled ? "#333" : "#888",
              cursor: disabled ? "default" : "pointer", fontFamily: "inherit",
            }}>
            <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: 0.3 }}>{g.slice(0, 3)}</span>
            <span style={{
              marginTop: 6, width: 6, height: 6, borderRadius: "50%",
              background: sel ? "#CFEF32" : "transparent",
            }} />
          </button>
        );
      })}
    </div>
  );
}

// ─── CARD DI UN PROTOCOLLO ATTIVO ────────────────────────────────────────────
// Una sola card per tutti. Prima ce n'erano due disegni — uno per il protocollo
// "principale" e uno per gli schemi forza — e la stessa informazione si leggeva
// in due modi diversi a seconda di quale protocollo avevi avviato.
//
// La riga che conta è quella delle sedute: la percentuale sul calendario stava
// ferma a 0% per tutta la prima settimana, comprese le sedute già chiuse.
function CardProtocolloAttivo({ p, sessions, onDiario, onGestisci }) {
  const avanz = progressoProtocollo(sessions, {
    appartiene: p.appartiene, startDate: p.startDate, tot: p.tot,
  });
  const stato = statoProtocollo({ sospeso: p.sospeso, ultima: avanz.ultima, pct: avanz.pct });
  const ultima = quandoUltima(avanz.ultima);
  const daIniziare = p.startDate && p.startDate > new Date().toISOString().slice(0, 10);

  const meta = daIniziare ? `Inizia il ${p.startDate.split("-").reverse().slice(0, 2).join("/")}`
    : avanz.fonte === "sedute"
      ? `${avanz.fatte} ${avanz.fatte === 1 ? "seduta" : "sedute"} su ${avanz.pianificate}${ultima ? ` · ultima ${ultima}` : ""}`
      : avanz.fonte === "giorni" ? "nessuna sessione in calendario"
      : null;

  return (
    <div style={{ background: "#141416", border: "1px solid #2A2A2E", borderRadius: 14, padding: "15px 16px" }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 3 }}>
        <span style={{ fontSize: 16, fontWeight: 800, color: "#fff", lineHeight: 1.25, flex: 1 }}>{p.nome}</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 10, fontWeight: 700, color: stato.colore, letterSpacing: 0.4, textTransform: "uppercase", flexShrink: 0 }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: stato.colore }} />
          {stato.label}
        </span>
      </div>

      <div style={{ fontSize: 12.5, color: "#A1A1AA", marginBottom: 11 }}>
        {p.sett != null
          ? <>Settimana <span style={{ color: "#CFEF32", fontWeight: 700 }}>{p.sett}</span> di {p.tot}</>
          : `${p.tot} settimane`}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 5 }}>
        <div style={{ flex: 1, height: 5, background: "#242428", borderRadius: 3, overflow: "hidden" }}>
          <div style={{ width: `${avanz.pct}%`, height: "100%", background: stato.colore, borderRadius: 3, transition: "width 300ms ease" }} />
        </div>
        <span style={{ fontSize: 12, fontWeight: 800, color: "#ededed", fontVariantNumeric: "tabular-nums", minWidth: 32, textAlign: "right" }}>{avanz.pct}%</span>
      </div>
      {meta && <div style={{ fontSize: 10.5, color: "#5f5e5a", marginBottom: 12 }}>{meta}</div>}

      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={onDiario}
          style={{ flex: 1, background: "#CFEF32", color: "#1a1a00", border: "none", borderRadius: 10, padding: "11px", fontWeight: 800, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
          Vai al diario
        </button>
        {onGestisci && (
          <button onClick={onGestisci}
            style={{ flex: 1, background: "transparent", color: "#ddd", border: "1px solid #2A2A2E", borderRadius: 10, padding: "11px", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
            Gestisci
          </button>
        )}
      </div>
    </div>
  );
}

export function NuovoProtocolloView({
  setView, setProfile, profile, sessions, pianificaProtocollo,
  setShowOperatorSetup, backHandlerRef,
  protocolState, cancellaProtocollo, sospendiProtocollo, riprendiProtocollo,
  operatorState,
}) {
  const { zuluState, setShowZuluSetup, fighterState, gladiatorState, zeusState, kratosState, atlanteState, aresState, bbState, wcBlockState, ipertrofiaState, spState, frState, setShowSchemaSetup, setOperatorState, setSessions } = useAppContext();
  // Aprono il wizard in overlay senza cambiare vista: chiudendolo si torna qui
  const scegliZulu = () => setShowZuluSetup(true);
  const scegliFighter = () => setShowSchemaSetup("fighter");
  const scegliGladiator = () => setShowSchemaSetup("gladiator");
  const scegliZeus = () => setShowSchemaSetup("zeus");
  const scegliKratos = () => setShowSchemaSetup("kratos");
  const scegliAtlante = () => setShowSchemaSetup("atlante");
  const scegliAres = () => setShowSchemaSetup("ares");
  const scegliBB = () => setShowSchemaSetup("bloccobase");
  const scegliWC = () => setShowSchemaSetup("wcblock");
  const scegliIpertrofia = () => setShowSchemaSetup("ipertrofia");
  const scegliFr = () => setShowSchemaSetup("fr");
  const scegliSP = () => setShowSchemaSetup("sp:");
  const scegliOperator = () => {
    if (setShowOperatorSetup) setShowOperatorSetup(true);
  };

  const settimanaDa = (startDate, tot) => startDate
    ? Math.min(Math.max(Math.floor((Date.now() - new Date(startDate + "T12:00:00")) / 86400000 / 7) + 1, 1), tot)
    : null;

  const schemiAttivi = [
    zuluState && { nome: `Titano 4${zuluState.variante && zuluState.variante !== "standard" ? `/${zuluState.variante === "pro" ? "PRO" : zuluState.variante === "vr1" ? "VR-1" : "VR-2"}` : ""}`, state: zuluState, tot: zuluState.durataSettimane || 6, apri: scegliZulu, tipi: TIPI_PROTOCOLLO.zulu },
    fighterState && { nome: "Titano 2 Standard", state: fighterState, tot: fighterState.durataSettimane || 6, apri: scegliFighter, tipi: TIPI_PROTOCOLLO.fighter },
    gladiatorState && { nome: "Gladiator", state: gladiatorState, tot: gladiatorState.durataSettimane || 6, apri: scegliGladiator, tipi: TIPI_PROTOCOLLO.gladiator },
    zeusState && { nome: "Zeus", state: zeusState, tot: zeusState.durataSettimane || 3, apri: scegliZeus, tipi: TIPI_PROTOCOLLO.zeus },
    kratosState && { nome: "Kratos", state: kratosState, tot: kratosState.durataSettimane || 6, apri: scegliKratos, tipi: TIPI_PROTOCOLLO.kratos },
    atlanteState && { nome: "Atlante", state: atlanteState, tot: atlanteState.durataSettimane || 6, apri: scegliAtlante, tipi: TIPI_PROTOCOLLO.kratos },
    aresState && { nome: "Ares", state: aresState, tot: aresState.durataSettimane || 6, apri: scegliAres, tipi: TIPI_PROTOCOLLO.kratos },
    bbState && { nome: "Blocco Base", state: bbState, tot: 4, apri: scegliBB, tipi: TIPI_PROTOCOLLO.bloccobase },
    wcBlockState && { nome: "Blocco Work Capacity", state: wcBlockState, tot: 3, apri: scegliWC, tipi: TIPI_PROTOCOLLO.wcblock },
    ipertrofiaState && { nome: "Blocco Ipertrofia", state: ipertrofiaState, tot: ipertrofiaState.durataSettimane || 6, apri: scegliIpertrofia, tipi: TIPI_PROTOCOLLO.ipertrofia },
    frState && { nome: `Circuiti FR — Blocco ${frState.blocco}`, state: frState, tot: 4, apri: scegliFr, tipi: TIPI_PROTOCOLLO.fr },
    spState && { nome: "Super Programma", state: spState, tot: spState.durataSettimane || 12, apri: scegliSP, tipi: TIPI_PROTOCOLLO.sp },
  ].filter(Boolean);

  const active = useMemo(
    () => activeProgram(protocolState, operatorState),
    [protocolState, operatorState]
  );

  // Tutti i protocolli in corso in una lista sola, nella forma che la card si
  // aspetta. Prima il classico/Titano 3 (è quello che detta il calendario), poi
  // gli schemi: l'ordine è di precedenza, non di importanza.
  const attivi = useMemo(() => {
    const out = [];
    if (active) {
      const proto = active.tipo === "tradizionale" ? protocolState : operatorState;
      out.push({
        id: active.tipo,
        nome: active.nome,
        sett: active.sett, tot: active.tot,
        sospeso: active.sospeso,
        startDate: proto?.startDate || null,
        appartiene: active.tipo === "tradizionale"
          ? appartieneAProtocollo(protocolState?.protocolloId)
          : appartienePerTipi(TIPI_PROTOCOLLO.operator, {
              dal: operatorState?.startDate,
              al: fineProtocollo(operatorState?.startDate, active.tot),
            }),
        gestisci: active.tipo === "operator" ? scegliOperator : null,
      });
    }
    for (const s of schemiAttivi) {
      out.push({
        id: s.nome,
        nome: s.nome,
        sett: settimanaDa(s.state.startDate, s.tot), tot: s.tot,
        sospeso: !!s.state.sospesoDal,
        startDate: s.state.startDate || null,
        appartiene: appartienePerTipi(s.tipi, {
          dal: s.state.startDate,
          al: fineProtocollo(s.state.startDate, s.tot),
        }),
        gestisci: s.apri,
      });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, protocolState, operatorState, zuluState, fighterState, gladiatorState, zeusState,
      kratosState, atlanteState, aresState, bbState, wcBlockState, ipertrofiaState, frState, spState]);

  // Il catalogo resta a portata di mano anche con un protocollo in corso: prima
  // per vedere gli altri bisognava entrare in "Cambia protocollo", cioè passare
  // dalla porta che serve a sostituire quello che stai già facendo.
  const [catalogoAperto, setCatalogoAperto] = useState(false);

  // I protocolli ibridi, una volta sola: la griglia del wizard e l'elenco sotto
  // il protocollo attivo leggono da qui, così non possono raccontare due cose
  // diverse sullo stesso programma.
  const catalogoIbridi = [
    {
      gruppo: "Inizia qui · Reset", colonne: 1,
      voci: [{ action: scegliBB, nome: "Blocco Base", colore: sectionColor.bloccobase, desc: "Capacità di lavoro e base aerobica. Prepara ai CAI, funziona anche da reset/scarico.", giorni: "6", durata: "4 sett.", focus: "Circuito FR + LSS", state: bbState }],
    },
    {
      gruppo: "Forza — i Titano", colonne: 2,
      voci: [
        { action: scegliFighter, nome: "Titano 2", colore: sectionColor.fighter, desc: "Aumento della forza", giorni: "2", durata: "3–6 sett.", focus: "Panca/Squat/Stacco", state: fighterState },
        { action: scegliOperator, nome: "Titano 3", colore: sectionColor.operator, desc: "Aumento della forza", giorni: "3", durata: "3–6 sett.", focus: "Panca/Squat/Stacco", state: operatorState?.startDate ? operatorState : null },
        { action: scegliZulu, nome: "Titano 4", colore: sectionColor.zulu, desc: "Aumento della forza", giorni: "4", durata: "3–6 sett.", focus: "Split A/B + compl.", state: zuluState },
        { action: scegliGladiator, nome: "Gladiator", colore: sectionColor.gladiator, desc: "Alta intensità", giorni: "2", durata: "6 sett.", focus: "Solo 2 esercizi", state: gladiatorState },
      ],
    },
    {
      gruppo: "Forza + condizionamento", colonne: 2,
      voci: [
        { action: scegliKratos, nome: "Kratos", colore: sectionColor.kratos, desc: "Forza + condizionamento", giorni: "5-6", durata: "6-12 sett.", focus: "Titano 2/3/4 + CBI/CAI", state: kratosState },
        { action: scegliAtlante, nome: "Atlante", colore: sectionColor.atlante, desc: "Resistenza", giorni: "6", durata: "6-12 sett.", focus: "Titano 2 + CBI/CAI", state: atlanteState },
        { action: scegliAres, nome: "Ares", colore: sectionColor.ares, desc: "Forza", giorni: "5-6", durata: "6-12 sett.", focus: "Titano 3/4 + CBI/CAI", state: aresState },
      ],
    },
    {
      gruppo: "Programmi completi", colonne: 1,
      voci: [{ action: scegliSP, nome: "Super Programmi", colore: sectionColor.superprog, desc: "Periodizzazioni complete già concatenate: Base → forza → Zeus+WC.", giorni: "5-6", durata: "12-36 sett.", focus: "SP1/2/3 Kratos/Atlante/Ares", state: spState }],
    },
    {
      gruppo: "Blocchi brevi · tra un ciclo e l'altro", colonne: 2, compatta: true,
      voci: [
        { action: scegliZeus, nome: "Zeus", colore: sectionColor.zeus, desc: "Potenza (PO)", giorni: "2", durata: "3 sett.", state: zeusState },
        { action: scegliWC, nome: "Blocco WC", colore: sectionColor.wcblock, desc: "Work capacity", giorni: "3-5", durata: "3 sett.", state: wcBlockState },
        { action: scegliIpertrofia, nome: "Ipertrofia", colore: sectionColor.ipertrofia, desc: "Mass", giorni: "3-4", durata: "6 sett.", state: ipertrofiaState },
        { action: scegliFr, nome: "Circuiti FR", colore: sectionColor.fr, desc: "Forza-resistenza", giorni: "3", durata: "4 sett.", state: frState },
      ],
    },
  ];

  const [step, setStep] = useState("tipo");
  // Primo livello dello step "tipo": scelta della categoria (null = chooser, "ibridi" = griglia)
  const [categoria, setCategoria] = useState(null);

  useEffect(() => {
    if (!backHandlerRef) return;
    const PREV = { 2: 1, 1: "tipo", tipo: null };
    if (step === "tipo") {
      // Dalla griglia ibridi il back di sistema torna al chooser delle categorie
      backHandlerRef.current = categoria ? () => { setCategoria(null); return true; } : null;
      return;
    }
    backHandlerRef.current = () => {
      const prev = PREV[step];
      if (prev == null) { backHandlerRef.current = null; return false; }
      setStep(prev);
      return true;
    };
    return () => { if (backHandlerRef) backHandlerRef.current = null; };
  }, [step, categoria, backHandlerRef]);

  const [protocolloSceltoId, setProtocolloSceltoId] = useState(null);
  const [numGiorni, setNumGiorni] = useState(3);
  const [giorniSett, setGiorniSett] = useState([]);
  const [errore, setErrore] = useState("");

  // Dati profilo (step 0 — solo se non già compilato)
  const [eta, setEta] = useState(profile?.age ? String(profile.age) : "");
  const [sesso, setSesso] = useState(profile?.sex || "M");
  const [peso, setPeso] = useState(profile?.weight ? String(profile.weight) : "");

  // ── Famiglie: "X_3gg" è la variante 3 giorni di "X". In griglia si mostra una
  // sola card per famiglia; i giorni si scelgono al passo dopo. I protocolli con
  // rotazione4 (es. Adattamento 2) coprono 3 e 4 giorni con gli stessi dati.
  const famiglie = useMemo(() => {
    const out = {};
    Object.values(protocolliPerFase()).flat().forEach(p => {
      const base = p.id.endsWith("_3gg") ? p.id.slice(0, -4) : p.id;
      if (!out[base]) out[base] = { base, varianti: {} };
      out[base].varianti[p.giorni.length] = p.id;
    });
    return out;
  }, []);
  const opzioniGiorni = (base) => {
    const b = getProtocollo(base);
    if (b?.rotazione4) return [3, 4];
    const v = famiglie[base]?.varianti || {};
    return Object.keys(v).map(Number).sort((a, b2) => a - b2);
  };
  const risolviId = (base, n) => {
    const b = getProtocollo(base);
    if (b?.rotazione4) return base;
    return famiglie[base]?.varianti?.[n] || base;
  };
  // Nome senza il suffisso dei giorni: la card di famiglia mostra "Forza 3A"
  const nomeFamiglia = (p) => (p?.nome || "").replace(/\s*[—-]\s*[34]\s*giorni\s*$/i, "").trim();

  const protocolloId = protocolloSceltoId ? risolviId(protocolloSceltoId, numGiorni) : "2";
  const proto = getProtocollo(protocolloId);
  const maxGiorni = protocolloId === "1" ? 3 : numGiorni;

  const inputStyle = {
    width: "100%", background: "#242428", border: "1px solid #3A3A40",
    borderRadius: 8, color: "#fff", fontSize: 15, padding: "11px 12px",
    fontFamily: "inherit", boxSizing: "border-box",
  };

  const toggleGiorno = g => {
    setGiorniSett(prev => {
      if (prev.includes(g)) return prev.filter(x => x !== g);
      if (prev.length >= maxGiorni) return prev;
      return [...prev, g];
    });
    setErrore("");
  };

  const avvia = () => {
    if (giorniSett.length !== maxGiorni) {
      setErrore(`Seleziona esattamente ${maxGiorni} giorni.`); return;
    }
    const _d = new Date();
    const oggi = dayKey(_d.getFullYear(), _d.getMonth(), _d.getDate());
    pianificaProtocollo(proto, giorniSett, oggi);
    setView("calendar");
  };

  // Con un programma attivo si apre la schermata di stato; il wizard è dietro
  // "Cambia protocollo" (l'utente entra qui soprattutto per controllare, non per rifare).
  const [showWizard, setShowWizard] = useState(false);
  // "Rimuovi" chiede conferma col secondo tap (niente dialog di sistema)
  const [confermaCancella, setConfermaCancella] = useState(false);

  // Elenco compatto degli altri protocolli, sotto quelli in corso. Non è la
  // griglia del wizard: lì si sceglie, qui si guarda — una riga per programma,
  // toccabile per aprirne la configurazione.
  const catalogoInline = (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {catalogoIbridi.map(g => (
        <div key={g.gruppo}>
          <div style={{ fontSize: 10, fontWeight: 800, color: "#71717A", letterSpacing: 0.6, textTransform: "uppercase", marginBottom: 6 }}>{g.gruppo}</div>
          <div style={{ background: "#141416", border: "1px solid #2A2A2E", borderRadius: 12, overflow: "hidden" }}>
            {g.voci.map((t, i) => (
              <button key={t.nome} onClick={t.action}
                style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left", background: "transparent", border: "none", borderTop: i === 0 ? "none" : "1px solid #1F1F23", padding: "11px 13px", cursor: "pointer", fontFamily: "inherit" }}>
                <span style={{ width: 7, height: 7, borderRadius: "50%", flexShrink: 0, background: t.colore || "#5f5e5a" }} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "block", fontSize: 13.5, fontWeight: 700, color: "#ededed" }}>{t.nome}</span>
                  <span style={{ display: "block", fontSize: 10.5, color: "#71717A", marginTop: 1 }}>{t.durata} · {t.giorni} gg/sett · {t.desc}</span>
                </span>
                {t.state
                  ? <span style={{ fontSize: 8.5, fontWeight: 700, color: "#CFEF32", border: "1px solid rgba(207,240,50,0.4)", borderRadius: 8, padding: "1px 6px", flexShrink: 0 }}>IN CORSO</span>
                  : <span style={{ color: "#3A3A40", fontSize: 15, flexShrink: 0 }}>›</span>}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  // ── SCHERMATA DEI PROTOCOLLI IN CORSO ──────────────────────────────────────
  // Una lista sola: prima il protocollo principale e gli schemi forza vivevano
  // in due sezioni con due disegni diversi, e "Protocollo attivo" al singolare
  // conviveva con altre card attive appena sotto.
  if (attivi.length > 0 && !showWizard) {
    // Sospendi/Riprendi/Cancella per il tipo attivo (per Operator la gestione è nel wizard dedicato)
    const fnSospendi = active?.tipo === "tradizionale" ? sospendiProtocollo : null;
    const fnRiprendi = active?.tipo === "tradizionale" ? riprendiProtocollo : null;
    // Cancellazione: tradizionale via prop; Titano 3 rimuovendo stato e sessioni future
    const cancellaOperator = () => {
      const oggi = new Date().toISOString().slice(0, 10);
      setSessions(prev => {
        const next = { ...prev };
        Object.keys(next).forEach(k => {
          if (["operator", "operator_peak"].includes(next[k]?.tipoHybrid) && k >= oggi) delete next[k];
        });
        return next;
      });
      setOperatorState(null);
    };
    const fnCancella = active?.tipo === "tradizionale" ? cancellaProtocollo
      : active?.tipo === "operator" ? cancellaOperator : null;

    return (
      <div style={{ padding: "20px 16px", maxWidth: 480, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 12 }}>
          <span style={{ fontSize: 10, fontWeight: 800, color: "#71717A", textTransform: "uppercase", letterSpacing: 1 }}>
            {attivi.length === 1 ? "Protocollo in corso" : "Protocolli in corso"}
          </span>
          {attivi.length > 1 && (
            <span style={{ fontSize: 10, fontWeight: 700, color: "#5f5e5a", marginLeft: "auto" }}>{attivi.length} attivi</span>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {attivi.map(p => (
            <CardProtocolloAttivo key={p.id} p={p} sessions={sessions}
              onDiario={() => setView("calendar")}
              onGestisci={p.gestisci} />
          ))}
        </div>

        {active?.retest && (
          <div style={{ marginTop: 10, background: "rgba(248,81,73,0.08)", border: "1px solid rgba(248,81,73,0.3)", borderRadius: 10, padding: "10px 12px", fontSize: 12, color: "#F85149", fontWeight: 600, lineHeight: 1.45 }}>
            Retest obbligatorio — le 8 settimane sono complete. Rifai il Giorno del Test per continuare.
          </div>
        )}

        {/* Azioni sul protocollo principale */}
        {(fnSospendi || fnCancella) && (
          <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 8 }}>
            {fnSospendi && fnRiprendi && (
              active.sospeso ? (
                <button onClick={() => fnRiprendi()}
                  style={{ background: "rgba(207,240,50,0.1)", border: "1px solid rgba(207,240,50,0.4)", borderRadius: 10, padding: "12px", color: "#CFEF32", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                  Riprendi — ripianifica da oggi
                </button>
              ) : (
                <button onClick={() => fnSospendi()}
                  style={{ background: "transparent", border: "1px solid rgba(240,136,62,0.35)", borderRadius: 10, padding: "12px", color: "#F0883E", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                  Sospendi — metti in pausa le sessioni future
                </button>
              )
            )}
            {fnCancella && (
              <button onClick={() => {
                if (confermaCancella) { fnCancella(); setView("calendar"); }
                else setConfermaCancella(true);
              }}
                style={{ background: confermaCancella ? "rgba(248,81,73,0.12)" : "transparent", border: confermaCancella ? "1px solid rgba(248,81,73,0.4)" : "none", borderRadius: 10, color: confermaCancella ? "#F85149" : "#555", fontSize: 12, fontWeight: confermaCancella ? 700 : 400, cursor: "pointer", fontFamily: "inherit", padding: confermaCancella ? "12px" : "8px" }}>
                {confermaCancella
                  ? "Confermi? Le sessioni future verranno rimosse (i log passati restano)"
                  : `Rimuovi ${active?.nome || "il protocollo"}`}
              </button>
            )}
          </div>
        )}

        {/* Gli altri protocolli, senza passare dal wizard */}
        <div style={{ marginTop: 22, borderTop: "1px solid #1F1F23", paddingTop: 14 }}>
          <button onClick={() => setCatalogoAperto(o => !o)}
            style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", background: "transparent", border: "none", padding: 0, cursor: "pointer", fontFamily: "inherit" }}>
            <span style={{ fontSize: 10, fontWeight: 800, color: "#71717A", textTransform: "uppercase", letterSpacing: 1 }}>
              Gli altri protocolli
            </span>
            <span style={{ marginLeft: "auto", fontSize: 11.5, color: "#5f5e5a" }}>
              {catalogoAperto ? "nascondi" : "mostra"}
            </span>
            <span style={{ color: "#5f5e5a", fontSize: 11, transform: catalogoAperto ? "rotate(180deg)" : "none", display: "inline-block" }}>▾</span>
          </button>

          {catalogoAperto && (
            <div style={{ marginTop: 12 }}>
              {catalogoInline}
              <button onClick={() => setShowWizard(true)}
                style={{ width: "100%", marginTop: 14, background: "transparent", border: "1px solid #2A2A2E", borderRadius: 10, padding: "12px", color: "#A1A1AA", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                Protocolli classici e test dei massimali
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: "20px 16px", maxWidth: 480, margin: "0 auto" }}>

      {/* ── Step tipo: profilo + scelta protocollo ── */}
      {step === "tipo" && (
        <div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 23, fontWeight: 600, letterSpacing: 0.3, color: "#CFEF32", marginBottom: 4 }}>
            {categoria === "ibridi" ? "Protocolli ibridi" : "Che tipo di protocollo?"}
          </div>
          <div style={{ fontSize: 13, color: "#A1A1AA", marginBottom: 18, lineHeight: 1.6 }}>
            {categoria === "ibridi" ? "Forza + condizionamento · 2–6 giorni/sett" : "Scegli il percorso. Potrai cambiarlo in futuro."}
          </div>

          {categoria === null && (
          <>
          {/* Profilo inline */}
          <div style={{ background: "#141416", border: "1px solid #2A2A2E", borderRadius: 14, padding: "16px 16px 14px", marginBottom: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 10 }}>Il tuo profilo</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
              <div>
                <div style={{ fontSize: 10, color: "#71717A", marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.5 }}>Età</div>
                <input type="number" inputMode="numeric" placeholder="30" value={eta}
                  onChange={e => { setEta(e.target.value); const v = Number(e.target.value); if (v >= 10 && v <= 100) setProfile(p => ({ ...p, age: v })); }}
                  style={{ ...inputStyle, padding: "9px 10px", fontSize: 16 }} />
              </div>
              <div>
                <div style={{ fontSize: 10, color: "#71717A", marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.5 }}>Sesso</div>
                <div style={{ display: "flex", gap: 5 }}>
                  {["M","F"].map(s => (
                    <button key={s} onClick={() => { setSesso(s); setProfile(p => ({ ...p, sex: s })); }}
                      style={{ flex: 1, padding: "9px 0", borderRadius: 8, border: `1px solid ${sesso===s?"#CFEF32":"#3A3A40"}`, background: sesso===s?"rgba(207,240,50,0.12)":"#242428", color: sesso===s?"#CFEF32":"#aaa", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 10, color: "#71717A", marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.5 }}>Peso (kg)</div>
                <input type="number" inputMode="decimal" placeholder="80" value={peso}
                  onChange={e => { setPeso(e.target.value); const v = Number(e.target.value); if (v >= 20 && v <= 350) setProfile(p => ({ ...p, weight: v })); }}
                  style={{ ...inputStyle, padding: "9px 10px", fontSize: 16 }} />
              </div>
            </div>
          </div>

          {/* Le tre categorie */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
            <button onClick={() => setCategoria("ibridi")}
              style={{ textAlign: "left", background: "rgba(207,240,50,0.06)", border: "1px solid rgba(207,240,50,0.4)", borderRadius: 12, padding: "16px 14px", cursor: "pointer", fontFamily: "inherit" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ fontSize: 15, fontWeight: 800, color: "#CFEF32" }}>Protocolli ibridi</div>
                <span style={{ fontSize: 9, fontWeight: 700, color: "#CFEF32", border: "1px solid rgba(207,240,50,0.4)", borderRadius: 8, padding: "1px 7px", marginLeft: "auto" }}>13 PROTOCOLLI</span>
              </div>
              <div style={{ fontSize: 12, color: "#A1A1AA", lineHeight: 1.5, marginTop: 4 }}>
                Forza + condizionamento: Blocco Base, i Titano, Kratos / Atlante / Ares, Super Programmi, blocchi brevi · 2–6 gg/sett
              </div>
            </button>
            <button onClick={() => { setErrore(""); setStep(1); }}
              style={{ textAlign: "left", background: "#141416", border: "1px solid #2A2A2E", borderRadius: 12, padding: "16px 14px", cursor: "pointer", fontFamily: "inherit" }}>
              <div style={{ fontSize: 15, fontWeight: 800, color: "#fff" }}>Protocolli classici</div>
              <div style={{ fontSize: 12, color: "#71717A", lineHeight: 1.5, marginTop: 4 }}>Fasi progressive: Adattamento → Forza → Ipertrofia → Definizione · 3-4 gg/sett</div>
            </button>
            <button onClick={() => setView("testmax")}
              style={{ textAlign: "left", background: "#141416", border: "1px solid #2A2A2E", borderRadius: 12, padding: "16px 14px", cursor: "pointer", fontFamily: "inherit" }}>
              <div style={{ fontSize: 15, fontWeight: 800, color: "#fff" }}>Test indiretto dei massimali</div>
              <div style={{ fontSize: 12, color: "#71717A", lineHeight: 1.5, marginTop: 4 }}>Stima il 1RM con serie da 3 reps a carico crescente</div>
            </button>
          </div>
          </>
          )}

          {categoria === "ibridi" && (
          <>
          {/* Percorso consigliato: risponde a "da dove comincio?" */}
          <div style={{ background: "rgba(207,240,50,0.06)", border: "1px solid rgba(207,240,50,0.3)", borderRadius: 10, padding: "10px 12px", marginBottom: 16 }}>
            <div style={{ fontSize: 10, fontWeight: 800, color: "#a8c22c", letterSpacing: 0.5, marginBottom: 6 }}>PERCORSO CONSIGLIATO</div>
            <div style={{ fontSize: 11.5, color: "#ddd", lineHeight: 1.6 }}>1. Blocco Base → 2. un Titano → 3. Kratos / Atlante / Ares → 4. Super Programma</div>
          </div>

          {(() => {
            // Colore per FAMIGLIA (4 tinte), non per singolo protocollo: meno rumore
            const FAM = { forza: "#F0883E", cond: "#2DD4BF", massa: "#B47FE0", base: "#3FB950" };
            const famOf = (nome) => {
              if (/Kratos|Atlante|Ares|Work Capacity|Blocco WC/i.test(nome)) return FAM.cond;
              if (/Ipertrofia|Circuiti FR/i.test(nome)) return FAM.massa;
              if (/Blocco Base/i.test(nome)) return FAM.base;
              return FAM.forza;
            };
            // Etichette di gruppo neutre: il colore vive solo nei pallini di famiglia e nel lime dell'attivo
            const gruppoLabel = (testo) => (
              <div style={{ fontSize: 10, fontWeight: 800, color: "#71717A", letterSpacing: 0.6, textTransform: "uppercase", margin: "0 0 6px 2px" }}>{testo}</div>
            );
            const cardProto = (t, compatta = false) => (
              <button key={t.nome} onClick={t.action}
                style={{ textAlign: "left", background: "#0d0d0f", border: `1px solid ${t.state ? "rgba(207,240,50,0.45)" : "#2A2A2E"}`, borderRadius: 12, padding: compatta ? "10px 12px" : "14px 12px", cursor: "pointer", fontFamily: "inherit", display: "flex", flexDirection: "column", gap: compatta ? 3 : 6 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 7, width: "100%" }}>
                  <span style={{ width: 7, height: 7, borderRadius: "50%", flexShrink: 0, background: famOf(t.nome) }} />
                  <div style={{ fontSize: compatta ? 13 : 14, fontWeight: 700, color: "#ededed" }}>{t.nome}</div>
                  {t.state && <span style={{ fontSize: 8, fontWeight: 700, color: "#CFEF32", border: "1px solid rgba(207,240,50,0.4)", borderRadius: 8, padding: "1px 6px", marginLeft: "auto" }}>ATTIVO</span>}
                </div>
                <div style={{ fontSize: compatta ? 10 : 11, color: "#A1A1AA", lineHeight: 1.3 }}>{t.desc}</div>
                {!compatta && (
                  <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 3, width: "100%" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#71717A" }}>
                      <span>Giorni/sett</span><span style={{ color: "#aaa", fontWeight: 700 }}>{t.giorni}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#71717A" }}>
                      <span>Durata</span><span style={{ color: "#aaa", fontWeight: 700 }}>{t.durata}</span>
                    </div>
                    <div style={{ fontSize: 10, color: "#71717A", fontWeight: 600, marginTop: 2 }}>{t.focus}</div>
                  </div>
                )}
                {compatta && <div style={{ fontSize: 9.5, color: "#71717A" }}>{t.durata} · {t.giorni} gg/sett</div>}
              </button>
            );
            return (
              <>
                {catalogoIbridi.map(g => (
                  <div key={g.gruppo}>
                    {gruppoLabel(g.gruppo)}
                    <div style={{ display: "grid", gridTemplateColumns: g.colonne === 1 ? "1fr" : "1fr 1fr", gap: 8, marginBottom: 14 }}>
                      {g.voci.map(t => cardProto(t, !!g.compatta))}
                    </div>
                  </div>
                ))}
              </>
            );
          })()}
          </>
          )}

          <button onClick={() => {
            if (categoria) setCategoria(null);
            else if (showWizard) setShowWizard(false);
            else setView("calendar");
          }}
            style={{ background: "none", border: "none", color: "#71717A", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
            ← {categoria ? "Indietro" : active ? "Torna al protocollo attivo" : "Torna al calendario"}
          </button>
        </div>
      )}

      {/* ── Step 1: scelta protocollo classico — stesso stile della griglia ibridi ── */}
      {step === 1 && (() => {
        const FASE_COLORE = { Adattamento: "#3FB950", Forza: "#F0883E", Ipertrofia: "#B47FE0", Definizione: "#58A6FF" };
        // Sceglie la FAMIGLIA: i giorni (e quindi la variante) si scelgono al passo dopo
        const scegliClassico = (base) => {
          setProtocolloSceltoId(base);
          setGiorniSett([]);
          setNumGiorni(opzioniGiorni(base)[0] || 3);
          setStep(2);
        };
        const cardClassico = (p, colore) => {
          const base = p.id;
          const opz = opzioniGiorni(base);
          const [durata] = (p.durataTxt || "").split(" · ");
          return (
            <button key={base} onClick={() => scegliClassico(base)}
              style={{ textAlign: "left", background: "#0d0d0f", border: "1px solid #2A2A2E", borderRadius: 12, padding: "14px 12px", cursor: "pointer", fontFamily: "inherit", display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 7, width: "100%" }}>
                <span style={{ width: 7, height: 7, borderRadius: "50%", flexShrink: 0, background: colore }} />
                <div style={{ fontSize: 14, fontWeight: 700, color: "#ededed", lineHeight: 1.25 }}>{nomeFamiglia(p)}</div>
              </div>
              <div style={{ fontSize: 11, color: "#A1A1AA", lineHeight: 1.3 }}>{p.obiettivo}</div>
              <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 3, width: "100%" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#71717A" }}>
                  <span>Giorni/sett</span><span style={{ color: "#aaa", fontWeight: 700 }}>{opz.join(" o ")}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#71717A" }}>
                  <span>Durata</span><span style={{ color: "#aaa", fontWeight: 700 }}>{(durata || "").replace(" settimane", " sett.").replace(" + 1 scarico", " +1 scarico")}</span>
                </div>
                <div style={{ fontSize: 10, color: "#71717A", fontWeight: 600, marginTop: 2 }}>{p.livello}</div>
              </div>
            </button>
          );
        };
        return (
        <div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 23, fontWeight: 600, letterSpacing: 0.3, color: "#CFEF32", marginBottom: 4 }}>Protocolli classici</div>
          <div style={{ fontSize: 13, color: "#A1A1AA", marginBottom: 16, lineHeight: 1.6 }}>
            Fasi progressive · 3-4 giorni/sett
          </div>

          <div style={{ background: "rgba(207,240,50,0.06)", border: "1px solid rgba(207,240,50,0.3)", borderRadius: 10, padding: "10px 12px", marginBottom: 16 }}>
            <div style={{ fontSize: 10, fontWeight: 800, color: "#a8c22c", letterSpacing: 0.5, marginBottom: 6 }}>PERCORSO CONSIGLIATO</div>
            <div style={{ fontSize: 11.5, color: "#ddd", lineHeight: 1.6 }}>1. Adattamento → 2. Forza → 3. Ipertrofia → 4. Definizione — puoi iniziare da dove preferisci</div>
          </div>

          {FASI_ORDINE.map((fase) => {
            // Una card per famiglia: le varianti "_3gg" stanno sotto il loro capofamiglia
            const gruppo = (protocolliPerFase()[fase] || []).filter(p => !p.id.endsWith("_3gg"));
            if (!gruppo.length) return null;
            const colore = FASE_COLORE[fase] || "#A1A1AA";
            return (
              <div key={fase}>
                <div style={{ fontSize: 10, fontWeight: 800, color: "#71717A", letterSpacing: 0.6, textTransform: "uppercase", margin: "0 0 6px 2px" }}>{fase}</div>
                <div style={{ display: "grid", gridTemplateColumns: gruppo.length === 1 ? "1fr" : "1fr 1fr", gap: 8, marginBottom: 14 }}>
                  {gruppo.map((p) => cardClassico(p, colore))}
                </div>
              </div>
            );
          })}
          <button onClick={() => setStep("tipo")}
            style={{ marginTop: 8, background: "none", border: "none", color: "#71717A", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
            ← Indietro
          </button>
        </div>
        );
      })()}

      {/* ── Step 2: giorni (con WeekPicker visuale) ── */}
      {step === 2 && proto && (
        <div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 23, fontWeight: 600, letterSpacing: 0.3, color: "#CFEF32", marginBottom: 4 }}>{proto.nome}</div>
          <div style={{ fontSize: 12, color: "#A1A1AA", marginBottom: 18, lineHeight: 1.5 }}>{proto.descrizione}</div>

          {opzioniGiorni(protocolloSceltoId || "2").length > 1 && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 13, color: "#ccc", fontWeight: 700, marginBottom: 10 }}>Giorni a settimana</div>
              <div style={{ display: "flex", gap: 10 }}>
                {opzioniGiorni(protocolloSceltoId || "2").map(n => (
                  <button key={n} onClick={() => { setNumGiorni(n); setGiorniSett([]); }}
                    style={{ flex: 1, padding: "12px", borderRadius: 10, border: `1px solid ${numGiorni === n ? "#CFEF32" : "#3A3A40"}`, background: numGiorni === n ? "rgba(207,240,50,0.12)" : "#242428", color: numGiorni === n ? "#CFEF32" : "#aaa", fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
                    {n} giorni
                  </button>
                ))}
              </div>
            </div>
          )}

          <div style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 }}>
              <span style={{ fontSize: 13, color: "#ccc", fontWeight: 700 }}>Quali giorni ti alleni?</span>
              <span style={{ fontSize: 12, color: giorniSett.length === maxGiorni ? "#CFEF32" : "#71717A", fontWeight: 700 }}>
                {giorniSett.length}/{maxGiorni}
              </span>
            </div>
            <WeekPicker selected={giorniSett} max={maxGiorni} onChange={toggleGiorno} />
            {giorniSett.length > 0 && (
              <div style={{ marginTop: 10, fontSize: 12, color: "#71717A" }}>
                {giorniSett.join(" · ")}
              </div>
            )}
          </div>

          {errore && <div style={{ color: "#F85149", fontSize: 12, marginBottom: 10 }}>{errore}</div>}

          <div style={{ fontSize: 12, color: "#555", marginBottom: 20 }}>
            Attrezzatura: bilanciere e manubri.
          </div>

          <button onClick={avvia} disabled={giorniSett.length !== maxGiorni}
            style={{ width: "100%", background: giorniSett.length === maxGiorni ? "#CFEF32" : "#222226", color: giorniSett.length === maxGiorni ? "#242428" : "#555", border: "none", borderRadius: 12, padding: "14px", fontWeight: 800, fontSize: 15, cursor: giorniSett.length === maxGiorni ? "pointer" : "default", fontFamily: "inherit" }}>
            Avvia protocollo →
          </button>
          <button onClick={() => setStep(1)}
            style={{ marginTop: 12, width: "100%", background: "none", border: "none", color: "#71717A", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
            ← Indietro
          </button>
        </div>
      )}
    </div>
  );
}
