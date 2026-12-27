import { describe, it, expect } from 'vitest';
import { sessionsToArray } from './lib/progressStats.js';
import { serieSettimanaliPerGruppo } from './lib/statsIpertrofia.js';
import { giorniPrima } from './lib/dateKeys.js';

const OGGI = '2026-07-30';
const fa = n => giorniPrima(OGGI, n);
const date = Object.keys;

describe('Le sedute a corpo libero entrano nelle statistiche', () => {
  it('una seduta di sole trazioni non sparisce per mancanza di kg', () => {
    const arr = sessionsToArray({
      [fa(2)]: { sessione: [{ nome: 'Trazioni', serie: [{ kg: '', reps: '8' }, { kg: '', reps: '7' }] }] },
    });
    expect(arr).toHaveLength(1);
  });

  it('gli isometrici a tempo contano come le altre', () => {
    const arr = sessionsToArray({
      [fa(1)]: { sessione: [{ nome: 'Plank', serie: [{ kg: '', reps: '', sec: '60' }] }] },
    });
    expect(arr).toHaveLength(1);
  });

  it('una scheda vuota resta fuori', () => {
    const arr = sessionsToArray({
      [fa(1)]: { sessione: [{ nome: 'Squat', serie: [{ kg: '', reps: '' }] }] },
    });
    expect(arr).toHaveLength(0);
  });

  it('un protocollo con i carichi precompilati e mai svolto resta fuori', () => {
    // Il protocollo scrive le ripetizioni in anticipo: da sole non provano nulla.
    const arr = sessionsToArray({
      [fa(1)]: { fromProtocol: true, sessione: [{ nome: 'Squat', serie: [{ kg: '', reps: '5', note: 'deload' }] }] },
    });
    expect(arr).toHaveLength(0);
  });

  it('lo stesso protocollo, una volta svolto, entra', () => {
    const arr = sessionsToArray({
      [fa(1)]: { fromProtocol: true, sessione: [{ nome: 'Squat', serie: [{ kg: '', reps: '5', ts: 123 }] }] },
    });
    expect(arr).toHaveLength(1);
  });

  it('col bilanciere vale la stessa regola: i kg precompilati non bastano, svolte sì', () => {
    const arr = sessionsToArray({
      [fa(1)]: { fromProtocol: true, sessione: [{ nome: 'Squat', serie: [{ kg: '100', reps: '5', ts: 1 }] }] },
      [fa(2)]: { fromProtocol: true, sessione: [{ nome: 'Squat', serie: [{ kg: '100', reps: '5' }] }] },
      [fa(3)]: { sessione: [{ nome: 'Squat', serie: [{ kg: '100', reps: '5' }] }] },
    });
    expect(arr.map(x => x.date)).toEqual([fa(3), fa(1)]);
  });

  it('le trazioni a corpo libero arrivano fino al volume di schiena e braccia', () => {
    const arr = sessionsToArray({
      [fa(2)]: { sessione: [{ nome: 'Trazioni', serie: Array.from({ length: 4 }, () => ({ kg: '', reps: '8' })) }] },
    });
    const g = serieSettimanaliPerGruppo(arr, { settimane: 1, todayKey: OGGI });
    expect(g.Back.serie).toBe(4);
    expect(g.Arms.serie).toBe(2);
  });
});
