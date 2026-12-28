// ─── CARDIO A FASI ────────────────────────────────────────────────────────────
// Gli allenamenti CBI e CAI creati dall'utente: niente esercizi, solo fasi su un
// mezzo. cfg = { mezzo, tipo: "cbi"|"cai", riscaldamento, blocchi, defaticamento, prep }.
// Un blocco è { volte, fasi, senzaFine } e una fase { tipo, nome?, … } con una misura
// sola: `sec` (a tempo), `m` (a metri) o `libera`. Le ultime due finiscono quando si
// tocca "Fatto". Da qui nascono le tappe del cronometro (stessa forma dell'Afterburner).
import { CARDIO_TYPES } from "../data/cardio.js";
import { fmtPace } from "./runningStats.js";

export const nomeMezzo = id => CARDIO_TYPES.find(t => t.id === id)?.label || "Altro";
export const INTENSITA = { cbi: "facile", cai: "intensa" };
export const PREP = 10;
export const FASE_NOME_MAX = 20;

export const RITMI = { forte: "Veloce", medio: "Medio", lento: "Lento", fermo: "Riposo" };
const NOMI = { ...RITMI, costante: "Ritmo costante", riscaldamento: "Riscaldamento", defaticamento: "Defaticamento" };
export const nomeFase = f => f.nome?.trim() || NOMI[f.tipo];

export const MODELLO = {
  cbi: { mezzo: "corsa", tipo: "cbi", riscaldamento: null, blocchi: [{ volte: 1, fasi: [{ tipo: "costante", sec: 2400 }] }], defaticamento: null },
  cai: { mezzo: "corsa", tipo: "cai", riscaldamento: { tipo: "riscaldamento", sec: 600 }, blocchi: [{ volte: 6, fasi: [{ tipo: "forte", sec: 30 }, { tipo: "lento", sec: 90 }] }], defaticamento: { tipo: "defaticamento", sec: 300 } },
};

// La prima forma (v100) aveva solo tempi: { volte, forte, lento } e numeri ai due
// capi. Sta ancora nei circuiti salvati e nelle copie in diario: si passa di qui.
export function normale(cfg) {
  const capo = (v, tipo) => (typeof v === "number" ? (v > 0 ? { tipo, sec: v } : null) : v || null);
  return {
    ...cfg,
    riscaldamento: capo(cfg.riscaldamento, "riscaldamento"),
    defaticamento: capo(cfg.defaticamento, "defaticamento"),
    blocchi: cfg.blocchi.map(b => (b.fasi ? b : {
      volte: b.volte,
      fasi: b.forte > 0 ? [{ tipo: "forte", sec: b.forte }, ...(b.lento > 0 ? [{ tipo: "lento", sec: b.lento }] : [])] : [{ tipo: "costante", sec: b.lento }],
    })),
  };
}
export const eCostante = cfg => normale(cfg).blocchi.every(b => b.fasi.every(f => f.tipo === "costante"));
export const aperta = f => !!(f.m || f.libera);
const buona = f => !f || f.libera || f.m > 0 || f.sec > 0;
export const valida = cfg => { const c = normale(cfg); return [c.riscaldamento, c.defaticamento, ...c.blocchi.flatMap(b => b.fasi)].every(buona); };

// Una fase aperta ha `sec: null` finché non si tocca "Fatto"
export function tappeFasi(cfg) {
  const { riscaldamento, blocchi, defaticamento } = normale(cfg);
  const fasi = [];
  if (riscaldamento) fasi.push(riscaldamento);
  for (const b of blocchi) {
    for (let i = 0; i < b.volte; i++) {
      fasi.push(...(b.senzaFine && i === b.volte - 1 && b.fasi.length > 1 ? b.fasi.slice(0, -1) : b.fasi));
    }
  }
  if (defaticamento) fasi.push(defaticamento);
  // Si contano le fasi più impegnative: "Veloce 2 di 6"
  const conta = ["forte", "medio"].find(t => fasi.some(f => f.tipo === t));
  const tot = {}, n = {};
  for (const f of fasi) if (f.tipo === conta) tot[nomeFase(f)] = (tot[nomeFase(f)] || 0) + 1;
  return fasi.map(f => {
    const nome = nomeFase(f);
    return {
      tipo: f.tipo, ...(f.nome?.trim() ? { nome } : {}), sec: aperta(f) ? null : f.sec, ...(f.m ? { m: f.m } : {}),
      ...(f.tipo === conta ? { n: (n[nome] = (n[nome] || 0) + 1), tot: tot[nome] } : {}),
    };
  });
}

// ── Quanto dura, quanto è lungo ───────────────────────────────────────────────
// I secondi delle sole fasi a tempo
export const totaleFasi = cfg => tappeFasi(cfg).reduce((s, t) => s + (t.sec || 0), 0);
export const soloTempo = cfg => tappeFasi(cfg).every(t => t.sec != null);

export const testoDurata = s => {
  const r0 = Math.round(s), m = Math.floor(r0 / 60), r = r0 % 60;
  return !m ? `${r}"` : r ? `${m}'${String(r).padStart(2, "0")}"` : `${m}'`;
};
export const testoMetri = m => (m < 1000 ? `${m} m` : `${String(Math.round(m) / 1000).replace(".", ",")} km`);
export const testoMisura = f => (f.m ? testoMetri(f.m) : f.libera || f.sec == null ? "a tocco" : testoDurata(f.sec));

export function testoTotale(cfg) {
  const t = tappeFasi(cfg);
  const sec = totaleFasi(cfg), m = t.reduce((s, x) => s + (x.m || 0), 0), libere = t.filter(x => x.sec == null && !x.m).length;
  return [m && testoMetri(m), sec && testoDurata(sec), libere && `${libere} ${libere === 1 ? "fase" : "fasi"} a tocco`].filter(Boolean).join(" + ") || "0";
}

