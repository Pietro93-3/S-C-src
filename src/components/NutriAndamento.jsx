// ─── ANDAMENTO ────────────────────────────────────────────────────────────────
// Sta funzionando? La risposta in una frase, il grafico che la dimostra e, se
// serve, il tasto per correggere. Le analisi complete si aprono dalle righe.
import { useState } from "react";
import { PaginaInterna, RigaPagina, primario, testo, titolo, virgola, conSegno } from "./NutriBase.jsx";
import { PesoTab, GraficoPeso } from "./NutriPeso.jsx";
import { ObiettivoProgressoTab } from "./NutriObiettivo.jsx";
import { BilancioTab } from "./NutriBilancio.jsx";
import { AnalisiTab } from "./NutriAnalisi.jsx";
import { DispendioTab } from "./NutriDispendio.jsx";
import { verdettoPeso, mediaKcal } from "../lib/verdettoPeso.js";
import { totaliVoci } from "../lib/nutrizione.js";
import { giorniPrima } from "../lib/dateKeys.js";
import { ui, spaceUi } from "../lib/tokens.js";

export function NutriAndamento({ stima, direzione, kgSettPiano, consiglio, onApplica, kcalTarget, g, ritmoPctSett, oggiKey, onVai, ctx }) {
  const { foodLog, bwLog, waistLog, profile, sessions, todayKeyNow } = ctx;
  const [pagina, setPagina] = useState(null);
  const interna = (nome, contenuto) => <PaginaInterna indietro="Andamento" nome={nome} onIndietro={() => setPagina(null)}>{contenuto}</PaginaInterna>;
  const obiettivo = Number(profile?.pesoObiettivo) || 0;

  if (pagina === "peso") return interna("Peso", <>
    <PesoTab stima={stima} obiettivoKcal={kcalTarget} onVai={onVai} />
    <div style={{ height: spaceUi.block }} />
    <ObiettivoProgressoTab stima={stima} bwLog={bwLog} pesoObiettivo={obiettivo} dataInizio={profile?.pesoObiettivoDa || null} oggiKey={oggiKey} onVai={onVai} />
  </>);
  if (pagina === "calorie") return interna("Calorie, macro e girovita", <>
    <AnalisiTab foodLog={foodLog} bwLog={bwLog} sessions={sessions} todayKeyNow={todayKeyNow}
      obiettivoKcal={g.kcal} obiettivoProt={g.prot} waistLog={waistLog} profile={profile} />
    <div style={{ height: spaceUi.block }} />
    <BilancioTab stima={stima} foodLog={foodLog} target={kcalTarget} oggiKey={oggiKey} />
  </>);
  if (pagina === "consumo") return interna("Quanto consumi", <DispendioTab foodLog={foodLog} bwLog={bwLog} profile={profile} todayKeyNow={todayKeyNow}
    obiettivoKcal={g.kcal} ritmoPctSett={ritmoPctSett} waistLog={waistLog} />);

  const verdetto = verdettoPeso({ stima, direzione, kgSettPiano });
  const media = mediaKcal(k => totaliVoci(foodLog[k] || []).kcal, oggiKey, giorniPrima);
  const serie = stima?.pronto ? stima.serie.slice(-30) : [];
  const Numero = ({ v, sotto }) => (
    <div>
      <div style={{ fontSize: 22, fontWeight: 700, color: ui.t1, fontVariantNumeric: "tabular-nums" }}>{v}</div>
      <div style={{ marginTop: 3, fontSize: 14, color: ui.t2 }}>{sotto}</div>
    </div>
  );

  return (
    <>
      <h1 style={{ margin: "8px 0 0", fontSize: 25, lineHeight: 1.25, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1 }}>
        {verdetto ? verdetto.testo : "Servono ancora un po' di dati"}
      </h1>
      <p style={{ ...testo, fontSize: 15, marginTop: 8 }}>
        {!verdetto ? "Segna il peso e quello che mangi per un paio di settimane: qui ti dirò se le calorie sono giuste."
          : media ? `Mangi in media ${media} kcal al giorno e ne consumi circa ${Math.round(stima.tdee / 10) * 10}.`
          : `Consumi circa ${Math.round(stima.tdee / 10) * 10} kcal al giorno.`}
      </p>
      {consiglio && (
        <>
          <button onClick={onApplica} style={{ ...primario, marginTop: 14 }}>Porta l'obiettivo a {consiglio.target} kcal</button>
          <p style={{ ...testo, marginTop: 8 }}>{consiglio.saturato ? consiglio.motivo : `Adesso è ${g.kcal} kcal.`}</p>
        </>
      )}

      {serie.length > 1 && (
        <>
          <div style={{ marginTop: 26, marginBottom: 10, display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
            <h2 style={titolo}>Peso, ultimo mese</h2>
            {obiettivo > 0 && <span style={{ fontSize: 15, color: ui.t2 }}>obiettivo {virgola(obiettivo)} kg</span>}
          </div>
          <GraficoPeso serie={serie} colore={ui.accent} />
          <div style={{ marginTop: 16, display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 12 }}>
            <Numero v={virgola(stima.pesoTrend)} sotto="kg oggi" />
            <Numero v={conSegno(stima.pendenzaKgSett)} sotto="kg a settimana" />
            <Numero v={Math.round(stima.tdee / 10) * 10} sotto="kcal consumate" />
          </div>
        </>
      )}

      <div style={{ marginTop: 22, borderTop: `1px solid ${ui.hairline}` }}>
        <RigaPagina label="Peso nel dettaglio" onClick={() => setPagina("peso")} />
        <RigaPagina label="Calorie, macro e girovita" onClick={() => setPagina("calorie")} />
        <RigaPagina label="Come calcolo quanto consumi" onClick={() => setPagina("consumo")} ultima />
      </div>
    </>
  );
}
