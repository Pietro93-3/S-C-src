// ─── STORAGE / BACKUP / RIPRISTINO ────────────────────────────────────────────
// Layer I/O localStorage con fallback in-memory, sistema backup completo.
// Nessuna dipendenza esterna. Zero React.

import { comprimi, decomprimi } from "./compressione.js";

// ── Prefisso profilo (globale mutabile) ───────────────────────────────────────
// ⚠️ Chiamare setActivePrefix() dentro un useEffect([storagePrefix]), non nel corpo del componente.
export let ACTIVE_PREFIX = "";
export function setActivePrefix(p) { ACTIVE_PREFIX = p; }

// ── Deep clone ────────────────────────────────────────────────────────────────
export function deepClone(obj) {
  try {
    if (typeof structuredClone === "function") return structuredClone(obj);
  } catch {}
  try { return JSON.parse(JSON.stringify(obj)); } catch (e) {
    throw new Error("deepClone fallito: oggetto non serializzabile. " + (e?.message || ""));
  }
}

// Genera un identificatore stabile per le serie — usato come key React per evitare
// lo slittamento degli indici dopo splice. Usa crypto.randomUUID se disponibile (moderno),
// altrimenti un fallback deterministico basato su timestamp + random.
export function newSerieId() {
  try { return crypto.randomUUID(); } catch {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
}

// ── Namespace key ─────────────────────────────────────────────────────────────
export function nsKey(key) {
  if (key === "pb_profiles" || key === "pb_active_profile") return key;
  return ACTIVE_PREFIX ? ACTIVE_PREFIX + "__" + key : key;
}

// Cosa occupa la memoria, in percento con un decimale
const GRUPPI = [["Allenamenti", /pb_(sessions|cardio_log|timerwod_log|wod_log|miei_|protocol|operator)/], ["Cibo e peso", /pb_(food_log|my_foods|recipes|piano_pasti|bw_log|waist_log|off_cache|nutri)/], ["Copie automatiche", /pb_internal_backups/]];
export function spazioPerTipo() {
  const out = [...GRUPPI.map(([nome]) => ({ nome, n: 0 })), { nome: "Altro", n: 0 }];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i), g = GRUPPI.findIndex(([, re]) => re.test(k));
      out[g < 0 ? GRUPPI.length : g].n += k.length + (localStorage.getItem(k) || "").length;
    }
  } catch { return []; }
  return out.map(({ nome, n }) => ({ nome, pct: Math.round(n / (5 * 1024 * 1024) * 1000) / 10 })).filter(x => x.pct > 0);
}

// Quanto è pieno, in percento. I browser danno circa 5 milioni di caratteri a ogni sito.
export function spazioUsato() {
  try {
    let n = 0;
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); n += k.length + (localStorage.getItem(k) || "").length; }
    return Math.min(100, Math.round(n / (5 * 1024 * 1024) * 100));
  } catch { return 0; }
}

// ── localStorage con fallback in-memory ───────────────────────────────────────
// Usato solo se localStorage non è disponibile (es. modalità privata restrittiva).
export const MEM_FALLBACK = {};

export function loadLS(key, fallback) {
  const k = nsKey(key);
  try {
    const raw = window.localStorage.getItem(k);
    if (raw == null) return fallback;
    return JSON.parse(raw);
  } catch {
    const v = MEM_FALLBACK[k];
    return v === undefined ? fallback : v;
  }
}

// Le chiavi che non sono riuscite a salvarsi: vivono solo in memoria, e finché ce n'è
// una la UI avvisa di esportare un backup. L'avviso si sveglia con l'evento.
const nonSalvate = new Set();
export function isStorageDegraded() { return nonSalvate.size > 0; }
const dillo = () => { try { window.dispatchEvent(new Event("sc-spazio")); } catch { /* fuori dal browser */ } };

// Scrive, e se lo spazio è finito sacrifica le copie interne più vecchie: i dati
// di oggi valgono più di un backup di sei giorni fa. L'ultima copia resta.
function scriviFacendoPosto(k, json) {
  for (;;) {
    try { window.localStorage.setItem(k, json); return; } catch (e) {
      const copie = listInternalBackups();
      if (copie.length < 2 || !saveInternalBackupsList(copie.slice(0, -1))) throw e;
    }
  }
}

export function saveLS(key, value) {
  const k = nsKey(key);
  try {
    scriviFacendoPosto(k, JSON.stringify(value));
  } catch {
    MEM_FALLBACK[k] = value;
    if (!nonSalvate.has(k)) { nonSalvate.add(k); dillo(); }
    return;
  }
  if (!nonSalvate.size) return;
  // Si è liberato spazio: si riprova anche quello rimasto indietro
  nonSalvate.delete(k);
  for (const x of [...nonSalvate]) {
    try { window.localStorage.setItem(x, JSON.stringify(MEM_FALLBACK[x])); nonSalvate.delete(x); } catch { break; }
  }
  if (!nonSalvate.size) dillo();
}