// I chilometri si sanno solo se ogni tratto in movimento era a metri
const kmDi = (tappe, contata) => {
  const mosse = tappe.filter(t => t.tipo !== "fermo");
  return mosse.length && mosse.every(contata) ? mosse.reduce((s, t) => s + t.m, 0) / 1000 : null;
};
export const kmPrevisti = cfg => kmDi(tappeFasi(cfg), t => t.m > 0);
export const kmFatti = tappe => kmDi(tappe, t => t.m > 0 && t.fatta);

// Solo per disegnare il profilo: quanto spazio dare a una fase senza durata
const SEC_AL_METRO = { corsa: 0.33, camminata: 0.7, bici: 0.13, cyclette: 0.13, nuoto: 1.4, vogatore: 0.26 };
export const pesoFase = (t, mezzo) => Math.max(1, t.sec ?? (t.m ? t.m * (SEC_AL_METRO[mezzo] || 0.3) : 60));

// ── Testi ─────────────────────────────────────────────────────────────────────
const testoFase = f => `${testoMisura(f)} ${f.nome?.trim() || NOMI[f.tipo].toLowerCase()}`;
const testoBlocco = b => `${b.volte > 1 ? `${b.volte} × ` : ""}${b.fasi.map(testoFase).join(" + ")}`;

export function riassuntoFasi(cfg) {
  const c = normale(cfg);
  if (!eCostante(c)) return `${nomeMezzo(c.mezzo)}, ${c.blocchi.map(testoBlocco).join(", poi ")}`;
  const f = c.blocchi[0].fasi[0];
  return `${nomeMezzo(c.mezzo)}, ${f.libera ? "" : `${testoMisura(f)} `}a ritmo costante`;
}

export function righeFasi(cfg) {
  if (eCostante(cfg)) return [];
  const c = normale(cfg);
  const capo = f => f && `${nomeFase(f)} ${testoMisura(f)}`;
  return [
    capo(c.riscaldamento),
    ...c.blocchi.map(b => testoBlocco(b) + (b.senzaFine && b.fasi.length > 1 ? ", tranne l'ultima volta" : "")),
    capo(c.defaticamento),
    `In tutto ${testoTotale(c)}`,
  ].filter(Boolean);
}

// "Corsa 6 × 30/90": il nome proposto finché non se ne scrive uno
export function nomeProposto(cfg) {
  const c = normale(cfg), [b] = c.blocchi, libere = b.fasi.some(f => f.libera);
  const come = eCostante(c) ? (libere ? "a ritmo costante" : testoMisura(b.fasi[0]))
    : c.blocchi.length > 1 ? "a blocchi"
    : libere || b.fasi.length > 3 ? "a intervalli"
    : `${b.volte} × ${b.fasi.map(testoMisura).join("/")}`;
  return `${nomeMezzo(c.mezzo)} ${come}`;
}

// ── I tratti segnati col cronometro ───────────────────────────────────────────
export const trattiSegnati = tappe => tappe.filter(t => t.fatta && t.tipo !== "fermo").map(t => ({ nome: nomeFase(t), ...(t.m ? { m: t.m } : {}), sec: Math.round(t.sec) }));

export function passoMezzo(mezzo, m, sec) {
  if (!(m > 0) || !(sec > 0)) return null;
  if (mezzo === "corsa" || mezzo === "camminata") return `${fmtPace(Math.round(sec / m * 1000))} al km`;
  if (mezzo === "nuoto") return `${fmtPace(Math.round(sec / m * 100))} ogni 100 m`;
  if (mezzo === "vogatore") return `${fmtPace(Math.round(sec / m * 500))} ogni 500 m`;
  if (mezzo === "bici" || mezzo === "cyclette") return `${(m / sec * 3.6).toFixed(1).replace(".", ",")} km/h`;
  return null;
}

// Una voce per tratto uguale: { titolo: "Veloce 400 m", tempi: ["1'32\"", …], media }
export function riepilogoTratti(tratti, mezzo) {
  const gruppi = new Map();
  for (const t of tratti || []) {
    const k = `${t.nome} ${t.m ? testoMetri(t.m) : ""}`.trim();
    gruppi.set(k, [...(gruppi.get(k) || []), t]);
  }
  return [...gruppi].map(([titolo, l]) => {
    const medio = l.reduce((s, t) => s + t.sec, 0) / l.length, passo = passoMezzo(mezzo, l[0].m, medio);
    return { titolo, tempi: l.map(t => testoDurata(t.sec)), media: [l.length > 1 && `media ${testoDurata(medio)}`, passo].filter(Boolean).join(", ") || null };
  });
}

// ── I pulsanti + e − ──────────────────────────────────────────────────────────
// Passi piccoli sui valori bassi, larghi su quelli alti
const scatto = (v, verso, passo, { min, max }) => {
  const p = verso > 0 ? passo(v) : passo(v - 1);
  return Math.min(max, Math.max(min, verso > 0 ? Math.floor(v / p) * p + p : Math.ceil(v / p) * p - p));
};
export const passoTempo = (sec, verso, { min = 5, max = 3600 } = {}) =>
  scatto(sec, verso, s => (s < 60 ? 5 : s < 180 ? 15 : s < 600 ? 30 : s < 1200 ? 60 : 300), { min, max });
export const passoMetri = (m, verso, { min = 25, max = 100000 } = {}) =>
  scatto(m, verso, x => (x < 200 ? 25 : x < 1000 ? 50 : x < 3000 ? 100 : x < 10000 ? 500 : 1000), { min, max });
