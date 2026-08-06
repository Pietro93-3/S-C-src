// ─── PROGRESSO OBIETTIVO ──────────────────────────────────────────────────────
// Quanto manca al peso che ti sei dato, e a che velocità ci stai andando.
//
// Due schede, perché le due letture divergono e la differenza è informativa:
//   Pesata   — l'ultimo numero della bilancia. Reagisce subito, ma balla.
//   Tendenza — la stima depurata da acqua e glicogeno. Si muove piano, ma è
//              quella su cui si decide.
// Un giorno in cui la pesata dice "sei tornato indietro" e la tendenza dice
// "stai scendendo" non è una contraddizione: è un litro d'acqua.
import { useState } from "react";
import { ui, radiusUi, spaceUi, typeUi } from "../lib/tokens.js";
import { r0, r1 } from "../lib/nutrizione.js";
import { giorniTra, giorniPrima } from "../lib/dateKeys.js";

const VERDE = "#3FB950", VIOLA = "#8B71EE";
const T1 = ui.t1, T2 = ui.t2, T3 = ui.t3;

const dataIt = k => new Date(k + "T00:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" });
const dataBreve = k => new Date(k + "T00:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "short" });

// ─── Barre della distanza ─────────────────────────────────────────────────────
// Due colonne: quanto c'era da fare il primo giorno, e quanto ne resta adesso.
// Il colore dice la direzione: se la barra "adesso" è più bassa hai avvicinato,
// se è più alta ti sei allontanato.
function BarreDistanza({ iniziale, attuale, colore }) {
  const W = 320, H = 200, padT = 12, padB = 28, padR = 26;
  const max = Math.max(iniziale, attuale, 0.1) * 1.15;
  const y = v => padT + (1 - v / max) * (H - padT - padB);
  const avvicinato = attuale <= iniziale;
  const larghezza = (W - padR) * 0.34;
  const tick = [max, max / 2, 0];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ display: "block", overflow: "visible" }}
      role="img" aria-label={`Distanza iniziale ${r1(iniziale)} chili, attuale ${r1(attuale)}`}>
      {tick.map((v, i) => (
        <g key={i}>
          <line x1="0" y1={y(v)} x2={W - padR} y2={y(v)} stroke="#232327" strokeWidth="1"
            strokeDasharray={i === 1 ? "3 3" : undefined} />
          <text x={W - padR + 7} y={y(v) + 3.5} fontSize="10.5" fill={T3} style={{ fontVariantNumeric: "tabular-nums" }}>
            {r1(v)}
          </text>
        </g>
      ))}

      <rect x={(W - padR) * 0.08} y={y(iniziale)} width={larghezza}
        height={Math.max(1, H - padB - y(iniziale))} fill={colore} rx="4" />
      <text x={(W - padR) * 0.08 + larghezza / 2} y={H - 9} fontSize="11" fill={T3} textAnchor="middle">Giorno 0</text>

      <rect x={(W - padR) * 0.55} y={y(attuale)} width={larghezza}
        height={Math.max(1, H - padB - y(attuale))}
        fill={avvicinato ? colore : "rgba(255,255,255,.16)"} opacity={avvicinato ? 0.45 : 1} rx="4" />
      <text x={(W - padR) * 0.55 + larghezza / 2} y={H - 9} fontSize="11" fill={T3} textAnchor="middle">Adesso</text>
    </svg>
  );
}

function CardDato({ valore, unita, titolo, testo }) {
  return (
    <div style={{ display: "flex", gap: 16, background: ui.card, borderRadius: radiusUi.card, padding: 18, marginBottom: 10 }}>
      <div style={{ width: 86, flexShrink: 0, background: ui.card2, borderRadius: radiusUi.chip, padding: "12px 10px", textAlign: "center" }}>
        <div style={{ fontSize: 20, fontWeight: 650, color: T1, letterSpacing: "-0.025em", lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>
          {valore}
        </div>
        <div style={{ ...typeUi.meta, color: T3, marginTop: 3 }}>{unita}</div>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ ...typeUi.section, color: T1, fontSize: 14.5 }}>{titolo}</div>
        <div style={{ ...typeUi.meta, color: T3, marginTop: 6, lineHeight: 1.55 }}>{testo}</div>
      </div>
    </div>
  );
}

