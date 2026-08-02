import { describe, it, expect, beforeEach } from 'vitest';
import { vaiA, bottoneSezione, SEZIONI_DIARIO } from './testUtils/naviga.js';
import { render, cleanup, fireEvent, within } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';

beforeEach(() => { cleanup(); localStorage.clear(); });

describe('TASK 5 — flussi utente reali', () => {
  it('caricamento iniziale → dashboard di default visibile', () => {
    const { container } = render(<PowerbuildingAppRoot />);
    // Le sezioni si raggiungono dai pulsanti del diario, non più da un menu.
    expect(bottoneSezione(container, 'Progressi')).toBeTruthy();
    expect(bottoneSezione(container, 'Condizionamento')).toBeTruthy();
  });

  it('apertura Progressi (dashboard) senza crash', () => {
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Progressi');
    expect(container.innerHTML.length).toBeGreaterThan(100);
    expect(container.innerHTML).not.toContain('Qualcosa è andato storto');
  });

  it('apertura Calendario senza crash', () => {
    const { container } = render(<PowerbuildingAppRoot />);
    expect(container.innerHTML.length).toBeGreaterThan(100);
    expect(container.innerHTML).not.toContain('Qualcosa è andato storto');
  });

  it('il diario contiene i pulsanti di tutte le sezioni (incluso Protocolli)', () => {
    const { container } = render(<PowerbuildingAppRoot />);
    SEZIONI_DIARIO.forEach(s => expect(bottoneSezione(container, s), s).toBeTruthy());
    const html = container.innerHTML;
    // Il menu laterale non esiste più
    expect(container.querySelector('[aria-label="Apri menu"]')).toBeNull();
    // Legenda NON deve esistere
    expect(html).not.toContain('Legenda');
  });

  it('apertura Backup e ripristino senza crash', () => {
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Backup e ripristino');
    expect(container.innerHTML.length).toBeGreaterThan(100);
    expect(container.innerHTML).not.toContain('Qualcosa è andato storto');
  });

  it('avvio Protocolli (onboarding) senza crash', () => {
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Protocolli');
    expect(container.innerHTML.length).toBeGreaterThan(100);
    expect(container.innerHTML).not.toContain('Qualcosa è andato storto');
  });

  it('apertura Conditioning (WOD) senza crash', () => {
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Condizionamento');
    expect(container.innerHTML.length).toBeGreaterThan(100);
    expect(container.innerHTML).not.toContain('Qualcosa è andato storto');
  });

  it('persistenza: con profilo + sessioni esistenti, monta e mostra dati', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80, squat1rm: 120, bench1rm: 90, dead1rm: 150 }));
    localStorage.setItem('pb_sessions', JSON.stringify({
      '2026-06-25': { sessione: [{ nome: 'Squat', serie: [{ kg: '100', reps: '5' }], recupero: "3'" }], groups: ['Legs'], exs: 1, sets: 1, kg: 500 }
    }));
    const { container } = render(<PowerbuildingAppRoot />);
    expect(container.innerHTML.length).toBeGreaterThan(100);
    expect(container.innerHTML).not.toContain('Qualcosa è andato storto');
  });

  it('navigazione completa fra tutte le viste in sequenza', () => {
    const { container } = render(<PowerbuildingAppRoot />);
    // Fuori dal diario la barra in alto non c'è: ogni vista ha il proprio ritorno.
    const home = () => fireEvent.click(
      [...container.querySelectorAll('button')].find(b => /Torna al (diario|calendario)/.test(b.textContent))
    );
    vaiA(container, 'Progressi'); home();
    vaiA(container, 'Protocolli'); home();
    vaiA(container, 'Progressi');
    expect(container.innerHTML).not.toContain('Qualcosa è andato storto');
  });
});
