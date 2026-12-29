// ─── CARDIO DI UN CIRCUITO ────────────────────────────────────────────────────
// Un Afterburner si fa di corsa, sulla cyclette o al vogatore: è lo stesso
// lavoro. Il circuito resta in diario com'è, e in `runData` ci sta quello che si è
// fatto davvero: { tipo, sec, km, intensita, nota, bpm?, ts }. Le voci più vecchie hanno
// solo { km, sec } ed erano tutte corse.
import { BOZZA_CARDIO } from "../data/cardio.js";
import { COND_WORKOUTS } from "../data/conditioning.js";
import { totaleFasi, soloTempo, kmPrevisti } from "./fasi.js";

// Finisher e Power restano fuori: sono addominali e potenza, non lavoro aerobico.
const CATEGORIE = new Set(["cbi", "cai", "wc"]);
export const siRegistraComeCardio = ex => !!ex?.enduranceData || !!ex?.previsto || !!ex?.condData?.mio?.cardio || CATEGORIE.has(ex?.condData?.categoria);

export const tipoCardio = rd => rd?.tipo || "corsa";

// Col mezzo già giusto: quello dell'ultima volta con lo stesso circuito,
// altrimenti l'ultimo usato in un circuito qualsiasi della stessa famiglia.
function ultimoMezzo(ex, sessions) {
  // Un circuito scritto per la spinbike parte da lì, anche se il resto si fa di corsa
  let famiglia = COND_WORKOUTS.find(w => w.id === ex.condData?.condId)?.mezzo || null;
  for (const data of Object.keys(sessions).sort().reverse()) {
    for (const e of sessions[data]?.sessione || []) {
      if (!e.runData?.sec) continue;
      if (e.nome === ex.nome) return tipoCardio(e.runData);
      if (!famiglia && e.condData?.categoria === ex.condData?.categoria) famiglia = tipoCardio(e.runData);
    }
  }
  return famiglia;
}

// `dalTimer`: i secondi del cronometro, quando il circuito è già stato fatto
export function bozzaCardio(ex, sessions = {}, dalTimer = 0) {
  const cat = ex.condData?.categoria;
  const rd = ex.runData;
  // Un cardio in programma (protocollo a settimane): si parte da quello che c'era scritto
  if (!rd && ex.previsto) return { ...BOZZA_CARDIO, ...Object.fromEntries(Object.entries(ex.previsto).map(([k, v]) => [k, String(v ?? "")])) };
  const fasi = ex.condData?.mio?.timer?.mode === "fasi" ? ex.condData.mio.timer.cfg : null;
  const predefinito = cat === "wc" || cat === "mio" ? "altro" : /CARRY|RUCK/i.test(ex.nome || "") ? "camminata" : /BIKE/i.test(ex.nome || "") ? "bici" : "corsa";
  const intensita = rd?.intensita || ex.condData?.mio?.cardio || (cat === "cai" || cat === "wc" ? "intensa" : "facile");
  // Un cardio a fasi mio dice già mezzo e minuti
  // (o i chilometri: quello che manca lo scrive chi l'ha fatto)
  if (!rd && fasi) {
    const sec = soloTempo(fasi) ? totaleFasi(fasi) : 0, km = kmPrevisti(fasi);
    return { ...BOZZA_CARDIO, tipo: fasi.mezzo, intensita, durataMin: sec ? String(Math.floor(sec / 60)) : "", durataSec: sec % 60 ? String(sec % 60) : "", distanzaKm: km ? String(km) : "" };
  }
  if (!rd) {
    const s = Math.round(dalTimer || 0);
    return { ...BOZZA_CARDIO, tipo: ultimoMezzo(ex, sessions) || predefinito, intensita, ...(s >= 60 ? { durataMin: String(Math.floor(s / 60)), durataSec: s % 60 ? String(s % 60) : "" } : {}) };
  }
  return {
    tipo: tipoCardio(rd), intensita,
    durataMin: String(Math.floor(rd.sec / 60)), durataSec: rd.sec % 60 ? String(rd.sec % 60) : "",
    distanzaKm: rd.km ? String(rd.km) : "", nota: rd.nota || "", bpm: rd.bpm ? String(rd.bpm) : "",
    luogo: rd.luogo || "", dislivello: rd.dislivello ? String(rd.dislivello) : "",
  };
}
