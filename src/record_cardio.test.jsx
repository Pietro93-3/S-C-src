import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { recordAttivita, recordCircuiti, valoreRisultato } from './lib/recordCardio.js';
import { miglioreConfrontabile, risultatiDiCircuito } from './lib/storicoCondizionamento.js';
import { oggiChiave, giorniPrima } from './lib/dateKeys.js';

const v = (id, tipo, distanzaKm, durataMin, durataSec = 0) => ({ id, tipo, distanzaKm, durataMin, durataSec, intensita: 'moderata' });
const rec = (prima, oggi, sess = {}) => recordAttivita({ '2026-12-01': prima, '2026-12-28': oggi }, sess, '2026-12-28');

describe('Record di passo e distanza', () => {
  it('passo: solo su distanze simili, e non se l\'hai già tenuto più a lungo', () => {
    expect(rec([v('a', 'corsa', 5, 27)], [v('b', 'corsa', 5, 26)])).toEqual({ b: '5 km a 5:12 al km, era 5:24' });
    expect(rec([v('a', 'corsa', 5, 26)], [v('b', 'corsa', 5, 26)])).toEqual({});
    expect(rec([v('a', 'corsa', 10, 60)], [v('b', 'corsa', 5, 25)])).toEqual({});
    expect(rec([v('a', 'corsa', 5, 27), v('c', 'corsa', 10, 50)], [v('b', 'corsa', 5, 26)])).toEqual({});
  });
  it('distanza: per mezzo, senza confondere corsa e bici', () => {
    expect(rec([v('a', 'corsa', 8, 48)], [v('b', 'corsa', 10, 62)]).b).toBe('Distanza più lunga: 10 km, erano 8');
    expect(rec([v('a', 'corsa', 8, 48)], [v('b', 'bici', 30, 60)])).toEqual({});
    expect(rec([v('a', 'camminata', 5, 60)], [v('b', 'camminata', 5, 40)])).toEqual({});
    expect(rec([v('a', 'cyclette', 20, 40)], [v('b', 'cyclette', 22.5, 40)]).b).toMatch(/22,5 km/);
  });
  it('la durata non conta, e senza km non c\'è record', () => {
    expect(rec([v('a', 'cyclette', '', 30)], [v('b', 'cyclette', '', 90)])).toEqual({});
  });
  it('dentro un circuito sì, nell\'Afterburner no', () => {
    const ex = condId => ({ '2026-12-28': { sessione: [{ nome: 'x', condData: { condId, categoria: 'cbi' }, runData: { tipo: 'corsa', km: 9, sec: 3000 } }] } });
    expect(rec([v('a', 'corsa', 5, 27)], [], ex('cbi-1'))['ex-0']).toMatch(/9 km/);
    expect(rec([v('a', 'corsa', 5, 27)], [], ex('cbi-4'))).toEqual({});
  });
});

describe('Record nei circuiti', () => {
  const c = (id, cid, mode, risultato, altro = {}) => ({ id, cond: { id: cid }, mode, sub: mode, risultato, giri: [], ts: 1, ...altro });
  const r = (a, b) => recordCircuiti({ '2026-12-01': [a], '2026-12-28': [b] }, '2026-12-28');
  it('legge i risultati come li salva il timer', () => {
    expect(valoreRisultato({ mode: 'fortime', risultato: '12:30 · 5 round' })).toMatchObject({ valore: 750, piuAltoMeglio: false });
    expect(valoreRisultato({ mode: 'amrap', risultato: '7 round' })).toMatchObject({ valore: 7, piuAltoMeglio: true });
    expect(valoreRisultato({ mode: 'deathby', risultato: 'round 9 (9 reps)' }).valore).toBe(9);
    expect(valoreRisultato({ mode: 'tabata', risultato: 'completato' })).toBeNull();
  });
  it('meno tempo o più giri', () => {
    expect(r(c('a', 'wc-21', 'fortime', '13:05'), c('b', 'wc-21', 'fortime', '12:30'))).toEqual({ b: '12:30, era 13:05' });
    expect(r(c('a', 'wc-21', 'fortime', '12:30'), c('b', 'wc-21', 'fortime', '13:05'))).toEqual({});
    expect(r(c('a', 'wc-22', 'amrap', '6 round'), c('b', 'wc-22', 'amrap', '7 round'))).toEqual({ b: '7 giri, erano 6' });
  });
  it('solo se è la stessa prova, e mai per aver accorciato il lavoro facile', () => {
    expect(r(c('a', 'wc-21', 'fortime', '13:05'), c('b', 'wc-24', 'fortime', '12:30'))).toEqual({});
    expect(r(c('a', 'wc-22', 'amrap', '6 round', { sub: "AMRAP 20'" }), c('b', 'wc-22', 'amrap', '7 round', { sub: "AMRAP 45'" }))).toEqual({});
    expect(r(c('a', 'wc-1', 'fortime', '13:05'), c('b', 'wc-1', 'fortime', '9:00', { cond: { id: 'wc-1', versione: 'Base' } }))).toEqual({});
    expect(r(c('a', 'cbi-1', 'fortime', '60:00'), c('b', 'cbi-1', 'fortime', '30:00'))).toEqual({});
    expect(r(c('a', 'cai-1', 'fortime', '40:00'), c('b', 'cai-1', 'fortime', '20:00'))).toEqual({});
    expect(r(c('a', 'cai-8', 'fortime', '26:00'), c('b', 'cai-8', 'fortime', '25:00')).b).toBeTruthy();
  });
  it('nello storico la stella non c\'è al primo tentativo', () => {
    const log = { '2026-12-01': [c('a', 'wc-21', 'fortime', '13:05')] };
    expect(miglioreConfrontabile(risultatiDiCircuito(log, 'wc-21'))).toBeNull();
    log['2026-12-28'] = [c('b', 'wc-21', 'fortime', '12:30')];
    expect(miglioreConfrontabile(risultatiDiCircuito(log, 'wc-21')).id).toBe('b');
  });
});

describe('Nel diario', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); });
  it('la riga compare sotto l\'attività', () => {
    const O = oggiChiave();
    localStorage.setItem('pb_cardio_log', JSON.stringify({ [giorniPrima(O, 7)]: [v('a', 'corsa', 5, 27)], [O]: [v('b', 'corsa', 5, 26)] }));
    render(<PowerbuildingAppRoot />).getByLabelText('Nuovo record: 5 km a 5:12 al km, era 5:24');
  });
});
