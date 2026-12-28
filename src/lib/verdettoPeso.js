// ─── STA FUNZIONANDO? ─────────────────────────────────────────────────────────
// Una frase al posto di tre pagine di numeri: confronta dove si vuole andare con
// dove sta andando il peso di tendenza.

// La direzione si deduce dal peso da raggiungere: chiederla a parte permetteva di
// scrivere 75 kg e restare su "mantenere". Senza un peso vale la scelta del profilo.
export function direzionePeso(profile, pesoOra) {
  const target = Number(profile?.pesoObiettivo) || 0;
  if (!(target > 0) || !(pesoOra > 0)) return profile?.obiettivoPeso || "mantenere";
  const d = target - pesoOra;
  return Math.abs(d) < 0.5 ? "mantenere" : d < 0 ? "perdere" : "aumentare";
}

export function verdettoPeso({ stima, direzione, kgSettPiano = 0 }) {
  if (!stima?.pronto) return null;
  const v = stima.pendenzaKgSett;
  if (direzione !== "perdere" && direzione !== "aumentare") {
    if (Math.abs(v) < 0.1) return { ok: true, testo: "Il peso è stabile, come vuoi tu" };
    return { ok: false, testo: `Il peso ${v > 0 ? "sale" : "scende"}, ma vuoi mantenerlo` };
  }
  const giu = direzione === "perdere";
  const passo = giu ? -v : v;                          // positivo = verso l'obiettivo
  const vuoi = giu ? "scendere" : "salire";
  if (passo < -0.05) return { ok: false, testo: `Il peso ${giu ? "sale" : "scende"}, ma vuoi ${vuoi}` };
  if (passo <= 0.05) return { ok: false, testo: `Il peso è fermo, ma vuoi ${vuoi}` };
  const verbo = giu ? "scendendo" : "salendo", piano = Math.abs(kgSettPiano);
  if (piano > 0 && passo > piano * 1.6 && passo - piano > 0.15) return { ok: false, testo: `Stai ${verbo} più in fretta del previsto` };
  if (piano > 0 && passo < piano * 0.5) return { ok: false, testo: `Stai ${verbo}, ma più piano del previsto` };
  return { ok: true, testo: `Stai ${verbo} al ritmo giusto` };
}

// Media delle calorie degli ultimi giorni COMPLETI: oggi è a metà e la falserebbe.
export function mediaKcal(totaliPerGiorno, oggiKey, giorniPrima, giorni = 14) {
  const v = [];
  for (let i = 1; i <= giorni; i++) { const k = totaliPerGiorno(giorniPrima(oggiKey, i)); if (k != null) v.push(k); }
  return v.length >= 4 ? Math.round(v.reduce((a, b) => a + b, 0) / v.length / 10) * 10 : null;
}

// Quanto lasciare ai pasti ancora vuoti. Lo spuntino pesa un terzo di un pasto.
const PESI = { Colazione: 2, Pranzo: 3, Cena: 3, Spuntino: 1 };
export function kcalPerPastoVuoto(pastiVuoti, rimanenti) {
  const tot = pastiVuoti.reduce((s, p) => s + (PESI[p] || 2), 0);
  return Object.fromEntries(pastiVuoti.map(p => [p, rimanenti > 0 ? Math.round(rimanenti * (PESI[p] || 2) / tot / 10) * 10 : 0]));
}

export function pastoDellOra(ora, soliti = ["Colazione", "Pranzo", "Cena", "Spuntino"]) {
  const p = ora < 11 ? "Colazione" : ora < 15 ? "Pranzo" : ora < 18 ? "Spuntino" : "Cena";
  if (soliti.includes(p)) return p;
  // Il pasto di quest'ora non si fa: il prossimo che si fa
  const ordine = ["Colazione", "Pranzo", "Spuntino", "Cena"];
  return ordine.slice(ordine.indexOf(p)).find(x => soliti.includes(x)) || soliti.at(-1);
}
