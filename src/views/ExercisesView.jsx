// ─── LIBRERIA ESERCIZI ────────────────────────────────────────────────────────
// Dove si scelgono gli esercizi: prima i soliti, con l'ultima volta accanto, poi la
// libreria per gruppo a sezioni chiuse, e quelli creati dall'utente.
import { nomeEn, chiaveNome, corrisponde } from "../lib/nomiEsercizi.js";
import { useState, useRef, useEffect, useMemo } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { useCustomExercises } from "../lib/useCustomExercises.js";
import { EXERCISE_LIBRARY, EXERCISE_CATEGORIES, EXERCISE_GROUP } from "../data/exercises.jsx";
import { CARDIO_TYPES, bozzaDi } from "../data/cardio.js";
import { COND_WORKOUTS } from "../data/conditioning.js";
import { useAggiungiCircuito } from "../components/useAggiungiCircuito.js";
import { cardioIconMap, IconChevron, IconTrash } from "../components/icons.jsx";
import { VersionePicker } from "../components/VersionePicker.jsx";
import { versioni } from "../lib/versioni.js";
import { soliti, ultimeVolte } from "../lib/soliti.js";
import { oggiChiave, giorniTra } from "../lib/dateKeys.js";
import { ui, tabularNums } from "../lib/tokens.js";

const COLORE_AEROBICA = "#CFEF32";

const GROUP_LABELS = { Legs: "Gambe", Chest: "Petto", Back: "Schiena", Shoulders: "Spalle", Arms: "Braccia", Core: "Addome" };
const GROUP_OPTIONS = ["Legs", "Chest", "Back", "Shoulders", "Arms", "Core"];

// La riga intera è il bersaglio del tocco. A destra il posto in cui entrerà nel diario.
function ExerciseRow({ name, onRemove, selezione, scelto, onTocca, sotto }) {
  const [conferm, setConferm] = useState(false);
  return (
    <div style={{ display: "flex", alignItems: "center", borderBottom: "1px solid #1C1C1F" }}>
      <button onClick={() => onTocca(name)} aria-pressed={selezione === "multi" ? !!scelto : undefined}
        style={{ flex: 1, display: "flex", alignItems: "center", gap: 10, minHeight: 44, padding: "4px 0", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left", minWidth: 0 }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 15, color: scelto ? ui.accent : ui.t1, fontWeight: scelto ? 600 : 400 }}>{nomeEn(name)}</span>
          {sotto && <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 1, ...tabularNums }}>{sotto}</span>}
        </span>
        {selezione === "multi" && <span aria-hidden="true" style={{ width: 24, height: 24, flexShrink: 0, borderRadius: "50%", background: scelto ? ui.accent : "#1F2024", color: scelto ? "#1A1A00" : ui.t2, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700 }}>{scelto || "+"}</span>}
      </button>
      {onRemove && (
        conferm
          ? <>
              <button onClick={onRemove} style={BTN_RED}>Elimina</button>
              <button onClick={() => setConferm(false)} style={BTN_GHOST}>No</button>
            </>
          : <button onClick={() => setConferm(true)} aria-label={`Elimina ${nomeEn(name)}`} style={{ ...BTN_GHOST, border: "none" }}><IconTrash size={16} /></button>
      )}
    </div>
  );
}

