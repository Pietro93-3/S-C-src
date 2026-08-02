import { describe, it, expect } from 'vitest';
import { incrementoEvat, recuperoEvat, baseEvat, caricoEvat, carichiEvat } from './lib/metodoEvat.js';

// La tabella del documento intesta la fascia come "Kg 1RM", ma l'esempio la
// smentisce: con 1RM 150 (fascia >140 → +10) gli incrementi mostrati sono +5,
// coerenti con il carico di lavoro di 105 kg. La fascia si legge sul carico.
describe('EVAt — la fascia si legge sul carico di lavoro, non sul 1RM', () => {
  it('riproduce esattamente l\'esempio del documento (1RM 150 → +5, non +10)', () => {
    expect(baseEvat(150)).toBe(105);
    expect(incrementoEvat(150)).toBe(5);
    const atteso = [
      [105, 105, 105, 105, 105, 105],
      [110, 105, 105, 105, 105, 105],
      [115, 110, 105, 105, 105, 105],
      [120, 115, 110, 105, 105, 105],
      [125, 120, 115, 110, 105, 105],
      [130, 125, 120, 115, 110, 105],
    ];
    atteso.forEach((riga, i) => expect(carichiEvat(150, i + 1)).toEqual(riga));
  });

  it('carico sotto 90 → +2,5', () => {
    expect(incrementoEvat(114)).toBe(2.5); // base 80
    expect(incrementoEvat(120)).toBe(2.5); // base 84
  });
  it('carico fra 90 e 140 → +5', () => {
    expect(incrementoEvat(141)).toBe(5);   // base 98.5
    expect(incrementoEvat(190)).toBe(5);   // base 133
  });
  it('carico oltre 140 → +10', () => {
    expect(incrementoEvat(210)).toBe(10);  // base 147
  });
  it('senza 1RM non produce incrementi', () => {
    expect(incrementoEvat(0)).toBe(0);
    expect(incrementoEvat(null)).toBe(0);
  });
});

describe('EVAt — recupero dalla stessa fascia', () => {
  it('associa il recupero alla fascia del carico', () => {
    expect(recuperoEvat(114)).toBe("2'30''-3'");   // base 80
    expect(recuperoEvat(141)).toBe("3'");          // base 98.5
    expect(recuperoEvat(210)).toBe("3'-4'");       // base 147
  });
  it('senza 1RM non indica un recupero', () => {
    expect(recuperoEvat(0)).toBe(null);
  });
});

describe('EVAt — base = 70% del 1RM', () => {
  it('1RM 150 → base 105', () => {
    expect(baseEvat(150)).toBe(105);
  });
  it('arrotonda a 0.5', () => {
    expect(baseEvat(143)).toBe(100);  // 100.1 → 100
  });
});

describe('EVAt — formula carico(n,w) = base + inc × max(0, w−n)', () => {
  const base = 105, inc = 5;
  it('settimana 1: tutte al base', () => {
    for (let n = 0; n < 6; n++) expect(caricoEvat(base, inc, n, 1)).toBe(105);
  });
  it('settimana 2: solo serie 1 sale (+5)', () => {
    expect(caricoEvat(base, inc, 0, 2)).toBe(110);
    expect(caricoEvat(base, inc, 1, 2)).toBe(105);
  });
  it('settimana 3: serie1=+10, serie2=+5, resto base', () => {
    expect(caricoEvat(base, inc, 0, 3)).toBe(115);
    expect(caricoEvat(base, inc, 1, 3)).toBe(110);
    expect(caricoEvat(base, inc, 2, 3)).toBe(105);
  });
  it('settimana 6: serie1..5 salgono, serie6 resta al base', () => {
    expect(caricoEvat(base, inc, 0, 6)).toBe(130);
    expect(caricoEvat(base, inc, 5, 6)).toBe(105);
  });
});

describe('EVAt — progressione reale sui massimali di Pietro', () => {
  it('squat 1RM 114 → base 80, +2,5 kg a settimana', () => {
    expect(carichiEvat(114, 1)).toEqual([80, 80, 80, 80, 80, 80]);
    expect(carichiEvat(114, 2)).toEqual([82.5, 80, 80, 80, 80, 80]);
    expect(carichiEvat(114, 6)).toEqual([92.5, 90, 87.5, 85, 82.5, 80]);
  });
  it('stacco 1RM 141 → base 98.5, +5 kg a settimana', () => {
    expect(carichiEvat(141, 2)).toEqual([103.5, 98.5, 98.5, 98.5, 98.5, 98.5]);
    expect(carichiEvat(141, 6)).toEqual([123.5, 118.5, 113.5, 108.5, 103.5, 98.5]);
  });
});
