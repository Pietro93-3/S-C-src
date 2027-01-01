import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { colBilanciere, dischiPerLato, serieAvvicinamento, riscaldamento } from './lib/riscaldamento.js';
import { oggiChiave } from './lib/dateKeys.js';

const s = (kg, reps, altro = { daFare: true }) => ({ kg, reps, ...altro });
const scritte = a => a.map(x => `${x.kg}×${x.reps}`).join(' ');

describe('Riscaldamento e dischi', () => {
  it('riconosce il bilanciere', () => {
    for (const n of ['Squat', 'Panca Piana', 'Deadlift', 'Military Press', 'Front squat', 'Stacco Rumeno', 'Tirata dai pin (rack pull)', 'Rematore con bilanciere', 'Hip thrust con bilanciere'])
      expect(colBilanciere(n), n).toBe(true);
    for (const n of ['Panca piana con manubri', 'Military press con manubri', 'Stacco rumeno con manubri', 'Curl con EZ Bar', 'Leg press orizzontale', 'Bulgarian Split Squat', 'Trazioni', 'Lat machine'])
      expect(colBilanciere(n), n).toBe(false);
  });

  it('i dischi rifanno sempre il carico', () => {
    expect(dischiPerLato(87.5).dischi).toEqual([25, 5, 2.5, 1.25]);
    expect(dischiPerLato(180).dischi).toEqual([25, 25, 25, 5]);
    expect(dischiPerLato(20)).toEqual({ dischi: [], resto: 0 });
    expect(dischiPerLato(15)).toBeNull();
    for (let kg = 20; kg <= 300; kg += 0.5) {
      const { dischi, resto } = dischiPerLato(kg);
      expect(20 + 2 * dischi.reduce((a, b) => a + b, 0) + resto).toBeCloseTo(kg);
      expect(resto).toBeLessThan(2.5);
    }
  });

  it('sale verso il carico senza mai raggiungerlo, a qualunque peso', () => {
    expect(scritte(serieAvvicinamento(87.5, 5))).toBe('20×10 45×5 62.5×3 77.5×1');
    expect(scritte(serieAvvicinamento(87.5, 10))).toBe('20×10 45×5 62.5×3');
    expect(scritte(serieAvvicinamento(180, 3, { daTerra: true }))).toBe('90×5 125×3 157.5×1');
    expect(scritte(serieAvvicinamento(20, 5, { zavorra: true }))).toBe('0×5 10×3 15×1');
    expect(serieAvvicinamento(20, 8)).toEqual([]);
    for (let kg = 20; kg <= 300; kg += 2.5) {
      const p = serieAvvicinamento(kg, 5).map(x => x.kg);
      p.forEach((x, i) => { expect(x).toBeLessThan(kg); if (i) expect(x).toBeGreaterThan(p[i - 1]); });
    }
  });

  it('piramidi: i dischi per ogni carico diverso', () => {
    const r = riscaldamento({ nome: 'Squat', serie: [s(100, 5), s(115, 3), s(130, 1), s(100, 5)] }, {});
    expect(r.righe.filter(x => x.lavoro).map(x => x.kg)).toEqual([100, 115, 130]);
  });

  it('tace a lavoro iniziato, ma non per un riscaldamento già segnato', () => {
    const ex = (...serie) => ({ nome: 'Squat', serie });
    expect(riscaldamento(ex(s(100, 5, { ts: 1 }), s(100, 5)), {})).toBeNull();
    expect(riscaldamento(ex(s(60, 5, { ts: 1, sforzo: 'warmup' }), s(100, 5)), {}).obiettivo).toBe(100);
    expect(riscaldamento(ex(s('', 8)), {})).toBeNull();
    // Peso non ancora scritto: vale quello in grigio, dell'ultima volta
    expect(riscaldamento(ex(s('', 5, {}), s('', 5, {})), {}, [s(80, 5, { ts: 1 })]).obiettivo).toBe(80);
    expect(riscaldamento(ex(s('', 5, { ts: 1 }), s('', 5)), {}, [s(80, 5)])).toBeNull();
    expect(riscaldamento({ nome: 'Curl ai cavi', serie: [s(20, 10)] }, {})).toBeNull();
  });
});

describe('Nella scheda del giorno', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); });
  it('si apre, e sparisce spuntando la prima serie', () => {
    localStorage.setItem('pb_sessions', JSON.stringify({ [oggiChiave()]: { groups: [], exs: 1, sets: 2, kg: 0, sessione: [{ nome: 'Panca Piana', serie: [{ _id: 'a', ...s(87.5, 5) }, { _id: 'b', ...s(87.5, 5) }] }] } }));
    const { getByText, getAllByLabelText, getByLabelText, queryByLabelText } = render(<PowerbuildingAppRoot />);
    fireEvent.click(getByLabelText('Riscaldamento e dischi'));
    getByText('3 × 62,5 kg'); getByText('25 + 5 + 2,5 + 1,25');
    fireEvent.click(getAllByLabelText("Segna fatta la serie 1")[0]);
    expect(queryByLabelText('Riscaldamento e dischi')).toBeNull();
  });
});
