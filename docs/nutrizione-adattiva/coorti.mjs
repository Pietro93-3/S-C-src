// ─── COORTI: TRE ANNI DI VITA SIMULATA ────────────────────────────────────────
//   node docs/nutrizione-adattiva/coorti.mjs [cartella src/lib da provare]
// Persone diverse seguono i consigli dell'app per tre anni: cut, mantenimento, bulk.
// Il corpo simulato NON usa le formule dell'app (energia dei tessuti e partizione da
// Hall/Forbes, adattamento metabolico, glicogeno, ciclo mestruale, vacanze, pesate e
// diari saltati), così gli errori vengono fuori invece di annullarsi.
import { pathToFileURL } from "node:url";
import { resolve, dirname } from "node:path";
const qui = dirname(new URL(import.meta.url).pathname);

export async function caricaLib(cartella = resolve(qui, "../../src/lib")) {
  const m = f => import(pathToFileURL(resolve(cartella, f)).href);
  const [a, n, r, v, d, f] = await Promise.all(["tdeeAdattivo.js", "nutrizione.js", "ritmoGrasso.js", "verdettoPeso.js", "dateKeys.js", "fasiNutrizionali.js"].map(m));
  return { ...a, ...n, ...r, ...v, ...f, giorniPrima: d.giorniPrima };
}

