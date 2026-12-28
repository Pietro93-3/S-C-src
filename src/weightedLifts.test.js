import { describe, it, expect } from 'vitest';
import {
  isWeightedLift, latestBodyweight, bodyweightAt, totalTargetLoad,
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

describe('weightedLifts — peso di un certo giorno', () => {
  it("l'ultima pesata fino ad allora, sennò la prima dopo, sennò il profilo", () => {
    const log = { '2026-03-01': { kg: 78 }, '2026-01-01': { kg: 80 }, '2026-02-01': { kg: 0 } };
    expect(['2025-12-01', '2026-01-01', '2026-02-15', '2026-03-01', '2026-09-01'].map(k => bodyweightAt(log, {}, k))).toEqual([80, 80, 80, 78, 78]);
    expect(bodyweightAt({}, { weight: 75 }, '2026-01-01')).toBe(75);
    expect(bodyweightAt(null, null, '2026-01-01')).toBe(0);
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
    const rm = 134.17;
    const z = zavorraFromTotal(totalTargetLoad(rm, 75), 95);
    expect(z).toBeGreaterThanOrEqual(5);
    expect(z).toBeLessThanOrEqual(6);
  });
  it('clamp a 0: carico totale sotto il peso corporeo → zavorra 0', () => {
    // atleta 95kg, 50% di 134 = 67 < 95 → corpo libero
    const rm = 134.17;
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
