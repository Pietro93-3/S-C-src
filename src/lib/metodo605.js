// ─── METODO 605 (piramidale discendente autoregolato) ─────────────────────────
// Regole matematiche BLINDATE (fornite esplicitamente, non dedotte dagli esempi):
//   - dentro la stessa seduta ogni serie scala del decremento di fascia
//   - ad ogni nuovo allenamento tutte le serie salgono dell'incremento di fascia
//   - il carico della 1ª serie del 1º allenamento è esattamente il 6RM inserito
//
//   carico(serie n, allenamento w) = 6RM − dec×(n−1) + inc×(w−1)
//
// Le ripetizioni non sono prescritte: si va a cedimento tecnico. Il loro crollo
// fisiologico settimana dopo settimana è il segnale della progressione.
//
// Varianti per fascia di 6RM (tabella del documento):
//   605 → 50-90 kg   · +2,5 / −5
//   610 → 90-140 kg  · +5   / −10
//   615 → 140-180 kg · +7,5 / −15
//   620 → oltre 180  · +10  / −20

// Il recupero è 2'-4' per tutte le varianti: le serie sono a cedimento, serve
// tempo per ripresentarsi carichi sulla successiva.
export const RECUPERO_605 = "2'-4'";

export const VARIANTI_605 = [
  { nome: '605', maxRM: 90,       decPerSerie: 5,  incPerSessione: 2.5, recupero: RECUPERO_605 },
  { nome: '610', maxRM: 140,      decPerSerie: 10, incPerSessione: 5,   recupero: RECUPERO_605 },
  { nome: '615', maxRM: 180,      decPerSerie: 15, incPerSessione: 7.5, recupero: RECUPERO_605 },
  { nome: '620', maxRM: Infinity, decPerSerie: 20, incPerSessione: 10,  recupero: RECUPERO_605 },
];

// Variante da usare in base al 6RM (estremo inferiore incluso).
export function variante605(sixRM) {
  const rm = Number(sixRM) || 0;
  return VARIANTI_605.find(v => rm < v.maxRM) || VARIANTI_605[VARIANTI_605.length - 1];
}

export const METODO_605 = VARIANTI_605[0];

// 6RM stimato dal massimale, con la stessa formula (Epley) usata dai carichi di
// riferimento: nRM = 1RM / (1 + n/30), quindi il 6RM è il 1RM diviso 1,2.
// Serve solo come punto di partenza: il 6RM misurato resta più affidabile.
export function stima6RM(oneRepMax) {
  const rm = Number(oneRepMax) || 0;
  if (rm <= 0) return 0;
  return Math.round((rm / 1.2) * 2) / 2;
}

// Carico di una singola serie. serieIdx e allenamentoIdx sono 0-based.
// Senza cfg esplicita la variante si sceglie dal 6RM.
export function carico605(sixRM, serieIdx, allenamentoIdx, cfg = null) {
  cfg = cfg || variante605(sixRM);
  return carico605Con(sixRM, serieIdx, allenamentoIdx, cfg);
}

function carico605Con(sixRM, serieIdx, allenamentoIdx, cfg) {
  const base = Number(sixRM) || 0;
  if (base <= 0) return 0;
  const raw = base - cfg.decPerSerie * serieIdx + cfg.incPerSessione * allenamentoIdx;
  const kg = Math.round(raw * 2) / 2; // 0.5 kg
  return kg > 0 ? kg : 0;
}

// Tutti i carichi di un allenamento (numSerie serie, 0-based su allenamentoIdx).
// Senza cfg la variante (605/610/615/620) si sceglie dal 6RM.
export function carichi605(sixRM, allenamentoIdx, numSerie = 4, cfg = null) {
  const c = cfg || variante605(sixRM);
  const out = [];
  for (let n = 0; n < numSerie; n++) out.push(carico605Con(sixRM, n, allenamentoIdx, c));
  return out;
}
