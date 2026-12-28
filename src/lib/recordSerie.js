// ─── RECORD ───────────────────────────────────────────────────────────────────
// La stellina sulla serie. Un record è una di queste due cose, contro TUTTO quello
// che è stato svolto prima (giorni precedenti e serie prima nello stesso giorno):
//   · il massimale stimato più alto di sempre su quell'esercizio;
//   · più ripetizioni che mai con quel peso, se il peso è vicino al proprio meglio
//     (altrimenti ogni ripetizione in più col bilanciere vuoto sarebbe un record).
// A corpo libero e a tempo contano ripetizioni e secondi.
import { epley } from "./calc.js";
import { bodyweightAt } from "./weightedLifts.js";
import { serieSvolta, caricoSpostato, chiaveEsercizio, REPS_MAX_STIMA, REPS_MAX_INDICATIVA } from "./carichiRiferimento.js";

const VICINO_AL_MEGLIO = 0.85;

function leggi(s, ex, sess, peso) {
  if (s.sforzo === "warmup" || !serieSvolta(s, ex, sess)) return null;
  const sec = Number(s.sec) || 0, reps = Number(s.reps) || 0, kg = Number(s.kg) || 0;
  if (sec > 0) return { sec };
  if (!(reps > 0)) return null;
  const carico = caricoSpostato(s, ex, sess, peso);
  const stima = carico && reps <= REPS_MAX_INDICATIVA ? Math.round((epley(carico, reps) || 0) * 2) / 2 : 0;
  return { kg, reps, carico, stima };
}

function confronta(q, prima) {
  if (!q || !prima.length) return null;
  if (q.sec) {
    const max = Math.max(0, ...prima.map(p => p.sec || 0));
    return max > 0 && q.sec > max ? `${q.sec} secondi, erano ${max}` : null;
  }
  const altre = prima.filter(p => !p.sec);
  if (!altre.length) return null;
  // Già fatto con almeno lo stesso peso e le stesse ripetizioni: niente di nuovo.
  // Su trazioni e dip evita anche il "record" dovuto solo al peso corporeo salito.
  if (altre.some(p => p.kg >= q.kg && p.reps >= q.reps)) return null;
  if (!q.carico) return `${q.reps} ripetizioni, erano ${Math.max(...altre.map(p => p.reps))}`;
  // Le serie lunghe stimano peggio: una da 8 non può battere una da 3
  const pari = altre.filter(p => p.stima && (q.reps > REPS_MAX_STIMA || p.reps <= REPS_MAX_STIMA));
  const meglio = Math.max(0, ...altre.map(p => p.stima || 0));
  const max = Math.max(0, ...pari.map(p => p.stima));
  if (q.stima && max > 0 && q.stima > max) return `massimale stimato ${String(q.stima).replace(".", ",")} kg, era ${String(max).replace(".", ",")}`;
  const stesso = altre.filter(p => p.kg >= q.kg);
  if (stesso.length && (q.stima || q.carico) >= meglio * VICINO_AL_MEGLIO) {
    return `${q.reps} ripetizioni con questo peso, erano ${Math.max(...stesso.map(p => p.reps))}`;
  }
  return null;
}

// { "ei-si": "massimale stimato 116 kg, era 114" } per le serie da record del giorno
export function recordDelGiorno(sessions = {}, dkey, { profile = {}, bwLog = null } = {}) {
  const oggi = sessions?.[dkey];
  if (!oggi?.sessione?.length) return {};
  const chiavi = new Set(oggi.sessione.map(ex => chiaveEsercizio(ex.nome)));
  const visti = {};
  for (const data of Object.keys(sessions)) {
    if (data >= dkey) continue;
    const sess = sessions[data];
    let peso;
    for (const ex of sess?.sessione || []) {
      const k = chiaveEsercizio(ex.nome);
      if (!chiavi.has(k)) continue;
      peso ??= bodyweightAt(bwLog, profile, data);
      for (const s of ex.serie || []) { const q = leggi(s, ex, sess, peso); if (q) (visti[k] ||= []).push(q); }
    }
  }
  const out = {}, peso = bodyweightAt(bwLog, profile, dkey);
  oggi.sessione.forEach((ex, ei) => {
    const prima = visti[chiaveEsercizio(ex.nome)];
    if (!prima) return;                       // la prima volta che lo fai non c'è niente da battere
    (ex.serie || []).forEach((s, si) => {
      const q = leggi(s, ex, oggi, peso);
      const r = confronta(q, prima);
      if (r) out[`${ei}-${si}`] = r;
      if (q) prima.push(q);
    });
  });
  return out;
}
