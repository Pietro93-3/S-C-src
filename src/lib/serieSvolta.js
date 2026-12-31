import { vuoleIlPeso } from "../data/exercises.jsx";

// ─── SERIE FATTA O SOLO PROGRAMMATA ───────────────────────────────────────────
// In un file a parte perché serve sia a calc.js sia a carichiRiferimento.js.
// Una serie generata da un protocollo ha già kg e ripetizioni prima che la si
// faccia: contarla vorrebbe dire prendere per forma attuale una seduta saltata.
// Conta solo se l'utente ci ha messo mano: un valore scritto (`ts`), la spunta
// (`eseguita`), il pallino dello sforzo o il RIR. Sono gli stessi segni di
// sedutaFatta() in progressoProtocollo.js, qui serie per serie. Nelle sessioni
// libere bastano i numeri: li ha scritti chi si è allenato.
//
// Senza nessun segno e col peso vuoto non è compilata: le ripetizioni le mette già l'app. Fa
// eccezione chi il peso può non averlo (`vuoleIlPeso`): corpo libero, esercizi creati dall'utente.
//
// `daFare` vince su tutto: è la serie appena aggiunta o copiata (kg e ripetizioni
// li ha messi l'app), quella a cui si è tolta la spunta, o preparata in anticipo
// per un giorno futuro. Lo toglie updateSet appena la serie si fa davvero.
// Oltre, è un errore di battitura: un "99999" diventava record e carico di riferimento per un mese
const MASSIMI_SERIE = { kg: 1000, reps: 1000, sec: 7200 };
export const assurdo = (campo, v) => Number(v) > MASSIMI_SERIE[campo];

export const segnata = s => !!(s.ts || s.eseguita || s.sforzo || (s.rir !== "" && s.rir != null));

export function serieSvolta(s, ex, sess) {
  if (s.daFare) return false;
  if (segnata(s)) return true;
  if (vuoleIlPeso(ex?.nome) && !(Number(s.kg) > 0 || Number(s.sec) > 0)) return false;
  return !(ex?.fromProtocol || ex?.fromHybrid || sess?.fromProtocol || sess?.fromHybrid || sess?.tipoHybrid);
}
