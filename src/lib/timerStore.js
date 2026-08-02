// ─── TIMER STORE ──────────────────────────────────────────────────────────────
// Store minimale fuori da React per la sessione del timer standalone.
// La sessione vive in localStorage: il tempo deriva da startTs (orologio di
// sistema), quindi cambiare vista, uscire dall'app o riaprirla non tocca il
// conteggio — al rientro il timer risulta esattamente dove deve essere.
// Consumato dalle viste via useSyncExternalStore.
import { loadLS, saveLS } from "./storage.js";

const KEY = "pb_timer_session";
let cache;                       // undefined = non ancora letto; null = nessuna sessione
const listeners = new Set();

export function getTimerSession() {
  if (cache === undefined) cache = loadLS(KEY, null);
  return cache;
}

export function setTimerSession(next) {
  cache = typeof next === "function" ? next(getTimerSession()) : next;
  saveLS(KEY, cache);
  listeners.forEach(l => l());
}

export function subscribeTimerSession(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
