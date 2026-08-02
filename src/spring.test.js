import { describe, it, expect } from 'vitest';
import { stepSpring, springAtRest, resolveSnap, clampElastic, SPRING_DEFAULT } from './lib/spring.js';

describe('spring — integrazione fisica', () => {
  it('converge verso il target nel tempo', () => {
    let s = { value: 0, velocity: 0 };
    for (let i = 0; i < 120; i++) s = stepSpring(s, 1, 1/60);
    expect(s.value).toBeCloseTo(1, 2);
    expect(Math.abs(s.velocity)).toBeLessThan(0.01);
  });
  it('parte da posizione/velocità arbitraria (interrompibile)', () => {
    // Simula "riafferrare" a metà con velocità residua
    let s = { value: 0.5, velocity: 2 };
    for (let i = 0; i < 120; i++) s = stepSpring(s, 0, 1/60);
    expect(s.value).toBeCloseTo(0, 2);
  });
  it('è stabile con frame lunghi (30 FPS)', () => {
    let s = { value: 0, velocity: 0 };
    for (let i = 0; i < 60; i++) s = stepSpring(s, 1, 1/30);
    expect(Number.isFinite(s.value)).toBe(true);
    expect(s.value).toBeCloseTo(1, 1);
  });
  it('springAtRest rileva la quiete', () => {
    expect(springAtRest({ value: 1, velocity: 0 }, 1)).toBe(true);
    expect(springAtRest({ value: 0.5, velocity: 0 }, 1)).toBe(false);
    expect(springAtRest({ value: 1, velocity: 5 }, 1)).toBe(false);
  });
});

describe('resolveSnap — decisione di aggancio', () => {
  const pts = [0, 0.5, 1];
  it('velocità bassa → punto più vicino per posizione', () => {
    expect(resolveSnap(0.1, 0, pts)).toBe(0);
    expect(resolveSnap(0.45, 0, pts)).toBe(0.5);
    expect(resolveSnap(0.9, 0, pts)).toBe(1);
  });
  it('flick verso apertura (vel positiva) → prossimo punto sopra', () => {
    expect(resolveSnap(0.1, 0.8, pts)).toBe(0.5);
    expect(resolveSnap(0.6, 0.8, pts)).toBe(1);
  });
  it('flick verso chiusura (vel negativa) → punto sotto', () => {
    expect(resolveSnap(0.9, -0.8, pts)).toBe(0.5);
    expect(resolveSnap(0.4, -0.8, pts)).toBe(0);
  });
  it('flick dal fondo verso apertura salta all\'estremo se non ci sono punti intermedi', () => {
    expect(resolveSnap(0.98, 0.8, pts)).toBe(1);
  });
  it('due soli stati [0,1] senza intermedi', () => {
    expect(resolveSnap(0.3, 0, [0, 1])).toBe(0);
    expect(resolveSnap(0.7, 0, [0, 1])).toBe(1);
    expect(resolveSnap(0.1, 0.8, [0, 1])).toBe(1); // flick apre
  });
});

describe('clampElastic — overscroll gommoso', () => {
  it('dentro [0,1] è identità', () => {
    expect(clampElastic(0.5)).toBe(0.5);
    expect(clampElastic(0)).toBe(0);
    expect(clampElastic(1)).toBe(1);
  });
  it('oltre 1 applica resistenza', () => {
    expect(clampElastic(1.4)).toBeCloseTo(1 + 0.4 * 0.35, 5);
  });
  it('sotto 0 applica resistenza', () => {
    expect(clampElastic(-0.4)).toBeCloseTo(-0.4 * 0.35, 5);
  });
  it('clampa agli hard limit', () => {
    expect(clampElastic(5)).toBeLessThanOrEqual(1.14);
    expect(clampElastic(-5)).toBeGreaterThanOrEqual(-0.14);
  });
});
