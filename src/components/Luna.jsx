// La luna del giorno di riposo: si gira col dito, con la fase vera di quel giorno.
// Si ridisegna solo mentre si muove (un breve giro all'arrivo, il dito, l'inerzia): ferma non consuma.
import { useEffect, useRef } from "react";
import { disegnaLuna, faseLuna } from "../lib/luna.js";
import { ui } from "../lib/tokens.js";

const LATO = 164;
// posizione, grandezza e quanto si spostano girando: le più grandi sembrano più vicine
const STELLE = [[205, 32, 5, 0.9], [20, 54, 4, 0.5], [38, 168, 5, 0.7], [206, 160, 3, 0.4], [120, 2, 3, 0.3], [230, 102, 3, 0.6]];
const limita = v => Math.max(-1.1, Math.min(1.1, v));

export function Luna({ dkey, attiva }) {
  const tela = useRef(null), cielo = useRef(null), moto = useRef({ giro: 0.6, inclina: 0.1, vx: 0, vy: 0, dito: null, raf: 0 });

  const disegna = () => {
    const c = tela.current, ctx = c?.getContext?.("2d"), m = moto.current;
    if (!ctx) return;
    disegnaLuna(ctx, c.width, { giro: m.giro, inclina: m.inclina, fase: faseLuna(new Date(`${dkey}T21:00`)) });
    [...cielo.current.children].forEach((s, i) => { s.style.transform = `translate(${Math.sin(m.giro - 0.6) * -14 * STELLE[i][3]}px, ${m.inclina * 14 * STELLE[i][3]}px)`; });
  };
  const muovi = () => {
    const m = moto.current;
    if (m.raf) return;
    const passo = () => {
      if (!m.dito) { m.giro += m.vx; m.inclina = limita(m.inclina + m.vy); m.vx *= 0.95; m.vy *= 0.92; }
      disegna();
      m.raf = m.dito || Math.abs(m.vx) + Math.abs(m.vy) > 0.0006 ? requestAnimationFrame(passo) : 0;
    };
    m.raf = requestAnimationFrame(passo);
  };

  useEffect(() => {
    const m = moto.current;
    disegna();
    if (attiva && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { m.vx = 0.05; muovi(); }
    return () => { cancelAnimationFrame(m.raf); m.raf = 0; };
  }, [dkey, attiva]); // eslint-disable-line react-hooks/exhaustive-deps

  // Il dito sulla luna gira lei, non i giorni. DayPager ascolta coi listener del browser:
  // fermare l'evento da React arriverebbe tardi.
  useEffect(() => {
    const c = tela.current, ferma = e => e.stopPropagation(), nomi = ["touchstart", "mousedown"];
    nomi.forEach(n => c.addEventListener(n, ferma, { passive: true }));
    return () => nomi.forEach(n => c.removeEventListener(n, ferma));
  }, []);

  const giu = e => { const m = moto.current; m.dito = [e.clientX, e.clientY]; m.vx = m.vy = 0; e.currentTarget.setPointerCapture?.(e.pointerId); muovi(); };
  const sposta = e => {
    const m = moto.current;
    if (!m.dito) return;
    m.vx = -(e.clientX - m.dito[0]) / (LATO / 2); m.vy = (e.clientY - m.dito[1]) / (LATO / 2);
    m.giro += m.vx; m.inclina = limita(m.inclina + m.vy); m.dito = [e.clientX, e.clientY];
  };
  const su = () => { moto.current.dito = null; };

  return (
    <div aria-hidden="true" style={{ position: "relative", width: 240, height: 200, margin: "0 auto" }}>
      <div ref={cielo}>{STELLE.map(([x, y, w, k], i) => <span key={i} style={{ position: "absolute", left: x, top: y, width: w, height: w, borderRadius: "50%", background: ui.t2, opacity: 0.4 + k / 2 }} />)}</div>
      <canvas ref={tela} width={LATO * 2} height={LATO * 2} onPointerDown={giu} onPointerMove={sposta} onPointerUp={su} onPointerCancel={su}
        style={{ position: "absolute", left: (240 - LATO) / 2, top: 18, width: LATO, height: LATO, borderRadius: "50%", touchAction: "none", cursor: "grab" }} />
    </div>
  );
}
