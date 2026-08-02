// ─── DAY PAGER ──────────────────────────────────────────────────────────────
// Swipe orizzontale tra giorni tramite pointer events (touch + mouse).
// Niente scroll-snap, niente overflow-x, niente 3 pagine nel DOM.
// Solo il giorno corrente è montato; lo swipe applica translateX come feedback
// visivo e al rilascio scatta il cambio giorno con animazione di uscita/entrata.

import { useRef, useState, useCallback, useEffect } from "react";
import { dayKey } from "../lib/schedule.js";
import { DayLog } from "./DayLog.jsx";
import { OperatorDayLog } from "./OperatorDayLog.jsx";
import { useAppContext } from "../store/AppContext.jsx";

const SWIPE_THRESHOLD = 50;
const MAX_DRAG = 80;
const TRANSITION_MS = 200;

export function DayPager({ selectedDay, onChangeDay }) {
  const { sessions } = useAppContext();
  const startRef = useRef(null);
  const [dragX, setDragX] = useState(0);
  const [anim, setAnim] = useState(null);
  const lockedAxis = useRef(null);
  const containerRef = useRef(null);

  const beginGesture = useCallback((clientX, clientY) => {
    if (anim) return;
    startRef.current = { x: clientX, y: clientY };
    lockedAxis.current = null;
  }, [anim]);

  const moveGesture = useCallback((clientX, clientY) => {
    const t = startRef.current;
    if (!t || anim) return;

    const dx = clientX - t.x;
    const dy = clientY - t.y;

    if (!lockedAxis.current && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
      lockedAxis.current = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    }

    if (lockedAxis.current === "y") return;
    if (lockedAxis.current === "x") {
      const clamped = Math.max(-MAX_DRAG, Math.min(MAX_DRAG, dx));
      setDragX(clamped);
    }
  }, [anim]);

  const endGesture = useCallback((clientX, clientY) => {
    const t = startRef.current;
    startRef.current = null;

    if (!t || anim) { setDragX(0); return; }

    const dx = clientX - t.x;
    const dy = clientY - t.y;

    if (lockedAxis.current === "x" && Math.abs(dx) > SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy)) {
      const dir = dx < 0 ? 1 : -1;
      setAnim({ dir });
      setDragX(dir * -120);
      setTimeout(() => {
        onChangeDay(dir);
        setDragX(dir * 120);
        requestAnimationFrame(() => {
          setDragX(0);
          setTimeout(() => setAnim(null), TRANSITION_MS);
        });
      }, TRANSITION_MS);
    } else {
      setDragX(0);
    }
    lockedAxis.current = null;
  }, [anim, onChangeDay]);

  // ── Touch (mobile): listener non passivi ───────────────────────────────────
  // React registra `touchmove` come passivo, quindi preventDefault() da un
  // onTouchMove viene ignorato. Sopra un'area con contenuto (le card degli
  // esercizi) il browser rivendica il gesto per lo scroll verticale e smette di
  // consegnare gli eventi: lo swipe funzionava solo sullo spazio vuoto.
  // Registrandoli a mano con { passive: false } possiamo bloccare lo scroll
  // appena il gesto è riconosciuto come orizzontale.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const start = (e) => { if (e.touches.length === 1) beginGesture(e.touches[0].clientX, e.touches[0].clientY); };
    const move = (e) => {
      if (e.touches.length !== 1) return;
      moveGesture(e.touches[0].clientX, e.touches[0].clientY);
      // Gesto orizzontale: è nostro, il browser non deve scrollare
      if (lockedAxis.current === "x" && e.cancelable) e.preventDefault();
    };
    const end = (e) => {
      const t = e.changedTouches[0];
      if (t) endGesture(t.clientX, t.clientY);
    };
    const cancel = () => { startRef.current = null; lockedAxis.current = null; setDragX(0); };

    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end, { passive: true });
    el.addEventListener("touchcancel", cancel, { passive: true });
    return () => {
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", cancel);
    };
  }, [beginGesture, moveGesture, endGesture]);

  // Mouse events (desktop fallback)
  const mouseDown = useRef(false);
  const onMouseDown = useCallback((e) => { mouseDown.current = true; beginGesture(e.clientX, e.clientY); }, [beginGesture]);
  const onMouseMove = useCallback((e) => { if (mouseDown.current) moveGesture(e.clientX, e.clientY); }, [moveGesture]);
  const onMouseUp = useCallback((e) => { if (mouseDown.current) { mouseDown.current = false; endGesture(e.clientX, e.clientY); } }, [endGesture]);
  const onMouseLeave = useCallback(() => { if (mouseDown.current) { mouseDown.current = false; setDragX(0); startRef.current = null; lockedAxis.current = null; } }, []);

  const isAnimating = !!anim;
  const transition = isAnimating || (dragX === 0 && !startRef.current)
    ? `transform ${TRANSITION_MS}ms ease-out, opacity ${TRANSITION_MS}ms ease-out`
    : "none";

  // I gesti touch sono registrati nell'effetto qui sopra (listener non passivi),
  // non con gli handler di React. Il mouse resta gestito da React.
  return (
    <div
      ref={containerRef}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseLeave}
      style={{
        flex: 1, minHeight: 0,
        overflowY: "auto", overflowX: "hidden",
        overscrollBehavior: "contain",
        WebkitOverflowScrolling: "touch",
        paddingTop: 12,
        paddingBottom: "calc(24px + env(safe-area-inset-bottom, 0px))",
        cursor: dragX !== 0 ? "grabbing" : "default",
      }}
      data-day-pager
      data-day-content="true"
      data-current-panel="true"
    >
      <div style={{
        transform: `translateX(${dragX}px)`,
        opacity: Math.abs(dragX) > 100 ? 0.3 : 1,
        transition,
        willChange: dragX !== 0 ? "transform, opacity" : "auto",
      }}>
        {/* La sessione Peak/Test (settimana 6) ha una UI dedicata con scelta tecnica e log libero */}
        {sessions?.[selectedDay]?.tipoHybrid === "operator_peak"
          ? <OperatorDayLog dkey={selectedDay} />
          : <DayLog dkey={selectedDay} />}
      </div>
    </div>
  );
}
