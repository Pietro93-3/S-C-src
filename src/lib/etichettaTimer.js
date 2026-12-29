// ─── ETICHETTA DEL CRONOMETRO IN CORSO ────────────────────────────────────────
// Il tempo da mostrare fuori dalla schermata del timer: prima viveva dentro la
// barra in alto come useMemo, e serviva in un posto solo. Ora lo mostra il tasto
// centrale della barra delle sezioni, quindi vive qui — puro, senza React, e
// testabile senza montare niente.
//
// Cosa mostra, per modalità: AMRAP e DEATH BY il tempo che manca alla fine,
// FOR TIME quello passato, EMOM e TABATA quanto resta dell'intervallo in corso.
// Durante la preparazione (t negativo) mostra il conto alla rovescia.

import { posizione } from "./afterburner.js";

const fmt = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, Math.floor(s)) % 60).padStart(2, "0")}`;

export function tempoTimer(sessione, ora = Date.now()) {
  if (!sessione) return null;
  const { mode, cfg, startTs, pausedAt, fermato } = sessione;
  // Armato ma non ancora partito: aspetta il tocco su "tocca per iniziare".
  if (startTs == null) return "▶";

  const t = fermato != null ? fermato : pausedAt != null ? pausedAt : (ora - startTs) / 1000;
  if (t < 0) return fmt(Math.ceil(-t));

  if (mode === "amrap") return fmt(Math.max(0, cfg.amrapMin * 60 - t));
  if (mode === "fortime") return fmt(Math.min(t, durataTimer(sessione)));
  if (mode === "emom") return fmt(Math.max(0, cfg.emomIntSec - (t % cfg.emomIntSec)));
  if (mode === "tabata") {
    const ciclo = cfg.tabWorkSec + cfg.tabRestSec;
    const inCiclo = t % ciclo;
    return fmt(Math.max(0, (inCiclo < cfg.tabWorkSec ? cfg.tabWorkSec : ciclo) - inCiclo));
  }
  if (mode === "tappe") {
    const p = posizione(sessione.tappe, t);
    return p.finito ? null : fmt(p.resta === Infinity ? p.inFase : Math.ceil(p.resta));
  }
  if (mode === "deathby") return fmt(Math.max(0, cfg.dbIntSec - (t % cfg.dbIntSec)));
  return null;
}

// Il cronometro sta correndo davvero? Serve alla barra per decidere se pulsare:
// in pausa o dopo "fermato" il tempo resta scritto ma fermo, e un'animazione
// direbbe il contrario di quello che sta succedendo.
export function timerInCorso(sessione) {
  if (sessione?.mode === "tappe" && (sessione.esito || posizione(sessione.tappe, (Date.now() - sessione.startTs) / 1000).finito)) return false;
  return !!sessione && sessione.startTs != null && sessione.pausedAt == null && sessione.fermato == null;
}

// Quanto dura in tutto. Infinity = si va finché non lo si ferma.
function durataTimer({ mode, cfg = {}, tappe }) {
  const aSet = (n, uno, riposo) => (n || 1) * uno + ((n || 1) - 1) * riposo;
  if (mode === "tappe") return tappe.reduce((s, x) => s + (x.sec ?? Infinity), 0);
  if (mode === "amrap") return (cfg.amrapExtra || []).reduce((s, b) => s + (b.rest || 0) + b.min * 60, cfg.amrapMin * 60);
  if (mode === "fortime") return cfg.capMin > 0 ? aSet(cfg.ftSets, cfg.capMin * 60, cfg.ftSetRest || 120) : Infinity;
  if (mode === "emom") return aSet(cfg.emomSets, cfg.emomRounds * cfg.emomIntSec, cfg.emomSetRest || 60);
  if (mode === "tabata") return aSet(cfg.tabSets, cfg.tabRounds * (cfg.tabWorkSec + cfg.tabRestSec), cfg.tabSetRest || 60);
  return Infinity;
}

// Corre e non è ancora finito: un AMRAP scaduto e mai chiuso non deve impedire al
// recupero fra le serie di partire.
export function timerOccupato(sessione, ora = Date.now()) {
  return timerInCorso(sessione) && (ora - sessione.startTs) / 1000 < durataTimer(sessione);
}
