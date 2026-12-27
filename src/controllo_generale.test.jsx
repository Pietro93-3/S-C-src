// Regressioni trovate nel controllo generale della v75.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, renderHook, act } from '@testing-library/react';
import { useAppState } from './store/useAppState.js';
import PowerbuildingAppRoot from './App.jsx';
import { saveLS, restoreBackup, listInternalBackups, INTERNAL_BACKUPS_KEY } from './lib/storage.js';
import { oggiChiave, giorniPrima } from './lib/dateKeys.js';
import { readFileSync } from 'fs';

const OGGI = oggiChiave(), IERI = giorniPrima(OGGI, 1);
const semina = d => Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v)));
const leggi = k => JSON.parse(localStorage.getItem(k));
const giorno = (sessione, extra) => ({ sessione, groups: [], exs: 1, sets: 1, kg: 0, ...extra });

beforeEach(() => { cleanup(); localStorage.clear(); });
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

// localStorage che si riempie davvero, come sul telefono
const limita = max => {
  const vera = Storage.prototype.setItem;
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (k, v) {
    let tot = String(v).length;
    for (let i = 0; i < this.length; i++) { const c = this.key(i); if (c !== k) tot += this.getItem(c).length; }
    if (tot > max) throw new Error('QuotaExceededError');
    vera.call(this, k, v);
  });
};

describe('Memoria piena', () => {
  it('salvare il diario vale più delle copie interne vecchie', () => {
    semina({ [INTERNAL_BACKUPS_KEY]: ['a', 'b', 'c'].map(id => ({ id, json: 'x'.repeat(300) })) });
    limita(1100);
    saveLS('pb_sessions', { nota: 'y'.repeat(400) });
    expect(leggi('pb_sessions').nota).toHaveLength(400);
    expect(listInternalBackups().map(b => b.id)).toEqual(['a', 'b']);
  });

  it('un ripristino che non ci sta lo dice e rimette i dati di prima', () => {
    semina({ pb_sessions: { prima: {} } });
    limita(500);
    const bk = { app: 'powerbuilding-ai', data: { pb_profile: { age: 1 }, pb_food_log: { x: 'y'.repeat(900) } } };
    expect(() => restoreBackup(bk)).toThrow(/dati precedenti sono stati mantenuti/);
    expect(leggi('pb_sessions')).toEqual({ prima: {} });
    expect(localStorage.getItem('pb_profile')).toBeNull();
  });
});

