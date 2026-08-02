// ─── APP CONTEXT ──────────────────────────────────────────────────────────────
// Rende disponibile tutto lo stato dell'app alle view figlie senza props drilling.
// Le view si iscrivono con useAppContext(); ricevono tutti i valori in lettura+scrittura.

import { createContext, useContext } from "react";

export const AppContext = createContext(null);

// Hook ergonomico — lancia se usato fuori dal provider (errore di sviluppo precoce).
export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext deve essere usato dentro AppContext.Provider");
  return ctx;
}
