import { describe, it, expect } from 'vitest';
import { classifyLift, soglieForza } from './data/strengthStandards.js';

describe('Livelli di forza', () => {
  const alzate = ['squat', 'bench', 'dead'];
  it('soglie sempre in ordine, e mai più basse per chi pesa di più', () => {
    for (const s of ['M', 'F']) for (const l of alzate) for (const eta of [14, 18, 30, 45, 60, 80]) {
      let prima = [0, 0, 0, 0];
      for (let kg = 40; kg <= 140; kg += 2) {
        const t = soglieForza(kg, s, eta, l);
        expect(t[1] > 20 && t[1] < t[2] && t[2] < t[3], `${s} ${l} ${kg} ${t}`).toBe(true);
        t.forEach((v, i) => expect(v, `${s} ${l} ${kg} kg, livello ${i}`).toBeGreaterThanOrEqual(prima[i] - 3));
        prima = t;
      }
    }
  });
  it('valori di riferimento, controllati sui dati di gara', () => {
    expect(soglieForza(75, 'M', 30, 'squat')).toEqual([0, 126, 158, 206]);
    expect(soglieForza(55, 'F', 30, 'bench')).toEqual([0, 37, 48, 69]);
  });
  it('dopo i quarant’anni le soglie di squat e stacco scendono senza salti', () => {
    for (const l of ['squat', 'dead']) for (let e = 39; e < 90; e++) {
      const [a, b] = [soglieForza(80, 'M', e, l)[2], soglieForza(80, 'M', e + 1, l)[2]];
      expect(b).toBeLessThanOrEqual(a); expect(a - b).toBeLessThan(6);
    }
  });
  it('senza dati di gara non si inventa un livello', () => {
    expect(classifyLift(60, 80, 'M', 30, 'military').label).toBe('—');
    expect(classifyLift(100, 0, 'M', 30, 'squat').label).toBe('—');
    expect(classifyLift(230, 80, 'M', 30, 'squat')).toMatchObject({ label: 'Elite', pct: 100, next: null });
  });
});
