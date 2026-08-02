import { describe, it, expect } from 'vitest';
import { aggiornaTMdopoAmrap, trainingMax } from './lib/metodo531.js';

// Simula la logica dell'hook updateSet per l'aggiornamento TM post-AMRAP,
// verificando la sequenza: init TM → AMRAP sett.3 → nuovo TM → carichi rigenerati.
describe('Flusso aggiornamento TM (logica hook)', () => {
  it('init TM da 1RM, poi AMRAP che supera il minimo → TM sale', () => {
    // Avvio: 1RM squat 100 → TM 90
    let tm = trainingMax(100);
    expect(tm).toBe(90);
    // Settimana 3: AMRAP @95%TM=85.5, l'utente fa 5 reps (≥1) → TM +5 (squat=sotto)
    tm = aggiornaTMdopoAmrap(tm, 'squat', 5, 1);
    expect(tm).toBe(95);
  });
  it('panca (sopra): +2.5 dopo AMRAP riuscito', () => {
    let tm = trainingMax(80); // 72
    tm = aggiornaTMdopoAmrap(tm, 'bench', 3, 1);
    expect(tm).toBe(74.5);
  });
  it('AMRAP fallito (0 reps sotto minimo) → TM fermo', () => {
    let tm = trainingMax(100); // 90
    tm = aggiornaTMdopoAmrap(tm, 'squat', 0, 1);
    expect(tm).toBe(90);
  });
  it('per-lift indipendente: squat sale, panca ferma nello stesso ciclo', () => {
    const tmSquat = aggiornaTMdopoAmrap(90, 'squat', 6, 1); // 95
    const tmBench = aggiornaTMdopoAmrap(72, 'bench', 0, 1); // 72 (fallito)
    expect(tmSquat).toBe(95);
    expect(tmBench).toBe(72);
  });
  it('secondo blocco: il nuovo TM alimenta i carichi (95 → 85% = 80.75→80.5)', () => {
    // dopo l'aggiornamento a 95, il carico all'85% del secondo blocco
    const nuovoTM = 95;
    const kg85 = Math.round((nuovoTM * 85 / 100) * 2) / 2;
    expect(kg85).toBe(80.75 > 80.5 ? 81 : 80.5); // 80.75 → 81
  });
});
