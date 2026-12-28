import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { recordDelGiorno } from './lib/recordSerie.js';
import { minutiPerSettimana, settimanaCardio, distribuzioneIntensita } from './lib/statsCardio.js';
import { lunediDi, oggiChiave, giorniPrima } from './lib/dateKeys.js';

const c = (durataMin, intensita = 'moderata') => [{ tipo: 'corsa', durataMin, intensita }];

describe('Settimane del cardio: da lunedì a domenica', () => {
  it('trova il lunedì, anche di domenica e a cavallo d\'anno', () => {
    expect(lunediDi('2026-12-28')).toBe('2026-12-28');
    expect(lunediDi('2026-12-27')).toBe('2026-12-21');
    expect(lunediDi('2027-01-03')).toBe('2026-12-28');
  });
  const log = { '2026-12-21': c(20), '2026-12-23': c(60), '2026-12-27': c(10), '2026-12-28': c(5) };
  it('di lunedì la settimana riparte da zero', () => {
    const senzaOggi = { ...log }; delete senzaOggi['2026-12-28'];
    const s = minutiPerSettimana(senzaOggi, { settimane: 3, todayKey: '2026-12-28' });
    expect(s.map(x => x.minuti)).toEqual([0, 90, 0]);
    expect(s.map(x => x.inizio)).toEqual(['2026-12-14', '2026-12-21', '2026-12-28']);
    expect(settimanaCardio(senzaOggi, { todayKey: '2026-12-28' })).toEqual({ fatti: 0, minuti: 0, media: 23 });
  });
  it('la domenica conta con la sua settimana', () => {
    expect(minutiPerSettimana(log, { settimane: 2, todayKey: '2026-12-27' }).map(x => x.minuti)).toEqual([0, 90]);
    expect(settimanaCardio({ ...log, '2026-12-29': c(20, 'intensa') }, { todayKey: '2026-12-30' })).toMatchObject({ fatti: 45, minuti: 25 });
  });
});

it('il moderato non viene chiamato alta intensità', () => {
  expect(distribuzioneIntensita({ moderata: 175 }).commento).toMatch(/intensità media/);
  expect(distribuzioneIntensita({ moderata: 20, intensa: 60 }).commento).toMatch(/alta intensità/);
});

describe('Record', () => {
  const s = (kg, reps, altro = { ts: 1 }) => ({ kg, reps, ...altro });
  const g = (nome, ...serie) => ({ sessione: [{ nome, serie }] });
  const oggi = (nome, prima, ...serie) => recordDelGiorno({ '2026-12-01': g(nome, ...prima), '2026-12-28': g(nome, ...serie) }, '2026-12-28', { profile: { weight: 80, peso: 80 }, bwLog: { '2026-12-01': 80, '2026-12-28': 82 } });

  it('massimale stimato, una volta sola', () => {
    const r = oggi('Squat', [s(100, 5)], s(102.5, 5), s(102.5, 5), s(105, 5));
    expect(Object.keys(r)).toEqual(['0-0', '0-2']);
    expect(r['0-0']).toMatch(/massimale stimato 119,5 kg, era 116,5/);
  });
  it('più ripetizioni con lo stesso peso, ma non coi pesi leggeri', () => {
    expect(oggi('Squat', [s(120, 3), s(100, 8)], s(100, 9))['0-0']).toMatch(/9 ripetizioni con questo peso, erano 8/);
    expect(oggi('Squat', [s(120, 3), s(20, 10)], s(20, 12))).toEqual({});
    expect(oggi('Squat', [s(120, 3), s(60, 5)], s(62.5, 4))).toEqual({});
  });
  it('niente stellina la prima volta, sul programmato e sul riscaldamento', () => {
    expect(recordDelGiorno({ '2026-12-28': g('Squat', s(200, 5)) }, '2026-12-28')).toEqual({});
    expect(oggi('Squat', [s(100, 5)], s(130, 5, { daFare: true }))).toEqual({});
    expect(oggi('Squat', [s(100, 5, { daFare: true })], s(130, 5))).toEqual({});
    expect(oggi('Squat', [s(100, 5)], s(130, 5, { ts: 1, sforzo: 'warmup' }))).toEqual({});
  });
  it('trazioni: ingrassare non è un record; corpo libero e tempo sì se migliorano', () => {
    expect(oggi('Trazioni Zavorrate', [s(20, 5)], s(20, 5))).toEqual({});
    expect(oggi('Trazioni Zavorrate', [s(20, 5)], s(22.5, 5))['0-0']).toBeTruthy();
    expect(oggi('Push-up', [s('', 20)], s('', 22))['0-0']).toBe('22 ripetizioni, erano 20');
    expect(oggi('Plank', [{ sec: 60, ts: 1 }], { sec: 75, ts: 1 })['0-0']).toBe('75 secondi, erano 60');
  });
});

describe('Nella scheda', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); });
  it('la stellina compare con la spunta e se ne va togliendola', () => {
    const O = oggiChiave(), x = (kg, a) => ({ groups: [], exs: 1, sets: 1, kg: 0, sessione: [{ nome: 'Squat', serie: [{ _id: 'a' + kg, kg, reps: 5, ...a }] }] });
    localStorage.setItem('pb_sessions', JSON.stringify({ [giorniPrima(O, 7)]: x(100, { ts: 1 }), [O]: x(105, { daFare: true }) }));
    const { getByLabelText, queryByLabelText } = render(<PowerbuildingAppRoot />);
    expect(queryByLabelText(/Nuovo record/)).toBeNull();
    fireEvent.click(getByLabelText('Segna fatta la serie 1'));
    getByLabelText(/Nuovo record: massimale stimato/);
  });
});
