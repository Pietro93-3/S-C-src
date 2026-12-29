// ─── LIBRERIA ESERCIZI ────────────────────────────────────────────────────────
// Vista consultabile di tutti gli esercizi: libreria standard per categoria +
// sezione "I tuoi esercizi" per quelli personalizzati (salvati in localStorage).
import { nomeEn, chiaveNome, corrisponde } from "../lib/nomiEsercizi.js";
import { useState, useRef, useEffect, useMemo } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { useCustomExercises } from "../lib/useCustomExercises.js";
import { EXERCISE_LIBRARY, EXERCISE_CATEGORIES, GROUP_COLORS, EXERCISE_GROUP } from "../data/exercises.jsx";
import { CARDIO_TYPES, bozzaDi } from "../data/cardio.js";
import { COND_WORKOUTS } from "../data/conditioning.js";
import { useAggiungiCircuito } from "../components/useAggiungiCircuito.js";
import { cardioIconMap } from "../components/icons.jsx";
import { VersionePicker } from "../components/VersionePicker.jsx";
import { versioni } from "../lib/versioni.js";
import { soliti } from "../lib/soliti.js";
import { oggiChiave } from "../lib/dateKeys.js";

const COLORE_AEROBICA = "#CFEF32";

const GROUP_LABELS = { Legs: "Gambe", Chest: "Petto", Back: "Schiena", Shoulders: "Spalle", Arms: "Braccia", Core: "Addome" };
const GROUP_OPTIONS = ["Legs", "Chest", "Back", "Shoulders", "Arms", "Core"];

const DOT = ({ group }) => (
  <span style={{
    width: 7, height: 7, borderRadius: "50%", flexShrink: 0, display: "inline-block",
    background: GROUP_COLORS[group] || "#555", marginRight: 8,
  }} />
);

function ExerciseRow({ name, group, onRemove, selezione, scelto, onTocca }) {
  const [conferm, setConferm] = useState(false);

  // In selezione la riga intera è il bersaglio del tocco: più facile da centrare
  // di una casella piccola, e l'eliminazione resta disponibile a lato.
  if (selezione) {
    return (
      <div style={{ display: "flex", alignItems: "center", borderBottom: "1px solid #1C1C1F" }}>
        <button onClick={() => onTocca(name)}
          style={{ flex: 1, display: "flex", alignItems: "center", gap: 2, padding: "11px 0", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left", minWidth: 0 }}>
          <span style={{
            width: 19, height: 19, borderRadius: selezione === "multi" ? 5 : "50%", flexShrink: 0, marginRight: 10,
            border: `1.5px solid ${scelto ? "#CFEF32" : "#3A3A40"}`, background: scelto ? "#CFEF32" : "transparent",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#1a1a00", fontSize: 13, fontWeight: 700, lineHeight: 1,
          }}>{scelto ? "✓" : ""}</span>
          <DOT group={group} />
          <span style={{ flex: 1, fontSize: 15, color: scelto ? "#F2F3F5" : "#F2F3F5", minWidth: 0 }}>{nomeEn(name)}</span>
        </button>
        {onRemove && (
          conferm
            ? <>
                <button onClick={onRemove} style={BTN_RED}>Elimina</button>
                <button onClick={() => setConferm(false)} style={BTN_GHOST}>No</button>
              </>
            : <button onClick={() => setConferm(true)} style={BTN_GHOST}>✕</button>
        )}
      </div>
    );
  }

  return (
    <div style={{ display: "flex", alignItems: "center", padding: "9px 0", borderBottom: "1px solid #1C1C1F" }}>
      <DOT group={group} />
      <span style={{ flex: 1, fontSize: 13, color: "#F2F3F5" }}>{nomeEn(name)}</span>
      {onRemove && (
        conferm
          ? <>
              <button onClick={onRemove} style={BTN_RED}>Elimina</button>
              <button onClick={() => setConferm(false)} style={BTN_GHOST}>No</button>
            </>
          : <button onClick={() => setConferm(true)} style={BTN_GHOST}>✕</button>
      )}
    </div>
  );
}

const BTN_RED   = { background: "#F85149", color: "#F2F3F5", border: "none", borderRadius: 6, fontSize: 13, fontWeight: 700, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit", marginLeft: 6 };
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
      <div style={{ fontSize: 13, fontWeight: 700, color: "#CFEF32", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 10 }}>I tuoi esercizi</div>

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
        ? custom.map(e => <ExerciseRow key={e.name} name={e.name} group={e.group} onRemove={() => onRemove(e.name)}
            selezione={selezione} scelto={scelti?.includes(e.name)} onTocca={onTocca} />)
        : <div style={{ fontSize: 13, color: "#8B9199", paddingTop: 4 }}>Nessun esercizio aggiunto. Scrivine uno sopra e premi +.</div>
      }
    </div>
  );
}

