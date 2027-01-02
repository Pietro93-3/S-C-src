// ─── L'ANNO COME UN BILANCIERE ────────────────────────────────────────────────
// Un disco al mese, alto quanto ci si è allenati. Le misure valgono per lo schermo e per
// l'immagine da mandare: si disegnano in due modi, ma il bilanciere è uno solo.
export const LARGO = 328, ALTO = 232, META = 106;
const DISCHI = ["#D64541", "#3B6FD4", "#E2B33C", "#3FA65A"];   // gli stessi del Warm up

// [{ x, y, w, h, colore, n, lettera, meglio, spento }]
export function dischiAnno(perMese) {
  const max = Math.max(...perMese, 1), primo = perMese.indexOf(max);
  return perMese.map((n, i) => {
    const h = n ? 40 + n / max * 160 : 26;
    return { x: 24 + i * 23.5, y: META - h / 2, w: 20, h, n, lettera: "GFMAMGLASOND"[i], meglio: i === primo, spento: !n, colore: !n ? "#3A3D44" : i === primo ? "#CFEF32" : DISCHI[i % 4] };
  });
}

// I numeri dell'anno, uno per riquadro. Sempre pari: un riquadro solo in fondo sta male
export function riquadriAnno(r, { virgola }) {
  const t = r.kg / 1000, grande = s => s.slice(0, 1).toUpperCase() + s.slice(1);
  const v = [
    r.kg > 0 && { id: "pesi", colore: "#8FC1FF", n: `${virgola(t, t >= 10 ? 0 : 1)} t`, t: r.paragone ? `${r.paragone.replace("circa ", "")} ${/elefanti/.test(r.paragone) ? "sollevati" : "sollevate"}` : "sollevate" },
    (r.record > 0 || r.forza.length > 0) && { id: "forza", colore: "#FFB067", n: String(r.record), t: r.record === 1 ? "record battuto" : "record battuti" },
    r.cardio && { id: "cardio", colore: "#FF8F85", n: r.cardio.ore ? `${r.cardio.ore} h` : "<1 h", t: `di cardio in ${r.cardio.sessioni} ${r.cardio.sessioni === 1 ? "volta" : "volte"}` },
    r.salita && { id: "salita", colore: "#7FDDB4", n: `${virgola(r.salita.metri, 0)} m`, t: "di dislivello" },
    { colore: "#C9B0FF", n: grande(r.mese.nome), t: "il mese migliore" },
    r.fila > 1 && { colore: "#C9B0FF", n: String(r.fila), t: "settimane di fila" },
    { colore: "#C9B0FF", n: grande(r.giorno.nome), t: "il tuo giorno" },
  ].filter(Boolean);
  return v.slice(0, v.length - v.length % 2);
}
