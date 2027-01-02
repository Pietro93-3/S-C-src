import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import App from './App.jsx';
import { vaiA } from './testUtils/naviga.js';

beforeEach(() => {
  cleanup(); localStorage.clear();
  localStorage.setItem('pb_my_foods', JSON.stringify([{ id: 'u', nome: 'Uova', qta: '50', kcal: 64, prot: 6, carb: 0.3, gras: 4.3 }]));
});
afterEach(cleanup);
const indietro = async () => { const p = new Promise(r => window.addEventListener('popstate', r, { once: true })); history.back(); await p; await new Promise(r => setTimeout(r, 90)); };
const c = t => document.body.textContent.includes(t);

describe('Tasto indietro del telefono', () => {
  it('in Nutrizione chiude un foglio alla volta, non torna al diario', async () => {
    const { container } = render(<App />);
    vaiA(container, 'Nutrizione');
    fireEvent.click([...document.querySelectorAll('button')].find(b => /Aggiungi/.test(b.textContent + (b.getAttribute('aria-label') || ''))));
    expect(c('Aggiungi cibo')).toBe(true);
    fireEvent.click(screen.getByLabelText('Modifica Uova'));
    expect(c('Elimina')).toBe(true);
    await indietro();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByLabelText('Modifica Uova')).toBeTruthy();
    await indietro();
    expect(screen.queryByLabelText('Modifica Uova')).toBeNull();
    expect(c('Andamento')).toBe(true);           // ancora in Nutrizione
    await indietro();
    await waitFor(() => expect(c('Copia un giorno')).toBe(true));
  });
  it('chiuso con la ✕, il passo dopo è quello giusto', async () => {
    const { container } = render(<App />);
    vaiA(container, 'Timer');
    fireEvent.click(screen.getByText('durata'));
    await indietro();
    expect(screen.queryByText('Avvia il timer')).toBeTruthy();
    fireEvent.click(screen.getByText('durata'));
    fireEvent.click(screen.getAllByText('OK').at(-1));
    expect(screen.queryByText('Avvia il timer')).toBeTruthy();
    await indietro();
    await waitFor(() => expect(c('Copia un giorno')).toBe(true));
  });
});
