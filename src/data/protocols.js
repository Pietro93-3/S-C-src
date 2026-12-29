// ─── PROTOCOLLI ────────────────────────────────────────────────────────────────
// I protocolli li crea l'utente: lo store li registra qui, così chi ha in mano solo
// un id li trova. Quelli pronti di una volta non ci sono più: le loro sedute in
// diario contengono già tutto, e di loro restano nome e durata.
const VECCHI = {
  "1": { nome: "Adattamento", settimane: 2 },
  "2": { nome: "Adattamento 2", settimane: 6 },
  "3": { nome: "Forza 3A — 4 giorni", settimane: 8 },
  "3B": { nome: "Forza 3B — 4 giorni", settimane: 8 },
  "4A": { nome: "Ipertrofia 4A", settimane: 6 },
  "4B": { nome: "Ipertrofia 4B", settimane: 6 },
  "5A": { nome: "Definizione 5A", settimane: 6 },
  "5B": { nome: "Definizione 5B", settimane: 6 },
  "3_3gg": { nome: "Forza 3A — 3 giorni", settimane: 8 },
  "3B_3gg": { nome: "Forza 3B — 3 giorni", settimane: 8 },
  "4B_3gg": { nome: "Ipertrofia 4B — 3 giorni", settimane: 6 },
  "5A_3gg": { nome: "Definizione 5A — 3 giorni", settimane: 6 },
  "5B_3gg": { nome: "Definizione 5B — 3 giorni", settimane: 6 },
  "4A_3gg": { nome: "Ipertrofia 4A — 3 giorni", settimane: 6 },
};

let MIEI = new Map();
export function registraProtocolli(lista = []) { MIEI = new Map(lista.map(p => [String(p.id), p])); }
export function getProtocollo(id) {
  const k = String(id);
  return MIEI.get(k) || (VECCHI[k] ? { id: k, ...VECCHI[k], giorni: [] } : null);
}