// ─── Vista ────────────────────────────────────────────────────────────────────

export function ObiettivoProgressoTab({ stima, bwLog, pesoObiettivo, dataInizio, oggiKey, onVai }) {
  const [vista, setVista] = useState("tendenza");
  const suTendenza = vista === "tendenza";
  const colore = suTendenza ? VIOLA : VERDE;

  if (!(pesoObiettivo > 0)) {
    return (
      <div style={{ background: ui.card, borderRadius: radiusUi.card, padding: spaceUi.card }}>
        <div style={{ ...typeUi.section, color: T1, marginBottom: 10 }}>Nessun obiettivo di peso</div>
        <div style={{ ...typeUi.meta, color: T2, lineHeight: 1.6, marginBottom: 16 }}>
          Per misurare il progresso serve un peso di arrivo. La direzione da sola
          (perdere, mantenere, aumentare) dice dove andare ma non quanto manca.
        </div>
        <button onClick={() => onVai("obiettivi")}
          style={{ background: ui.accent, color: "#0B0C0D", border: "none", borderRadius: radiusUi.chip,
            padding: "12px 20px", fontWeight: 650, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
          Imposta il peso obiettivo
        </button>
      </div>
    );
  }

  if (!stima?.pronto) {
    return (
      <div style={{ background: ui.card, borderRadius: radiusUi.card, padding: spaceUi.card }}>
        <div style={{ ...typeUi.section, color: T1, marginBottom: 10 }}>Progresso obiettivo</div>
        <div style={{ ...typeUi.meta, color: T2, lineHeight: 1.6 }}>
          {stima?.motivo ? stima.motivo[0].toUpperCase() + stima.motivo.slice(1) + "." : "Dati insufficienti."}
        </div>
      </div>
    );
  }

  // Peso di partenza: quello registrato quando l'obiettivo è stato fissato, o
  // il primo disponibile se l'obiettivo è più vecchio dei dati.
  const chiavi = Object.keys(bwLog).filter(k => Number(bwLog[k]?.kg) > 0).sort();
  const inizio = dataInizio && chiavi.some(k => k >= dataInizio)
    ? chiavi.find(k => k >= dataInizio)
    : chiavi[0];
  const pesoPartenza = inizio ? Number(bwLog[inizio].kg) : stima.pesoTrend;

  const attualeGrezzo = chiavi.length ? Number(bwLog[chiavi[chiavi.length - 1]].kg) : stima.pesoTrend;
  const attuale = suTendenza ? stima.pesoTrend : attualeGrezzo;

  const distanzaIniziale = Math.abs(pesoPartenza - pesoObiettivo);
  const distanzaAttuale = Math.abs(attuale - pesoObiettivo);
  const percorso = distanzaIniziale - distanzaAttuale;
  const giorni = inizio ? Math.max(0, giorniTra(inizio, oggiKey)) : 0;

  // ETA: al ritmo attuale, quando arrivi. Se il ritmo va nella direzione
  // sbagliata non si inventa una data — si dice che così non ci si arriva.
  const ritmo = stima.pendenzaKgSett;
  const versoGiusto = (pesoObiettivo < attuale && ritmo < -0.02) || (pesoObiettivo > attuale && ritmo > 0.02);
  const settimane = versoGiusto ? distanzaAttuale / Math.abs(ritmo) : null;
  const eta = settimane != null && settimane < 260
    ? giorniPrima(oggiKey, -Math.round(settimane * 7))
    : null;

  return (
    <>
      {/* ── Due letture ───────────────────────────────────────────────────── */}
      <div style={{ display: "flex", marginBottom: 20, borderBottom: `1px solid ${ui.hairline}` }}>
        {[["pesata", "Pesata"], ["tendenza", "Tendenza"]].map(([id, label]) => {
          const sel = vista === id;
          return (
            <button key={id} onClick={() => setVista(id)}
              style={{
                flex: 1, background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit",
                padding: "10px 0 12px", fontSize: 14.5, fontWeight: sel ? 650 : 450,
                color: sel ? T1 : T3, borderBottom: `2px solid ${sel ? T1 : "transparent"}`,
                marginBottom: -1, transition: "color 180ms ease-out",
              }}>
              {label}
            </button>
          );
        })}
      </div>

      {/* ── Distanza ──────────────────────────────────────────────────────── */}
      <div style={{ ...typeUi.meta, color: T3 }}>Distanza</div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 5, marginTop: 3 }}>
        <span style={{ fontSize: 30, fontWeight: 650, color: T1, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums" }}>
          {r1(distanzaAttuale)}
        </span>
        <span style={{ ...typeUi.meta, color: T3 }}>kg</span>
      </div>
      <div style={{ ...typeUi.meta, color: T3, marginTop: 4, marginBottom: 14 }}>
        {inizio ? `${dataBreve(inizio)} – oggi` : "da oggi"}
      </div>

      <BarreDistanza iniziale={distanzaIniziale} attuale={distanzaAttuale} colore={colore} />

      <div style={{ display: "flex", justifyContent: "center", gap: 20, marginTop: 14, marginBottom: spaceUi.block }}>
        <span style={{ ...typeUi.meta, color: T2, display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, background: colore }} /> Da percorrere
        </span>
        <span style={{ ...typeUi.meta, color: T2, display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, background: colore, opacity: 0.45 }} /> Rimasto
        </span>
      </div>

      {/* ── Come sta andando ──────────────────────────────────────────────── */}
      <div style={{ background: ui.card, borderRadius: radiusUi.card, padding: spaceUi.card, marginBottom: spaceUi.block }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <span style={{ width: 8, height: 8, borderRadius: 999, flexShrink: 0,
            background: percorso > 0.05 ? VERDE : percorso < -0.05 ? ui.orange : T3 }} />
          <span style={{ fontSize: 15, fontWeight: 600, color: T1 }}>
            {percorso > 0.05 ? `Ti sei avvicinato di ${r1(percorso)} kg`
              : percorso < -0.05 ? `Ti sei allontanato di ${r1(-percorso)} kg`
              : "Fermo sulla distanza di partenza"}
          </span>
        </div>
        <div style={{ ...typeUi.meta, color: T3, marginTop: 10, lineHeight: 1.6 }}>
          {suTendenza
            ? "Misurato sulla tendenza, che ignora le oscillazioni di acqua e glicogeno."
            : "Misurato sull'ultima pesata, che risente di acqua, sale e orario della misura."}
        </div>
      </div>

      {/* ── Dati ──────────────────────────────────────────────────────────── */}
      <div style={{ fontSize: 19, fontWeight: 650, color: T1, letterSpacing: "-0.02em", marginBottom: 14 }}>
        Dati e analisi
      </div>

      <CardDato valore={r1(pesoObiettivo)} unita="kg" titolo="Peso obiettivo"
        testo="Il peso di arrivo che hai impostato in Obiettivi." />

      <CardDato valore={String(giorni)} unita={giorni === 1 ? "giorno" : "giorni"} titolo="Durata"
        testo="Da quanto stai lavorando a questo obiettivo." />

      <CardDato
        valore={eta ? new Date(eta + "T00:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "short" }) : "—"}
        unita={eta ? new Date(eta + "T00:00:00").getFullYear() : "non stimabile"}
        titolo="Arrivo stimato"
        testo={eta
          ? `Se mantieni il ritmo attuale di ${r1(Math.abs(ritmo))} kg a settimana, misurato sulla ${suTendenza ? "tendenza" : "pesata"}. È una stima ottimistica: il ritmo cala man mano che il peso scende.`
          : Math.abs(ritmo) < 0.02
            ? "Il peso è fermo: a questo ritmo non c'è una data di arrivo."
            : "Il peso si sta muovendo nella direzione opposta all'obiettivo."} />
    </>
  );
}
