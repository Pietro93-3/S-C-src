// ─── IL TASTO INDIETRO ────────────────────────────────────────────────────────
// Ogni foglio o pagina interna si mette in cima quando si apre e se ne va quando si
// chiude: "indietro" chiude l'ultimo aperto e basta. App.jsx ascolta e tiene la
// cronologia del browser lunga quanto serve. Dai componenti si usa `useIndietro`.
const pila = [];
const chiAscolta = new Set();
const avvisa = () => chiAscolta.forEach(f => f());

export const quantiAperti = () => pila.length;
export const chiudiUltimo = () => { const v = pila.at(-1); v?.chiudi(); return !!v; };
export function apriSopra(chiudi) {
  const voce = { chiudi };
  pila.push(voce);
  avvisa();
  return () => { const i = pila.indexOf(voce); if (i >= 0) pila.splice(i, 1); avvisa(); };
}
export function ascoltaPila(f) { chiAscolta.add(f); return () => chiAscolta.delete(f); }
