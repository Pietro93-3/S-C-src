import { describe, it, expect } from 'vitest';
import { seriePyr7, serieWave6, oneRepMaxPerLift, PYR7_TABLE, WAVE6_TABLE, recuperoPyr7, recuperoWave6 } from './lib/metodoPyrWave.js';

describe('Pyr7 — tabella verbatim', () => {
  it('ha 6 allenamenti × 7 serie', () => {
    expect(PYR7_TABLE.length).toBe(6);
    expect(PYR7_TABLE.every(r => r.length === 7)).toBe(true);
  });
  it('all.1 è piramide simmetrica 5@78..2@90..5@78', () => {
    const s = seriePyr7(100, 0);
    expect(s.map(x => x.reps)).toEqual([5,4,3,2,3,4,5]);
    expect(s.map(x => x.pct)).toEqual([78,82,86,90,86,82,78]);
  });
  it('all.6 ha l\'apice più alto: 1@96%', () => {
    const s = seriePyr7(100, 5);
    expect(s[3]).toMatchObject({ reps: 1, pct: 96 });
  });
  it('1RM=100, all.1: carichi = percentuali (78/82/86/90...)', () => {
    const s = seriePyr7(100, 0);
    expect(s.map(x => x.kg)).toEqual([78,82,86,90,86,82,78]);
  });
});

// Wave6 sono 6 serie: due onde identiche da 3, come nella tabella del documento.
describe('Wave6 — tabella verbatim', () => {
  it('ha 6 allenamenti × 6 serie', () => {
    expect(WAVE6_TABLE.length).toBe(6);
    expect(WAVE6_TABLE.every(r => r.length === 6)).toBe(true);
  });
  it('all.1: due onde da 4@78, 3@82, 2@86', () => {
    const s = serieWave6(100, 0);
    expect(s.map(x => x.reps)).toEqual([4,3,2,4,3,2]);
    expect(s.map(x => x.pct)).toEqual([78,82,86,78,82,86]);
  });
  // Nella tabella le due onde sono identiche in tutti gli allenamenti tranne il
  // quinto, dove la seconda sale di due punti percentuali.
  it('le onde coincidono negli allenamenti 1-4 e 6', () => {
    [0, 1, 2, 3, 5].forEach(a => {
      const s = serieWave6(100, a);
      expect(s.slice(0, 3)).toEqual(s.slice(3, 6));
    });
  });
  it('all.5: la seconda onda è più pesante della prima', () => {
    const s = serieWave6(100, 4);
    expect(s.map(x => x.pct)).toEqual([84, 88, 92, 86, 90, 94]);
  });
  it('riproduce le percentuali della tabella riga per riga', () => {
    const atteso = [
      [78, 82, 86, 78, 82, 86],
      [80, 84, 88, 80, 84, 88],
      [82, 86, 90, 82, 86, 90],
      [84, 88, 92, 84, 88, 92],
      [84, 88, 92, 86, 90, 94],
      [86, 90, 94, 86, 90, 94],
    ];
    atteso.forEach((riga, a) => expect(serieWave6(100, a).map(x => x.pct)).toEqual(riga));
  });
});

describe('Front squat derivato (75% del 1RM squat)', () => {
  it('frontSquat = squat × 0.75', () => {
    expect(oneRepMaxPerLift('frontSquat', { squat: 120 })).toBe(90);
    expect(oneRepMaxPerLift('frontSquat', { squat: 100 })).toBe(75);
  });
  it('altri lift usano il proprio 1RM', () => {
    expect(oneRepMaxPerLift('squat', { squat: 120 })).toBe(120);
    expect(oneRepMaxPerLift('bench', { bench: 90 })).toBe(90);
  });
  it('Pyr7 sul front squat: 1RM squat 100 → front 75, all.1 apice 90% = 67.5', () => {
    const rmFront = oneRepMaxPerLift('frontSquat', { squat: 100 });
    const s = seriePyr7(rmFront, 0);
    expect(s[3].kg).toBe(67.5); // 90% di 75
  });
});

describe('senza 1RM → nessuna serie', () => {
  it('Pyr7 e Wave6 vuoti', () => {
    expect(seriePyr7(0, 0)).toEqual([]);
    expect(serieWave6(0, 0)).toEqual([]);
  });
});

// I recuperi sono tabellati per allenamento nel documento dei protocolli
// classici: nel Pyr7 crescono con le percentuali, nel Wave6 restano costanti.
describe('recuperi dichiarati nel documento', () => {
  it('Pyr7: 1\'30-2\' nei primi due allenamenti, poi 2\', 2\'30\'\' nell\'ultimo', () => {
    expect(recuperoPyr7(0)).toBe("1'30-2'");
    expect(recuperoPyr7(1)).toBe("1'30-2'");
    expect(recuperoPyr7(2)).toBe("2'");
    expect(recuperoPyr7(3)).toBe("2'");
    expect(recuperoPyr7(4)).toBe("2'");
    expect(recuperoPyr7(5)).toBe("2'30''");
  });

  it('Wave6: 2-3\' per tutti e sei gli allenamenti', () => {
    for (let i = 0; i < 6; i++) expect(recuperoWave6(i)).toBe("2-3'");
  });

  it('un indice fuori tabella resta sull\'ultimo allenamento, non produce undefined', () => {
    expect(recuperoPyr7(99)).toBe("2'30''");
    expect(recuperoWave6(-3)).toBe("2-3'");
  });

  it('il recupero sale insieme al carico dell\'apice', () => {
    // apice allenamento 1 = 90%, apice allenamento 6 = 96%
    expect(PYR7_TABLE[0][3].pct).toBe(90);
    expect(PYR7_TABLE[5][3].pct).toBe(96);
    expect(recuperoPyr7(5)).not.toBe(recuperoPyr7(0));
  });
});
