// ─── COMPOSIZIONE CORPOREA STIMATA ────────────────────────────────────────────
// Serve inserire a mano la percentuale di grasso? No, e conviene non farlo.
//
// PERCHÉ NON CHIEDERLA. Le bilance impedenziometriche misurano la resistenza al
// passaggio di corrente, che dipende soprattutto da quanta acqua hai in corpo:
// la stessa persona pesata la sera dopo una giornata salata può "guadagnare" due
// punti di grasso senza che sia cambiato nulla. Come misura settimanale è
// rumore. Un plicometro in mani esperte o una DEXA sono affidabili, ma non li
// hai ogni lunedì mattina.
//
// COSA SI PUÒ FARE CON QUELLO CHE C'È GIÀ. Con altezza e girovita si calcola la
// Relative Fat Mass (Woolcott & Bergman, 2018), validata su oltre diecimila
// persone contro DEXA: usa il rapporto fra altezza e circonferenza vita, non il
// peso, ed è per questo che regge dove le formule basate sull'indice di massa
// corporea sbagliano di più — cioè su chi ha molto muscolo e grasso localizzato
// sull'addome.
//
// ONESTÀ SUL MARGINE. L'errore sul singolo individuo è di alcuni punti
// percentuali: il numero assoluto va preso con le pinze. Quello che vale
// davvero è la DIREZIONE nel tempo, misurata sempre allo stesso modo — e su
// quella la stima è utile quanto una misura costosa.

export const ERRORE_RFM_PUNTI = 5;   // margine dichiarato, in punti percentuali

// Relative Fat Mass: percentuale di grasso stimata da altezza e girovita.
export function rfm({ altezzaCm, vitaCm, sesso = "M" }) {
  const h = Number(altezzaCm) || 0;
  const v = Number(vitaCm) || 0;
  if (h <= 0 || v <= 0) return null;
  const costante = sesso === "F" ? 76 : 64;
  const val = costante - 20 * (h / v);
  if (!Number.isFinite(val) || val <= 0 || val > 70) return null;
  return Math.round(val * 10) / 10;
}

// Massa grassa e massa magra in kg, dalla percentuale stimata.
export function masse({ pesoKg, percentualeGrasso }) {
  const p = Number(pesoKg) || 0;
  const pct = Number(percentualeGrasso);
  if (p <= 0 || !Number.isFinite(pct)) return null;
  const grasso = Math.round(p * (pct / 100) * 10) / 10;
  return { grasso, magra: Math.round((p - grasso) * 10) / 10 };
}

// Indice di massa magra: massa magra rapportata all'altezza, come l'indice di
// massa corporea ma senza contare il grasso. Per un uomo natural allenato i
// valori intorno a 22-24 sono già alti; 25 è il limite che si cita di solito.
export function ffmi({ massaMagraKg, altezzaCm }) {
  const m = Number(massaMagraKg) || 0;
  const h = (Number(altezzaCm) || 0) / 100;
  if (m <= 0 || h <= 0) return null;
  return Math.round((m / (h * h)) * 10) / 10;
}

export function livelloFfmi(valore) {
  const v = Number(valore) || 0;
  if (v <= 0) return null;
  if (v < 18) return { id: "basso", label: "sotto la media" };
  if (v < 20) return { id: "medio", label: "nella media" };
  if (v < 22) return { id: "buono", label: "buona muscolatura" };
  if (v < 24) return { id: "alto", label: "muscolatura sviluppata" };
  return { id: "molto_alto", label: "vicino al limite natural" };
}

// Quadro completo a partire da una singola coppia peso/girovita.
export function composizione({ pesoKg, altezzaCm, vitaCm, sesso = "M" }) {
  const pct = rfm({ altezzaCm, vitaCm, sesso });
  if (pct == null) return null;
  const m = masse({ pesoKg, percentualeGrasso: pct });
  if (!m) return { percentuale: pct, margine: ERRORE_RFM_PUNTI };
  const indice = ffmi({ massaMagraKg: m.magra, altezzaCm });
  return {
    percentuale: pct,
    margine: ERRORE_RFM_PUNTI,
    grassoKg: m.grasso,
    magraKg: m.magra,
    ffmi: indice,
    livelloFfmi: livelloFfmi(indice),
  };
}

// ─── LA DOMANDA CHE CONTA IN UNA FASE ─────────────────────────────────────────
// Non "quanto grasso ho", ma "di quello che ho perso, quanto era grasso?". Con
// due coppie peso+girovita — inizio e oggi — la risposta si stima, e distingue
// una definizione riuscita da una che sta erodendo il muscolo.
export function ripartizioneVariazione({ inizio, oggi, altezzaCm, sesso = "M" }) {
  const a = composizione({ ...inizio, altezzaCm, sesso });
  const b = composizione({ ...oggi, altezzaCm, sesso });
  if (!a?.magraKg || !b?.magraKg) return null;

  const deltaPeso = Math.round((oggi.pesoKg - inizio.pesoKg) * 10) / 10;
  const deltaGrasso = Math.round((b.grassoKg - a.grassoKg) * 10) / 10;
  const deltaMagra = Math.round((b.magraKg - a.magraKg) * 10) / 10;

  // Quota del cambiamento attribuibile al grasso, quando c'è un cambiamento.
  const totale = Math.abs(deltaGrasso) + Math.abs(deltaMagra);
  const quotaGrassoPct = totale > 0 ? Math.round((Math.abs(deltaGrasso) / totale) * 100) : null;

  let lettura = null;
  if (Math.abs(deltaPeso) < 0.3) {
    lettura = deltaGrasso < -0.3 && deltaMagra > 0.3
      ? { id: "ricomposizione", esito: "buono", testo: "Il peso è fermo ma il girovita cala: stai scambiando grasso con massa magra." }
      : { id: "fermo", esito: "neutro", testo: "Né il peso né il girovita si sono mossi abbastanza da dire qualcosa." };
  } else if (deltaPeso < 0) {
    lettura = quotaGrassoPct >= 70
      ? { id: "cut_pulito", esito: "buono", testo: `Del peso perso, la stima attribuisce circa il ${quotaGrassoPct}% al grasso: la definizione sta funzionando.` }
      : { id: "cut_sporco", esito: "attenzione", testo: `Solo circa il ${quotaGrassoPct}% del calo sarebbe grasso: deficit troppo aggressivo, proteine basse o poco stimolo coi pesi.` };
  } else {
    lettura = quotaGrassoPct <= 50
      ? { id: "massa_pulita", esito: "buono", testo: `Del peso preso, circa il ${100 - quotaGrassoPct}% sarebbe massa magra: il surplus è ben calibrato.` }
      : { id: "massa_sporca", esito: "attenzione", testo: `Circa il ${quotaGrassoPct}% dell'aumento sarebbe grasso: conviene ridurre il surplus.` };
  }

  return { deltaPeso, deltaGrasso, deltaMagra, quotaGrassoPct, lettura, da: a, a: b };
}
