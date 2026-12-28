// ─── CHIAVI DATA ──────────────────────────────────────────────────────────────
// Le date nel diario sono stringhe "YYYY-MM-DD" nel fuso dell'utente. Ricavarle
// con toISOString() è sbagliato: quella funzione converte in UTC, e in Italia
// (UTC+1, UTC+2 d'estate) la mezzanotte locale cade nel giorno precedente — le
// finestre "ultimi 28 giorni" finivano per contarne 29. Qui si formatta sempre
// dai componenti locali, che è la stessa logica con cui il diario salva i giorni.

export function chiaveData(d) {
  const p = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function oggiChiave() {
  return chiaveData(new Date());
}

// Chiave del giorno n giorni prima di `chiave` (o di oggi se non passata).
export function giorniPrima(chiave, n) {
  const d = new Date((chiave || oggiChiave()) + "T00:00:00");
  d.setDate(d.getDate() - n);
  return chiaveData(d);
}

// Il lunedì della settimana di `chiave`: le settimane vanno da lunedì a domenica.
export function lunediDi(chiave) {
  const k = chiave || oggiChiave();
  return giorniPrima(k, (new Date(k + "T00:00:00").getDay() + 6) % 7);
}

// Giorni di distanza fra due chiavi, positivo se `a` precede `b`.
export function giorniTra(a, b) {
  return Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 86400000);
}
