// ─── SOSPENDI / RIPRENDI (protocolli ibridi) ──────────────────────────────────
// Sospende un protocollo segnando la data; alla ripresa tutte le sessioni future
// del protocollo slittano in avanti dei giorni di pausa, così si riprende
// esattamente da dove si era interrotto (anche la settimana corrente).
import { useAppContext } from "../store/AppContext.jsx";

const addDays = (key, n) => {
  const d = new Date(key + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

export function SospendiRiprendi({ state, setState, tipi }) {
  const { setSessions } = useAppContext();
  if (!state) return null;
  const oggi = new Date().toISOString().slice(0, 10);

  const sospendi = () => setState({ ...state, sospesoDal: oggi });

  const giorniPausa = state.sospesoDal
    ? Math.max(0, Math.round((new Date(oggi + "T12:00:00") - new Date(state.sospesoDal + "T12:00:00")) / 86400000))
    : 0;

  const riprendi = () => {
    if (giorniPausa > 0) {
      setSessions(prev => {
        const next = { ...prev };
        // Dal più lontano al più vicino, così lo slittamento non sovrascrive
        // una sessione non ancora spostata
        Object.keys(prev)
          .filter(k => k >= state.sospesoDal && tipi.includes(prev[k]?.tipoHybrid))
          .sort().reverse()
          .forEach(k => { next[addDays(k, giorniPausa)] = prev[k]; delete next[k]; });
        return next;
      });
    }
    const s = { ...state, startDate: state.startDate ? addDays(state.startDate, giorniPausa) : state.startDate };
    delete s.sospesoDal;
    setState(s);
  };

  return state.sospesoDal ? (
    <div style={{ marginTop: 10 }}>
      <div style={{ fontSize: 11.5, color: "#F0883E", fontWeight: 700, marginBottom: 6, textAlign: "center" }}>
        In pausa dal {state.sospesoDal.split("-").reverse().join("/")}
      </div>
      <button onClick={riprendi}
        style={{ width: "100%", background: "rgba(207,240,50,0.1)", border: "1px solid rgba(207,240,50,0.4)", borderRadius: 10, padding: "12px", color: "#CFEF32", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
        Riprendi da dove eri{giorniPausa > 0 ? ` — le sessioni slittano di ${giorniPausa} giorn${giorniPausa === 1 ? "o" : "i"}` : ""}
      </button>
    </div>
  ) : (
    <button onClick={sospendi}
      style={{ width: "100%", marginTop: 10, background: "transparent", border: "1px solid rgba(240,136,62,0.35)", borderRadius: 10, padding: "12px", color: "#F0883E", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
      Sospendi — riprenderai da dove sei
    </button>
  );
}
