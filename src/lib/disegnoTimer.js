// ─── COM'È FATTO UN TIMER, IN UN ANELLO ───────────────────────────────────────
// Prima di partire: spicchi lunghi quanto durano, `via` = lavoro (1) o pausa (0), più il
// tempo totale. `totale` null = non si sa quando finisce. Senza React: si prova da solo.
const fila = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const MAX = 44; // oltre, gli spicchi diventano puntini: si disegna un set per spicchio

// n volte lo stesso blocco, con una pausa in mezzo
function ripeti(blocco, n, riposo) {
  const dur = blocco.reduce((s, p) => s + p.sec, 0);
  const uno = blocco.length * n + n - 1 > MAX ? [{ sec: dur, via: 1 }] : blocco;
  return fila(n, i => (i ? [{ sec: riposo, via: 0 }, ...uno] : uno)).flat();
}

// `minuti` = gli esercizi di un EMOM, minuto per minuto: uno vuoto è un riposo
export function disegnoTimer(mode, cfg, minuti = []) {
  let pezzi;
  if (mode === "amrap") pezzi = [{ sec: cfg.amrapMin * 60, via: 1 }, ...(cfg.amrapExtra || []).flatMap(b => [{ sec: b.rest, via: 0 }, { sec: b.min * 60, via: 1 }])];
  else if (mode === "emom") pezzi = ripeti(fila(cfg.emomRounds, i => ({ sec: cfg.emomIntSec, via: minuti.length > 1 && !minuti[i % minuti.length].length ? 0 : 1 })), cfg.emomSets || 1, cfg.emomSetRest);
  else if (mode === "tabata") pezzi = ripeti(fila(cfg.tabRounds, () => [{ sec: cfg.tabWorkSec, via: 1 }, { sec: cfg.tabRestSec, via: 0 }]).flat(), cfg.tabSets || 1, cfg.tabSetRest);
  else if (mode === "fortime" && cfg.capMin > 0) pezzi = ripeti([{ sec: cfg.capMin * 60, via: 1 }], cfg.ftSets || 1, cfg.ftSetRest);
  // Death By: ogni giro pesa un po' di più. For Time senza limite: una pista da riempire
  else return { totale: null, pezzi: mode === "deathby" ? fila(12, i => ({ sec: 1, via: 0.16 + i * 0.076 })) : fila(40, () => ({ sec: 1, via: 0 })) };
  return { totale: pezzi.reduce((s, p) => s + p.sec, 0), pezzi };
}
