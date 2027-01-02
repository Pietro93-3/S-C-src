// ─── UN GIORNO SENZA ALLENAMENTO ──────────────────────────────────────────────
// Il riposo è parte del programma, non una pagina da riempire: la luna, una riga
// su cosa arriva dopo (si tocca e si apre), e i tasti per aggiungere piccoli.
import { useAppContext } from "../store/AppContext.jsx";
import { ui } from "../lib/tokens.js";
import { groupLabel, GROUP_COLORS } from "../data/exercises.jsx";
import { testoEn } from "../lib/nomiEsercizi.js";
import { oggiChiave } from "../lib/dateKeys.js";
import { prossimaSeduta } from "../lib/prossimaSeduta.js";
import { Luna } from "./Luna.jsx";
import { TastiGiorno } from "./TastiGiorno.jsx";

export function GiornoVuoto({ dkey }) {
  const { sessions, testProgrammati, selectedDay, setSelectedDay } = useAppContext();
  const poi = prossimaSeduta(sessions, dkey, undefined, testoEn, testProgrammati);
  const gruppi = poi ? sessions[poi.chiave]?.groups || [] : [];
  return (
    <div style={{ textAlign: "center", paddingTop: 20 }}>
      <Luna dkey={dkey} attiva={dkey === selectedDay} />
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
      <TastiGiorno dkey={dkey} style={{ marginTop: 18 }} />
    </div>
  );
}
