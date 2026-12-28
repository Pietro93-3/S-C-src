// ─── LA VOCE CHE DICE COSA VIENE DOPO ─────────────────────────────────────────
// Qui solo le frasi, come elenco di [testo, lingua]: i nomi degli esercizi sono in
// inglese e letti da una voce italiana non si capiscono. Le pronuncia `dici`
// (lib/suonoTimer.js), se l'utente l'ha accesa.
import { nomeEn, testoEn } from "./nomiEsercizi.js";
import { nomeFase, testoMetri } from "./fasi.js";

// Un nome scritto dall'utente in italiano resta in italiano
const ITALIANO = /[àèéìòù]|\b(con|al|allo|alla|alle|ai|di|da|del|della|su|sul|manubri|manubrio|bilanciere|elastico|cavi|cavo|piegament\w*|trazion\w*|affond\w*|stacc\w*|panca|salti|salto|corsa|corda|camminata|addominali|spinte|alzate|gambe|braccia|busto|pausa|riposo)\b/i;
export function pezzoNome(nome) {
  const en = testoEn(nomeEn(nome));
  return [en, ITALIANO.test(en) ? "it" : "en"];
}

export function durataAVoce(sec) {
  const m = Math.floor(sec / 60), s = Math.round(sec % 60);
  return [m && (m === 1 ? "un minuto" : `${m} minuti`), s && `${s} secondi`].filter(Boolean).join(" e ");
}

// "Poi, 5 Pull-up, 10 Squat" · un minuto vuoto è riposo
export function fraseEsercizi(esercizi, prima = "Poi") {
  if (!esercizi?.length) return [[`${prima}, riposo`, "it"]];
  return esercizi.flatMap((e, i) => [[`${i ? "" : `${prima}, `}${e.reps || ""}`.trim(), "it"], pezzoNome(e.nome)]).filter(([t]) => t);
}

// Fra le serie: "Poi, Bench press, serie 3, 100 chili"
export function fraseSerie(nome, si, s, stesso) {
  const kg = Number(s?.kg) > 0 ? `, ${String(s.kg).replace(".", ",")} chili` : "";
  return [["Poi", "it"], ...(stesso ? [] : [pezzoNome(nome)]), [`serie ${si + 1}${kg}`, "it"]];
}

const misura = t => (t.m ? testoMetri(t.m).replace(/ km$/, " chilometri").replace(/ m$/, " metri") : t.sec != null ? durataAVoce(t.sec) : "");
// Nelle fasi tranquille si dice cosa arriva; in quelle dure non si parla sopra al fiato
export function fraseFase(tappe, i) {
  const t = tappe[i], poi = tappe[i + 1];
  if (!t || !poi || t.tipo === "forte" || t.tipo === "sprint") return null;
  const nome = poi.tipo === "sprint" ? `sprint ${poi.n}` : poi.tipo === "riposo" ? "riposo" : nomeFase(poi);
  return [[`Poi, ${[nome, misura(poi)].filter(Boolean).join(", ")}`, "it"]];
}

// Tabata con più esercizi: uno per set se i set sono altrettanti, altrimenti a giro
export function esercizioTabata(esercizi, round, set, { tabSets = 1, tabRounds = 8 } = {}) {
  if (!(esercizi?.length > 1)) return esercizi?.[0] || null;
  if (tabSets === esercizi.length) return esercizi[set];
  return esercizi[(set * tabRounds + round) % esercizi.length];
}
