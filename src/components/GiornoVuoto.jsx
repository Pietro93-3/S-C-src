// ─── UN GIORNO SENZA ALLENAMENTO ──────────────────────────────────────────────
// Il riposo è parte del programma, non una pagina da riempire: la luna, una riga
// su cosa arriva dopo (si tocca e si apre), e i tasti per aggiungere piccoli.
import { useAppContext } from "../store/AppContext.jsx";
import { ui } from "../lib/tokens.js";
import { groupLabel, GROUP_COLORS } from "../data/exercises.jsx";
import { testoEn } from "../lib/nomiEsercizi.js";
import { oggiChiave } from "../lib/dateKeys.js";
import { prossimaSeduta } from "../lib/prossimaSeduta.js";
import { IconCopy, IconPlus } from "./icons.jsx";

const tasto = { flex: "1 1 auto", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 46, padding: "0 6px", borderRadius: 12, border: "none", background: "#1F2024", color: "#F2F3F5", fontSize: 15, fontWeight: 600, whiteSpace: "nowrap", cursor: "pointer", fontFamily: "inherit" };

function Luna() {
  return (
    <svg width="180" height="180" viewBox="0 0 190 190" aria-hidden="true" style={{ display: "block", margin: "0 auto" }}>
      <circle cx="95" cy="95" r="92" fill="rgba(255,255,255,0.03)" />
      <circle cx="95" cy="95" r="70" fill="rgba(255,255,255,0.04)" />
      <circle cx="95" cy="95" r="48" fill="rgba(207,240,50,0.08)" />
      <path d="M108 118a30 30 0 1 1 4-57 25 25 0 1 0 14 40 30 30 0 0 1-18 17z" fill="#CFEF32" />
      <circle cx="142" cy="58" r="2.4" fill="#A3A9B1" /><circle cx="48" cy="66" r="1.8" fill="#A3A9B1" />
      <circle cx="58" cy="132" r="2.2" fill="#8B9199" /><circle cx="138" cy="126" r="1.6" fill="#8B9199" />
    </svg>
  );
}

export function GiornoVuoto({ dkey, onAggiungi, onCopia }) {
  const { sessions, setSelectedDay } = useAppContext();
  const poi = prossimaSeduta(sessions, dkey, undefined, testoEn);
  const gruppi = poi ? sessions[poi.chiave].groups || [] : [];
  return (
    <div style={{ textAlign: "center", paddingTop: 28 }}>
      <Luna />
      <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1, marginTop: 18 }}>
        {dkey === oggiChiave() ? "Oggi riposi" : "Giorno di riposo"}
      </div>
      {poi && (
        <button onClick={() => setSelectedDay(poi.chiave)}
          style={{ display: "block", width: "100%", minHeight: 44, padding: "8px 0", background: "transparent", border: "none", fontFamily: "inherit", fontSize: 15, color: ui.t2, cursor: "pointer" }}>
          {poi.quando}: {poi.cosa} ›
          {gruppi.length > 0 && (
            <span style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 10px", marginTop: 3, fontSize: 13, fontWeight: 500 }}>
              {gruppi.map(g => <span key={g} style={{ color: GROUP_COLORS[g] || ui.t2 }}>{groupLabel(g)}</span>)}
            </span>
          )}
        </button>
      )}
      <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
        <button onClick={onAggiungi} style={tasto}><span style={{ display: "inline-flex", color: ui.accent }}><IconPlus size={16} /></span>Aggiungi</button>
        <button onClick={onCopia} style={tasto}><span style={{ display: "inline-flex", color: ui.t2 }}><IconCopy size={15} /></span>Copia un giorno</button>
      </div>
    </div>
  );
}
