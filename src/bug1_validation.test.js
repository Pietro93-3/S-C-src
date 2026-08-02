import { describe, it, expect } from 'vitest';
import { generaSlotCalendario } from './lib/schedule.js';

const DOW = ['Dom','Lun','Mar','Mer','Gio','Ven','Sab'];
const mkProto = (n) => ({
  id: 't', settimane: 2, rotazione4: false,
  giorni: Array.from({length: Math.min(n,4)}, (_,i) => ({ nome: `G${i+1}`, esercizi: [] })),
});

describe('TEST 1 — questionario 2/3/4/5 giorni, ordine corretto', () => {
  const cases = [
    { giorni: ['Lun','Gio'], n: 2 },
    { giorni: ['Lun','Mer','Ven'], n: 3 },
    { giorni: ['Lun','Mar','Gio','Ven'], n: 4 },
    { giorni: ['Lun','Mar','Mer','Gio','Ven'], n: 5 },
  ];
  cases.forEach(({ giorni, n }) => {
    it(`${n} giorni → date nei giorni scelti`, () => {
      const slots = generaSlotCalendario({ protocollo: mkProto(n), giorni, dataDal: '2026-06-29' });
      const week0 = slots.filter(s => s.settimana === 0);
      expect(week0).toHaveLength(n);
      const dows = week0.map(s => DOW[new Date(s.date+'T00:00:00').getDay()]);
      // Ogni sessione cade in uno dei giorni scelti
      dows.forEach(d => expect(giorni).toContain(d));
      // E sono in ordine cronologico crescente
      const sorted = [...dows].sort((a,b) => giorni.indexOf(a)-giorni.indexOf(b));
      expect(dows).toEqual(sorted);
    });

    it(`${n} giorni → ordine click inverso produce stesse date`, () => {
      const a = generaSlotCalendario({ protocollo: mkProto(n), giorni, dataDal: '2026-06-29' });
      const b = generaSlotCalendario({ protocollo: mkProto(n), giorni: [...giorni].reverse(), dataDal: '2026-06-29' });
      expect(a.map(s=>s.date)).toEqual(b.map(s=>s.date));
    });
  });
});
