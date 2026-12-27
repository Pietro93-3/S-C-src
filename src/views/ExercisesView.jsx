// ─── LIBRERIA ESERCIZI ────────────────────────────────────────────────────────
// Vista consultabile di tutti gli esercizi: libreria standard per categoria +
// sezione "I tuoi esercizi" per quelli personalizzati (salvati in localStorage).
import { nomeEn, corrisponde } from "../lib/nomiEsercizi.js";
import { useState, useRef } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { useCustomExercises } from "../lib/useCustomExercises.js";
import { EXERCISE_CATEGORIES, GROUP_COLORS, EXERCISE_GROUP } from "../data/exercises.jsx";
import { CARDIO_TYPES, BOZZA_CARDIO } from "../data/cardio.js";
import { COND_WORKOUTS } from "../data/conditioning.js";
import { eAfterburner } from "../lib/afterburner.js";
import { cardioIconMap } from "../components/icons.jsx";
import { VersionePicker } from "../components/VersionePicker.jsx";

const COLORE_AEROBICA = "#2DD4BF";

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
            color: "#1a1a00", fontSize: 13, fontWeight: 900, lineHeight: 1,
          }}>{scelto ? "✓" : ""}</span>
          <DOT group={group} />
          <span style={{ flex: 1, fontSize: 14, color: scelto ? "#fff" : "#ddd", minWidth: 0 }}>{nomeEn(name)}</span>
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
      <span style={{ flex: 1, fontSize: 13, color: "#ddd" }}>{nomeEn(name)}</span>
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

const BTN_RED   = { background: "#F85149", color: "#fff", border: "none", borderRadius: 6, fontSize: 11, fontWeight: 700, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit", marginLeft: 6 };
const BTN_GHOST = { background: "transparent", color: "#71717A", border: "1px solid #3A3A40", borderRadius: 6, fontSize: 11, fontWeight: 700, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit", marginLeft: 6 };

function MyExercises({ custom, onAdd, onRemove, selezione, scelti, onTocca }) {
  const [nome, setNome] = useState("");
  const [gruppo, setGruppo] = useState("Legs");
  const inputRef = useRef(null);

  const handleAdd = () => {
    const t = nome.trim();
    if (!t) return;
    onAdd(t, gruppo);
    setNome("");
    inputRef.current?.focus();
  };

  return (
    <div style={{ background: "#141416", border: "1px solid #2A2A2E", borderRadius: 12, padding: "14px 14px", marginBottom: 16 }}>
      <div style={{ fontSize: 11, fontWeight: 800, color: "#CFEF32", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 10 }}>I tuoi esercizi</div>

      {/* Form aggiunta */}
      <div style={{ display: "flex", gap: 6, marginBottom: custom.length ? 12 : 0 }}>
        <input
          ref={inputRef}
          value={nome}
          onChange={e => setNome(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleAdd()}
          placeholder="Nome esercizio…"
          style={{ flex: 1, minWidth: 0, background: "#0A0A0B", border: "1px solid #3A3A40", borderRadius: 8, color: "#fff", fontSize: 13, padding: "8px 10px", fontFamily: "inherit" }}
        />
        <select
          value={gruppo}
          onChange={e => setGruppo(e.target.value)}
          style={{ maxWidth: 96, flexShrink: 0, background: "#0A0A0B", border: "1px solid #3A3A40", borderRadius: 8, color: "#aaa", fontSize: 12, padding: "8px 8px", fontFamily: "inherit", cursor: "pointer" }}
        >
          {GROUP_OPTIONS.map(g => <option key={g} value={g}>{GROUP_LABELS[g]}</option>)}
        </select>
        <button onClick={handleAdd}
          style={{ background: "#CFEF32", color: "#242428", border: "none", borderRadius: 8, fontSize: 13, fontWeight: 800, padding: "8px 14px", cursor: "pointer", fontFamily: "inherit", flexShrink: 0 }}>
          +
        </button>
      </div>

      {custom.length > 0
        ? custom.map(e => <ExerciseRow key={e.name} name={e.name} group={e.group} onRemove={() => onRemove(e.name)}
            selezione={selezione} scelto={scelti?.includes(e.name)} onTocca={onTocca} />)
        : <div style={{ fontSize: 12, color: "#3A3A40", paddingTop: 4 }}>Nessun esercizio aggiunto. Scrivine uno sopra e premi +.</div>
      }
    </div>
  );
}

function CategorySection({ cat, items, selezione, scelti, onTocca }) {
  if (!items.length) return null;
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 10, fontWeight: 800, color: "#71717A", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 4, paddingBottom: 4, borderBottom: "1px solid #1C1C1F" }}>
        {cat}
      </div>
      {items.map(name => (
        <ExerciseRow key={name} name={name} group={EXERCISE_GROUP[name]}
          selezione={selezione} scelto={scelti?.includes(name)} onTocca={onTocca} />
      ))}
    </div>
  );
}

