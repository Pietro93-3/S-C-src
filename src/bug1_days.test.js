import { describe, it, expect } from 'vitest';
import { generaSlotCalendario } from './lib/schedule.js';

const proto = {
  id: 'test', settimane: 2, rotazione4: false,
  giorni: [
    { nome: 'G1', esercizi: [] },
    { nome: 'G2', esercizi: [] },
    { nome: 'G3', esercizi: [] },
  ],
};

const DOW = ['Dom','Lun','Mar','Mer','Gio','Ven','Sab'];

describe('BUG 1 — giorni allenamento', () => {
  it('Lun/Mer/Ven → date corrette, ordine click irrilevante', () => {
    // dataDal lunedì 2026-06-29
    const slotsA = generaSlotCalendario({ protocollo: proto, giorni: ['Lun','Mer','Ven'], dataDal: '2026-06-29' });
    const slotsB = generaSlotCalendario({ protocollo: proto, giorni: ['Ven','Mer','Lun'], dataDal: '2026-06-29' });
    // Le date devono essere identiche
    expect(slotsA.map(s => s.date)).toEqual(slotsB.map(s => s.date));
    // Prima settimana: 3 sessioni
    const week0 = slotsA.filter(s => s.settimana === 0);
    expect(week0).toHaveLength(3);
    // Devono cadere su Lun, Mer, Ven
    const dows = week0.map(s => DOW[new Date(s.date+'T00:00:00').getDay()]);
    expect(dows).toEqual(['Lun','Mer','Ven']);
  });

  it('G1→primo giorno, G2→secondo, G3→terzo (ordine cronologico)', () => {
    const slots = generaSlotCalendario({ protocollo: proto, giorni: ['Lun','Mer','Ven'], dataDal: '2026-06-29' });
    const week0 = slots.filter(s => s.settimana === 0);
    expect(week0[0].giornoTipoIdx).toBe(0); // Lun → G1
    expect(week0[1].giornoTipoIdx).toBe(1); // Mer → G2
    expect(week0[2].giornoTipoIdx).toBe(2); // Ven → G3
  });

  it('partenza a metà settimana (mercoledì) non sfalsa i giorni', () => {
    // 2026-07-01 è mercoledì
    const slots = generaSlotCalendario({ protocollo: proto, giorni: ['Lun','Mer','Ven'], dataDal: '2026-07-01' });
    const dows = slots.slice(0,3).map(s => DOW[new Date(s.date+'T00:00:00').getDay()]);
    // Deve comunque cadere solo su Lun/Mer/Ven
    dows.forEach(d => expect(['Lun','Mer','Ven']).toContain(d));
  });
});
