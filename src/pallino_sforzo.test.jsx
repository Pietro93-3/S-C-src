import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { oggiChiave, giorniPrima } from './lib/dateKeys.js';

const oggi = oggiChiave();
const semina = serie => localStorage.setItem('pb_sessions', JSON.stringify({
  [giorniPrima(oggi, 3)]: { groups: [], exs: 1, sets: 1, kg: 0, sessione: [{ nome: 'Squat', serie: [{ _id: 'x', kg: 80, reps: 5, ts: 1 }] }] },
  [oggi]: { groups: [], exs: 1, sets: 1, kg: 0, sessione: [{ nome: 'Squat', serie: [{ _id: 'a', daFare: true, ...serie }] }] },
}));
const serie = () => JSON.parse(localStorage.getItem('pb_sessions'))[oggi].sessione[0].serie[0];
const pallino = v => fireEvent.click(v.getByLabelText('Cambia livello di sforzo'));
beforeEach(() => { cleanup(); localStorage.clear(); });

describe('Pallino dello sforzo', () => {
  it('il peso in grigio diventa scritto, ripetizioni comprese', () => {
    semina({ kg: '', reps: '' });
    const v = render(<PowerbuildingAppRoot />);
    expect(v.getByLabelText('Kg, serie 1').value).toBe('');
    pallino(v);
    expect(v.getByLabelText('Kg, serie 1').value).toBe('80');
    expect(serie()).toMatchObject({ kg: 80, reps: 5 });
    expect(serie().sforzo).toBeTruthy();
  });
  it('un peso già scritto non si tocca, e un intervallo resta da decidere', () => {
    semina({ kg: 90, reps: '8-10' });
    const v = render(<PowerbuildingAppRoot />);
    pallino(v);
    expect(serie()).toMatchObject({ kg: 90, reps: '8-10' });
  });
  it('la spunta con un intervallo chiede le ripetizioni, ma il peso è già lì', () => {
    semina({ kg: '', reps: '8-10' });
    const v = render(<PowerbuildingAppRoot />);
    fireEvent.click(v.getByLabelText('Segna fatta la serie 1'));
    expect([...document.querySelectorAll('input')].filter(i => i.value === '80').length).toBe(1);
  });
});
