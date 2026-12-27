// ─── SERIE FATTA O SOLO PROGRAMMATA ───────────────────────────────────────────
// In un file a parte perché serve sia a calc.js sia a carichiRiferimento.js.
// Una serie generata da un protocollo ha già kg e ripetizioni prima che la si
// faccia: contarla vorrebbe dire prendere per forma attuale una seduta saltata.
// Conta solo se l'utente ci ha messo mano: un valore scritto (`ts`), la spunta
// (`eseguita`), il pallino dello sforzo o il RIR. Sono gli stessi segni di
// sedutaFatta() in progressoProtocollo.js, qui serie per serie. Nelle sessioni
// libere bastano i numeri: li ha scritti chi si è allenato.
//
// `daFare` vince su tutto: è la serie appena aggiunta o copiata (kg e ripetizioni
// li ha messi l'app), quella a cui si è tolta la spunta, o preparata in anticipo
// per un giorno futuro. Lo toglie updateSet appena la serie si fa davvero.
export function serieSvolta(s, ex, sess) {
  if (s.daFare) return false;
  if (s.ts || s.eseguita || s.sforzo || (s.rir !== "" && s.rir != null)) return true;
  return !(ex?.fromProtocol || ex?.fromHybrid || sess?.fromProtocol || sess?.fromHybrid || sess?.tipoHybrid);
}
