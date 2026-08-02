import { describe, it, expect } from 'vitest';
import { normalizeCardio } from './lib/schedule.js';

// updateCardio vive dentro useAppState; qui si verifica la regola che applica —
// unire la voce esistente con la correzione e ri-normalizzare — riproducendola
// sulla stessa funzione pura usata dallo store.
const applica = (voce, patch) => {
  const norm = normalizeCardio({ ...voce, ...patch });
  return norm ? { ...voce, ...norm } : voce;
};

const corsa = { id: 'c1', tipo: 'corsa', durataMin: 30, durataSec: 0, intensita: 'facile', distanzaKm: null, nota: null, ts: 1 };

describe('Correzione di una attività aerobica', () => {
  it('aggiunge i km a una corsa registrata col solo tempo', () => {
    const dopo = applica(corsa, { distanzaKm: '6.5' });
    expect(dopo.distanzaKm).toBe(6.5);
    expect(dopo.durataMin).toBe(30);      // il resto non si tocca
    expect(dopo.id).toBe('c1');           // resta la stessa voce
    expect(dopo.ts).toBe(1);
  });

  it('accetta la virgola come separatore decimale', () => {
    expect(applica(corsa, { distanzaKm: '6,5' }).distanzaKm).toBe(6.5);
  });

  it('corregge il tempo lasciando la distanza', () => {
    const conKm = applica(corsa, { distanzaKm: '8' });
    const dopo = applica(conKm, { durataMin: '42', durataSec: '30' });
    expect(dopo.durataMin).toBe(42);
    expect(dopo.durataSec).toBe(30);
    expect(dopo.distanzaKm).toBe(8);
  });

  it('cambia intensità e nota', () => {
    const dopo = applica(corsa, { intensita: 'intensa', nota: 'fartlek' });
    expect(dopo.intensita).toBe('intensa');
    expect(dopo.nota).toBe('fartlek');
  });

  it('una correzione che azzera la durata non passa: la voce resta come era', () => {
    const dopo = applica(corsa, { durataMin: '', durataSec: '' });
    expect(dopo).toEqual(corsa);
  });

  it('distanza svuotata torna a nessuna distanza, non a zero', () => {
    const conKm = applica(corsa, { distanzaKm: '6' });
    expect(applica(conKm, { distanzaKm: '' }).distanzaKm).toBeNull();
  });
});