const caso = seme => () => { seme |= 0; seme = (seme + 0x6D2B79F5) | 0; let t = Math.imul(seme ^ (seme >>> 15), 1 | seme); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mifflin = (p, h, e, s) => 10 * p + 6.25 * h - 5 * e + (s === "F" ? -161 : 5);
const FATT = { sedentario: 1.2, leggero: 1.375, moderato: 1.55, intenso: 1.725 };

// sotto = quota di calorie che non finisce nel diario; diario/pesate = giorni compilati
export const PERSONE = [
  { nome: "M 80 kg, moderato, 18%", sex: "M", kg: 80, cm: 180, eta: 28, att: "moderato", bf: 18 },
  { nome: "M 72 kg avanzato, 12%", sex: "M", kg: 72, cm: 176, eta: 31, att: "intenso", bf: 12, liv: "avanzato" },
  { nome: "M 95 kg, leggero, 28%", sex: "M", kg: 95, cm: 182, eta: 40, att: "leggero", bf: 28 },
  { nome: "M 130 kg sedentario, 40%", sex: "M", kg: 130, cm: 178, eta: 42, att: "sedentario", bf: 40, solo: "cut" },
  { nome: "M 62 kg magro, neofita", sex: "M", kg: 62, cm: 181, eta: 20, att: "moderato", bf: 11, liv: "neofita", prima: "bulk" },
  { nome: "M 88 kg, 57 anni", sex: "M", kg: 88, cm: 174, eta: 57, att: "leggero", bf: 29 },
  { nome: "F 60 kg, moderato, 27%", sex: "F", kg: 60, cm: 166, eta: 27, att: "moderato", bf: 27, ciclo: 0.9 },
  { nome: "F 52 kg, leggero, 22%", sex: "F", kg: 52, cm: 160, eta: 25, att: "leggero", bf: 22, ciclo: 0.7, prima: "bulk" },
  { nome: "F 75 kg, leggero, 36%", sex: "F", kg: 75, cm: 168, eta: 35, att: "leggero", bf: 36, ciclo: 1.2 },
  { nome: "F 110 kg sedentaria, 47%", sex: "F", kg: 110, cm: 165, eta: 44, att: "sedentario", bf: 47, solo: "cut", ciclo: 1 },
  { nome: "F 58 kg avanzata, 19%", sex: "F", kg: 58, cm: 168, eta: 30, att: "intenso", bf: 19, liv: "avanzato", ciclo: 0.6 },
  { nome: "F 67 kg, 55 anni, sedent.", sex: "F", kg: 67, cm: 162, eta: 55, att: "sedentario", bf: 37 },
  { nome: "M 82 kg, diario -25%, 60% gg", sex: "M", kg: 82, cm: 178, eta: 33, att: "moderato", bf: 21, sotto: 0.25, diario: 0.6, pesate: 0.5 },
  { nome: "F 63 kg, 1 pesata a sett.", sex: "F", kg: 63, cm: 167, eta: 32, att: "leggero", bf: 30, ciclo: 0.9, diario: 0.7, pesate: 0.14 },
];

// Il programma: si cambia fase a peso raggiunto o a settimane finite
function programma(p) {
  const cut = { fase: "cut", pct: -8, max: 20 }, norm = { fase: "normo", pct: 0, max: 8 }, bulk = { fase: "bulk", pct: +5, max: 26 };
  if (p.solo === "cut") return [{ fase: "cut", pct: -12, max: 30 }, { ...norm, max: 6 }];
  return p.prima === "bulk" ? [bulk, norm, cut, norm] : [cut, norm, bulk, norm];
}

export function vivi(p, lib, { seme = 1, giorni = 1095, modo = "consiglio", aggiornaBf = true, mattina = false } = {}) {
  const rnd = caso(seme * 7919 + Math.round(p.kg * 13)), g = (m = 0, sd = 1) => m + sd * Math.sqrt(-2 * Math.log(Math.max(rnd(), 1e-12))) * Math.cos(2 * Math.PI * rnd());
  const giorno = i => lib.giorniPrima("2028-12-31", giorni - 1 - i);
  const sotto = p.sotto ?? 0.08, pDiario = p.diario ?? 0.92, pPesate = p.pesate ?? 0.85;

  // ── corpo ──
  let FM = p.kg * p.bf / 100, FFM = p.kg - FM, acqua = 0, glic = 0, AT = 0;
  const rmr0 = mifflin(p.kg, p.cm, p.eta, p.sex) * (1 + g(0, 0.07));
  const E0 = rmr0 * FATT[p.att] * (1 + g(0, 0.07));
  const costRmr = rmr0 - 21.6 * FFM - 4.5 * FM;
  const attKg = (E0 * 0.9 - rmr0) / p.kg;            // il movimento costa in proporzione al peso
  let mossa = 1, Imant = E0;
  // ── app ──
  const foodLog = {}, bwLog = {};
  const profile = { sex: p.sex, age: p.eta, heightCm: p.cm, weight: p.kg, attivita: p.att, bodyFat: aggiornaBf ? p.bf : undefined };
  const prog = programma(p);
  let nf = 0, inizioFase = 0, goals = null, base0 = p.kg;
  const nuovaFase = i => {
    const f = prog[nf % prog.length]; inizioFase = i; base0 = profile.weight;
    profile.pesoObiettivo = Math.round(base0 * (1 + f.pct / 100) * 2) / 2;
  };
  nuovaFase(0);
  const storia = [];
  let pctFase = 0, applicata = -1;
  let stima = null, target = 0, carbBase = null, cambiSett = 0;

  for (let t = 0; t < giorni; t++) {
    const k = giorno(t), f = prog[nf % prog.length], anno = t % 365;
    const vacanza = (anno >= 215 && anno < 226) || (anno >= 355 && anno < 363);
    if (rnd() < 1 / 150) mossa = 1 + g(0, 0.13);     // cambia lavoro, sport, stagione

    // ── ci si pesa al mattino, a digiuno ──
    acqua = 0.75 * acqua + g(0, 0.26);
    const c28 = t % 28, ciclo = p.ciclo && c28 > 19 ? p.ciclo * Math.sin(Math.PI * (c28 - 19) / 9) : 0;
    if (!vacanza && rnd() < pPesate) {
      bwLog[k] = { kg: Math.round((FM + FFM + glic + acqua + ciclo + g(0, 0.1) + (rnd() < 0.03 ? 0.6 + rnd() : 0)) * 10) / 10 };
      profile.weight = bwLog[k].kg;
    }

    // ── lunedì: si apre l'app ──
    const peso = FM + FFM;
    if (t % 7 === 0) {
      if (aggiornaBf && t && t % 91 === 0) profile.bodyFat = Math.max(4, Math.round(100 * FM / peso + g(0, 2.5)));
      const vista = mattina && foodLog[k] === undefined ? { ...foodLog, [k]: [{ kcal: 0.18 * target, carb: 40, prot: 10, gras: 8 }] } : foodLog;
      stima = lib.stimaAdattiva({ foodLog: vista, bwLog, profile, oggiKey: k, percentualeGrasso: Number(profile.bodyFat) || undefined });
      const pesoOra = (stima.pronto && stima.pesoTrend) || profile.weight;
      const dir = lib.direzionePeso(profile, pesoOra);
      const mb = lib.metabolismoBasale({ pesoKg: profile.weight, altezzaCm: p.cm, eta: p.eta, sesso: p.sex });
      if (!goals) { goals = { kcal: lib.fabbisogno({ mb, attivita: p.att, obiettivo: dir }) }; }
      const ritmo = lib.ritmoConsigliato({ pesoKg: pesoOra, bfPct: Number(profile.bodyFat) || null, sesso: p.sex, direzione: dir });
      cambiSett = 0;
      let c = null;
      if (modo === "consiglio" && !vacanza) {
        for (let j = 0; j < 6; j++) {                 // si tocca finché l'app propone
          c = lib.suggerimentoCalorie({ stima, targetAttuale: goals.kcal, ritmoPctSett: ritmo.pctSett, profile });
          if (!c.cambia) break;
          goals = { kcal: c.target }; cambiSett++;
        }
      }
      if (modo === "fase" && !vacanza) {               // chi sceglie la fase nella sua pagina
        const base = lib.pavimentoCalorico && stima.pronto ? stima.tdee : (lib.fabbisognoReale({ foodLog, bwLog, oggiKey: k }).kcalStimate || lib.fabbisogno({ mb, attivita: p.att, obiettivo: "mantenere" }));
        const calcolo = lib.calcolaFase({ faseId: { cut: "definizione", bulk: "massa", normo: "mantenimento" }[f.fase], livello: p.liv, tdee: base, pesoKg: profile.weight, sesso: p.sex, massaGrassa: stima.massaGrassa });
        const n = t - inizioFase;
        if (applicata !== nf) { goals = { kcal: calcolo.kcal }; applicata = nf; }
        else if (lib.ritmoDiFase) {
          c = lib.suggerimentoCalorie({ stima, targetAttuale: goals.kcal, ritmoPctSett: lib.ritmoDiFase({ calcolo, pesoKg: pesoOra, massaGrassa: stima.massaGrassa }), profile });
          if (c.cambia) { goals = { kcal: c.target }; cambiSett = 1; }
        } else if (n % 14 === 0) {
          const s = lib.suggerimentoAggiustamento({ calcolo, prog: lib.progressoFase({ bwLog, faseDal: giorno(inizioFase), oggiKey: k, calcolo }), kcalAttuali: goals.kcal });
          if (s?.serve) { goals = { kcal: s.nuoveKcal }; cambiSett = 1; }
        }
        pctFase = (calcolo.trendKgSett[0] + calcolo.trendKgSett[1]) / 2 / profile.weight * 100;
      }
      storia.push({ t, fase: f.fase, nuova: t - inizioFase, k, stima, peso, bf: 100 * FM / peso, dir: modo === "consiglio" ? dir : { cut: "perdere", bulk: "aumentare", normo: "mantenere" }[f.fase], pctPiano: modo === "consiglio" ? ritmo.pctSett : pctFase, kcal: goals.kcal, tocchi: cambiSett,
        E: 0, reale: lib.fabbisognoReale({ foodLog, bwLog, oggiKey: k }) });
      const arrivato = f.pct < 0 ? pesoOra <= profile.pesoObiettivo + 0.5 : f.pct > 0 ? pesoOra >= profile.pesoObiettivo - 0.5 : false;
      if ((t - inizioFase) / 7 >= f.max || (f.pct && t - inizioFase > 21 && arrivato)) { nf++; nuovaFase(t); }
    }

    // ── si mangia ──
    target = goals.kcal;
    const we = t % 7 >= 5 ? 0.07 : -0.028;
    const Irep = Math.max(700, target * (1 + we) + g(0, target * 0.07));
    const Itrue = vacanza ? E0 * 1.18 + g(0, 300) : Irep / (1 - sotto);
    const carb = 0.45 * Itrue / 4; carbBase = carbBase == null ? carb : 0.985 * carbBase + 0.015 * carb;

    // ── si spende ──
    AT += (0.12 * (Itrue - Imant) - AT) / 14;
    Imant += (Itrue - Imant) * 0.004;
    const E = costRmr + 21.6 * FFM + 4.5 * FM + attKg * peso * mossa + 0.1 * Itrue + AT + g(0, 60);
    const bil = Itrue - E, q = FM / (FM + 10.4);
    const pf = bil < 0 ? q + (1 - q) * 0.4 : Math.max(p.liv === "neofita" ? 0.35 : p.liv === "avanzato" ? 0.6 : 0.5, q * 0.85);
    const rho = pf * 9440 + (1 - pf) * (bil < 0 ? 1816 : 2700), d = bil / rho;
    FM = Math.max(2, FM + pf * d); FFM += (1 - pf) * d;

    glic += (1.4 * Math.tanh((carb - carbBase) / 120) - glic) / 3;
    if (!vacanza && rnd() < pDiario) foodLog[k] = [{ kcal: Math.round(Irep), carb: Math.round(0.45 * Irep / 4), prot: Math.round(0.28 * Irep / 4), gras: Math.round(0.27 * Irep / 9) }];
    // Il consumo che l'app può vedere: nelle unità (sbagliate) del diario
    const s = storia.at(-1); (s.Es ||= []).push(E - (Itrue - (vacanza ? Itrue : Irep)));
  }
  for (const s of storia) s.E = s.Es.reduce((a, b) => a + b, 0) / s.Es.length;
  return storia;
}

const media = v => v.reduce((a, b) => a + b, 0) / (v.length || 1), pctl = (v, q) => [...v].sort((a, b) => a - b)[Math.floor(q * (v.length - 1))] ?? NaN;
export function misura(vite) {
  const tutte = vite.flat().filter(s => s.stima.pronto && s.t >= 28);
  const e = tutte.map(s => s.stima.tdee - s.E);
  const per = f => media(tutte.filter(s => s.fase === f && s.nuova >= 21).map(s => s.stima.tdee - s.E));
  const rit = [];                                     // ritmo ottenuto / ritmo promesso, dopo 3 settimane di fase
  let contro = 0, conta = 0;
  for (const v of vite) for (let i = 4; i < v.length; i++) {
    const a = v[i - 4], b = v[i];
    if (a.fase !== b.fase || a.nuova < 14 || b.nuova < a.nuova || !a.pctPiano || a.dir !== b.dir || a.dir === "mantenere") continue;
    const r = (b.peso - a.peso) / a.peso * 100 / 4; rit.push(r / a.pctPiano); conta++; if (r * a.pctPiano < 0) contro++;
  }
  const quieti = tutte.filter(s => s.nuova >= 21);
  const re = tutte.filter(s => s.reale.pronto).map(s => Math.abs(s.reale.kcalStimate - s.E));
  return {
    err: Math.round(media(e.map(Math.abs))), p95: Math.round(pctl(e.map(Math.abs), 0.95)), bias: Math.round(media(e)),
    cut: Math.round(per("cut")), normo: Math.round(per("normo")), bulk: Math.round(per("bulk")),
    dentro2sd: Math.round(100 * media(tutte.map(s => +(Math.abs(s.stima.tdee - s.E) < 2 * s.stima.sd)))), sd: Math.round(media(tutte.map(s => s.stima.sd))),
    peso: +media(tutte.map(s => Math.abs(s.stima.pesoTrend - s.peso))).toFixed(2), rifiutate: Math.max(...tutte.map(s => s.stima.anomalie.length)),
    ritmo: +media(rit).toFixed(2), contro: Math.round(100 * contro / (conta || 1)), err21: Math.round(media(re)), ritocchi: Math.round(100 * media(quieti.map(s => +(s.tocchi > 0)))), conf: Math.round(media(tutte.map(s => s.stima.confidenza))),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lib = await caricaLib(process.argv[2] && resolve(process.argv[2]));
  const opz = JSON.parse(process.argv[3] || "{}"), righe = {}, tutte = [];
  for (const p of PERSONE) { const v = [1, 2, 3, 4].map(seme => vivi(p, lib, { seme, ...opz })); tutte.push(...v); righe[p.nome] = { ...misura(v), kg: v.map(x => Math.round(x.at(-1).peso)).join(" ") }; }
  righe.TOTALE = misura(tutte);
  righe["  primi 6 mesi"] = misura(tutte.map(v => v.filter(s => s.t < 180)));
  righe["  oltre 6 mesi"] = misura(tutte.map(v => v.filter(s => s.t >= 190)));
  console.table(righe);
}