const BTN_RED   = { background: "#F85149", color: "#FFFFFF", border: "none", borderRadius: 6, fontSize: 13, fontWeight: 700, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit", marginLeft: 6 };
const BTN_GHOST = { background: "transparent", color: "#8B9199", border: "1px solid #3A3A40", borderRadius: 6, fontSize: 13, fontWeight: 700, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit", marginLeft: 6 };

function MyExercises({ custom, onAdd, onRemove, selezione, scelti, onTocca }) {
  const [nome, setNome] = useState("");
  const [gruppo, setGruppo] = useState("Legs");
  const [gia, setGia] = useState(null);
  const inputRef = useRef(null);

  const handleAdd = () => {
    const t = nome.trim();
    if (!t) return;
    // "Bench press" scritto a mano è Panca Piana: aggiunto a parte spezzerebbe lo storico in due
    const vero = chiaveNome(t, EXERCISE_LIBRARY);
    if (EXERCISE_LIBRARY.includes(vero)) {
      const preso = selezione && scelti?.includes(vero);
      setGia(`${nomeEn(vero)} c'è già nella libreria${selezione ? (preso ? ", ed è già scelto" : ": l'ho scelto") : ""}.`);
      if (selezione && !preso) onTocca(vero);
    } else { onAdd(t, gruppo); setGia(null); }
    setNome("");
    inputRef.current?.focus();
  };

  return (
    <div style={{ background: "#141416", border: "1px solid #2A2A2E", borderRadius: 12, padding: "14px 14px", marginBottom: 16 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: "#CFEF32", marginBottom: 10 }}>I tuoi esercizi</div>

      {/* Form aggiunta */}
      <div style={{ display: "flex", gap: 6, marginBottom: custom.length ? 12 : 0 }}>
        <input
          ref={inputRef}
          value={nome}
          onChange={e => setNome(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleAdd()}
          placeholder="Nome esercizio…"
          style={{ flex: 1, minWidth: 0, background: "#0A0A0B", border: "1px solid #3A3A40", borderRadius: 8, color: "#F2F3F5", fontSize: 13, padding: "8px 10px", fontFamily: "inherit" }}
        />
        <select
          value={gruppo}
          onChange={e => setGruppo(e.target.value)}
          style={{ maxWidth: 96, flexShrink: 0, background: "#0A0A0B", border: "1px solid #3A3A40", borderRadius: 8, color: "#A3A9B1", fontSize: 13, padding: "8px 8px", fontFamily: "inherit", cursor: "pointer" }}
        >
          {GROUP_OPTIONS.map(g => <option key={g} value={g}>{GROUP_LABELS[g]}</option>)}
        </select>
        <button onClick={handleAdd}
          style={{ background: "#CFEF32", color: "#242428", border: "none", borderRadius: 8, fontSize: 13, fontWeight: 700, padding: "8px 14px", cursor: "pointer", fontFamily: "inherit", flexShrink: 0 }}>
          +
        </button>
      </div>

      {gia && <div role="status" style={{ fontSize: 13, color: "#CFEF32", padding: "10px 0" }}>{gia}</div>}

      {custom.length > 0
        ? custom.map(e => <ExerciseRow key={e.name} name={e.name} onRemove={() => onRemove(e.name)}
            selezione={selezione} scelto={posto(scelti, e.name)} onTocca={onTocca} />)
        : <div style={{ fontSize: 13, color: "#8B9199", paddingTop: 4 }}>Nessun esercizio aggiunto. Scrivine uno sopra e premi +.</div>
      }
    </div>
  );
}

// In che ordine è stato scelto: è l'ordine con cui entra nel diario
const posto = (scelti, nome) => (scelti?.indexOf(nome) + 1) || 0;

// Cercato e non trovato: si crea da qui, dicendo solo che muscolo allena
function CreaEsercizio({ nome, onCrea }) {
  const [aperto, setAperto] = useState(false);
  return (
    <div style={{ padding: "8px 0" }}>
      <button onClick={() => setAperto(true)} style={{ width: "100%", minHeight: 44, border: "1px dashed #3A3D42", borderRadius: 12, background: "transparent", color: ui.accent, fontSize: 15, fontWeight: 600, padding: "8px 12px", cursor: "pointer", fontFamily: "inherit", overflowWrap: "anywhere" }}>Crea «{nome}»</button>
      {aperto && (
        <>
          <div style={{ fontSize: 13, color: ui.t2, margin: "12px 0 8px" }}>Che muscolo allena?</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {GROUP_OPTIONS.map(g => <button key={g} aria-label={`Crea in ${GROUP_LABELS[g]}`} onClick={() => onCrea(g)} style={{ flex: "1 1 30%", height: 44, borderRadius: 12, border: "none", background: "#1F2024", color: ui.t1, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>{GROUP_LABELS[g]}</button>)}
          </div>
        </>
      )}
    </div>
  );
}

function CategorySection({ cat, items, selezione, scelti, onTocca, chiudibile = false, subito = false, sotto }) {
  const [aperta, setAperta] = useState(!chiudibile || subito);
  if (!items.length) return null;
  const presi = items.filter(n => scelti?.includes(n)).length;
  return (
    <div style={{ marginBottom: chiudibile ? 0 : 14 }}>
      {chiudibile ? (
        <button onClick={() => setAperta(v => !v)} aria-expanded={aperta}
          style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 46, padding: 0, background: "transparent", border: "none", borderBottom: "1px solid #1C1C1F", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
          <span style={{ flex: 1, fontSize: 15, fontWeight: 600, color: ui.t1 }}>{cat}</span>
          <span style={{ fontSize: 13, color: presi ? ui.accent : ui.t2 }}>{presi ? `${presi} su ${items.length}` : items.length}</span>
          <span style={{ display: "inline-flex", color: ui.t2, transform: aperta ? "rotate(180deg)" : "none", transition: "transform 0.15s" }}><IconChevron size={13} /></span>
        </button>
      ) : cat && <div style={{ fontSize: 13, fontWeight: 600, color: ui.t2, padding: "4px 0" }}>{cat}</div>}
      {aperta && <div style={{ paddingLeft: chiudibile ? 12 : 0 }}>{items.map(name => (
        <ExerciseRow key={name} name={name} sotto={sotto?.(name)}
          selezione={selezione} scelto={posto(scelti, name)} onTocca={onTocca} />
      ))}</div>}
    </div>
  );
}

// Le attività aerobiche stanno qui perché il gesto è lo stesso degli esercizi:
// "aggiungo qualcosa a questa giornata". Il catalogo di cosa fare vive invece in
// Condizionamento. Una alla volta: durata e distanza valgono per una attività
// singola, quindi il tocco apre subito il modulo invece di spuntare una casella.
// I circuiti a bassa intensità stanno anche qui: sono cardio. Nome e riga sotto sono
// scritti a mano, quelli del catalogo sono sigle o titoli lunghi in maiuscolo.
const CBI = [
  { id: "cbi-4", nome: "Afterburner", sotto: "Zona 2 e poi sprint", tipo: "ellittica", cerca: "aft" },
  { id: "cbi-1", nome: "Cardio LSS", sotto: "Zona 2 costante, 30–120 min", tipo: "ellittica" },
  { id: "cbi-3", nome: "Corsa variabile", sotto: "facile, con qualche allungo, 30–50 min", tipo: "corsa", cerca: "vir" },
  { id: "cbi-2", nome: "Trail run", sotto: "corsa su colline e sterrato", tipo: "corsa" },
  { id: "cbi-5", nome: "Loaded carry", sotto: "camminata con kettlebell o manubri", tipo: "camminata" },
  { id: "cbi-6", nome: "Ruck", sotto: "camminata con zaino o giubbotto zavorrato", tipo: "camminata", cerca: "weight vest hike" },
  { id: "cbi-7", nome: "Spin cadenze", sotto: "spinbike, tre ritmi di pedalata, 45 min", tipo: "cyclette", cerca: "bike cyclette" },
  { id: "cbi-8", nome: "Spin lunga e facile", sotto: "spinbike in Zona 2, 50 min", tipo: "cyclette", cerca: "bike cyclette" },
  { id: "cbi-9", nome: "Spin di recupero", sotto: "spinbike leggerissima, 20 min", tipo: "cyclette", cerca: "bike cyclette" },
].map(c => ({ ...c, workout: COND_WORKOUTS.find(w => w.id === c.id) }));

function RigaCbi({ cbi, onScegli }) {
  const [sceglie, setSceglie] = useState(false);
  const Ic = cardioIconMap[CARDIO_TYPES.find(t => t.id === cbi.tipo)?.icon];
  const unica = versioni(cbi.workout).length === 1;
  // In fondo alla lista la scelta si aprirebbe dietro il pulsante fisso
  const scelta = useRef(null);
  useEffect(() => { if (sceglie) scelta.current?.scrollIntoView?.({ block: "nearest" }); }, [sceglie]);
  return (
    <div style={{ borderBottom: "1px solid #1C1C1F", paddingBottom: sceglie ? 14 : 0 }}>
      <button onClick={() => (unica ? onScegli(cbi.workout, versioni(cbi.workout)[0]) : setSceglie(v => !v))} aria-expanded={unica ? undefined : sceglie}
        style={{ width: "100%", minHeight: 56, display: "flex", alignItems: "center", gap: 12, padding: "8px 0", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
        {Ic ? <Ic size={18} color={COLORE_AEROBICA} /> : null}
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 15, color: "#F2F3F5" }}>{cbi.nome}</span>
          <span style={{ display: "block", fontSize: 13, color: "#A3A9B1", marginTop: 2 }}>{cbi.sotto}</span>
        </span>
      </button>
      {sceglie && (
        <div ref={scelta} style={{ scrollMarginBottom: 100 }}>
          <VersionePicker workout={cbi.workout} onSelect={v => onScegli(cbi.workout, v)} onCancel={() => setSceglie(false)} />
        </div>
      )}
    </div>
  );
}

const titoloLista = { fontSize: 13, fontWeight: 600, color: "#A3A9B1", margin: "6px 0 4px" };

function ListaAerobica({ onScegli, onCbi }) {
  return (
    <div style={{ marginBottom: 18 }}>
      {onCbi && (
        <>
          <h2 style={titoloLista}>Bassa intensità (CBI)</h2>
          {CBI.map(c => <RigaCbi key={c.id} cbi={c} onScegli={onCbi} />)}
          <h2 style={{ ...titoloLista, marginTop: 24 }}>Attività libera</h2>
        </>
      )}
      {CARDIO_TYPES.map(t => {
        const Ic = cardioIconMap[t.icon];
        return (
          <button key={t.id} onClick={() => onScegli(t.id)}
            style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "12px 0", background: "transparent", border: "none", borderBottom: "1px solid #1C1C1F", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
            {Ic ? <Ic size={17} color={COLORE_AEROBICA} /> : null}
            <span style={{ flex: 1, fontSize: 15, color: "#F2F3F5" }}>{t.label}</span>
            <span style={{ fontSize: 13, color: "#8B9199" }}>durata{t.hasDist && !t.kmFacoltativi ? " · distanza" : ""}{t.salita ? " · dislivello" : ""}</span>
          </button>
        );
      })}
    </div>
  );
}

// Tab per gruppo muscolare + Aerobica + "I miei". La ricerca (sopra le tab) è globale.
const EX_TABS = [
  { id: "soliti", label: "Soliti" },
  ...GROUP_OPTIONS.map(g => ({ id: g, label: GROUP_LABELS[g] })),
  { id: "aerobica", label: "Aerobica" },
  { id: "mine", label: "I miei" },
];

export function ExercisesView({ selezione = "multi", onConferma, onChiudi, dkey = null, soloPesi = false }) {
  const { setCardioDraft, setCardioModal, selectedDay, todayKeyNow, sessions } = useAppContext();
  const aggiungiCircuito = useAggiungiCircuito();
  const [scelti, setScelti] = useState([]);
  // Sostituire un esercizio con una corsa non ha senso: la scheda compare solo
  // quando si sta aggiungendo qualcosa alla giornata.
  const conAerobica = selezione !== "singola" && !soloPesi;

  // Gli esercizi già spuntati nelle altre schede entrano anche loro nel diario:
  // chiudere e basta li perdeva.
  const concludi = () => { if (scelti.length) onConferma?.(scelti); else onChiudi?.(); };
  const scegliAerobica = (tipo) => {
    setCardioDraft(bozzaDi(tipo));
    setCardioModal({ dkey: dkey || selectedDay || todayKeyNow() });
    concludi();
  };
  const scegliCbi = selezione === "multi" && !soloPesi ? (workout, versione) => {
    concludi();
    aggiungiCircuito(dkey || selectedDay || todayKeyNow(), workout, versione, scelti.length);
  } : null;

  // In scelta singola il tocco conferma subito: un secondo passaggio sarebbe inutile
  const tocca = (nome) => {
    if (selezione === "singola") { onConferma?.([nome]); return; }
    setScelti(prev => prev.includes(nome) ? prev.filter(n => n !== nome) : [...prev, nome]);
  };
  const { customExercises, addCustomExercise, removeCustomExercise } = useCustomExercises();
  const [q, setQ] = useState("");
  const tuoi = useMemo(() => soliti(sessions, customExercises, oggiChiave()), [sessions, customExercises]);
  const volte = useMemo(() => ultimeVolte(sessions, oggiChiave()), [sessions]);
  const ultima = nome => {
    const v = volte(nome);
    if (!v) return null;
    const g = giorniTra(v.data, oggiChiave()), kg = Number(v.kg) > 0 && `${v.zavorra ? "+" : ""}${String(Number(v.kg)).replace(".", ",")} kg`;
    const fatto = [kg, Number(v.sec) > 0 ? `${v.sec} sec` : v.reps && (kg ? v.reps : `${v.reps} rip.`)].filter(Boolean).join(" × ");
    return `${fatto} · ${g <= 0 ? "oggi" : g === 1 ? "ieri" : `${g} giorni fa`}`;
  };
  const ql = q.trim().toLowerCase();
  const conSoliti = Object.keys(tuoi).length > 0;
  // Per telefono e non nei backup: è solo da dove si riparte
  const [tab, setTab] = useState(() => { try { return localStorage.getItem("sc_scheda_esercizi") || "soliti"; } catch { return "soliti"; } });
  const cambiaTab = (t) => { setTab(t); try { localStorage.setItem("sc_scheda_esercizi", t); } catch { /* no-op */ } };
  // In sostituzione la scheda Aerobica non esiste: se era l'ultima aperta si
  // ricade sul primo gruppo, invece di mostrare una lista vuota.
  const tabEff = (tab === "aerobica" && !conAerobica) || (tab === "soliti" && !conSoliti) ? "Legs" : tab;

  const cbiTrovati = ql && scegliCbi ? CBI.filter(c => `${c.nome} ${c.cerca || ""} ${c.workout.nome}`.toLowerCase().includes(ql)) : [];
  const mieiTrovati = ql ? customExercises.filter(e => corrisponde(e.name, ql)) : [];
  // "Bench press" scritto a mano è Panca Piana: crearlo a parte spezzerebbe lo storico in due
  const esiste = ql.length < 3 || EXERCISE_LIBRARY.includes(chiaveNome(q.trim(), EXERCISE_LIBRARY)) || customExercises.some(e => e.name.toLowerCase() === ql);
  const totalVisible = ql
    ? cbiTrovati.length + mieiTrovati.length + Object.values(EXERCISE_CATEGORIES).flat().filter(n => corrisponde(n, ql)).length
    : null;

  return (
    <div style={{ padding: "16px 0 32px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 10 }}>
        <div style={{ position: "relative", flex: 1 }}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={{ position: "absolute", left: 12, top: 14, pointerEvents: "none" }}><circle cx="7" cy="7" r="4.6" fill="none" stroke="#8B9199" strokeWidth="1.6" /><path d="M10.6 10.6L14 14" stroke="#8B9199" strokeWidth="1.6" strokeLinecap="round" /></svg>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder={selezione === "singola" ? "Cerca il sostituto" : "Cerca un esercizio"} aria-label="Cerca un esercizio"
            style={{ width: "100%", height: 44, background: "#17181C", border: "none", borderRadius: 12, color: "#F2F3F5", fontSize: 15, padding: "0 40px 0 36px", fontFamily: "inherit", boxSizing: "border-box" }} />
          {q && <button onClick={() => setQ("")} aria-label="Cancella la ricerca" style={{ position: "absolute", right: 0, top: 0, width: 44, height: 44, background: "transparent", border: "none", color: "#8B9199", fontSize: 15, cursor: "pointer", padding: 0 }}>✕</button>}
        </div>
        <button onClick={onChiudi} style={{ height: 44, padding: "0 2px 0 10px", background: "transparent", border: "none", color: "#A3A9B1", fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>Annulla</button>
      </div>

      {/* Tab per gruppo muscolare (nascoste durante la ricerca, che è globale) */}
      {!ql && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
          {EX_TABS.filter(t => (conAerobica || t.id !== "aerobica") && (conSoliti || t.id !== "soliti")).map(t => {
            const sel = tabEff === t.id;
            return (
              <button key={t.id} onClick={() => cambiaTab(t.id)} aria-pressed={sel}
                style={{ flex: "1 1 auto", height: 34, padding: "0 10px", borderRadius: 999, border: "none", background: sel ? "#CFEF32" : "#1F2024", color: sel ? "#1A1A00" : "#A3A9B1", fontWeight: 600, fontSize: 13, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
                {t.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Ricerca globale: risultati su tutta la libreria */}
      {ql ? (
        <>
          <div style={{ fontSize: 13, color: "#8B9199", marginBottom: 10 }}>
            {totalVisible === 0 ? "Nessun risultato" : `${totalVisible} ${totalVisible === 1 ? "risultato" : "risultati"}`}
          </div>
          {cbiTrovati.map(c => <RigaCbi key={c.id} cbi={c} onScegli={scegliCbi} />)}
          {mieiTrovati.map(e => <ExerciseRow key={e.name} name={e.name} selezione={selezione} scelto={posto(scelti, e.name)} onTocca={tocca} sotto={ultima(e.name)} />)}
          {Object.entries(EXERCISE_CATEGORIES).map(([cat, exs]) => (
            <CategorySection key={cat} cat={cat} items={exs.filter(n => corrisponde(n, ql))} sotto={ultima}
              selezione={selezione} scelti={scelti} onTocca={tocca} />
          ))}
          {!esiste && <CreaEsercizio key={ql} nome={q.trim()} onCrea={g => { addCustomExercise(q.trim(), g); setQ(""); tocca(q.trim()); }} />}
        </>
      ) : tabEff === "soliti" ? (
        GROUP_OPTIONS.filter(g => tuoi[g]?.length).map(g => <CategorySection key={g} cat={GROUP_LABELS[g]} items={tuoi[g]} sotto={ultima} selezione={selezione} scelti={scelti} onTocca={tocca} />)
      ) : tabEff === "aerobica" ? (
        <ListaAerobica onScegli={scegliAerobica} onCbi={scegliCbi} />
      ) : tabEff === "mine" ? (
        <MyExercises custom={customExercises} onAdd={addCustomExercise} onRemove={n => { removeCustomExercise(n); setScelti(p => p.filter(x => x !== n)); }}
          selezione={selezione} scelti={scelti} onTocca={tocca} />
      ) : (
        // Un gruppo muscolare: sotto-categorie con i soli esercizi di quel gruppo
        <>
          <CategorySection items={tuoi[tabEff] || []} sotto={ultima}
            selezione={selezione} scelti={scelti} onTocca={tocca} />
          {(sez => sez.map(([cat, exs], i) => (
            <CategorySection key={`${tabEff}-${cat}`} cat={cat} chiudibile={sez.length > 1} subito={i === 0 && !tuoi[tabEff]} items={exs} selezione={selezione} scelti={scelti} onTocca={tocca} />
          )))(Object.entries(EXERCISE_CATEGORIES).map(([cat, exs]) => [cat, exs.filter(n => EXERCISE_GROUP[n] === tabEff && !(tuoi[tabEff] || []).includes(n))]).filter(([, exs]) => exs.length))}
        </>
      )}


      {/* In scelta multipla la conferma resta ancorata in basso: scorrendo una
          libreria lunga il pulsante deve restare a portata di pollice. */}
      {selezione === "multi" && scelti.length > 0 && (
        <>
          <div style={{ height: 76 }} />
          <div style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 60, background: "#0A0A0B", borderTop: "1px solid #2A2A2E", padding: "12px 16px calc(12px + env(safe-area-inset-bottom, 0px))" }}>
            <div style={{ maxWidth: 480, margin: "0 auto" }}>
              <div style={{ fontSize: 13, color: ui.t2, marginBottom: 9, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{scelti.map(nomeEn).join(", ")}</div>
              <button onClick={() => scelti.length && onConferma?.(scelti)} disabled={!scelti.length}
                style={{ width: "100%", background: scelti.length ? "#CFEF32" : "#222226", color: scelti.length ? "#1a1a00" : "#8B9199", border: "none", borderRadius: 10, padding: "13px", fontWeight: 700, fontSize: 15, cursor: scelti.length ? "pointer" : "default", fontFamily: "inherit" }}>
                {scelti.length === 1 ? "Aggiungi 1 esercizio"
                  : `Aggiungi ${scelti.length} esercizi`}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
