import { it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import App from './App.jsx';
import { getTimerSession, setTimerSession } from './lib/timerStore.js';
import { oggiChiave, giorniPrima } from './lib/dateKeys.js';

beforeEach(() => { cleanup(); localStorage.clear(); setTimerSession(null); });

it('nel diario c\'è un solo tasto Timer, nella barra', () => {
  render(<App />);
  expect(screen.getAllByRole('button', { name: 'Timer' })).toHaveLength(1);
});

it('dalla barra il risultato va nel giorno che si guarda, mai in uno futuro', () => {
  const ieri = giorniPrima(oggiChiave(), 1), domani = giorniPrima(oggiChiave(), -1);
  for (const [giorno, atteso] of [[ieri, ieri], [domani, oggiChiave()], [oggiChiave(), oggiChiave()]]) {
    cleanup(); setTimerSession(null);
    render(<App />);
    fireEvent.click(screen.getAllByLabelText(/Apri calendario/)[0]);
    const g = screen.queryAllByLabelText(new RegExp(`^Giorno ${Number(giorno.slice(8))}\\b`)).at(-1);
    if (giorno.slice(0, 7) !== oggiChiave().slice(0, 7) || !g) continue;
    fireEvent.click(g);
    fireEvent.click(screen.getByRole('button', { name: 'Timer' }));
    fireEvent.click(screen.getByRole('button', { name: /Avvia/ }));
    expect(getTimerSession().dkey).toBe(atteso);
  }
});

it('mentre il tempo corre la voce lo mostra', () => {
  setTimerSession({ mode: 'amrap', cfg: { amrapMin: 12, prepSec: 0 }, startTs: Date.now() - 60500, pausedAt: null, marks: [], fermato: null });
  render(<App />);
  expect(screen.getByRole('button', { name: /^Timer in corso, 10:5/ })).toBeTruthy();
});
