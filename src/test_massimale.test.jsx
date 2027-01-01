import { it, expect, beforeEach, describe } from 'vitest';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import App from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { stimaTest, tabella, prossimoCarico, scalaTest, misurabile, cercaTestabili, BASE } from './lib/testMassimale.js';
import { carichiRiferimento, riferimentiTutti } from './lib/carichiRiferimento.js';
import { tutteLeAlzate } from './lib/statsAlzate.js';
import { serieAllenanti } from './lib/statsIpertrofia.js';
import { fermaRecupero, getRecupero } from './lib/recupero.js';
import { oggiChiave, giorniPrima } from './lib/dateKeys.js';

const O = oggiChiave(), ls = k => JSON.parse(localStorage.getItem(k));
const S = (kg, reps) => ({ kg, reps });
beforeEach(() => { cleanup(); localStorage.clear(); fermaRecupero(); });

describe('i conti', () => {
  it('una serie lunga non batte una pesante; oltre 12 non vale', () => {
    expect(stimaTest([S(100, 3), S(85, 10)])).toMatchObject({ valore: 110, indicativa: false, migliore: { reps: 3 } });
    expect(stimaTest([S(85, 10)]).indicativa).toBe(true);
    expect(stimaTest([S(60, 20)])).toBeNull();
    expect(stimaTest([S(20, 3)], 80).valore).toBe(110);
    expect(tabella(110)[2]).toEqual({ reps: 3, kg: 100 });
    expect(tabella(110, 80).map(r => r.kg)[0]).toBe(30);
  });
  it('consiglia la tripla dopo, sempre più pesante, e sa quando basta', () => {
    const fatte = [];
    for (let i = 0; i < 9; i++) { const k = prossimoCarico(fatte, { riferimento: 150 }); expect(k).toBeGreaterThan(fatte.at(-1)?.kg ?? 0); fatte.push(S(k, 3)); }
    expect(fatte.map(s => s.kg).slice(0, 7)).toEqual([60, 82.5, 100, 115, 125, 132.5, 137.5]);
    expect(prossimoCarico([S(140, 2)], { riferimento: 150 })).toBeNull();
    expect(prossimoCarico([], {})).toBeNull();
    expect(prossimoCarico([], { riferimento: 110, corpo: 80 })).toBe(0);
    for (const kg of [0, 10, 40]) expect(prossimoCarico([S(kg, 3)], { corpo: 80 })).toBeGreaterThan(kg);
  });
  it('la scala mostra le serie fatte e quelle che mancano, senza superare quanto ci si aspetta', () => {
    expect(scalaTest([], { riferimento: 150 }).map(g => g.kg)).toEqual([60, 82.5, 100, 115, 125, 132.5, 137.5]);
    const a = scalaTest([S(60, 3), S(82.5, 3)], { riferimento: 150 });
    expect(a.map(g => !!g.daFare)).toEqual([false, false, true, true, true, true, true]);
    expect(scalaTest([S(140, 2)], { riferimento: 150 })).toEqual([S(140, 2)]);
    expect(scalaTest([S(60, 3)], {})).toHaveLength(2); // senza un massimale si conosce solo la prossima
    const lunga = Array.from({ length: 9 }, (_, i) => S(60 + i * 10, 3));
    expect(scalaTest(lunga, { riferimento: 150 }).at(-1).daFare).toBe(true);
  });
  it('si possono testare quasi tutti, non quelli senza un peso', () => {
    for (const n of [...BASE, 'Curl con bilanciere', 'Trazioni presa neutra']) expect([n, misurabile(n)]).toEqual([n, true]);
    expect(misurabile('Plank')).toBe(false);
    const v = cercaTestabili('', { sessions: { a: { sessione: [{ nome: 'Il mio strano', serie: [S(1, 1)] }] } }, miei: ['Pressa di casa'] });
    expect(v[0]).toBe('Il mio strano');
    expect(v).toContain('Pressa di casa');
    expect(v).not.toContain('Squat');
  });
});

const apri = (profilo = {}, sessions = {}) => {
  localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80, ...profilo }));
  localStorage.setItem('pb_sessions', JSON.stringify(sessions));
  const r = render(<App />);
  vaiA(r.container, 'Protocolli');
  fireEvent.click(screen.getByText('Test dei massimali'));
  return r;
};
const scrivi = kg => fireEvent.change(screen.getByLabelText(/^(Peso|Zavorra) \(kg\)/), { target: { value: kg } });
const segna = (kg, reps = '3') => {
  scrivi(kg);
  if (Number(reps) <= 3 && !screen.queryByLabelText('Ripetizioni')) { fireEvent.click(screen.getByLabelText(reps === '1' ? '1 ripetizione' : `${reps} ripetizioni`)); return; }
  if (!screen.queryByLabelText('Ripetizioni')) fireEvent.click(screen.getByLabelText('Più di 3 ripetizioni'));
  fireEvent.change(screen.getByLabelText('Ripetizioni'), { target: { value: reps } }); fireEvent.click(screen.getByText('Segna'));
};
const vecchia = { [giorniPrima(O, 5)]: { groups: [], exs: 1, sets: 1, kg: 600, sessione: [{ nome: 'Squat', serie: [{ kg: 150, reps: 4, ts: 1, eseguita: true }] }] } };

