// ─── TIENI PREMUTO E SPOSTA ───────────────────────────────────────────────────
// Per le righe di un elenco: dopo una pressione ferma la riga si stacca e segue il dito, le
// altre le fanno posto. Il contenitore prende `ref`; sono righe i figli con data-riga.
// Listener del browser e non di React: per fermare lo scorrimento touchmove non può essere passivo.
import { useEffect, useRef } from "react";

const ATTESA = 350, FERMO = 8, BORDO = 90;

// Dove finisce la riga `da` se il suo centro è arrivato a `centro`. righe: [{ top, h }]
export function postoDi(righe, da, centro) {
  let a = 0;
  righe.forEach((r, i) => { if (i !== da && centro > r.top + r.h / 2) a++; });
  return a;
}
export function spostaIn(lista, da, a) {
  const l = [...lista]; l.splice(a, 0, l.splice(da, 1)[0]);
  return l;
}

export function useTrascina(onSposta) {
  const ref = useRef(null), ultimo = useRef(onSposta);
  useEffect(() => { ultimo.current = onSposta; });
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    let attesa = null, g = null, x0 = 0, y0 = 0, raf = 0;
    const punto = e => e.touches?.[0] || e;
    const scorre = () => { let n = box; while ((n = n.parentElement)) { if (/auto|scroll/.test(getComputedStyle(n).overflowY) && n.scrollHeight > n.clientHeight + 1) return n; } return document.scrollingElement; };

    const disegna = () => {
      const dy = g.y - g.y0 + g.pagina.scrollTop - g.scroll0, mia = g.righe[g.da];
      g.a = postoDi(g.righe, g.da, mia.top + mia.h / 2 + dy);
      g.el.forEach((n, i) => {
        if (i === g.da) n.style.transform = `translateY(${dy}px)`;
        else n.style.transform = i > g.da && i <= g.a ? `translateY(${-mia.h}px)` : i < g.da && i >= g.a ? `translateY(${mia.h}px)` : "";
      });
    };
    const scorri = () => { // vicino al bordo la pagina si muove da sola
      if (!g) return;
      const giu = g.y - (innerHeight - BORDO - 50), su = BORDO - g.y, v = giu > 0 ? Math.min(12, giu / 6) : su > 0 ? -Math.min(12, su / 6) : 0;
      if (v) { g.pagina.scrollTop += v; disegna(); }
      raf = requestAnimationFrame(scorri);
    };
    const stacca = (da, y) => {
      const el = [...box.children].filter(n => n.dataset.riga != null);
      if (el.length < 2) return;
      const pagina = scorre();
      g = { da, a: da, y, y0: y, el, pagina, scroll0: pagina.scrollTop, righe: el.map(n => { const r = n.getBoundingClientRect(); return { top: r.top, h: r.height }; }) };
      el.forEach((n, i) => { n.style.transition = i === da ? "none" : "transform 160ms ease-out"; });
      Object.assign(el[da].style, { position: "relative", zIndex: 5, background: "#26282D", borderRadius: "6px", boxShadow: "0 0 0 7px #26282D, 0 12px 30px 7px rgba(0,0,0,0.5)" });
      try { navigator.vibrate?.(15); } catch { /* facoltativa */ }
      disegna(); raf = requestAnimationFrame(scorri);
    };
    const lascia = (sposta) => {
      clearTimeout(attesa); attesa = null;
      if (!g) return;
      const { da, a, el } = g;
      g = null; cancelAnimationFrame(raf);
      el.forEach(n => { n.style.transform = n.style.transition = ""; });
      Object.assign(el[da].style, { position: "", zIndex: "", background: "", borderRadius: "", boxShadow: "" });
      // Il dito che si alza è anche un tocco: non deve aprire la riga
      const zitto = e => { e.stopPropagation(); e.preventDefault(); };
      window.addEventListener("click", zitto, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", zitto, { capture: true }), 350);
      if (sposta && a !== da) ultimo.current(da, a);
    };

    const giu = e => {
      if (e.touches?.length > 1 || e.button > 0) return lascia(false);
      const presa = e.target.closest?.("[data-presa]"), riga = presa?.closest("[data-riga]");
      if (!riga || riga.parentElement !== box) return;
      const p = punto(e); x0 = p.clientX; y0 = p.clientY;
      const da = [...box.children].filter(n => n.dataset.riga != null).indexOf(riga);
      clearTimeout(attesa); attesa = setTimeout(() => { attesa = null; stacca(da, y0); }, ATTESA);
    };
    const muovi = e => {
      const p = punto(e);
      if (g) { if (e.cancelable) e.preventDefault(); g.y = p.clientY; disegna(); }
      else if (attesa && Math.hypot(p.clientX - x0, p.clientY - y0) > FERMO) { clearTimeout(attesa); attesa = null; }
    };
    const su = () => lascia(true), annulla = () => lascia(false);
    const menu = e => { if ((g || attesa) && e.target.closest?.("[data-presa]")) e.preventDefault(); };

    box.addEventListener("touchstart", giu, { passive: true });
    box.addEventListener("touchmove", muovi, { passive: false });
    box.addEventListener("touchend", su); box.addEventListener("touchcancel", annulla);
    box.addEventListener("mousedown", giu); window.addEventListener("mousemove", muovi); window.addEventListener("mouseup", su);
    box.addEventListener("contextmenu", menu);
    return () => {
      lascia(false);
      box.removeEventListener("touchstart", giu); box.removeEventListener("touchmove", muovi);
      box.removeEventListener("touchend", su); box.removeEventListener("touchcancel", annulla);
      box.removeEventListener("mousedown", giu); window.removeEventListener("mousemove", muovi); window.removeEventListener("mouseup", su);
      box.removeEventListener("contextmenu", menu);
    };
  }, []);
  return ref;
}

// Sul tasto che si tiene premuto: niente selezione del testo né menù del telefono
export const presa = { "data-presa": "" };
export const stilePresa = { userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none" };
