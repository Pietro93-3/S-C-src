// Gli anelli del calendario: cosa c'è in un giorno e quanto ne è fatto.
import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { anelliGiorno } from './lib/anelliGiorno.js';
import { giorniPrima, oggiChiave } from './lib/dateKeys.js';

const s = (x = {}) => ({ kg: '100', reps: '5', ...x }), fatta = s({ ts: 1, eseguita: true });
const prot = (...serie) => ({ fromProtocol: true, sessione: [{ nome: 'Squat', fromProtocol: true, serie }] });
const vuoto = { pesi: null, cardio: null, circuito: null };

describe('Anelli di un giorno', () => {
  it('i pesi si chiudono serie dopo serie', () => {
    expect(anelliGiorno({ sess: prot(fatta, s(), s(), s()) }).pesi).toBe(0.25);
    expect(anelliGiorno({ sess: prot(fatta, fatta) }).pesi).toBe(1);
    expect(anelliGiorno({ sess: prot(s(), s()) }).pesi).toBe(0);                       // saltata
    expect(anelliGiorno({ sess: { sessione: [{ nome: 'Squat', serie: [s(), s({ daFare: true })] }] } }).pesi).toBe(0.5);
    expect(anelliGiorno({ sess: { sessione: [{ nome: 'Plank', serie: [{ sec: '30', reps: '', kg: '', ts: 1 }] }] } }).pesi).toBe(1);
  });
  it('un giorno futuro è in programma, mai verde', () => {
    expect(anelliGiorno({ sess: prot(s(), s()), quando: 'futuro' })).toEqual({ ...vuoto, pesi: 'previsto' });
    expect(anelliGiorno({ sess: { sessione: [{ nome: 'AFT', condData: { categoria: 'CBI' } }] }, quando: 'futuro' })).toEqual({ ...vuoto, cardio: 'previsto' });
    expect(anelliGiorno({ sess: { sessione: [{ nome: 'Bici', previsto: { tipo: 'bici' } }] }, quando: 'futuro' })).toEqual({ ...vuoto, cardio: 'previsto' });
  });
  it('pesi e cardio lo stesso giorno: due anelli', () => {
    const sess = prot(fatta, s()); sess.sessione.push({ nome: 'AFT', condData: { categoria: 'CBI' }, runData: { sec: 2400 } });
    expect(anelliGiorno({ sess })).toEqual({ pesi: 0.5, cardio: 1, circuito: null });
    expect(anelliGiorno({ sess: prot(fatta), cardioLog: [{}], timerWodLog: [{}] })).toEqual({ pesi: 1, cardio: 1, circuito: 1 });
  });
  it('un finisher sta coi pesi; un cardio saltato resta vuoto, oggi è ancora in programma', () => {
    const fin = f => ({ nome: 'F', condData: { categoria: 'finisher' }, finisher: { fatti: f } });
    const a = prot(fatta); a.sessione.push(fin(0)); expect(anelliGiorno({ sess: a })).toEqual({ ...vuoto, pesi: 0.5 });
    const b = prot(fatta); b.sessione.push(fin(3)); expect(anelliGiorno({ sess: b, quando: 'oggi' })).toEqual({ ...vuoto, pesi: 1 });
    const aft = { sessione: [{ nome: 'AFT', condData: { categoria: 'cbi' } }] };
    expect(anelliGiorno({ sess: aft })).toEqual({ ...vuoto, cardio: 0 }); expect(anelliGiorno({ sess: aft, quando: 'oggi' })).toEqual({ ...vuoto, cardio: 'previsto' });
  });
  it('il cronometro non cambia posto a quello che si è fatto: il viola è solo dei circuiti', () => {
    const log = (id, categoria) => [{ mode: 'fortime', cond: { id, categoria } }];
    const sess = prot(fatta); sess.sessione.push({ nome: 'F', fatto: true, condData: { condId: 'f1', categoria: 'finisher' }, finisher: { fatti: 2 } });
    expect(anelliGiorno({ sess, timerWodLog: log('f1', 'finisher') })).toEqual({ ...vuoto, pesi: 1 });
    expect(anelliGiorno({ timerWodLog: log('f1', 'finisher') })).toEqual({ ...vuoto, pesi: 1 });
    expect(anelliGiorno({ timerWodLog: log('c1', 'cai') })).toEqual({ ...vuoto, cardio: 1 });
    expect(anelliGiorno({ timerWodLog: log('w1', 'wc') })).toEqual({ ...vuoto, circuito: 1 });
    const s2 = { sessione: [{ nome: 'Corsa', fatto: true, condData: { condId: 'c1', categoria: 'cbi' }, runData: { sec: 60 } }] };
    expect(anelliGiorno({ sess: s2, timerWodLog: [{ cond: { id: 'c1' } }] })).toEqual({ ...vuoto, cardio: 1 });
  });
  it('solo cardio non è verde; niente è niente; un test o una nota contano', () => {
    expect(anelliGiorno({ cardioLog: [{}] })).toEqual({ ...vuoto, cardio: 1 });
    expect(anelliGiorno({ sess: { sessione: [{ nome: 'AFT', condData: { categoria: 'CBI' }, runData: { sec: 60 } }] } })).toEqual({ ...vuoto, cardio: 1 });
    expect(anelliGiorno({})).toEqual(vuoto); expect(anelliGiorno({ sess: { sessione: [] } })).toEqual(vuoto);
    expect(anelliGiorno({ sess: { testCompletato: true, sessione: [] } })).toEqual({ ...vuoto, pesi: 1 });
  });
});

