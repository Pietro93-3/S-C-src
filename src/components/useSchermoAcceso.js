import { useEffect } from "react";

// Tiene lo schermo acceso finché `attivo`: con il telefono bloccato i segnali dei
// timer non suonerebbero. Dove il browser non lo permette si va avanti lo stesso.
export function useSchermoAcceso(attivo) {
  useEffect(() => {
    if (!attivo) return;
    let blocco = null, chiuso = false;
    const chiedi = async () => {
      try {
        if (document.visibilityState !== "visible" || !navigator.wakeLock) return;
        const b = await navigator.wakeLock.request("screen");
        if (chiuso) b.release(); else blocco = b;
      } catch { /* batteria scarica o non supportato */ }
    };
    chiedi();
    document.addEventListener("visibilitychange", chiedi);
    return () => { chiuso = true; document.removeEventListener("visibilitychange", chiedi); blocco?.release?.().catch?.(() => {}); };
  }, [attivo]);
}
