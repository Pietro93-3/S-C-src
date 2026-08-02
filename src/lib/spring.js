// ─── SPRING PHYSICS ───────────────────────────────────────────────────────────
// Molla critica/sotto-smorzata per animazioni interrompibili (stile iOS sheet).
// Framework-agnostica e pura: nessuna dipendenza da React o dal DOM, così è
// testabile e riusabile. L'integrazione è un semplice modello massa-molla-smorzatore
// avanzato a passi fissi (stabile e deterministico).
//
// Interrompibile per definizione: lo stato è (posizione, velocità). Quando l'utente
// riafferra il foglio a metà animazione, si riparte da posizione e velocità correnti
// senza salti — è ciò che dà la sensazione "viva" delle app native.

// Parametri calibrati per fluidità massima su Android:
// stiffness bassa = decelerazione morbida e lunga (non si ferma di scatto)
// damping alto = nessun rimbalzo, si assesta come iOS
export const SPRING_DEFAULT = { stiffness: 200, damping: 28, mass: 1, precision: 0.0008 };

// Avanza lo stato della molla di dt secondi verso `target`. Ritorna il nuovo stato.
// Integrazione semi-implicita di Eulero a sub-step fissi per stabilità a qualsiasi FPS.
export function stepSpring(state, target, dt, cfg = SPRING_DEFAULT) {
  const { stiffness: k, damping: c, mass: mAss } = cfg;
  let { value, velocity } = state;
  // Sub-step a 1/240s per stabilità anche se il frame è lungo (es. 30 FPS).
  const SUB = 1 / 240;
  let remaining = Math.max(0, Math.min(dt, 0.064)); // cap a 64ms per evitare esplosioni
  while (remaining > 0) {
    const h = Math.min(SUB, remaining);
    const springForce = -k * (value - target);
    const dampingForce = -c * velocity;
    const accel = (springForce + dampingForce) / mAss;
    velocity += accel * h;
    value += velocity * h;
    remaining -= h;
  }
  return { value, velocity };
}

// La molla è "a riposo" quando è abbastanza vicina al target e quasi ferma.
export function springAtRest(state, target, cfg = SPRING_DEFAULT) {
  const p = cfg.precision;
  return Math.abs(state.value - target) < p && Math.abs(state.velocity) < p;
}

// ─── SNAP LOGIC ───────────────────────────────────────────────────────────────
// Decide il punto di aggancio finale dato progress corrente e velocità al rilascio.
// snapPoints: array ordinato di posizioni stabili (es. [0, 0.5, 1]).
// velocity: px/ms del gesto (segno: positivo = verso apertura, per convenzione locale).
// flickThreshold: soglia di velocità (px/ms) oltre cui il flick vince sulla posizione.
export function resolveSnap(progress, velocity, snapPoints, flickThreshold = 0.5) {
  const pts = [...snapPoints].sort((a, b) => a - b);
  // Flick deciso: vai al prossimo punto nella direzione del movimento.
  if (Math.abs(velocity) >= flickThreshold) {
    if (velocity > 0) {
      // verso l'alto della scala (apertura): primo punto > progress
      const next = pts.find(p => p > progress + 0.001);
      return next != null ? next : pts[pts.length - 1];
    } else {
      // verso il basso (chiusura): ultimo punto < progress
      const prev = [...pts].reverse().find(p => p < progress - 0.001);
      return prev != null ? prev : pts[0];
    }
  }
  // Velocità bassa: snap al punto più vicino per posizione.
  let best = pts[0], bestDist = Infinity;
  for (const p of pts) {
    const d = Math.abs(p - progress);
    if (d < bestDist) { bestDist = d; best = p; }
  }
  return best;
}

// Applica resistenza elastica oltre gli estremi [0,1] (overscroll gommoso iOS).
export function clampElastic(progress, factor = 0.35, hardMin = -0.14, hardMax = 1.14) {
  let p = progress;
  if (p > 1) p = 1 + (p - 1) * factor;
  else if (p < 0) p = p * factor;
  return Math.max(hardMin, Math.min(hardMax, p));
}
