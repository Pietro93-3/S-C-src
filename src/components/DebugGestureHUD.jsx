// ─── DEBUG GESTURE HUD ──────────────────────────────────────────────────────
// Strumento di diagnosi (NON un fix). Registra in tempo reale il ciclo di vita
// dei Pointer Events direttamente sul dispositivo, per dimostrare DOVE si
// interrompe il flusso dello scroll/gesture su Android reale.
//
// Attivazione: aggiungi ?debug all'URL (es. http://192.168.1.68:5173/?debug)
//   oppure in console: localStorage.setItem("pb_debug_gesture","1")
//
// Proprietà chiave:
//  • pointerEvents:"none" → l'overlay non può MAI rubare o alterare i gesti.
//  • Listener in fase di CAPTURE su window → vede ogni evento prima e a
//    prescindere dai gestori dell'app (anche se qualcuno facesse stopPropagation).
//  • Scrive via textContent (niente re-render React durante il gesto).
//
// Cosa leggere (FASE 7):
//  • DOWN → move… con scrollTop CHE CAMBIA        = scroll nativo OK.
//  • DOWN → move… con scrollTop FERMO             = qualcosa blocca lo scroll
//                                                    (touch-action / pointercapture).
//  • DOWN → POINTERCANCEL + scrollTop cambia dopo = il browser ha preso il gesto
//                                                    per scrollare (comportamento sano).
//  • pointermove MAI ricevuto                     = un overlay/elemento a monte
//                                                    intercetta il touch.
//  • sel>0 alla UP                                = selezione testo attiva (hijack).
//  • Se l'HUD NON compare affatto                 = stai eseguendo una build vecchia
//                                                    (PWA/cache): non è questo il codice.

import { useEffect, useRef } from "react";

export function DebugGestureHUD() {
  const preRef = useRef(null);
  const enabled = (() => {
    try {
      return new URLSearchParams(location.search).has("debug") ||
        localStorage.getItem("pb_debug_gesture") === "1";
    } catch { return false; }
  })();

  useEffect(() => {
    if (!enabled) return;
    const pre = preRef.current;
    let lines = [];
    const push = (m) => { lines = [m, ...lines].slice(0, 18); if (pre) pre.textContent = lines.join("\n"); };

    // Trova l'antenato che scrolla davvero (overflow-y auto/scroll + contenuto eccedente).
    const nearestScroller = (el) => {
      let n = el;
      while (n && n !== document.body) {
        const s = getComputedStyle(n);
        if (/(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 2) return n;
        n = n.parentElement;
      }
      return null;
    };
    // Catena touch-action / user-select dal punto toccato in su.
    const chain = (el) => {
      const out = []; let n = el, d = 0;
      while (n && n !== document.body && d < 9) {
        const s = getComputedStyle(n);
        const tag = n.tagName.toLowerCase() + (n.hasAttribute("data-day-content") ? "#LISTA" : "");
        out.push(`${tag}[ta:${s.touchAction}|us:${s.userSelect}]`);
        n = n.parentElement; d++;
      }
      return out.join(" ‹ ");
    };

    let st = null;
    const onDown = (e) => {
      const sc = nearestScroller(e.target);
      st = { t: performance.now(), x: e.clientX, y: e.clientY, sc, top0: sc ? sc.scrollTop : null, moves: 0, cancel: false };
      push("");
      push(`━━ DOWN  type=${e.pointerType} id=${e.pointerId} btn=${e.button}`);
      push(`   target=<${e.target.tagName.toLowerCase()}${e.target.className && typeof e.target.className === "string" ? "." + e.target.className.split(" ")[0] : ""}>`);
      push(`   scroller=${sc ? (sc.hasAttribute("data-day-content") ? "LISTA-OGGI" : sc.tagName.toLowerCase()) : "NESSUNO"}  scrollTop=${sc ? sc.scrollTop : "-"}`);
      push(`   ${chain(e.target)}`);
    };
    const onMove = (e) => {
      if (!st) return;
      st.moves++;
      if (st.moves % 3 !== 1) return; // campiona 1 ogni 3 per non intasare
      const dx = Math.round(e.clientX - st.x), dy = Math.round(e.clientY - st.y);
      const top = st.sc ? st.sc.scrollTop : "-";
      const cap = st.sc && st.sc.hasPointerCapture ? st.sc.hasPointerCapture(e.pointerId) : false;
      const axis = Math.abs(dx) > Math.abs(dy) ? "→X" : "↓Y";
      push(`   move#${st.moves} ${axis} dx=${dx} dy=${dy} scrollTop=${top} cap=${cap}`);
    };
    const onUp = (e) => {
      if (!st) return;
      const scrolled = st.sc ? (st.sc.scrollTop - st.top0) : "n/a";
      const sel = (window.getSelection && String(window.getSelection())) ? String(window.getSelection()).length : 0;
      push(`━━ UP  moves=${st.moves}  scrollTot=${scrolled}px  selezione=${sel}ch  cancel=${st.cancel}`);
      st = null;
    };
    const onCancel = () => {
      if (!st) return;
      st.cancel = true;
      push(`★★ POINTERCANCEL @${Math.round(performance.now() - st.t)}ms dopo ${st.moves} move  (il browser ha preso il gesto)`);
    };

    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("pointerup", onUp, true);
    window.addEventListener("pointercancel", onCancel, true);
    push(`DEBUG attivo — UA: ${navigator.userAgent.slice(0, 60)}`);
    push("Trascina la lista esercizi verticalmente e osserva.");
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", onCancel, true);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div style={{
      position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 2147483647,
      pointerEvents: "none", background: "rgba(0,0,0,0.86)", borderTop: "1px solid #00ff88",
    }}>
      <div style={{ color: "#00ffcc", font: "bold 10px monospace", padding: "4px 8px 0" }}>▽ GESTURE DEBUG HUD (pointer-events: none)</div>
      <pre ref={preRef} style={{
        margin: 0, padding: "2px 8px 8px", color: "#00ff88",
        font: "10px/1.3 monospace", whiteSpace: "pre-wrap", wordBreak: "break-word",
        maxHeight: "44vh", overflow: "hidden",
      }} />
    </div>
  );
}
