import { describe, it, expect } from 'vitest';
import {
  isWeightedLift, latestBodyweight, totalOneRepMax, totalTargetLoad,
  zavorraFromTotal, isBodyweightOnly, zavorraSuggerita,
} from './lib/weightedLifts.js';

describe('weightedLifts — riconoscimento lift', () => {
  it('pullupZav e dipZav sono zavorrati, gli altri no', () => {
    expect(isWeightedLift('pullupZav')).toBe(true);
    expect(isWeightedLift('dipZav')).toBe(true);
    expect(isWeightedLift('squat')).toBe(false);
    expect(isWeightedLift('bench')).toBe(false);
    expect(isWeightedLift(null)).toBe(false);
  });
});

describe('weightedLifts — peso corporeo corrente', () => {
  it('usa l\'ultimo valore datato del bwLog', () => {
    const bwLog = { '2026-01-01': { kg: 80, ts: 1 }, '2026-03-15': { kg: 78, ts: 2 } };
    expect(latestBodyweight(bwLog, { weight: 75 })).toBe(78);
  });
  it('fallback al profilo se il log è vuoto', () => {
    expect(latestBodyweight({}, { weight: 75 })).toBe(75);
    expect(latestBodyweight(null, { weight: 75 })).toBe(75);
  });
  it('salta entry non valide e prende l\'ultima valida', () => {
    const bwLog = { '2026-01-01': { kg: 80, ts: 1 }, '2026-02-01': { kg: 0, ts: 2 } };
    expect(latestBodyweight(bwLog, { weight: 75 })).toBe(80);
  });
});

describe('weightedLifts — 1RM totale (Epley sul totale)', () => {
  it('atleta 70kg, +20kg, 5 reps → 90×1.16667 ≈ 105', () => {
    expect(totalOneRepMax(70, 20, 5)).toBeCloseTo(105, 1);
  });
  it('atleta 82kg, +20kg, 5 reps → 102×1.16667 ≈ 119', () => {
    expect(totalOneRepMax(82, 20, 5)).toBeCloseTo(119, 0);
  });
  it('atleta 95kg, +20kg, 5 reps → 115×1.16667 ≈ 134.17', () => {
    expect(totalOneRepMax(95, 20, 5)).toBeCloseTo(134.17, 1);
  });
  it('corpo libero (zavorra 0) usa solo il peso corporeo', () => {
    expect(totalOneRepMax(80, 0, 1)).toBeCloseTo(80 * (1 + 1/30), 2);
  });
  it('input non valido → null', () => {
    expect(totalOneRepMax(0, 20, 5)).toBe(null);
    expect(totalOneRepMax(80, 20, 0)).toBe(null);
  });
});

describe('weightedLifts — percentuali e zavorra da mostrare', () => {
  // Atleta 70kg, 1RM totale = 105kg — valori arrotondati a 0.5 kg
  it('atleta 70kg: 75% → zavorra 9 (8.75→9), 85% → 19.5 (19.25→19.5), 95% → 30 (29.75→30)', () => {
    const rm = 105;
    expect(zavorraFromTotal(totalTargetLoad(rm, 75), 70)).toBe(9);      // 8.75 → 9
    expect(zavorraFromTotal(totalTargetLoad(rm, 85), 70)).toBe(19.5);   // 19.25 → 19.5
    expect(zavorraFromTotal(totalTargetLoad(rm, 95), 70)).toBe(30);     // 29.75 → 30
  });
  // Atleta 95kg, 1RM totale ≈ 134.17
  it('atleta 95kg: 75% → zavorra ≈ +5.6 (arrotondata 0.5)', () => {
    const rm = totalOneRepMax(95, 20, 5);
    const z = zavorraFromTotal(totalTargetLoad(rm, 75), 95);
    expect(z).toBeGreaterThanOrEqual(5);
    expect(z).toBeLessThanOrEqual(6);
  });
  it('clamp a 0: carico totale sotto il peso corporeo → zavorra 0', () => {
    // atleta 95kg, 50% di 134 = 67 < 95 → corpo libero
    const rm = totalOneRepMax(95, 20, 5);
    expect(zavorraFromTotal(totalTargetLoad(rm, 50), 95)).toBe(0);
    expect(isBodyweightOnly(totalTargetLoad(rm, 50), 95)).toBe(true);
  });
  it('arrotondamento a 0.5 kg', () => {
    expect(zavorraFromTotal(88.3, 80)).toBe(8.5);
    expect(zavorraFromTotal(88.1, 80)).toBe(8);
  });
});

describe('weightedLifts — helper componibile zavorraSuggerita', () => {
  it('ritorna zavorra, flag corpo libero e carico totale', () => {
    const r = zavorraSuggerita(105, 85, 70);
    expect(r.zavorra).toBe(19.5);        // 19.25 → 19.5 (arrotondato)
    expect(r.corpoLibero).toBe(false);
    expect(r.caricoTotale).toBe(89.5);   // 89.25 → 89.5 (arrotondato)
  });
  it('segnala corpo libero quando il totale è sotto il peso corporeo', () => {
    const r = zavorraSuggerita(134, 50, 95);
    expect(r.zavorra).toBe(0);
    expect(r.corpoLibero).toBe(true);
  });
});