describe('Nel calendario', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); });
  it('spuntando una serie l\'anello avanza, e il mese dice lo stesso', () => {
    const oggi = oggiChiave(), n = Number(oggi.slice(8));
    localStorage.setItem('pb_sessions', JSON.stringify({ [oggi]: prot(s({ _id: 'a' }), s({ _id: 'b' })), [giorniPrima(oggi, 1)]: prot(fatta) }));
    const { container } = render(<PowerbuildingAppRoot />);
    const anello = () => [...container.querySelectorAll('[aria-current="date"] [data-anelli]')].map(x => x.dataset.anelli);
    expect(anello()).toContain('0||');
    fireEvent.click([...document.querySelectorAll('button')].find(b => /svolta|fatta/i.test(b.getAttribute('aria-label') || '')));
    expect(anello()).toEqual(['0.5||', '0.5||']);     // striscia e mese
    expect(container.querySelector(`[aria-label="Giorno ${n}"]`)).toBeTruthy();
  });
});

it('serie preparate col peso vuoto: niente è fatto finché non si tocca', async () => {
  const { sedutaFatta, sedutaToccata } = await import('./lib/progressoProtocollo.js');
  const { alleggerisci } = await import('./lib/alleggerisci.js');
  const g = nome => ({ sessione: [{ nome, serie: [{ _id: 'a', kg: '', reps: '5' }, { _id: 'b', kg: '', reps: '5' }] }] });
  expect(anelliGiorno({ sess: g('Squat'), quando: 'oggi' }).pesi).toBe(0);
  expect(sedutaFatta(g('Squat'))).toBe(false);
  expect(sedutaToccata(g('Squat'))).toBe(true);   // ma non si cancella da sola
  const fatta = g('Squat'); fatta.sessione[0].serie[0].ts = 1;
  expect(anelliGiorno({ sess: fatta, quando: 'oggi' }).pesi).toBe(0.5);
  // A corpo libero il peso non si scrive: lo storico resta, da oggi in poi si segna "da fare"
  const d = alleggerisci({ '2026-01-01': g('Trazioni'), '2026-02-01': g('Trazioni') }, '2026-02-01');
  expect(sedutaFatta(d['2026-01-01'])).toBe(true);
  expect(sedutaFatta(d['2026-02-01'])).toBe(false);
});