// ── Accesso grezzo (backup: tutte le chiavi, tutti i profili) ─────────────────
export function rawKeys() {
  try {
    const keys = [];
    for (let i = 0; i < window.localStorage.length; i++) keys.push(window.localStorage.key(i));
    return keys;
  } catch { return []; }
}
export function rawGet(k) {
  try {
    const raw = window.localStorage.getItem(k);
    return raw == null ? undefined : JSON.parse(raw);
  } catch { return undefined; }
}
export function rawSet(k, v) {
  try { window.localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; }
}
export function rawRemove(k) {
  try { window.localStorage.removeItem(k); } catch {}
}

// ── Validazione ───────────────────────────────────────────────────────────────

export function isAppBackupKey(k) {
  return typeof k === "string" && (/^pb_/.test(k) || /^[\w-]+__pb_/.test(k));
}

// ── Backup: costanti e migrazioni schema ──────────────────────────────────────
export const APP_VERSION = "1.0.0";
export const BACKUP_SCHEMA_VERSION = 1;
export const INTERNAL_BACKUPS_KEY = "pb_internal_backups";
export const MAX_INTERNAL_BACKUPS = 7;

export const MIGRATIONS = {};
export function migrateBackupData(obj) {
  let data = obj.data;
  let v = obj.backupVersion || 1;
  while (v < BACKUP_SCHEMA_VERSION) {
    const step = MIGRATIONS[v];
    if (!step) break;
    data = step(data);
    v++;
  }
  return data;
}

// ── Device info ───────────────────────────────────────────────────────────────
export function deviceInfo() {
  try {
    const ua = navigator.userAgent || "";
    if (/iPhone|iPad/.test(ua)) return "iPhone/iPad";
    if (/Android/.test(ua)) return "Android";
    if (/Windows/.test(ua)) return "Windows";
    if (/Mac OS/.test(ua)) return "Mac";
    return "Dispositivo";
  } catch { return "Dispositivo"; }
}

// ── Backup: crea, lista, elimina, ripristina ──────────────────────────────────
export function buildBackup() {
  const data = {};
  rawKeys().forEach(k => { if (k !== INTERNAL_BACKUPS_KEY && isAppBackupKey(k)) data[k] = rawGet(k); });
  // A memoria piena il più recente non è sul telefono: la copia da esportare deve averlo
  for (const k of nonSalvate) data[k] = MEM_FALLBACK[k];
  return {
    app: "powerbuilding-ai",
    version: 1,
    backupVersion: BACKUP_SCHEMA_VERSION,
    appVersion: APP_VERSION,
    createdAt: new Date().toISOString(),
    exportedAt: new Date().toISOString(),
    deviceInfo: deviceInfo(),
    data,
  };
}

export function backupSummary(obj) {
  const data = (obj && obj.data) || {};
  let profiles = 1, sessions = 0;
  try { const p = data["pb_profiles"]; if (Array.isArray(p)) profiles = p.length; } catch {}
  Object.entries(data).forEach(([k, v]) => {
    if (k.endsWith("pb_sessions") && v && typeof v === "object") sessions += Object.keys(v).length;
  });
  return { profiles, sessions };
}

export function listInternalBackups() {
  try { return rawGet(INTERNAL_BACKUPS_KEY) || []; } catch { return []; }
}

export function saveInternalBackupsList(list) {
  return rawSet(INTERNAL_BACKUPS_KEY, list);
}

// Le copie sono compresse (`z`), una decina di volte più piccole: in chiaro, dopo un anno
// ce ne stavano due e dopo due anni nessuna. Quelle vecchie, o dove il browser non sa
// comprimere, hanno `json`. Una copia compressa si riapre e si confronta prima di fidarsi.
async function corpoCopia(json) {
  if (typeof CompressionStream === "function") {
    try { const z = await comprimi(json); if (await decomprimi(z) === json) return { z }; } catch { /* resta in chiaro */ }
  }
  return { json };
}
export const leggiCopia = async entry => (entry.z ? decomprimi(entry.z) : entry.json);

const COPIA_FALLITA = "sc_copia_fallita";   // senza pb_: riguarda questo telefono
export const copiaFallita = () => { try { return window.localStorage.getItem(COPIA_FALLITA) || null; } catch { return null; } };

