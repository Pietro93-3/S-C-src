import { describe, it, expect } from 'vitest';
import { COND_WORKOUTS, schemaDi } from './data/conditioning.js';

// Lo schema è ciò che si legge mentre ci si allena: se perde le ultime righe si
// salta un pezzo di circuito senza saperlo. Le voci elencate con "·" nella
// descrizione devono esserci tutte, e tante volte quante sono.
const chiave = t => t.toLowerCase().replace(/[^a-z0-9]/g, '');

describe('Schemi dei circuiti', () => {
  it('nessuno schema taglia gli esercizi della descrizione', () => {
    const tagliati = [];
    for (const w of COND_WORKOUTS) {
      const righe = w.schema.flatMap(r => r.split('·')).map(r => chiave(r.replace(/^[^:]*:\s*(?=\S)/, '')));
      for (const r of w.corpo) {
        if (!r.includes('·') || /^versione|^minuto|^poi|^totale/i.test(r)) continue;
        const voci = r.split('·').map(v => chiave(v.replace(/^[^:]*:\s*(?=\S)/, '')));
        for (const v of new Set(voci)) {
          const attese = voci.filter(x => x === v).length;
          if (righe.filter(x => x === v).length < attese) tagliati.push(`${w.nome}: ${v}`);
        }
      }
    }
    expect(tagliati).toEqual([]);
  });

  it('un circuito già in diario con lo schema tagliato si rilegge intero', () => {
    expect(schemaDi({ condId: 'wc-22', schema: ['45 minuti AMRAP'] })).toContain('5 Burpees');
    expect(schemaDi({ condId: 'sconosciuto', schema: ['x'] })).toEqual(['x']);
  });
});