// Le attività aerobiche stanno qui perché il gesto è lo stesso degli esercizi:
// "aggiungo qualcosa a questa giornata". Il catalogo di cosa fare vive invece in
// Condizionamento. Una alla volta: durata e distanza valgono per una attività
// singola, quindi il tocco apre subito il modulo invece di spuntare una casella.
const AFTERBURNER = COND_WORKOUTS.find(w => eAfterburner({ nome: w.nome, condData: { condId: w.id } }));

// Afterburner è l'unico circuito che sta anche qui: è cardio, ma con una versione
// da scegliere al posto di durata e distanza.
function RigaAfterburner({ onScegli }) {
  const [sceglie, setSceglie] = useState(false);
  const Ic = cardioIconMap[CARDIO_TYPES.find(t => t.id === "ellittica")?.icon];
  return (
    <div style={{ borderBottom: "1px solid #1C1C1F", paddingBottom: sceglie ? 14 : 0 }}>
      <button onClick={() => setSceglie(v => !v)} aria-expanded={sceglie}
        style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "12px 0", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
        {Ic ? <Ic size={17} color={COLORE_AEROBICA} /> : null}
        <span style={{ flex: 1, fontSize: 14, color: "#ddd" }}>Afterburner</span>
        <span style={{ fontSize: 11.5, color: "#8b8b93" }}>Zona 2 · sprint</span>
      </button>
      {sceglie && <VersionePicker workout={AFTERBURNER} onSelect={onScegli} onCancel={() => setSceglie(false)} />}
    </div>
  );
}

