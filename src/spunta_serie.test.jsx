import { it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import App from './App.jsx';
import { serieSvolta, serieDaMostrareFatta } from './lib/carichiRiferimento.js';
import { sessionsToArray } from './lib/progressStats.js';
import { sedutaFatta, sedutaToccata } from './lib/progressoProtocollo.js';
import { oggiChiave } from './lib/dateKeys.js';

const OGGI = oggiChiave();
const semina = (serie, extra = {}) => localStorage.setItem('pb_sessions', JSON.stringify({
  [OGGI]: { groups: ['Legs'], exs: 1, sets: serie.length, kg: 0, ...extra, sessione: [{ nome: 'Squat', lift: 'squat', serie }] },
}));
const letta = () => JSON.parse(localStorage.getItem('pb_sessions'))[OGGI];
beforeEach(() => { cleanup(); localStorage.clear(); });

it('programmata è da fare; un tocco la segna fatta e la fa contare; un altro la toglie', async () => {
  semina([{ _id: 'a', kg: '100', reps: '5' }, { _id: 'b', kg: '100', reps: '5' }], { fromProtocol: true });
  render(<App />);
  expect(sedutaFatta(letta())).toBe(false);
  fireEvent.click(screen.getAllByLabelText('Segna fatta la serie 1')[0]);
  await screen.findAllByLabelText(/^Serie 1 fatta/);
  await new Promise(r => setTimeout(r, 700));
  let s = letta();
  expect(s.sessione[0].serie[0]).toMatchObject({ kg: '100', reps: '5', eseguita: true });
  expect(s.sessione[0].serie[0].ts).toBeGreaterThan(0);
  expect(sessionsToArray({ [OGGI]: s })[0]).toMatchObject({ sets: 1, kg: 500 });
  fireEvent.click(screen.getAllByLabelText(/^Serie 1 fatta/)[0]);
  await new Promise(r => setTimeout(r, 700));
  s = letta();
  expect(s.sessione[0].serie[0].ts).toBeUndefined();
  expect(sedutaFatta(s)).toBe(false);
  expect(sessionsToArray({ [OGGI]: s })).toEqual([]);
});

it('un AMRAP o un intervallo di ripetizioni chiede quante ne hai fatte', () => {
  semina([{ _id: 'a', kg: '100', reps: '8-10' }], { fromProtocol: true });
  render(<App />);
  fireEvent.click(screen.getAllByLabelText('Segna fatta la serie 1')[0]);
  expect(screen.getByText('Serie N°1')).toBeTruthy();
});

it('daFare vince sugli altri segni, i dati vecchi restano validi', () => {
  expect(serieSvolta({ kg: '100', reps: '5', sforzo: 'hard', daFare: true }, {}, {})).toBe(false);
  expect(serieDaMostrareFatta({ kg: '100', reps: '5' }, {}, {})).toBe(true);
  expect(serieDaMostrareFatta({ kg: '100', reps: '5' }, {}, { fromProtocol: true })).toBe(false);
  expect(serieDaMostrareFatta({ kg: '', reps: '8' }, {}, {})).toBe(false);
  expect(serieDaMostrareFatta({ kg: '', reps: '8', eseguita: true }, {}, {})).toBe(true);
  expect(sedutaFatta({ sessione: [{ serie: [{ kg: '100', reps: '5', daFare: true }] }] })).toBe(false);
});

it('una seduta futura preparata a mano non conta come fatta, ma resta protetta', () => {
  const s = { fromProtocol: true, sessione: [{ serie: [{ kg: 90, reps: '5', daFare: true }] }] };
  expect(sedutaFatta(s)).toBe(false);
  expect(sedutaToccata(s)).toBe(true);
  expect(sedutaToccata({ fromProtocol: true, sessione: [{ serie: [{ kg: 90, reps: '5' }] }] })).toBe(false);
});
