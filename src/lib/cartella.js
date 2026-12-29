// ─── COPIA AUTOMATICA IN UNA CARTELLA DEL TELEFONO ────────────────────────────
// Si sceglie la cartella una volta e poi, alla prima apertura del giorno, l'app ci
// scrive una copia da sola. Resta anche cancellando i dati del browser; non se si perde
// il telefono, quindi non spegne il promemoria della copia fuori (lib/salvataggio.js).
// Solo Chrome (Android dalla 132, computer): Safari non lascia scegliere una cartella.
//
// Su Android una scrittura interrotta lascia un file a metà: per questo ogni copia è un
// file nuovo, si rilegge, e solo dopo si toglie quello che avanza.
import { buildBackup } from "./storage.js";
import { chiaveData, oggiChiave } from "./dateKeys.js";

const STATO = "sc_cartella"; // senza pb_: riguarda questo telefono, non va nei backup
export const GIORNI_TENUTI = 7;
const NOSTRO = /^S-C copia (\d{4}-\d{2}-\d{2}) (\d{4})\.json$/; // mai toccare altri file

export const cartellaPossibile = () => typeof window !== "undefined" && typeof window.showDirectoryPicker === "function" && !!window.indexedDB;
// { nome, data, esito } · esito: "ok" | "permesso" | "sparita" | "errore" | "vuota"
export function statoCartella() { try { return JSON.parse(localStorage.getItem(STATO)); } catch { return null; } }
function segna(patch) {
  try { localStorage.setItem(STATO, JSON.stringify({ ...statoCartella(), ...patch })); } catch { /* a memoria piena la copia c'è comunque */ }
  try { window.dispatchEvent(new Event("sc-cartella")); } catch { /* fuori dal browser */ }
}

// Il collegamento alla cartella si conserva solo in IndexedDB
function deposito(modo, fai) {
  return new Promise((ok, no) => {
    const r = window.indexedDB.open("sc_cartella", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("k");
    r.onerror = () => no(r.error);
    r.onsuccess = () => {
      const db = r.result, t = db.transaction("k", modo), q = fai(t.objectStore("k"));
      t.oncomplete = () => { db.close(); ok(q.result); };
      t.onerror = t.onabort = () => { db.close(); no(t.error); };
    };
  });
}

async function copiePresenti(dir) {
  const out = [];
  for await (const [nome, h] of dir.entries()) {
    const m = h.kind === "file" && nome.match(NOSTRO);
    if (m) out.push({ nome, giorno: m[1], peso: (await h.getFile()).size });
  }
  return out.sort((a, b) => b.nome.localeCompare(a.nome));
}
// L'ultima di ogni giorno per sette giorni, più la più pesante: se l'app riparte vuota,
// le copie nuove e leggere non devono mandare via quella buona.
export function daTogliere(copie) {
  const giorni = new Set(), tieni = new Set();
  for (const c of copie) if (!giorni.has(c.giorno) && giorni.size < GIORNI_TENUTI) { giorni.add(c.giorno); tieni.add(c.nome); }
  const grande = copie.reduce((a, c) => (!a || c.peso > a.peso ? c : a), null);
  if (grande) tieni.add(grande.nome);
  return copie.filter(c => !tieni.has(c.nome)).map(c => c.nome);
}

export async function scriviCopia(dir, json, ora = new Date()) {
  const p = n => String(n).padStart(2, "0");
  const nome = `S-C copia ${chiaveData(ora)} ${p(ora.getHours())}${p(ora.getMinutes())}.json`;
  const file = await dir.getFileHandle(nome, { create: true });
  const w = await file.createWritable();
  await w.write(json); await w.close();
  if (await (await file.getFile()).text() !== json) throw new Error("copia incompleta");
  // Far posto è un di più: se non riesce, la copia di oggi è comunque al sicuro
  try { for (const n of daTogliere(await copiePresenti(dir))) await dir.removeEntry(n); } catch { /* resta un file in più */ }
  return nome;
}

const haDati = b => ["pb_sessions", "pb_food_log", "pb_bw_log", "pb_cardio_log"].some(k => Object.keys(b.data[k] || {}).length > 0);
async function salva(dir) {
  const b = buildBackup();
  if (!haDati(b)) { segna({ esito: "vuota" }); return "vuota"; }
  await scriviCopia(dir, JSON.stringify(b));
  segna({ data: oggiChiave(), esito: "ok" });
  return "ok";
}
const fallita = e => { const esito = e?.name === "NotFoundError" ? "sparita" : e?.name === "NotAllowedError" ? "permesso" : "errore"; segna({ esito }); return esito; };

// chiedi: solo da un tocco, altrimenti il browser rifiuta la domanda
export async function salvaInCartella({ chiedi = false } = {}) {
  if (!cartellaPossibile() || !statoCartella()) return null;
  try {
    const dir = await deposito("readonly", k => k.get("cartella"));
    if (!dir) { segna({ esito: "sparita" }); return "sparita"; }
    const come = { mode: "readwrite" };
    let si = await dir.queryPermission(come);
    if (si !== "granted" && chiedi) si = await dir.requestPermission(come);
    if (si !== "granted") { segna({ esito: "permesso" }); return "permesso"; }
    return await salva(dir);
  } catch (e) { return fallita(e); }
}
export const copiaDelGiorno = () => (statoCartella()?.data === oggiChiave() ? null : salvaInCartella());

// → esito, più quante copie c'erano già; "annullato" se si chiude la scelta
export async function scegliCartella() {
  let dir;
  try { dir = await window.showDirectoryPicker({ id: "sc-copie", mode: "readwrite" }); } catch (e) { return { esito: e?.name === "AbortError" ? "annullato" : "errore" }; }
  try {
    const prima = (await copiePresenti(dir)).length;
    await deposito("readwrite", k => k.put(dir, "cartella"));
    segna({ nome: dir.name, data: null, esito: null });
    return { esito: await salva(dir), prima };
  } catch (e) { return { esito: statoCartella() ? fallita(e) : "errore" }; }
}
export async function togliCartella() {
  try { localStorage.removeItem(STATO); await deposito("readwrite", k => k.delete("cartella")); } catch { /* senza lo stato non si usa più */ }
  try { window.dispatchEvent(new Event("sc-cartella")); } catch { /* fuori dal browser */ }
}
