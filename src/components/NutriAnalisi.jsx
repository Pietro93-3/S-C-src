// ─── CALORIE, MACRO E GIROVITA ────────────────────────────────────────────────
// Quanto si mangia davvero, contro quello che si voleva e quello che si consuma.
import { useState, useMemo } from "react";
import { MACRO, Segmento, testo, titolo, virgola, conSegno } from "./NutriBase.jsx";
import { GraficoBarre, Grande, Dato } from "./NutriGrafici.jsx";
import { analisiPeriodo, shiftKey, livelloVita, incrocioPesoVita } from "../lib/nutrizione.js";
import { ui } from "../lib/tokens.js";

const PERIODI = [[14, "2 settimane"], [30, "1 mese"], [90, "3 mesi"]];
const scarto = n => (Math.abs(n) < 80 ? "in pari" : `${conSegno(n, 0)} kcal`);

function Girovita({ waistLog, oggiKey, giorni, sesso, trendKgSett }) {
  const da = shiftKey(oggiKey, -(giorni - 1));
  const m = Object.keys(waistLog).filter(k => k >= da && k <= oggiKey && Number(waistLog[k]?.cm) > 0).sort().map(k => Number(waistLog[k].cm));
  if (!m.length) return null;
  const ora = m.at(-1), delta = Math.round((ora - m[0]) * 10) / 10, liv = livelloVita(ora, sesso);
  const lettura = m.length > 1 && incrocioPesoVita({ trendPesoKgSett: trendKgSett, deltaVitaCm: delta, settimane: Math.max(1, Math.round(giorni / 7)) });
  return (
    <>
      <h2 style={{ ...titolo, margin: "28px 0 4px" }}>Girovita</h2>
      <Dato nome="Adesso" valore={`${virgola(ora)} cm`} sotto={`${liv.label} per ${sesso === "F" ? "una donna" : "un uomo"}. Chi ha molti muscoli può stare sopra`} />
      {m.length > 1 && <Dato nome="Nel periodo" valore={`${conSegno(delta)} cm`} ultima />}
      <p style={{ ...testo, marginTop: 10 }}>{lettura ? `${lettura.titolo}. ${lettura.testo}` : "Misuralo all'altezza dell'ombelico, a digiuno, una volta a settimana."}</p>
    </>
  );
}

export function AnalisiTab({ foodLog, bwLog, sessions, oggiKey, obiettivoKcal, kcalDi, stima, waistLog = {}, profile = {} }) {
  const [giorni, setGiorni] = useState(30);
  const ieri = shiftKey(oggiKey, -1);   // oggi è a metà: abbasserebbe la media
  const a = useMemo(() => analisiPeriodo({ foodLog, bwLog, sessions, oggiKey: ieri, giorni, obiettivo: obiettivoKcal, obiettivoDi: kcalDi }),
    [foodLog, bwLog, sessions, ieri, giorni, obiettivoKcal, kcalDi]);
  const all = a.confrontoAllenamento;
  return (
    <>
      <Segmento valore={giorni} onChange={setGiorni} opzioni={PERIODI} etichetta="Periodo" />
      <div style={{ height: 20 }} />
      {a.giorniLoggati === 0 ? <p style={testo}>In questo periodo, fino a ieri, non hai segnato niente.</p> : (
        <>
          <Grande valore={a.kcalMedia} unita="kcal al giorno, in media" sotto={`Su ${a.giorniLoggati} giorni segnati, fino a ieri. Quelli vuoti non contano.`} />
          <GraficoBarre serie={a.serie} obiettivo={obiettivoKcal} etichetta={`Calorie giorno per giorno, obiettivo ${obiettivoKcal}`} />
          <div style={{ marginTop: 14 }}>
            {a.aderenza && <Dato nome="Rispetto all'obiettivo" valore={scarto(a.aderenza.scartoMedio)} sotto={`${a.aderenza.dentro} giorni su ${a.aderenza.totale} entro il 10%`} />}
            {stima?.pronto && <Dato nome="Rispetto a quanto consumi" valore={scarto(a.kcalMedia - stima.tdee)} sotto={`Ne consumi circa ${Math.round(stima.tdee / 10) * 10}`} />}
            {all && <Dato nome="Quando ti alleni" valore={Math.abs(all.differenza) < 50 ? "uguale" : `${conSegno(all.differenza, 0)} kcal`} sotto={`${all.allenamento} kcal, contro ${all.riposo} negli altri giorni`} ultima />}
          </div>

          <h2 style={{ ...titolo, margin: "28px 0 12px" }}>Macro, in media</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
            {MACRO.map(([k, nome, col]) => (
              <div key={k} style={{ borderTop: `3px solid ${col}`, paddingTop: 9, fontSize: 15, color: ui.t2 }}>
                <span style={{ display: "block", fontSize: 20, fontWeight: 700, color: ui.t1 }}>{a.macroMedi[k]} g</span>{nome}
              </div>
            ))}
          </div>
          {a.protPerKg != null && (
            <p style={{ ...testo, marginTop: 12 }}>
              {virgola(a.protPerKg)} g di proteine per chilo di peso: {a.protPerKg >= 1.6 ? "vanno bene per chi si allena coi pesi." : "con i pesi conviene arrivare almeno a 1,6."}
            </p>
          )}
        </>
      )}
      <Girovita waistLog={waistLog} oggiKey={oggiKey} giorni={giorni} sesso={profile?.sex === "F" ? "F" : "M"} trendKgSett={a.trendKgSett} />
    </>
  );
}
