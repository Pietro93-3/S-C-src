// ─── CARDIO A FASI ────────────────────────────────────────────────────────────
// Gli allenamenti CBI e CAI creati dall'utente: niente esercizi, solo tempi su un
// mezzo. cfg = { mezzo, tipo: "cbi"|"cai", riscaldamento, blocchi, defaticamento },
// in secondi; un blocco è { volte, forte, lento }, e con forte 0 è ritmo costante.
// Da qui nascono le tappe del cronometro (stessa forma dell'Afterburner).
import { CARDIO_TYPES } from "../data/cardio.js";

export const nomeMezzo = id => CARDIO_TYPES.find(t => t.id === id)?.label || "Altro";
export const INTENSITA = { cbi: "facile", cai: "intensa" };

export const MODELLO = {
  cbi: { mezzo: "corsa", tipo: "cbi", riscaldamento: 0, blocchi: [{ volte: 1, forte: 0, lento: 2400 }], defaticamento: 0 },
  cai: { mezzo: "corsa", tipo: "cai", riscaldamento: 600, blocchi: [{ volte: 6, forte: 30, lento: 90 }], defaticamento: 300 },
};
export const eCostante = cfg => !cfg.blocchi.some(b => b.forte > 0);

export function tappeFasi({ riscaldamento, blocchi, defaticamento }) {
  const out = [];
  const tot = blocchi.reduce((s, b) => s + (b.forte > 0 ? b.volte : 0), 0);
  let n = 0;
  if (riscaldamento > 0) out.push({ tipo: "riscaldamento", sec: riscaldamento });
  for (const b of blocchi) {
    for (let i = 0; i < b.volte; i++) {
      if (b.forte > 0) out.push({ tipo: "forte", sec: b.forte, n: ++n, tot });
      if (b.lento > 0) out.push({ tipo: b.forte > 0 ? "lento" : "costante", sec: b.lento });
    }
  }
  if (defaticamento > 0) out.push({ tipo: "defaticamento", sec: defaticamento });
  return out;
}
export const totaleFasi = cfg => tappeFasi(cfg).reduce((s, t) => s + t.sec, 0);

export const testoDurata = s => {
  const m = Math.floor(s / 60), r = Math.round(s % 60);
  return !m ? `${r}"` : r ? `${m}'${String(r).padStart(2, "0")}"` : `${m}'`;
};
const testoBlocco = b => `${b.volte} × ${testoDurata(b.forte)} veloce${b.lento ? ` + ${testoDurata(b.lento)} lento` : ""}`;

export const riassuntoFasi = cfg =>
  `${nomeMezzo(cfg.mezzo)}, ${eCostante(cfg) ? `${testoDurata(totaleFasi(cfg))} a ritmo costante` : cfg.blocchi.map(testoBlocco).join(", poi ")}`;

export function righeFasi(cfg) {
  if (eCostante(cfg)) return [];
  return [
    cfg.riscaldamento > 0 && `Riscaldamento ${testoDurata(cfg.riscaldamento)}`,
    ...cfg.blocchi.map(testoBlocco),
    cfg.defaticamento > 0 && `Defaticamento ${testoDurata(cfg.defaticamento)}`,
    `In tutto ${testoDurata(totaleFasi(cfg))}`,
  ].filter(Boolean);
}

// "Corsa 6 × 30/90": il nome proposto finché non se ne scrive uno
export function nomeProposto(cfg) {
  const b = cfg.blocchi[0];
  return `${nomeMezzo(cfg.mezzo)} ${eCostante(cfg) ? testoDurata(totaleFasi(cfg)) : cfg.blocchi.length > 1 ? "a blocchi" : `${b.volte} × ${testoDurata(b.forte)}/${testoDurata(b.lento)}`}`;
}

// I pulsanti + e −: passi piccoli sui tempi brevi, larghi su quelli lunghi
export function passoTempo(sec, verso, { min = 5, max = 3600 } = {}) {
  const passo = s => (s < 60 ? 5 : s < 180 ? 15 : s < 600 ? 30 : s < 1200 ? 60 : 300);
  const p = verso > 0 ? passo(sec) : passo(sec - 1);
  const nuovo = verso > 0 ? Math.floor(sec / p) * p + p : Math.ceil(sec / p) * p - p;
  return Math.min(max, Math.max(min, nuovo));
}
