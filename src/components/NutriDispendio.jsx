// ─── QUANTO CONSUMI ───────────────────────────────────────────────────────────
// Il numero, il suo margine e quanto fidarsi. `stima` arriva da NutritionView:
// ricalcolarla qui dava, col girovita, un altro numero.
import { useMemo, useState } from "react";
import { Segmento, testo } from "./NutriBase.jsx";
import { GraficoLinea, Grande, Dato, mancaDati } from "./NutriGrafici.jsx";
import { fabbisognoReale } from "../lib/nutrizione.js";
import { ui } from "../lib/tokens.js";

const PERIODI = [[30, "1 mese"], [90, "3 mesi"], [0, "Tutto"]];

export function DispendioTab({ stima, foodLog, bwLog, oggiKey }) {
  const [periodo, setPeriodo] = useState(90);
  const conto = useMemo(() => fabbisognoReale({ foodLog, bwLog, oggiKey, finestra: 21 }), [foodLog, bwLog, oggiKey]);

  if (!stima?.pronto) return (
    <>
      <p style={testo}>{mancaDati(stima)}{stima?.prior ? ` Per ora uso la formula: circa ${Math.round(stima.prior / 10) * 10} kcal al giorno.` : ""}</p>
      <div style={{ marginTop: 14 }}>
        <Dato nome="Pesate" valore={stima?.pesate || 0} />
        <Dato nome="Giorni con il cibo segnato" valore={stima?.giorniKcal || 0} ultima />
      </div>
    </>
  );

  const serie = periodo ? stima.serie.slice(-periodo) : stima.serie;
  const ferma = stima.confidenza < 35;
  const vicini = conto.pronto && Math.abs(stima.tdee - conto.kcalStimate) < 150;
  return (
    <>
      <Grande valore={Math.round(stima.tdee / 10) * 10} unita="kcal al giorno" sotto={`Potrebbero essere ${stima.sd} in più o in meno. Lo ricavo da quello che mangi e da come si muove il peso.`} />
      <Segmento valore={periodo} onChange={setPeriodo} opzioni={PERIODI} etichetta="Periodo" />
      <div style={{ height: 18 }} />
      <GraficoLinea punti={serie.map(p => ({ key: p.key, v: p.tdee }))} banda={stima.sd} respiro={20} formato={v => Math.round(v / 10) * 10} etichetta="Calorie consumate nel tempo, col margine" />
      <div style={{ margin: "14px 0 18px" }}>
        <Dato nome="Quanto fidarsi" valore={`${stima.confidenza}%`} sotto={ferma && stima.giorniKcal < 14 ? "Servono almeno tre giorni di cibo e una pesata a settimana" : stima.ultimoCambio ? "Di recente qualcosa è cambiato: mi sto riallineando" : `${stima.pesate} pesate, ${stima.giorniKcal} giorni di cibo`} />
        {conto.pronto && <Dato nome="Controprova" valore={`${Math.round(conto.kcalStimate / 10) * 10} kcal`} ultima
          sotto={vicini ? "Un conto più semplice, su 21 giorni, dà quasi lo stesso" : "Un conto più semplice, su 21 giorni: è lontano, spesso per l'acqua"} />}
      </div>
      <p style={{ ...testo, color: ui.t2 }}>Se dimentichi di segnare qualcosa il numero esce più basso del vero, ma l'obiettivo resta giusto: è sulla stessa scala.</p>
    </>
  );
}