export async function createInternalBackup(label) {
  const backup = buildBackup();
  const json = JSON.stringify(backup);
  const entry = {
    id: `bk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: backup.createdAt,
    sizeBytes: json.length,
    deviceInfo: backup.deviceInfo,
    summary: backupSummary(backup),
    label: label || null,
    ...await corpoCopia(json),
  };
  // Le copie di prima ancora in chiaro si comprimono adesso
  const strette = {};
  for (const b of listInternalBackups()) if (b.json && !b.z) strette[b.id] = await corpoCopia(b.json);
  // Riletta dopo le attese: nel frattempo una copia può essere stata eliminata
  let list = [entry, ...listInternalBackups().map(b => (strette[b.id]?.z ? { ...b, json: undefined, ...strette[b.id] } : b))].slice(0, MAX_INTERNAL_BACKUPS);
  let ok = saveInternalBackupsList(list);
  while (!ok && list.length > 1) {
    list = list.slice(0, list.length - 1);
    ok = saveInternalBackupsList(list);
  }
  entry.saveFailed = !ok;
  try { if (ok) window.localStorage.removeItem(COPIA_FALLITA); else window.localStorage.setItem(COPIA_FALLITA, backup.createdAt); } catch { /* lo dice già lo spazio esaurito */ }
  return entry;
}

export function deleteInternalBackup(id) {
  saveInternalBackupsList(listInternalBackups().filter(b => b.id !== id));
}

export function formatBackupSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const dimenticaNonSalvate = () => { nonSalvate.clear(); for (const k in MEM_FALLBACK) delete MEM_FALLBACK[k]; dillo(); };

export function resetAppToFreshProfile() {
  dimenticaNonSalvate();
  rawKeys().forEach(k => { if (k !== INTERNAL_BACKUPS_KEY && isAppBackupKey(k)) rawRemove(k); });
}

export function restoreBackup(obj) {
  if (!obj || obj.app !== "powerbuilding-ai" || !obj.data || typeof obj.data !== "object" || Array.isArray(obj.data))
    throw new Error("File di backup non valido");
  if (obj.backupVersion && obj.backupVersion > BACKUP_SCHEMA_VERSION)
    throw new Error("Questo backup è stato creato con una versione più recente dell'app. Aggiorna l'app per ripristinarlo.");
  const migratedData = migrateBackupData(obj);
  const entries = Object.entries(migratedData).filter(([k]) => k !== INTERNAL_BACKUPS_KEY);
  if (entries.some(([k]) => typeof k !== "string"))
    throw new Error("File di backup non valido");
  const badKey = entries.find(([k]) => !isAppBackupKey(k));
  if (badKey)
    throw new Error(`File di backup non valido: chiave non riconosciuta "${badKey[0]}"`);
  const _arrayKeys = ["pb_saved_cycles", "pb_session_feedback"];
  const _objectKeys = ["pb_sessions", "pb_log", "pb_wod_log", "pb_bw_log", "pb_cardio_log", "pb_daily_checkin"];
  for (const [k, v] of entries) {
    const baseKey = k.replace(/^[\w-]+__/, "");
    if (_arrayKeys.some(ak => baseKey === ak) && !Array.isArray(v))
      throw new Error(`File di backup non valido: campo "${baseKey}" corrotto (atteso array)`);
    if (_objectKeys.some(ok => baseKey === ok) && (typeof v !== "object" || Array.isArray(v) || v === null))
      throw new Error(`File di backup non valido: campo "${baseKey}" corrotto (atteso oggetto)`);
  }
  const snapshot = {};
  rawKeys().forEach(k => { if (k !== INTERNAL_BACKUPS_KEY && isAppBackupKey(k)) snapshot[k] = rawGet(k); });
  try {
    rawKeys().forEach(k => { if (k !== INTERNAL_BACKUPS_KEY && isAppBackupKey(k)) rawRemove(k); });
    // rawSet non segnala gli errori: qui servono, o un ripristino a metà passa per riuscito
    entries.forEach(([k, v]) => scriviFacendoPosto(k, JSON.stringify(v)));
    dimenticaNonSalvate();
  } catch {
    // Il ripristino è fallito a metà: proviamo a riportare i dati precedenti dallo snapshot.
    // Se anche QUESTO fallisce, l'utente deve saperlo — non possiamo promettere una sicurezza che non c'è.
    let rollbackOk = true;
    try {
      rawKeys().forEach(k => { if (k !== INTERNAL_BACKUPS_KEY && isAppBackupKey(k)) rawRemove(k); });
      Object.entries(snapshot).forEach(([k, v]) => scriviFacendoPosto(k, JSON.stringify(v)));
    } catch {
      rollbackOk = false;
    }
    throw new Error(
      rollbackOk
        ? "Ripristino fallito: i dati precedenti sono stati mantenuti."
        : "Ripristino fallito e il ripristino dei dati precedenti NON è riuscito. Controlla lo spazio di archiviazione del dispositivo ed esporta subito un backup se possibile."
    );
  }
}
