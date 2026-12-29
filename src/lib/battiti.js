// ─── BATTITI A CONFRONTO ──────────────────────────────────────────────────────
// `bpm` = battiti medi, facoltativi, scritti a mano: in cardioLog e in ex.runData.
// Si confrontano solo prove uguali (stesso circuito e stesso mezzo, o stesso tipo e
// intensità) e lunghe quasi uguali: su 20 e su 60 minuti il cuore non sta allo stesso posto.
import { CARDIO_TYPES, CARDIO_INTENSITIES } from "../data/cardio.js";
import { tipoCardio } from "./cardioCircuito.js";
import { eAfterburner } from "./afterburner.js";
import { testoEn } from "./nomiEsercizi.js";

const DURATA = 0.2;            // entro il 20% dall'ultima
export const MARGINE_BPM = 3;  // sotto è rumore: caffè, sonno, caldo
const mezzo = t => CARDIO_TYPES.find(x => x.id === t)?.label || "Altro";
const media = l => Math.round(l.reduce((a, p) => a + p.bpm, 0) / l.length);

// → [{ chiave, nome, prove: [{ data, bpm, sec, km }] }], prima quella fatta più di recente
export function provePerBattiti(cardioLog = {}, sessions = {}, oggi) {
  const gruppi = {};
  const metti = (chiave, nome, p) => { if (p.bpm > 0 && p.sec > 0 && (!oggi || p.data <= oggi)) (gruppi[chiave] ||= { chiave, nome, tutte: [] }).tutte.push(p); };
  const libera = (data, e) => {
    const inten = CARDIO_INTENSITIES.find(i => i.id === e.intensita)?.label.toLowerCase();
    const tipo = CARDIO_TYPES.find(t => t.id === e.tipo), sec = (Number(e.durataMin) || 0) * 60 + (Number(e.durataSec) || 0), km = Number(e.distanzaKm) || 0;
    // Due salite non si confrontano: serve lo stesso posto
    const dove = String(e.luogo || "").trim();
    if (dove) { metti(`${e.tipo}|${dove.toLowerCase()}`, `${mezzo(e.tipo)}, ${dove}`, { data, bpm: e.bpm, sec, km }); return; }
    if (tipo?.montagna || e.dislivello > 0) return;
    metti(`${e.tipo}|${e.intensita}`, `${mezzo(e.tipo)}${inten ? ` ${inten}` : ""}`, { data, bpm: e.bpm, sec, km });
  };
  for (const [data, lista] of Object.entries(cardioLog)) for (const e of lista || []) libera(data, e);
  for (const [data, s] of Object.entries(sessions)) for (const ex of s?.sessione || []) {
    const rd = ex.runData;
    if (!rd?.bpm) continue;
    // Un cardio programmato si confronta con quelli scritti a mano
    if (ex.previsto) { libera(data, { ...rd, durataSec: rd.sec, distanzaKm: rd.km }); continue; }
    const t = tipoCardio(rd), cd = ex.condData;
    const prova = eAfterburner(ex) ? "aft" : cd ? `${cd.condId}|${cd.versione || ""}` : ex.nome;
    metti(`${prova}|${t}`, `${eAfterburner(ex) ? "Afterburner" : testoEn(ex.nome)}, ${mezzo(t).toLowerCase()}`, { data, bpm: rd.bpm, sec: rd.sec, km: Number(rd.km) || 0 });
  }
  return Object.values(gruppi).map(({ tutte, ...g }) => {
    tutte.sort((a, b) => a.data.localeCompare(b.data));
    const ultima = tutte.at(-1);
    return { ...g, prove: tutte.filter(p => Math.abs(p.sec - ultima.sec) <= ultima.sec * DURATA) };
  }).sort((a, b) => b.prove.at(-1).data.localeCompare(a.prove.at(-1).data) || b.prove.length - a.prove.length);
}

// Le prime contro le ultime: fino a tre per parte, mai la stessa prova due volte
export function confrontoBattiti(prove) {
  if (prove.length < 2) return null;
  const n = Math.min(3, Math.floor(prove.length / 2));
  const prima = media(prove.slice(0, n)), ora = media(prove.slice(-n)), delta = ora - prima;
  return { prima, ora, delta, esito: Math.abs(delta) < MARGINE_BPM ? "uguale" : delta < 0 ? "meno" : "piu" };
}
