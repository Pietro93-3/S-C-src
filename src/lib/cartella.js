// ─── COPIA AUTOMATICA IN UNA CARTELLA DEL TELEFONO ────────────────────────────
// Si sceglie la cartella una volta e poi, alla prima apertura del giorno, l'app ci
// scrive una copia da sola. Resta anche cancellando i dati del browser; non se si perde
// il telefono, quindi non spegne il promemoria della copia fuori (lib/salvataggio.js).
// Solo Chrome (Android dalla 132, computer): Safari non lascia scegliere una cartella.
//
// Nella cartella c'è una copia sola, quella nuova prende il posto della vecchia. Ma su Android
// una scrittura interrotta lascia un file a metà: quindi non si riscrive lo stesso file, se ne
// fa uno nuovo, si rilegge, e solo dopo si toglie il vecchio.
import { buildBackup } from "./storage.js";
import { chiaveData, oggiChiave } from "./dateKeys.js";

const STATO = "sc_cartella"; // senza pb_: riguarda questo telefono, non va nei backup
export const NOME = "Cassaforte di ghisa";
// Mai toccare altri file. "S-C copia …" è il nome che avevano nella v122.
const NOSTRO = /^(Cassaforte di ghisa \d{2}-\d{2}-\d{4} ore \d{2}\.\d{2}|S-C copia \d{4}-\d{2}-\d{2} \d{4})\.json$/;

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
  for await (const [nome, h] of dir.entries()) if (h.kind === "file" && NOSTRO.test(nome)) out.push({ nome, peso: (await h.getFile()).size });
  return out;
}
// Tutte tranne la nuova. Se però la nuova è meno di metà di una vecchia, l'app è ripartita
// quasi vuota: quella grande si tiene, è probabilmente l'unica con i dati veri.
export function daTogliere(copie, nuova) {
  const peso = copie.find(c => c.nome === nuova)?.peso || 0;
  const grande = copie.reduce((a, c) => (!a || c.peso > a.peso ? c : a), null);
  return copie.map(c => c.nome).filter(n => n !== nuova && !(n === grande.nome && grande.peso > 2 * peso));
}

export async function scriviCopia(dir, json, ora = new Date()) {
  const [a, m, g] = chiaveData(ora).split("-"), p = n => String(n).padStart(2, "0");
  const nome = `${NOME} ${g}-${m}-${a} ore ${p(ora.getHours())}.${p(ora.getMinutes())}.json`;
  const file = await dir.getFileHandle(nome, { create: true });
  const w = await file.createWritable();
  await w.write(json); await w.close();
  if (await (await file.getFile()).text() !== json) throw new Error("copia incompleta");
  // Togliere la vecchia è l'ultimo passo: se non riesce, la copia di oggi è comunque al sicuro
  try { for (const n of daTogliere(await copiePresenti(dir), nome)) await dir.removeEntry(n); } catch { /* resta un file in più */ }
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