function ListaAerobica({ onScegli, onAfterburner }) {
  return (
    <div style={{ marginBottom: 18 }}>
      {onAfterburner && <RigaAfterburner onScegli={onAfterburner} />}
      {CARDIO_TYPES.map(t => {
        const Ic = cardioIconMap[t.icon];
        return (
          <button key={t.id} onClick={() => onScegli(t.id)}
            style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "12px 0", background: "transparent", border: "none", borderBottom: "1px solid #1C1C1F", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
            {Ic ? <Ic size={17} color={COLORE_AEROBICA} /> : null}
            <span style={{ flex: 1, fontSize: 14, color: "#ddd" }}>{t.label}</span>
            <span style={{ fontSize: 11.5, color: "#5f5e5a" }}>durata{t.hasDist ? " · distanza" : ""}</span>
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
  const { setView, setCardioDraft, setCardioModal, addConditioningToDay, selectedDay, todayKeyNow } = useAppContext();
  const [scelti, setScelti] = useState([]);
  const inSelezione = selezione === "multi" || selezione === "singola";
  // Sostituire un esercizio con una corsa non ha senso: la scheda compare solo
  // quando si sta aggiungendo qualcosa alla giornata.
  const conAerobica = selezione !== "singola" && !soloPesi;

  // Gli esercizi già spuntati nelle altre schede entrano anche loro nel diario:
  // chiudere e basta li perdeva.
  const concludi = () => { if (scelti.length) onConferma?.(scelti); else onChiudi?.(); };
  const scegliAerobica = (tipo) => {
    setCardioDraft({ ...BOZZA_CARDIO, tipo });
    setCardioModal({ dkey: dkey || selectedDay || todayKeyNow() });
    concludi();
  };
  const scegliAfterburner = selezione === "multi" && !soloPesi ? (versione) => {
    concludi();
    addConditioningToDay(dkey || selectedDay || todayKeyNow(), AFTERBURNER, versione);
  } : null;

  // In scelta singola il tocco conferma subito: un secondo passaggio sarebbe inutile
  const tocca = (nome) => {
    if (selezione === "singola") { onConferma?.([nome]); return; }
    setScelti(prev => prev.includes(nome) ? prev.filter(n => n !== nome) : [...prev, nome]);
  };
  const { customExercises, addCustomExercise, removeCustomExercise } = useCustomExercises();
  const [q, setQ] = useState("");
  const ql = q.trim().toLowerCase();
  const [tab, setTab] = useState(() => {
    try { return localStorage.getItem("pb_ex_tab") || "Legs"; } catch { return "Legs"; }
  });
  const cambiaTab = (t) => { setTab(t); try { localStorage.setItem("pb_ex_tab", t); } catch { /* no-op */ } };
  // In sostituzione la scheda Aerobica non esiste: se era l'ultima aperta si
  // ricade sul primo gruppo, invece di mostrare una lista vuota.
  const tabEff = tab === "aerobica" && !conAerobica ? "Legs" : tab;

  const trovaAft = !!ql && !!scegliAfterburner && ("afterburner".includes(ql) || ql === "aft");
  const totalVisible = ql
    ? (trovaAft ? 1 : 0) + Object.values(EXERCISE_CATEGORIES).flat().filter(n => corrisponde(n, ql)).length
    : null;

  return (
    <div style={{ padding: "16px 0 32px" }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 4 }}>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 23, fontWeight: 600, letterSpacing: 0.3, color: "#CFEF32", flex: 1 }}>Esercizi</div>
        {inSelezione && (
          <button onClick={onChiudi} aria-label="Chiudi"
            style={{ background: "transparent", border: "1px solid #3A3A40", borderRadius: 8, color: "#A1A1AA", fontSize: 12, padding: "5px 11px", cursor: "pointer", fontFamily: "inherit", flexShrink: 0 }}>
            Annulla
          </button>
        )}
      </div>
      <div style={{ fontSize: 12.5, color: "#A1A1AA", lineHeight: 1.5, marginBottom: 16 }}>
        {selezione === "multi"
          ? (soloPesi ? "Tocca gli esercizi della seduta: puoi sceglierne quanti vuoi." : "Tocca gli esercizi da aggiungere al diario: puoi sceglierne quanti vuoi.")
          : selezione === "singola"
            ? "Tocca l'esercizio con cui sostituire quello attuale."
            : "Libreria completa e i tuoi esercizi personalizzati."}
      </div>

      {/* Cerca — globale, sopra le tab */}
      <div style={{ position: "relative", marginBottom: 14 }}>
        <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#71717A", fontSize: 14, pointerEvents: "none" }}>⌕</span>
        <input
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="Cerca in tutta la libreria…"
          style={{ width: "100%", background: "#141416", border: "1px solid #2A2A2E", borderRadius: 10, color: "#fff", fontSize: 16, padding: "10px 12px 10px 32px", fontFamily: "inherit", boxSizing: "border-box" }}
        />
        {q && (
          <button onClick={() => setQ("")}
            style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", color: "#71717A", fontSize: 16, cursor: "pointer", padding: 0, lineHeight: 1 }}>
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
                style={{ flex: "1 1 auto", padding: "8px 10px", borderRadius: 20, border: `1.5px solid ${sel ? t.colore : "#2A2A2E"}`, background: sel ? `${t.colore}1F` : "transparent", color: sel ? t.colore : "#71717A", fontWeight: 800, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
                {t.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Ricerca globale: risultati su tutta la libreria */}
      {ql ? (
        <>
          <div style={{ fontSize: 11.5, color: "#71717A", marginBottom: 10 }}>
            {totalVisible} {totalVisible === 1 ? "risultato" : "risultati"}
          </div>
          {trovaAft && <RigaAfterburner onScegli={scegliAfterburner} />}
          {Object.entries(EXERCISE_CATEGORIES).map(([cat, exs]) => (
            <CategorySection key={cat} cat={cat} items={exs.filter(n => corrisponde(n, ql))}
              selezione={selezione} scelti={scelti} onTocca={tocca} />
          ))}
        </>
      ) : tabEff === "aerobica" ? (
        <ListaAerobica onScegli={scegliAerobica} onAfterburner={scegliAfterburner} />
      ) : tabEff === "mine" ? (
        <MyExercises custom={customExercises} onAdd={addCustomExercise} onRemove={removeCustomExercise}
          selezione={selezione} scelti={scelti} onTocca={tocca} />
      ) : (
        // Un gruppo muscolare: sotto-categorie con i soli esercizi di quel gruppo
        Object.entries(EXERCISE_CATEGORIES).map(([cat, exs]) => (
          <CategorySection key={cat} cat={cat} items={exs.filter(n => EXERCISE_GROUP[n] === tabEff)}
            selezione={selezione} scelti={scelti} onTocca={tocca} />
        ))
      )}


      {/* In scelta multipla la conferma resta ancorata in basso: scorrendo una
          libreria lunga il pulsante deve restare a portata di pollice. */}
      {selezione === "multi" && (
        <>
          <div style={{ height: 76 }} />
          <div style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 60, background: "#0A0A0B", borderTop: "1px solid #2A2A2E", padding: "12px 16px calc(12px + env(safe-area-inset-bottom, 0px))" }}>
            <div style={{ maxWidth: 480, margin: "0 auto" }}>
              <button onClick={() => scelti.length && onConferma?.(scelti)} disabled={!scelti.length}
                style={{ width: "100%", background: scelti.length ? "#CFEF32" : "#222226", color: scelti.length ? "#1a1a00" : "#555", border: "none", borderRadius: 10, padding: "13px", fontWeight: 800, fontSize: 14, cursor: scelti.length ? "pointer" : "default", fontFamily: "inherit" }}>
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
