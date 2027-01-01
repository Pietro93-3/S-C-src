import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent, renderHook, act } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { useAppState } from './store/useAppState.js';
import { vaiA } from './testUtils/naviga.js';
import { riepilogoCardio, minutiPerSettimana } from './lib/statsCardio.js';
import { collectRuns } from './lib/runningStats.js';
import { bozzaCardio, siRegistraComeCardio } from './lib/cardioCircuito.js';
import { sedutaFatta } from './lib/progressoProtocollo.js';
import { oggiChiave, giorniPrima } from './lib/dateKeys.js';

const OGGI = oggiChiave(), IERI = giorniPrima(OGGI, 1);
const aft = runData => ({ nome: 'Afterburner (AFT)', serie: [], condData: { condId: 'cbi-4', categoria: 'cbi', schema: ['x'] }, ...(runData ? { runData } : {}) });
const giorno = (...sessione) => ({ sessione, groups: [], exs: 1, sets: 0, kg: 0 });
const cyclette = { tipo: 'cyclette', sec: 2700, km: null, intensita: 'moderata' };
const leggi = () => JSON.parse(localStorage.getItem('pb_sessions'));
const bottone = re => [...document.body.querySelectorAll('button')].filter(b => re.test(b.textContent.trim())).at(-1);
beforeEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });

describe('Cardio registrato dentro un circuito', () => {
  it('conta nei Progressi col suo mezzo e la sua intensità', () => {
    const sessions = { [OGGI]: giorno(aft(cyclette)) };
    const r = riepilogoCardio({}, { todayKey: OGGI, sessions });
    expect(r).toMatchObject({ sessioni: 1, minuti: 45, minutiSenzaIntensita: 0 });
    expect(r.perIntensita.moderata).toBe(45);
    expect(r.perTipo.cyclette).toMatchObject({ label: 'Cyclette', minuti: 45 });
    expect(minutiPerSettimana({}, { todayKey: OGGI, sessions }).at(-1).minuti).toBe(45);
    expect(sedutaFatta({ fromProtocol: true, ...giorno(aft(cyclette)) })).toBe(true);
  });

  it('la cyclette non entra nel passo di corsa; le voci vecchie restano corse', () => {
    const sessions = { [IERI]: giorno(aft({ km: 8, sec: 2700 })), [OGGI]: giorno(aft({ ...cyclette, km: 20 })) };
    expect(collectRuns({}, sessions)).toEqual([{ date: IERI, km: 8, sec: 2700 }]);
  });

  it('ripropone l\'ultimo mezzo usato, e non chiede cardio a finisher e power', () => {
    expect(bozzaCardio(aft(), {}).tipo).toBe('corsa');
    expect(bozzaCardio(aft(), { [IERI]: giorno(aft(cyclette)) })).toMatchObject({ tipo: 'cyclette', durataMin: '' });
    expect(siRegistraComeCardio({ condData: { categoria: 'finisher' } })).toBe(false);
    expect(siRegistraComeCardio({ condData: { categoria: 'wc' } })).toBe(true);
  });

  it('copiare un giorno non copia il cardio già fatto', () => {
    localStorage.setItem('pb_sessions', JSON.stringify({ [IERI]: giorno(aft(cyclette)) }));
    const { result } = renderHook(() => useAppState());
    act(() => result.current.copyExercisesFromDay(IERI, OGGI));
    expect(result.current.sessions[OGGI].sessione[0].condData).toBeTruthy();
    expect(result.current.sessions[OGGI].sessione[0].runData).toBeUndefined();
  });

  it('aggiungendo un circuito aerobico si sceglie la cyclette, si salva, si corregge e si toglie', () => {
    const { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Condizionamento');
    fireEvent.click([...document.body.querySelectorAll('button[aria-expanded="false"]')].find(x => x.textContent.startsWith('Lento')));
    fireEvent.click(bottone(/^(?!.*AFTERBURNER).*LOADED CARRY/i));
    fireEvent.click(bottone(/^Base/));
    fireEvent.click(bottone(/Aggiungi al diario/));
    expect(bottone(/^Salva attività/)).toBeFalsy();   // è ancora da fare
    fireEvent.click(bottone(/^Registra cardio/));
    fireEvent.click([...document.body.querySelectorAll('div')].filter(d => d.textContent.trim() === 'Cyclette').at(-1));
    const minuti = () => document.body.querySelector('input[placeholder="es. 45"]');
    fireEvent.change(minuti(), { target: { value: '40' } });
    fireEvent.click(bottone(/^Salva attività/));
    expect(leggi()[OGGI].sessione[0].runData).toMatchObject({ tipo: 'cyclette', sec: 2400, intensita: 'facile' });
    fireEvent.click(document.body.querySelector('[aria-label="Modifica cardio: Cyclette"]'));
    expect(minuti().value).toBe('40');
    fireEvent.change(minuti(), { target: { value: '50' } });
    fireEvent.click(bottone(/^Salva attività/));
    expect(leggi()[OGGI].sessione[0].runData.sec).toBe(3000);
    fireEvent.click(document.body.querySelector('[aria-label="Rimuovi cardio dal circuito"]'));
    expect(leggi()[OGGI].sessione[0].runData).toBeUndefined();
  });

  it('finito col timer, CBI e CAI entrano da soli nel cardio col mezzo dell\'ultima volta', () => {
    const nuovo = (condId, categoria) => ({ nome: 'X', serie: [], condData: { condId, categoria, schema: ['x'], versione: 'classica' } });
    localStorage.setItem('pb_sessions', JSON.stringify({ [IERI]: giorno({ ...nuovo('cai-6', 'cai'), runData: { ...cyclette, intensita: 'intensa' } }), [OGGI]: giorno(nuovo('cai-6', 'cai'), nuovo('wc-7', 'wc')) }));
    const { result } = renderHook(() => useAppState());
    act(() => result.current.logTimerWod(OGGI, { mode: 'fasi', risultato: "40'", giri: [], cond: { id: 'cai-6' }, durataSec: 2400 }));
    act(() => result.current.logTimerWod(OGGI, { mode: 'fortime', risultato: '30:10', giri: [], cond: { id: 'wc-7' }, durataSec: 1810 }));
    const [cai, wc] = result.current.sessions[OGGI].sessione;
    expect(cai).toMatchObject({ fatto: true, runData: { tipo: 'cyclette', sec: 2400, intensita: 'intensa' } });
    expect(wc.fatto).toBe(true); expect(wc.runData).toBeUndefined();   // i misti si registrano a mano…
    expect(bozzaCardio(wc, {}, 1810)).toMatchObject({ durataMin: '30', durataSec: '10' }); // …coi minuti già scritti
  });

  it('"Annulla" lascia il circuito in diario senza contarlo', () => {
    const { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Condizionamento');
    fireEvent.click([...document.body.querySelectorAll('button[aria-expanded="false"]')].find(x => x.textContent.startsWith('Lento')));
    fireEvent.click(bottone(/LOADED CARRY/i));
    fireEvent.click(bottone(/^Base/));
    fireEvent.click(bottone(/Aggiungi al diario/));
    fireEvent.click(bottone(/^Registra cardio/));
    fireEvent.click(bottone(/^Annulla/));
    expect(leggi()[OGGI].sessione[0].runData).toBeUndefined();
    expect(bottone(/^Registra cardio/)).toBeTruthy();
  });
});
