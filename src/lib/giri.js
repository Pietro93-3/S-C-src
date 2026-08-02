// ─── TEMPI PER GIRO ───────────────────────────────────────────────────────────
// Durante un AMRAP (o un FOR TIME a round) si tocca "+ ROUND" a ogni giro
// completato: quello che resta è una lista di istanti, non di durate. Qui gli
// istanti diventano il dato che interessa davvero — quanto è durato ogni giro —
// perché è lì che si vede il calo: i primi tre giri a 1'40" e gli ultimi a 2'30"
// raccontano una gestione del ritmo, il totale da solo no.
//
// L'ultimo giro merita attenzione: se il tempo è scaduto mentre era in corso,
// quel giro è incompleto e non va confrontato con gli altri.

export function giriDaIstanti(istanti = [], fine = null) {
  const marks = (istanti || []).filter(n => Number.isFinite(n) && n >= 0).sort((a, b) => a - b);
  const giri = [];
  let prec = 0;
  for (const m of marks) {
    giri.push({ n: giri.length + 1, durata: Math.max(0, m - prec), completo: true });
    prec = m;
  }
  // Coda: tempo trascorso dopo l'ultimo giro completato
  if (fine != null && fine > prec + 1) {
    giri.push({ n: giri.length + 1, durata: fine - prec, completo: false });
  }
  return giri;
}

export function statisticheGiri(giri = []) {
  const completi = giri.filter(g => g.completo);
  if (!completi.length) return null;
  const durate = completi.map(g => g.durata);
  const somma = durate.reduce((t, d) => t + d, 0);
  const migliore = completi.reduce((a, b) => (b.durata < a.durata ? b : a));
  const peggiore = completi.reduce((a, b) => (b.durata > a.durata ? b : a));
  const media = somma / completi.length;

  // Tenuta del ritmo: prima metà contro seconda metà. Positivo = si è rallentato.
  let derivaPct = null;
  if (completi.length >= 4) {
    const meta = Math.floor(completi.length / 2);
    const primaMeta = durate.slice(0, meta).reduce((t, d) => t + d, 0) / meta;
    const secondaMeta = durate.slice(meta).reduce((t, d) => t + d, 0) / (completi.length - meta);
    if (primaMeta > 0) derivaPct = Math.round(((secondaMeta - primaMeta) / primaMeta) * 100);
  }

  return {
    giriCompleti: completi.length,
    media: Math.round(media),
    migliore: { n: migliore.n, durata: Math.round(migliore.durata) },
    peggiore: { n: peggiore.n, durata: Math.round(peggiore.durata) },
    derivaPct,
  };
}

// Come leggere la deriva del ritmo, quando c'è abbastanza storia per calcolarla.
export function letturaDeriva(derivaPct) {
  if (derivaPct == null) return null;
  if (derivaPct <= -5) return { testo: "sei andato in crescendo", colore: "#3FB950" };
  if (derivaPct < 8) return { testo: "ritmo tenuto costante", colore: "#3FB950" };
  if (derivaPct < 20) return { testo: "leggero calo nella seconda metà", colore: "#F0883E" };
  return { testo: "calo marcato nella seconda metà", colore: "#F85149" };
}

export const fmtGiro = (sec) => {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
