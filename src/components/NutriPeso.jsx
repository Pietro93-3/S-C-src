// ─── PESO NEL DETTAGLIO ───────────────────────────────────────────────────────
// Le pesate grezze e la tendenza insieme: è il confronto che spiega perché il
// numero della bilancia non è quello che conta. Sotto, quanto manca all'obiettivo.
import { useState } from "react";
import { Segmento, primario, testo, titolo, virgola, conSegno } from "./NutriBase.jsx";
import { GraficoLinea, Grande, Dato, mancaDati } from "./NutriGrafici.jsx";
import { proiezionePeso } from "../lib/tdeeAdattivo.js";
import { giorniPrima } from "../lib/dateKeys.js";
import { ui } from "../lib/tokens.js";

const PERIODI = [[30, "1 mese"], [90, "3 mesi"], [0, "Tutto"]];
const giorno = k => new Date(k + "T00:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "long" });

export function GraficoPeso({ serie }) {
  if (serie.length < 2) return null;
  return <GraficoLinea formato={v => virgola(v)} punti={serie.map(p => ({ key: p.key, v: p.pesoTrend, grezzo: p.rifiutata ? null : p.pesoGrezzo }))}
    etichetta={`Peso da ${virgola(serie[0].pesoTrend)} a ${virgola(serie.at(-1).pesoTrend)} chili`} />;
}

function VersoObiettivo({ stima, bwLog, obiettivo, dal, oggiKey, onVai }) {
  if (!(obiettivo > 0)) return (
    <>
      <h2 style={titolo}>Quanto manca</h2>
      <p style={{ ...testo, margin: "8px 0 14px" }}>Scegli un peso da raggiungere e qui vedi quanta strada hai fatto.</p>
      <button onClick={() => onVai("piano")} style={{ ...primario, background: ui.card2, color: ui.t1 }}>Scegli il peso</button>
    </>
  );
  // Si parte dalla prima pesata dopo aver scelto l'obiettivo
  const chiavi = Object.keys(bwLog).filter(k => Number(bwLog[k]?.kg) > 0).sort();
  const inizio = (dal && chiavi.find(k => k >= dal)) || chiavi[0];
  const partenza = inizio ? Number(bwLog[inizio].kg) : stima.pesoTrend;
  const totale = Math.abs(partenza - obiettivo), manca = Math.abs(stima.pesoTrend - obiettivo), fatti = totale - manca;
  const ritmo = stima.pendenzaKgSett, verso = (obiettivo - stima.pesoTrend) * ritmo > 0 && Math.abs(ritmo) >= 0.02;
  const sett = verso ? manca / Math.abs(ritmo) : Infinity;
  const arrivato = manca < 0.3;
  return (
    <>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
        <h2 style={titolo}>Verso i {virgola(obiettivo)} kg</h2>
        <span style={{ fontSize: 15, color: ui.t2 }}>{arrivato ? "ci sei" : `mancano ${virgola(manca)} kg`}</span>
      </div>
      <div style={{ height: 8, borderRadius: 4, background: "#1F2126", margin: "14px 0 10px", overflow: "hidden" }}>
        <div style={{ width: `${arrivato ? 100 : totale > 0 ? Math.max(0, Math.min(100, fatti / totale * 100)) : 0}%`, height: 8, borderRadius: 4, background: ui.accent }} />
      </div>
      <p style={testo}>
        {inizio ? `Dal ${giorno(inizio)}` : "Finora"} {Math.abs(fatti) < 0.05 ? "sei alla stessa distanza" : fatti > 0 ? `ti sei avvicinato di ${virgola(fatti)} kg` : `ti sei allontanato di ${virgola(-fatti)} kg`}.
        {" "}{arrivato ? "" : sett < 260 ? `Al ritmo di adesso ci arrivi a ${new Date(giorniPrima(oggiKey, -Math.round(sett * 7)) + "T00:00:00").toLocaleDateString("it-IT", { month: "long", year: "numeric" })}.`
          : "Al ritmo di adesso non ci arrivi."}
      </p>
    </>
  );
}

export function PesoTab({ stima, bwLog, obiettivo, dal, obiettivoKcal, oggiKey, onVai }) {
  const [periodo, setPeriodo] = useState(30);
  if (!stima?.pronto) return <p style={testo}>{mancaDati(stima)} Pesati qualche mattina a settimana, a digiuno.</p>;
  const serie = periodo ? stima.serie.slice(-periodo) : stima.serie;
  const ultima = [...stima.serie].reverse().find(p => p.pesoGrezzo != null);
  const kcal = obiettivoKcal || stima.tdee, fra = proiezionePeso({ stima, kcalTarget: kcal, giorni: 30 });
  return (
    <>
      <Grande valore={virgola(stima.pesoTrend)} unita="kg" sotto={`È la tendenza, senza gli sbalzi dell'acqua.${ultima ? ` L'ultima pesata dice ${virgola(ultima.pesoGrezzo)} kg.` : ""}`} />
      <Segmento valore={periodo} onChange={setPeriodo} opzioni={PERIODI} etichetta="Periodo" />
      <div style={{ height: 18 }} />
      <GraficoPeso serie={serie} />
      <div style={{ margin: "14px 0 28px" }}>
        <Dato nome="A settimana" sotto="Sulle ultime due settimane" valore={`${conSegno(stima.pendenzaKgSett, 2)} kg`} />
        {fra && <Dato nome="Fra 30 giorni" sotto={`Mangiando ${Math.round(kcal)} kcal, fra ${virgola(fra.min)} e ${virgola(fra.max)}`} valore={`${virgola(fra.peso)} kg`} ultima />}
      </div>
      <VersoObiettivo stima={stima} bwLog={bwLog} obiettivo={obiettivo} dal={dal} oggiKey={oggiKey} onVai={onVai} />
    </>
  );
}
