// ─── PREFERENZE ───────────────────────────────────────────────────────────────
//   pb_serie_nuove   "ultima" (quante e con che carichi dell'ultima volta) oppure un numero
//   pb_nomi          "en" | "it" — come si mostrano i nomi: nello storico non cambia niente
//   pb_testo         "normale" | "grande" — lo applica index.html prima di disegnare
//   pb_schermo_timer "pieno" | "normale" — il colore della fase su tutto lo schermo
//   pb_promemoria    7 | 14 — ogni quanti giorni ricordare la copia fuori dal telefono
// Si leggono direttamente da localStorage: nomiEsercizi.js serve anche fuori dal browser.
const leggi = (k, valide) => { try { const v = JSON.parse(localStorage.getItem(k)); return valide.includes(v) ? v : valide[0]; } catch { return valide[0]; } };
const scrivi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* spazio pieno: resta com'era */ } };

const SERIE_NUOVE = ["ultima", 1, 3, 4, 5];
export const serieNuove = () => leggi("pb_serie_nuove", SERIE_NUOVE);
export const scegliSerieNuove = v => scrivi("pb_serie_nuove", v);

export const linguaNomi = leggi("pb_nomi", ["en", "it"]);   // all'avvio: cambiarla ricarica
export const scegliLinguaNomi = v => scrivi("pb_nomi", v);

export const promemoria = () => leggi("pb_promemoria", [7, 14]);
export const scegliPromemoria = v => scrivi("pb_promemoria", v);

export const schermoPieno = () => leggi("pb_schermo_timer", ["pieno", "normale"]) === "pieno";
export const scegliSchermoPieno = si => scrivi("pb_schermo_timer", si ? "pieno" : "normale");

export const testo = () => leggi("pb_testo", ["normale", "grande"]);
export const scegliTesto = v => scrivi("pb_testo", v);