describe('Diario', () => {
  it('copiare un giorno porta con sé la scheda del finisher, a zero giri', () => {
    semina({ pb_sessions: { [IERI]: giorno([{ nome: 'AB 1', serie: [], gruppo: 'Addome', finisher: { fatti: 3 }, condData: { condId: 'x', categoria: 'finisher', schema: ['3 giri', '10 Crunch'] } }]) } });
    const { result } = renderHook(() => useAppState());
    act(() => result.current.copyExercisesFromDay(IERI, OGGI));
    const ex = result.current.sessions[OGGI].sessione[0];
    expect(ex.condData.schema).toEqual(['3 giri', '10 Crunch']);
    expect(ex.finisher.fatti).toBe(0);
    expect(result.current.sessions[IERI].sessione[0].finisher.fatti).toBe(3);
  });

  it('correggere due volte di fila un cardio dice sempre che ha salvato', () => {
    semina({ pb_cardio_log: { [OGGI]: [{ id: 'c1', tipo: 'corsa', durataMin: 30, ts: 1 }] } });
    const { result } = renderHook(() => useAppState());
    for (const km of [5, 6, 7]) {
      let ok; act(() => { ok = result.current.updateCardio(OGGI, 'c1', { distanzaKm: km }); });
      expect(ok).toBe(true);
      expect(result.current.cardioLog[OGGI][0].distanzaKm).toBe(km);
    }
  });

  const apri = extra => {
    semina({ pb_sessions: { [OGGI]: giorno([{ nome: 'Panca Piana', serie: [{ _id: 'a', kg: '80', reps: '5' }] }], extra) } });
    const r = render(<PowerbuildingAppRoot />);
    return { ...r, kg: [...r.container.querySelectorAll('input')].find(i => i.value === '80') };
  };

  it('toccare un campo senza scrivere non segna la serie come svolta', () => {
    const { kg } = apri({ fromProtocol: true });
    fireEvent.focus(kg); fireEvent.blur(kg);
    expect(leggi('pb_sessions')[OGGI].sessione[0].serie[0].ts).toBeUndefined();
    fireEvent.change(kg, { target: { value: '80' } }); fireEvent.change(kg, { target: { value: '82,5' } }); fireEvent.blur(kg);
    expect(leggi('pb_sessions')[OGGI].sessione[0].serie[0]).toMatchObject({ kg: 82.5, ts: expect.any(Number) });
  });

  it('un salvataggio in ritardo non finisce sulla serie sbagliata', () => {
    semina({ pb_sessions: { [OGGI]: giorno([{ nome: 'Panca Piana', serie: [{ _id: 'a', kg: 80, reps: 5 }, { _id: 'b', kg: 90, reps: 3 }] }]) } });
    const { result } = renderHook(() => useAppState());
    act(() => { result.current.removeSet(OGGI, 0, 0); result.current.updateSet(OGGI, 0, 0, { kg: 81 }, 'a'); });
    expect(result.current.sessions[OGGI].sessione[0].serie).toMatchObject([{ _id: 'b', kg: 90 }]);
  });

  it('svuotare i kg aggiorna anche il totale della seduta', () => {
    semina({ pb_sessions: { [OGGI]: giorno([{ nome: 'Panca Piana', serie: [{ _id: 'a', kg: 80, reps: 5 }] }], { kg: 400 }) } });
    const { result } = renderHook(() => useAppState());
    act(() => result.current.updateSet(OGGI, 0, 0, { kg: '' }));
    expect(result.current.sessions[OGGI].kg).toBe(0);
  });
});

describe('Peso corporeo', () => {
  it('il profilo segue l\'ultima pesata, non il vecchio questionario', () => {
    semina({ pb_profile: { sex: 'M', weight: 75 }, pb_feedback: { peso: 70 }, pb_bw_log: { [IERI]: { kg: 82 } } });
    const { result } = renderHook(() => useAppState());
    expect(result.current.profile.weight).toBe(82);
    act(() => result.current.logBw(giorniPrima(OGGI, 30), 90)); // pesata vecchia inserita dopo
    expect(result.current.profile.weight).toBe(82);
    act(() => result.current.pesoAMano(83));
    expect(result.current.bwLog[OGGI].kg).toBe(83);
    expect(result.current.profile.weight).toBe(83);
  });
});

it('la versione offline contiene l\'app, non solo la pagina', () => {
  const sw = readFileSync('public/sw.js', 'utf8').split('PRECACHE_URLS')[1];
  expect(sw).toContain('./assets/index.js');
  expect(sw).toContain('./assets/index.css');
});

describe('Numeri con la virgola', () => {
  it('nel diario 82,5 resta 82,5, e la virgola si vede mentre si scrive', () => {
    semina({ pb_sessions: { [OGGI]: giorno([{ nome: 'Panca Piana', serie: [{ _id: 'a', kg: '', reps: '5' }] }]) } });
    const { container } = render(<PowerbuildingAppRoot />);
    const campo = container.querySelector('input[inputmode=decimal]');
    fireEvent.change(campo, { target: { value: '82,' } });
    expect(campo.value).toBe('82,');
    fireEvent.change(campo, { target: { value: '82,5' } });
    fireEvent.change(campo, { target: { value: '82,5x' } });
    expect(campo.value).toBe('82,5');
    fireEvent.blur(campo);
    expect(leggi('pb_sessions')[OGGI].sessione[0].serie[0].kg).toBe(82.5);
  });

  it('nessun campo con decimali usa più type="number"', () => {
    const testi = import.meta.glob('./{components,views}/*.jsx', { query: '?raw', import: 'default', eager: true });
    for (const [f, t] of Object.entries(testi)) expect(/type="number" inputMode="decimal"/.test(t), f).toBe(false);
  });
});
