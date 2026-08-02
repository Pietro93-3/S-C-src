import { describe, it, expect } from 'vitest';
import {
  trainingMax, incrementoTM, carico531, serie531, e1rmFromAmrap,
  aggiornaTMdopoAmrap, SCHEMA_531,
} from './lib/metodo531.js';

describe('5/3/1 — Training Max', () => {
  it('TM = 90% del 1RM, arrotondato a 0.5', () => {
    expect(trainingMax(100)).toBe(90);
    expect(trainingMax(102.5)).toBe(92.5);   // 92.25 → 92.5 (round half up a 0.5)
    expect(trainingMax(0)).toBe(0);
  });
});

describe('5/3/1 — incrementi fissi per parte del corpo', () => {
  it('parte sopra +2.5: panca, military, dip/trazioni zavorrate', () => {
    expect(incrementoTM('bench')).toBe(2.5);
    expect(incrementoTM('military')).toBe(2.5);
    expect(incrementoTM('dipZav')).toBe(2.5);
    expect(incrementoTM('pullupZav')).toBe(2.5);
  });
  it('parte sotto +5: squat, stacco', () => {
    expect(incrementoTM('squat')).toBe(5);
    expect(incrementoTM('dead')).toBe(5);
  });
});

describe('5/3/1 — carichi sul TM (non sul 1RM)', () => {
  it('1RM=100 → TM=90 → 85% = 76.5 (non 85)', () => {
    const tm = trainingMax(100);
    expect(carico531(tm, 85)).toBe(76.5);
  });
  it('1RM=100 → TM=90 → 95% = 85.5 (non 95)', () => {
    const tm = trainingMax(100);
    expect(carico531(tm, 95)).toBe(85.5);
  });
});

describe('5/3/1 — schema settimanale', () => {
  it('settimana 1: 5/5/5+ @ 75/80/85', () => {
    const s = serie531(90, 1);
    expect(s.map(x => x.pct)).toEqual([75, 80, 85]);
    expect(s[2].amrap).toBe(true);
    expect(s[0].amrap).toBe(false);
  });
  it('settimana 3: 5/3/1+ @ 75/85/95, la 3ª è AMRAP', () => {
    const s = serie531(90, 3);
    expect(s.map(x => x.pct)).toEqual([75, 85, 95]);
    expect(s[2].amrap).toBe(true);
    expect(s[2].reps).toBe(1);
  });
  it('settimana 4 è deload, nessun AMRAP', () => {
    expect(SCHEMA_531[3].deload).toBe(true);
    const s = serie531(90, 4);
    expect(s.every(x => !x.amrap)).toBe(true);
  });
});

describe('5/3/1 — stima e1RM dall\'AMRAP', () => {
  it('85.5 kg × 5 reps → 99.75 arrotondato a 100', () => {
    expect(e1rmFromAmrap(85.5, 5)).toBe(100);  // 99.75 → 100 (arrotondato 0.5)
  });
});

describe('5/3/1 — guardia AMRAP per-lift', () => {
  it('reps ≥ minimo → TM sale dell\'incremento fisso', () => {
    // squat (+5): TM 90 → 95
    expect(aggiornaTMdopoAmrap(90, 'squat', 5, 1)).toBe(95);
    // panca (+2.5): TM 90 → 92.5
    expect(aggiornaTMdopoAmrap(90, 'bench', 3, 1)).toBe(92.5);
  });
  it('reps sotto il minimo → TM invariato per quel lift', () => {
    expect(aggiornaTMdopoAmrap(90, 'squat', 0, 1)).toBe(90);
  });
  it('la valutazione è per-lift indipendente', () => {
    const squatTM = aggiornaTMdopoAmrap(90, 'squat', 5, 1); // supera → 95
    const benchTM = aggiornaTMdopoAmrap(90, 'bench', 0, 1); // fallisce → 90
    expect(squatTM).toBe(95);
    expect(benchTM).toBe(90);
  });
});