function CategorySection({ cat, items, gruppo, selezione, scelti, onTocca }) {
  if (!items.length) return null;
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: "#8B9199", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 4, paddingBottom: 4, borderBottom: "1px solid #1C1C1F" }}>
        {cat}
      </div>
      {items.map(name => (
        <ExerciseRow key={name} name={name} group={gruppo || EXERCISE_GROUP[name]}
          selezione={selezione} scelto={scelti?.includes(name)} onTocca={onTocca} />
      ))}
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
            <span style={{ fontSize: 13, color: "#8B9199" }}>{t.montagna ? "luogo · " : ""}durata{t.montagna ? " · dislivello" : t.hasDist && !t.kmFacoltativi ? " · distanza" : ""}</span>
          </button>
        );
      })}
    </div>
  );
}

// Tab per gruppo muscolare + Aerobica + "I miei". La ricerca (sopra le tab) è globale.
const EX_TABS = [
  ...GROUP_OPTIONS.map(g => ({ id: g, label: GROUP_LABELS[g], colore: GROUP_COLORS[g] })),
  { id: "aerobica", label: "Aerobica", colore: COLORE_AEROBICA },
  { id: "mine", label: "I miei", colore: "#CFEF32" },
];

export function ExercisesView({ selezione = null, onConferma, onChiudi, dkey = null, soloPesi = false }) {
  const { setCardioDraft, setCardioModal, selectedDay, todayKeyNow, sessions } = useAppContext();
  const aggiungiCircuito = useAggiungiCircuito();
  const [scelti, setScelti] = useState([]);
  const inSelezione = selezione === "multi" || selezione === "singola";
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
  const ql = q.trim().toLowerCase();
  const [tab, setTab] = useState(() => {
    try { return localStorage.getItem("pb_ex_tab") || "Legs"; } catch { return "Legs"; }
  });
  const cambiaTab = (t) => { setTab(t); try { localStorage.setItem("pb_ex_tab", t); } catch { /* no-op */ } };
  // In sostituzione la scheda Aerobica non esiste: se era l'ultima aperta si
  // ricade sul primo gruppo, invece di mostrare una lista vuota.
  const tabEff = tab === "aerobica" && !conAerobica ? "Legs" : tab;

  const cbiTrovati = ql && scegliCbi ? CBI.filter(c => `${c.nome} ${c.cerca || ""} ${c.workout.nome}`.toLowerCase().includes(ql)) : [];
  const mieiTrovati = ql ? customExercises.filter(e => corrisponde(e.name, ql)) : [];
  const totalVisible = ql
    ? cbiTrovati.length + mieiTrovati.length + Object.values(EXERCISE_CATEGORIES).flat().filter(n => corrisponde(n, ql)).length
    : null;

  return (
    <div style={{ padding: "16px 0 32px" }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 4 }}>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 600, letterSpacing: 0.3, color: "#CFEF32", flex: 1 }}>Esercizi</div>
        {inSelezione && (
          <button onClick={onChiudi} aria-label="Chiudi"
            style={{ background: "transparent", border: "1px solid #3A3A40", borderRadius: 8, color: "#A3A9B1", fontSize: 13, padding: "5px 11px", cursor: "pointer", fontFamily: "inherit", flexShrink: 0 }}>
            Annulla
          </button>
        )}
      </div>
      <div style={{ fontSize: 13, color: "#A3A9B1", lineHeight: 1.5, marginBottom: 16 }}>
        {selezione === "multi"
          ? (soloPesi ? "Tocca gli esercizi della seduta: puoi sceglierne quanti vuoi." : "Tocca gli esercizi da aggiungere al diario: puoi sceglierne quanti vuoi.")
          : selezione === "singola"
            ? "Tocca l'esercizio con cui sostituire quello attuale."
            : "Libreria completa e i tuoi esercizi personalizzati."}
      </div>

      {/* Cerca — globale, sopra le tab */}
      <div style={{ position: "relative", marginBottom: 14 }}>
        <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#8B9199", fontSize: 15, pointerEvents: "none" }}>⌕</span>
        <input
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="Cerca in tutta la libreria…"
          style={{ width: "100%", background: "#141416", border: "1px solid #2A2A2E", borderRadius: 10, color: "#F2F3F5", fontSize: 15, padding: "10px 12px 10px 32px", fontFamily: "inherit", boxSizing: "border-box" }}
        />
        {q && (
          <button onClick={() => setQ("")}
            style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", color: "#8B9199", fontSize: 15, cursor: "pointer", padding: 0, lineHeight: 1 }}>
            ✕
          </button>
        )}
      </div>

      {/* Tab per gruppo muscolare (nascoste durante la ricerca, che è globale) */}
      {!ql && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
          {EX_TABS.filter(t => conAerobica || t.id !== "aerobica").map(t => {
            const sel = tabEff === t.id;
            return (
              <button key={t.id} onClick={() => cambiaTab(t.id)}
                style={{ flex: "1 1 auto", padding: "8px 10px", borderRadius: 20, border: `1.5px solid ${sel ? t.colore : "#2A2A2E"}`, background: sel ? `${t.colore}1F` : "transparent", color: sel ? t.colore : "#8B9199", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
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
            {totalVisible} {totalVisible === 1 ? "risultato" : "risultati"}
          </div>
          {cbiTrovati.map(c => <RigaCbi key={c.id} cbi={c} onScegli={scegliCbi} />)}
          {mieiTrovati.map(e => <ExerciseRow key={e.name} name={e.name} group={e.group} selezione={selezione} scelto={scelti?.includes(e.name)} onTocca={tocca} />)}
          {Object.entries(EXERCISE_CATEGORIES).map(([cat, exs]) => (
            <CategorySection key={cat} cat={cat} items={exs.filter(n => corrisponde(n, ql))}
              selezione={selezione} scelti={scelti} onTocca={tocca} />
          ))}
        </>
      ) : tabEff === "aerobica" ? (
        <ListaAerobica onScegli={scegliAerobica} onCbi={scegliCbi} />
      ) : tabEff === "mine" ? (
        <MyExercises custom={customExercises} onAdd={addCustomExercise} onRemove={removeCustomExercise}
          selezione={selezione} scelti={scelti} onTocca={tocca} />
      ) : (
        // Un gruppo muscolare: sotto-categorie con i soli esercizi di quel gruppo
        <>
          <CategorySection cat="I tuoi soliti" items={tuoi[tabEff] || []} gruppo={tabEff}
            selezione={selezione} scelti={scelti} onTocca={tocca} />
          {Object.entries(EXERCISE_CATEGORIES).map(([cat, exs]) => (
            <CategorySection key={cat} cat={cat} items={exs.filter(n => EXERCISE_GROUP[n] === tabEff)}
              selezione={selezione} scelti={scelti} onTocca={tocca} />
          ))}
        </>
      )}


      {/* In scelta multipla la conferma resta ancorata in basso: scorrendo una
          libreria lunga il pulsante deve restare a portata di pollice. */}
      {selezione === "multi" && (
        <>
          <div style={{ height: 76 }} />
          <div style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 60, background: "#0A0A0B", borderTop: "1px solid #2A2A2E", padding: "12px 16px calc(12px + env(safe-area-inset-bottom, 0px))" }}>
            <div style={{ maxWidth: 480, margin: "0 auto" }}>
              <button onClick={() => scelti.length && onConferma?.(scelti)} disabled={!scelti.length}
                style={{ width: "100%", background: scelti.length ? "#CFEF32" : "#222226", color: scelti.length ? "#1a1a00" : "#8B9199", border: "none", borderRadius: 10, padding: "13px", fontWeight: 700, fontSize: 15, cursor: scelti.length ? "pointer" : "default", fontFamily: "inherit" }}>
                {scelti.length === 0 ? "Seleziona gli esercizi"
                  : scelti.length === 1 ? "Aggiungi 1 esercizio"
                  : `Aggiungi ${scelti.length} esercizi`}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
