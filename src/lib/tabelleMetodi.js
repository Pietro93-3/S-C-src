// ─── TABELLE DEI METODI ───────────────────────────────────────────────────────
// Costruisce la progressione completa di un metodo (tutte le sedute o settimane
// previste), così dal diario si vede dove si è e cosa arriva dopo.
// Ritorna sempre { titolo, sottotitolo, intestazioni, righe, rigaCorrente, nota }
// oppure null se il metodo non ha una tabella o mancano i dati per calcolarla.

import { carichiEvat, incrementoEvat, recuperoEvat, baseEvat, EVAT_NUM_SERIE } from "./metodoEvat.js";
import { carichi605, variante605, stima6RM } from "./metodo605.js";
import { serie531, trainingMax, SCHEMA_531 } from "./metodo531.js";
import { carichiRussianBear, RUSSIAN_BEAR_TABLE, RB_REPS } from "./metodoRussianBear.js";
import { serieTSBO, TSBO_TABLE } from "./metodoTSBO.js";
import { seriePyr7, serieWave6, PYR7_TABLE, WAVE6_TABLE, oneRepMaxPerLift } from "./metodoPyrWave.js";

const kg = v => (v == null || v === "" ? "—" : String(v));

export function tabellaMetodo({ ex, rms = {}, profile = {}, settimanaIdx = 0, protocolState = null }) {
  if (!ex?.tipo) return null;
  const lift = ex.lift;
  // `rms` sono i carichi di riferimento: il meglio degli ultimi 30 giorni per
  // ciascuna alzata. Il massimale del profilo resta solo come riserva, per le
  // alzate su cui non c'è ancora nulla di loggato.
  const rmProfilo = { squat: profile?.squat1rm, bench: profile?.bench1rm, dead: profile?.dead1rm, military: profile?.military1rm };
  const rm = Number(rms[lift]) || Number(rmProfilo[lift]) || 0;

  switch (ex.tipo) {
    // ── EVAt: 6 settimane × 6 serie ─────────────────────────────────────────
    case "evat": {
      if (rm <= 0) return null;
      const righe = [];
      for (let w = 1; w <= 6; w++) righe.push({ etichetta: `Sett. ${w}`, celle: carichiEvat(rm, w).map(kg) });
      return {
        titolo: "EVAt · progressione 6×6",
        sottotitolo: `Base ${baseEvat(rm)} kg · +${incrementoEvat(rm)} kg · rec ${recuperoEvat(rm)}`,
        intestazioni: Array.from({ length: EVAT_NUM_SERIE }, (_, i) => `S${i + 1}`),
        righe,
        rigaCorrente: settimanaIdx,
        nota: "Ogni settimana una serie in più riceve l'incremento. La sesta resta sempre al carico base. Se non chiudi le 6×6, scendi al 67%.",
      };
    }

    // ── 605: piramide discendente, una riga per allenamento ─────────────────
    case "605": {
      // Senza 6RM misurato si stima dal 1RM, con la stessa formula dei carichi
      // di riferimento, così l'app non mostra due stime diverse dello stesso numero.
      const sixReale = Number(protocolState?.sixRM?.[lift]) || Number(rms[`${lift}_6rm`]) || 0;
      const six = sixReale || stima6RM(rm);
      if (six <= 0) return null;
      const cfg = variante605(six);
      const numSerie = ex.numSerie || 4;
      const righe = [];
      for (let a = 0; a < 6; a++) righe.push({ etichetta: `All. ${a + 1}`, celle: carichi605(six, a, numSerie).map(kg) });
      return {
        titolo: `${cfg.nome} · piramide discendente`,
        sottotitolo: `6RM ${six} kg${sixReale ? "" : " (stimato)"} · −${cfg.decPerSerie} kg a serie · +${cfg.incPerSessione} kg a seduta · rec ${cfg.recupero}`,
        intestazioni: Array.from({ length: numSerie }, (_, i) => `S${i + 1}`),
        righe,
        rigaCorrente: settimanaIdx,
        nota: "Tutte le serie a cedimento tecnico, recupero " + cfg.recupero + ". Le ripetizioni non sono prescritte ed è normale che calino di settimana in settimana: il carico sale, quindi chiuderai meno reps. È il segnale che la progressione sta funzionando, non un peggioramento.",
      };
    }

    // ── 5/3/1: 4 settimane, percentuali sul Training Max ────────────────────
    case "percentuale_531": {
      const tm = Number(protocolState?.trainingMax?.[lift]) || trainingMax(rm);
      if (tm <= 0) return null;
      const righe = SCHEMA_531.map((_, i) => {
        const s = serie531(tm, i + 1);
        return { etichetta: `Sett. ${i + 1}`, celle: s.map(x => `${x.reps}×${x.kg}`) };
      });
      return {
        titolo: "5/3/1 · percentuali sul Training Max",
        sottotitolo: `TM ${tm} kg (90% del 1RM)`,
        intestazioni: righe[0]?.celle.map((_, i) => `S${i + 1}`) || [],
        righe,
        rigaCorrente: settimanaIdx,
        nota: "L'ultima serie è AMRAP: le ripetizioni che chiudi aggiornano il Training Max.",
      };
    }

    // ── Russian Bear ────────────────────────────────────────────────────────
    case "russianBear": {
      if (rm <= 0) return null;
      const righe = RUSSIAN_BEAR_TABLE.map((_, i) => {
        const c = carichiRussianBear(rm, i);
        return { etichetta: `All. ${i + 1}`, celle: [kg(c.moneySet), kg(c.backoff90), kg(c.backoff80)] };
      });
      return {
        titolo: "Russian Bear · progressione",
        sottotitolo: `riferimento ${rm} kg · ${RB_REPS} ripetizioni a serie`,
        intestazioni: ["Money", "−10%", "−20%"],
        righe,
        rigaCorrente: settimanaIdx,
        nota: "Le serie al back-off −20% si ripetono finché non caleresti sotto le 4 ripetizioni.",
      };
    }

    // ── TS-BO: top set + back-off ───────────────────────────────────────────
    case "tsbo": {
      const rmPanca = Number(rms.bench) || Number(profile?.bench1rm) || 0;
      if (rmPanca <= 0) return null;
      const righe = TSBO_TABLE.map((_, i) => {
        const s = serieTSBO(rmPanca, i);
        return { etichetta: `All. ${i + 1}`, celle: s.map(x => `${x.reps}×${x.kg}`) };
      });
      return {
        titolo: "TS-BO · top set e back-off",
        sottotitolo: `riferimento bench press ${rmPanca} kg`,
        intestazioni: righe[0]?.celle.map((_, i) => (i === 0 ? "Top" : `B${i}`)) || [],
        righe,
        rigaCorrente: settimanaIdx,
        nota: "Il top set detta il carico: le serie di back-off seguono in percentuale.",
      };
    }

    // ── Pyr7 e Wave6 ────────────────────────────────────────────────────────
    case "pyr7":
    case "wave6": {
      const rmLift = oneRepMaxPerLift(lift, { ...rmProfilo, ...rms }) || rm;
      if (!rmLift || rmLift <= 0) return null;
      const isPyr = ex.tipo === "pyr7";
      const tabella = isPyr ? PYR7_TABLE : WAVE6_TABLE;
      const righe = tabella.map((_, i) => {
        const s = isPyr ? seriePyr7(rmLift, i) : serieWave6(rmLift, i);
        return { etichetta: `All. ${i + 1}`, celle: s.map(x => `${x.reps}×${x.kg}`) };
      });
      return {
        titolo: isPyr ? "Pyr7 · piramide" : "Wave6 · wave loading",
        sottotitolo: `riferimento ${rmLift} kg`,
        intestazioni: righe[0]?.celle.map((_, i) => `S${i + 1}`) || [],
        righe,
        rigaCorrente: settimanaIdx,
        nota: isPyr ? null : "Due onde identiche da tre serie: si ripete la salita con lo stesso schema.",
      };
    }

    default:
      return null;
  }
}
