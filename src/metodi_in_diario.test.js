// Ogni metodo, dal protocollo creato nell'app fino alle serie scritte in diario.
import { describe, it, expect } from 'vitest';
import { compilaProtocollo } from './lib/metodi.js';
import { buildSessioneProtocollo } from './lib/schedule.js';
import { getProtocollo } from './data/protocols.js';
import { calcolaAutoregolazione } from './lib/calc.js';

const scheda = (nome, metodo, rms, settimana = 0) => {
  const p = compilaProtocollo({ id: 'x', nome: 'X', settimane: 8, sedute: [{ nome: 'A', esercizi: [{ nome, metodo }] }] });
  return buildSessioneProtocollo(p, 0, settimana, rms, 80).sessione[0];
};
const kg = e => e.serie.map(s => s.kg);

describe('Metodi — carichi', () => {
  it.each([
    ['Squat', 'rirr', { squat: 100 }, Array(5).fill('80')],
    ['Squat', '531', { squat: 100, squat_tm: 90 }, ['67.5', '72', '76.5']],
    ['Squat', 'evat', { squat: 150 }, Array(6).fill('105')],
    ['Stacco da terra', 'evat', { dead: 100 }, Array(6).fill('70')],
    ['Panca piana', '605', { bench: 0, bench_6rm: 100 }, ['100', '90', '80', '70']],
    ['Squat', 'russianBear', { squat: 100 }, ['80', '72.5', '65']],
    ['Panca piana', 'tsbo', { bench: 100 }, ['80', '68', '68', '68', '68']],
    ['Squat', 'pyr7', { squat: 100 }, ['78', '82', '86', '90', '86', '82', '78']],
    ['Front squat', 'pyr7', { squat: 100 }, ['58.5', '61.5', '64.5', '67.5', '64.5', '61.5', '58.5']],
    ['Squat', 'wave6', { squat: 100 }, ['78', '82', '86', '78', '82', '86']],
  ])('%s, %s', (nome, metodo, rms, atteso) => expect(kg(scheda(nome, metodo, rms))).toEqual(atteso));

  it('senza 6RM il 605 lo chiede', () => {
    expect(scheda('Panca piana', '605', { bench: 0 }).commento).toContain('6RM');
  });
  it('A.P.R.E.E.: il recupero è scritto, e i carichi da correggere nascono vuoti', () => {
    const e = scheda('Squat', 'apree', { squat: 140 });
    expect(e.commento).toContain("Recupero: 2'-4'");
    const daCorreggere = e.serie.filter(s => s.ref !== 'A');
    expect(daCorreggere.length).toBeGreaterThan(0);
    expect(daCorreggere.every(s => s.kg === '')).toBe(true);
    expect(calcolaAutoregolazione(10, '6RM').adj).toEqual([2.5, 5]);
  });
  it('A.P.R.E.E., settimana 4: la prima serie al massimo parte da A, col carico già scritto', () => {
    const max = scheda('Squat', 'apree', { squat: 110 }, 3).serie.find(s => s.tipo === 'top');
    expect(max).toMatchObject({ ref: 'A', kg: '100' });
  });
  it('il recupero di Pyr7 cresce con gli allenamenti, quello di Wave6 no', () => {
    const rec = (m, w) => scheda('Squat', m, { squat: 140 }, w).recupero;
    expect([0, 2, 5].map(w => rec('pyr7', w))).toEqual(["1'30-2'", "2'", "2'30''"]);
    expect([0, 3, 5].map(w => rec('wave6', w))).toEqual(["2-3'", "2-3'", "2-3'"]);
    expect(scheda('Squat', 'pyr7', {}).commento).toContain('Manca il 1RM');
  });
});

it('di un protocollo di una volta restano nome e durata, non la scheda', () => {
  expect(getProtocollo('4A')).toEqual({ id: '4A', nome: 'Ipertrofia 4A', settimane: 6, giorni: [] });
  expect(getProtocollo('mai visto')).toBeNull();
});