it('il test sopravvive a un cambio di schermata, e l\'ultima serie scritta non si perde', () => {
  const { container, unmount } = apri();
  fireEvent.click(screen.getByRole('checkbox', { name: /Bench press/ }));
  fireEvent.click(screen.getByText('+ Un altro esercizio'));
  fireEvent.change(screen.getByLabelText('Cerca un esercizio'), { target: { value: 'front squat' } });
  fireEvent.click(screen.getAllByRole('checkbox', { name: /^Front squat/i })[0]);
  fireEvent.click(screen.getByText('Inizia, 2 esercizi'));
  segna('60'); segna('90'); segna('95');
  expect(getRecupero()).toMatchObject({ sec: 180 });
  fireEvent.click(screen.getByText(/^Togli 95 kg × 3/));
  vaiA(container, 'Progressi'); unmount(); fermaRecupero();
  const r = render(<App />);
  vaiA(r.container, 'Protocolli'); fireEvent.click(screen.getByText('Test dei massimali'));
  expect(screen.getByText(/^Togli 90 kg × 3/)).toBeTruthy();
  segna('10', '15'); expect(screen.getByRole('alert').textContent).toMatch(/più peso/);
  segna('97,5', '2'); fireEvent.click(screen.getByText(/^Passa a Front squat/i));
  segna('70', '3'); fireEvent.click(screen.getByText('Mi fermo qui'));
  fireEvent.click(screen.getByText('Salva nel diario'));
  const s = ls('pb_sessions')[O].sessione;
  expect(s.map(e => e.nome)[0]).toBe('Panca Piana');
  expect(s[0].serie.map(x => [x.kg, x.reps, x.sforzo])).toEqual([[60, 3, 'warmup'], [90, 3, null], [97.5, 2, 'hard']]);
  expect(serieAllenanti(s[0])).toHaveLength(2);
  expect(ls('pb_profile').bench1rm).toBe(104);
  expect(ls('pb_test_max')).toBeNull();
  expect(riferimentiTutti(ls('pb_sessions'), ls('pb_profile'), {}).frontSquat).toBe(77);
});

it('un test più basso si può usare: i carichi e Progressi ripartono da lì', () => {
  apri({ squat1rm: 170 }, vecchia);
  fireEvent.click(screen.getByRole('checkbox', { name: /^✓?Squat/ })); fireEvent.click(screen.getByText('Inizia, 1 esercizio'));
  expect(screen.getByText(/Massimale di adesso 170 kg/)).toBeTruthy();
  segna('140', '3'); expect(screen.getByLabelText('Peso (kg)').value).toBe('150'); // la prossima è già scritta
  segna('145', '1'); expect(screen.getByText(/test è finito/i)).toBeTruthy();
  fireEvent.click(screen.getByText('Vedi il risultato'));
  expect(screen.getByRole('switch', { name: 'Usa questo per i carichi' }).getAttribute('aria-checked')).toBe('true');
  fireEvent.click(screen.getByText('Salva nel diario'));
  const ss = ls('pb_sessions'), p = ls('pb_profile');
  expect(p.squat1rm).toBe(154);
  expect(carichiRiferimento(ss, p).squat).toBe(154);
  const a = tutteLeAlzate(ss, p).principali[0];
  expect([a.valore, a.punti.at(-1).v, a.record.valore]).toEqual([154, 154, 170]);
});

it('oppure no: resta tutto com\'era', () => {
  apri({ squat1rm: 170 }, vecchia);
  fireEvent.click(screen.getByRole('checkbox', { name: /^✓?Squat/ })); fireEvent.click(screen.getByText('Inizia, 1 esercizio'));
  segna('140', '3'); fireEvent.click(screen.getByText('Mi fermo qui'));
  expect(screen.getByRole('switch', { name: 'Usa questo per i carichi' }).getAttribute('aria-checked')).toBe('false');
  fireEvent.click(screen.getByText('Salva nel diario'));
  expect(ls('pb_profile').squat1rm).toBe(170);
  expect(carichiRiferimento(ls('pb_sessions'), ls('pb_profile')).squat).toBe(170);
});
