import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent, renderHook, act } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { useAppState } from './store/useAppState.js';
import { vaiA } from './testUtils/naviga.js';
import { oggiChiave } from './lib/dateKeys.js';

const OGGI = oggiChiave();
const bottone = re => [...document.body.querySelectorAll('button')].filter(b => re.test(b.textContent.trim())).at(-1);
const pesi = () => JSON.parse(localStorage.getItem('pb_bw_log') || '{}');
beforeEach(() => { cleanup(); localStorage.clear(); });

describe('Risultato del timer cancellato', () => {
  const cai = { nome: 'X', serie: [], condData: { condId: 'cai-6', categoria: 'cai', schema: ['x'], versione: 'classica' } };
  const fatto = () => {
    localStorage.setItem('pb_sessions', JSON.stringify({ [OGGI]: { sessione: [cai], groups: [], exs: 1, sets: 0, kg: 0 } }));
    const { result } = renderHook(() => useAppState());
    act(() => result.current.logTimerWod(OGGI, { mode: 'fasi', risultato: "40'", giri: [], cond: { id: 'cai-6' }, durataSec: 2400 }));
    expect(result.current.sessions[OGGI].sessione[0].runData.sec).toBe(2400);
    return result;
  };
  const togli = r => act(() => r.current.removeTimerWod(OGGI, r.current.timerWodLog[OGGI][0].id));

  it('si porta via i minuti che aveva scritto', () => {
    const r = fatto(); togli(r);
    expect(r.current.sessions[OGGI].sessione[0].fatto).toBeUndefined();
    expect(r.current.sessions[OGGI].sessione[0].runData).toBeUndefined();
  });
  it('ma lascia quelli corretti a mano', () => {
    const r = fatto();
    act(() => { r.current.salvaCardioEsercizio(OGGI, 0, { tipo: 'cyclette', durataMin: '50', intensita: 'intensa' }); });
    togli(r);
    expect(r.current.sessions[OGGI].sessione[0].runData.sec).toBe(3000);
  });
});

it('un cardio con minuti o chilometri impossibili non si salva', () => {
  const { result } = renderHook(() => useAppState());
  const prova = x => { let r; act(() => { r = result.current.logCardio({ tipo: 'bici', durataMin: '45', ...x }, OGGI); }); return r; };
  expect([prova({ durataMin: '99999' }), prova({ distanzaKm: '5000' }), prova({ durataMin: '600', distanzaKm: '210,5' })]).toEqual([false, false, true]);
  expect(result.current.cardioLog[OGGI]).toHaveLength(1);
});

describe('Peso e girovita', () => {
  it('una cifra saltata non si salva, e una pesata sbagliata si cancella', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 33, weight: 64, heightCm: 175 }));
    localStorage.setItem('pb_nutri_goals', JSON.stringify({ kcal: 2400, prot: 130, carb: 300, gras: 70 }));
    const { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Nutrizione');
    const apri = () => fireEvent.click(bottone(/^Peso di stamattina/));
    const scrivi = v => fireEvent.change(document.body.querySelector('input[placeholder="80,5"]'), { target: { value: v } });
    apri(); scrivi('5');
    expect(document.body.querySelector('[role=alert]')).toBeNull();
    fireEvent.click(bottone(/^Salva misure/));
    expect(document.body.querySelector('[role=alert]').textContent).toMatch(/30 a 300/);
    expect(pesi()[OGGI]).toBeUndefined();
    scrivi('64,5'); fireEvent.click(bottone(/^Salva misure/));
    expect(pesi()[OGGI].kg).toBe(64.5);
    apri(); fireEvent.click(bottone(/^Cancella le misure/));
    expect(pesi()[OGGI]).toBeUndefined();
  });
});
