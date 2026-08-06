import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { bottoneSezione } from './testUtils/naviga.js';

// Mock localStorage (jsdom provides it, but ensure clean state)
beforeEach(() => {
  cleanup();
  localStorage.clear();
});

describe('App mount — simula caricamento iniziale Netlify', () => {
  it('monta senza crash con localStorage VUOTO', () => {
    const { container } = render(<PowerbuildingAppRoot />);
    // Se monta, container ha contenuto (non schermata bianca)
    expect(container.innerHTML.length).toBeGreaterThan(100);
  });

  it('non mostra il fallback ErrorBoundary al primo render', () => {
    const { container } = render(<PowerbuildingAppRoot />);
    // ErrorBoundary mostra un messaggio d'errore se un componente crasha
    const html = container.innerHTML;
    expect(html).not.toContain('Qualcosa è andato storto');
    expect(html).not.toContain('Something went wrong');
  });

  it('monta con localStorage CORROTTO (JSON non valido)', () => {
    localStorage.setItem('pb_sessions', '{invalid json');
    localStorage.setItem('pb_profile', 'not json at all');
    localStorage.setItem('pb_saved_cycles', '[broken');
    const { container } = render(<PowerbuildingAppRoot />);
    expect(container.innerHTML.length).toBeGreaterThan(100);
  });

  it('monta con un profilo valido esistente', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80, squat1rm: 100 }));
    const { container } = render(<PowerbuildingAppRoot />);
    expect(container.innerHTML.length).toBeGreaterThan(100);
  });

  it('la barra delle sezioni è presente (nessun crash da import mancanti)', () => {
    const { container } = render(<PowerbuildingAppRoot />);
    // Niente menu laterale e niente piede del diario: le sezioni stanno nella
    // barra fissa in basso.
    expect(container.querySelector('[aria-label="Apri menu"]')).toBeNull();
    const barra = container.querySelector('nav[aria-label="Sezioni"]');
    expect(barra).not.toBeNull();
    expect(barra.textContent).toContain('Progressi');
    expect(barra.textContent).toContain('Timer');
    // Condizionamento NON sta nella barra: la sua etichetta vuole più spazio di
    // quanto ne resti dividendo 375 px in sei. Sta dietro "Altro", e ci si deve
    // comunque poter arrivare.
    expect(barra.textContent).not.toContain('Condizionamento');
    expect(bottoneSezione(container, 'Condizionamento')).toBeTruthy();
  });

  it('NON contiene più la voce "Legenda"', () => {
    const { container } = render(<PowerbuildingAppRoot />);
    expect(container.innerHTML).not.toContain('Legenda');
  });
});
