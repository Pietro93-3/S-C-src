// ─── COPIA FUORI DAL TELEFONO ─────────────────────────────────────────────────
// I backup interni stanno nello stesso posto dei dati: se si perde il telefono o
// si cancellano i dati del browser spariscono insieme. Qui c'è l'unica copia che
// conta davvero, quella mandata altrove, e quando è il caso di ricordarla.
import { buildBackup, copiaFallita } from "./storage.js";
import { giorniTra, oggiChiave, giorniPrima, chiaveData } from "./dateKeys.js";
import { promemoria } from "./preferenze.js";
import { sedutaFatta } from "./progressoProtocollo.js";

// Senza il prefisso pb_: riguarda questo telefono, non deve finire nei backup né
// essere riportata indietro (o cancellata) da un ripristino.
const CHIAVE = "sc_copia_fuori";
const RIMANDA_GIORNI = 7;
const PRIMA_VOLTA = 5; // sedute svolte prima di dire qualcosa a chi ha appena iniziato

export function statoCopia() {
  try { return JSON.parse(window.localStorage.getItem(CHIAVE)) || {}; } catch { return {}; }
}
function scrivi(patch) {
  try { window.localStorage.setItem(CHIAVE, JSON.stringify({ ...statoCopia(), ...patch })); } catch { /* senza spazio si ricorderà di nuovo domani */ }
}
// Conta il giorno a cui risalgono i dati copiati; una copia più recente resta valida
export const segnaCopia = (giorno = oggiChiave()) => {
  const { data } = statoCopia();
  scrivi({ data: data > giorno ? data : giorno, rimandata: null });
};
export const rimandaCopia = (oggi = oggiChiave()) => scrivi({ rimandata: giorniPrima(oggi, -RIMANDA_GIORNI) });

// null = niente da dire; altrimenti i giorni passati (Infinity = mai salvato fuori)
export function copiaDaFare(sessions = {}, oggi = oggiChiave(), { data, rimandata } = statoCopia(), fallita = copiaFallita()) {
  if (rimandata && oggi < rimandata) return null;
  if (data) {
    const giorni = giorniTra(data, oggi);
    return giorni >= (fallita ? RIMANDA_GIORNI : promemoria()) ? giorni : null;
  }
  let fatte = 0;
  for (const k of Object.keys(sessions)) if (k <= oggi && sedutaFatta(sessions[k]) && ++fatte >= PRIMA_VOLTA) return Infinity;
  return null;
}

export function nomeFile(createdAt = Date.now()) {
  const d = new Date(createdAt), p = n => String(n).padStart(2, "0");
  return `strength-hypertrophy-backup-${chiaveData(d)}_${p(d.getHours())}${p(d.getMinutes())}.json`;
}

// "condiviso" | "scaricato" | "annullato" | "errore"
export async function mandaFuori(json = JSON.stringify(buildBackup()), nome = nomeFile(), nav = navigator, giorno = oggiChiave()) {
  // Chrome su Android non lascia condividere i .json: come testo sì, e il
  // contenuto è identico (il ripristino accetta entrambi).
  const prove = [[nome, "application/json"], [nome.replace(/\.json$/, ".txt"), "text/plain"]];
  for (const [n, type] of prove) {
    try {
      const files = [new File([json], n, { type })];
      if (!nav.share || !nav.canShare?.({ files })) continue;
      await nav.share({ files, title: n });
      segnaCopia(giorno);
      return "condiviso";
    } catch (e) {
      // Chi chiude il pannello ha cambiato idea: niente file scaricato di nascosto
      if (e?.name === "AbortError") return "annullato";
    }
  }
  try {
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url; a.download = nome;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    segnaCopia(giorno);
    return "scaricato";
  } catch { return "errore"; }
}

export const ESITI = {
  condiviso: { type: "ok", text: "Copia salvata fuori dal telefono." },
  scaricato: { type: "ok", text: "Copia salvata nei Download. È ancora su questo dispositivo: spostala su Drive o mandala per email." },
  annullato: null,
  errore: { type: "err", text: "Copia non riuscita." },
};

// Chiede al browser di non cancellare i dati quando gli serve spazio. Con l'app
// installata Chrome lo concede da solo, senza domande.
export async function proteggiDati(nav = navigator) {
  try { return (await nav.storage?.persisted?.()) || (await nav.storage?.persist?.()) || false; } catch { return false; }
}
