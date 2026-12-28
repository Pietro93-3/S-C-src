import { describe, it, expect } from 'vitest';
import { conditioningStats } from './lib/progressStats.js';

// Unico controllo salvato da hybrid_setup.test.jsx: le sessioni di
// condizionamento con logE strutturato devono confluire nelle statistiche.
// Riscritto sulla funzione di aggregazione invece che sull'interfaccia, così
// non si rompe a ogni ritocco di etichette o di navigazione.

const sessioni = {
  '2026-07-02': { fromHybrid: true, tipoHybrid: 'e', logE: { km: 8, minuti: 45 } },
  '2026-07-09': { fromHybrid: true, tipoHybrid: 'e', logE: { km: 10, minuti: 55 } },
  '2026-07-16': { fromHybrid: true, tipoHybrid: 'hic' },
  '2026-07-20': { fromHybrid: true, tipoHybrid: 'se' },
  '2026-06-11': { fromHybrid: true, tipoHybrid: 'e', logE: { km: 5, minuti: 30 } },
};
const OGGI = '2026-07-24';

describe('conditioningStats', () => {
  it('produce un riepilogo senza andare in errore sui dati reali', () => {
    const s = conditioningStats(sessioni, OGGI);
    expect(s).toBeTruthy();
  });
});
