// Lo schermo del timer prende il colore della fase, e lo lascia quando non serve più.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, act } from '@testing-library/react';
import { FASI } from './lib/tema.js';

describe('Schermo a colore pieno', () => {
  let App, store;
  beforeEach(async () => {
    vi.resetModules(); localStorage.clear(); window.scrollTo = () => {};
    vi.useFakeTimers({ now: new Date('2026-12-31T10:00:00') });
    App = (await import('./App.jsx')).default; store = await import('./lib/timerStore.js');
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); });
  const fondo = () => document.documentElement.style.getPropertyValue('--fase');
  const avanti = s => act(() => { vi.advanceTimersByTime(s * 1000); });
  const tocca = t => fireEvent.click([...document.querySelectorAll('button')].filter(b => (b.getAttribute('aria-label') || b.textContent).includes(t)).at(-1));
  const parte = x => { act(() => store.setTimerSession({ startTs: Date.now() + 5000, pausedAt: null, marks: [], fermato: null, dkey: '2026-12-31', ...x })); render(<App />); tocca('Timer'); };
  const tabata = { mode: 'tabata', cfg: { tabWorkSec: 20, tabRestSec: 10, tabRounds: 2, prepSec: 5 } };

  it('Tabata: preparazione, lavoro, riposo, pausa, fine', () => {
    parte(tabata); expect(fondo()).toBe(FASI.preparati.fondo);
    avanti(8); expect(fondo()).toBe(FASI.lavoro.fondo);
    avanti(20); expect(fondo()).toBe(FASI.riposo.fondo);
    tocca('Pausa'); expect(fondo()).toBe('');
    tocca('Riprendi'); expect(fondo()).toBe(FASI.riposo.fondo);
    tocca('Diario'); expect(fondo()).toBe('');       // il colore non esce dal timer
    tocca('Timer'); avanti(50); expect(fondo()).toBe('');
  });
  it('EMOM: un minuto vuoto è riposo', () => {
    parte({ mode: 'emom', cfg: { emomRounds: 4, emomIntSec: 60, emomMinuti: 2, prepSec: 5 }, esercizi: [{ nome: 'Squat', reps: 5, min: 1 }] });
    avanti(10); expect(fondo()).toBe(FASI.lavoro.fondo); avanti(60); expect(fondo()).toBe(FASI.riposo.fondo);
  });
  it('Afterburner: la Zona 2 resta scura, sprint e riposi no', () => {
    parte({ mode: 'tappe', ei: 0, piano: { tipo: 'cyclette', min: 1, n: 2 }, tappe: [{ tipo: 'zona2', sec: 60 }, { tipo: 'sprint', n: 1, sec: 30 }, { tipo: 'riposo', sec: 90 }, { tipo: 'sprint', n: 2, sec: 30 }] });
    expect(fondo()).toBe(FASI.preparati.fondo);
    avanti(10); expect(fondo()).toBe('');
    avanti(60); expect(fondo()).toBe(FASI.sforzo.fondo);
    avanti(30); expect(fondo()).toBe(FASI.riposo.fondo);
  });
  it('si può spegnere', () => {
    localStorage.setItem('pb_schermo_timer', '"normale"'); parte(tabata); avanti(8); expect(fondo()).toBe('');
  });
});
