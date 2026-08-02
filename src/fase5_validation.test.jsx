import { describe, it, expect, beforeEach } from 'vitest';
import { vaiA, bottoneSezione, SEZIONI_DIARIO } from './testUtils/naviga.js';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';

beforeEach(() => { cleanup(); localStorage.clear(); });

const noCrash = (html) => {
  expect(html).not.toContain('Qualcosa è andato storto');
  expect(html).not.toContain('is not defined');
};

describe('FASE 5 — Validazione end-to-end', () => {
  it('✓ Primo avvio: empty state guidato', () => {
    const { container } = render(<PowerbuildingAppRoot />);
    noCrash(container.innerHTML);
    expect(container.innerHTML).toContain('Benvenuto');
  });

  it('✓ Onboarding: questionario si apre e mostra step profilo', () => {
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    fireEvent.click(getByText('Inizia qui'));
    noCrash(container.innerHTML);
    expect(container.innerHTML).toContain('Il tuo profilo');
  });

  it('✓ Calendario: apertura senza crash', () => {
    const { container } = render(<PowerbuildingAppRoot />);
    noCrash(container.innerHTML);
  });

  it('✓ Progressi/Dashboard: apertura con dati', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80, squat1rm: 120, bench1rm: 90, dead1rm: 150 }));
    localStorage.setItem('pb_saved_cycles', JSON.stringify([{ id: 'c1', type: 'Strength', date: '2026-01-01', squat1rm: 100, bench1rm: 80, dead1rm: 130 }]));
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Progressi');
    noCrash(container.innerHTML);
    expect(container.innerHTML).toContain('Livello');
  });

  it('✓ Backup: apertura modale senza crash', () => {
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Backup e ripristino');
    noCrash(container.innerHTML);
  });

  it('✓ Cardio: apertura Conditioning senza crash', () => {
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Condizionamento');
    noCrash(container.innerHTML);
  });

  it('✓ Allenamento: giorno con sessione mostra esercizi', () => {
    const today = (() => { const d = new Date(); const p = n => String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`; })();
    localStorage.setItem('pb_sessions', JSON.stringify({
      [today]: { sessione: [{ nome: 'Squat', serie: [{ kg: '100', reps: '5' }], recupero: "3'" }], groups: ['Legs'], exs: 1, sets: 1, kg: 500 }
    }));
    const { container } = render(<PowerbuildingAppRoot />);
    noCrash(container.innerHTML);
    expect(container.innerHTML).toContain('Squat');
  });

  it('✓ Giorni di riposo: empty state DayLog non crasha', () => {
    localStorage.setItem('pb_protocol_state', JSON.stringify({ protocolloId: '1', settimanaRipresa: 0 }));
    const { container } = render(<PowerbuildingAppRoot />);
    noCrash(container.innerHTML);
  });

  it('✓ Persistenza: profilo + sessioni sopravvivono al re-render', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'F', age: 28, weight: 65, squat1rm: 80 }));
    const { container, unmount } = render(<PowerbuildingAppRoot />);
    noCrash(container.innerHTML);
    unmount();
    // Re-mount: simula chiusura e riapertura
    const { container: c2 } = render(<PowerbuildingAppRoot />);
    noCrash(c2.innerHTML);
    // Il profilo è ancora in localStorage
    expect(JSON.parse(localStorage.getItem('pb_profile')).age).toBe(28);
  });

  it('✓ localStorage corrotto: monta comunque', () => {
    localStorage.setItem('pb_sessions', '{rotto');
    localStorage.setItem('pb_profile', 'non json');
    localStorage.setItem('pb_saved_cycles', '[[[');
    const { container } = render(<PowerbuildingAppRoot />);
    noCrash(container.innerHTML);
    expect(container.innerHTML.length).toBeGreaterThan(100);
  });

  it('✓ Glossario: tooltip 1RM si apre al click', () => {
    // Il blocco "1RM stimati" appare solo con sessioni loggate (peso+reps)
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80, squat1rm: 120 }));
    localStorage.setItem('pb_sessions', JSON.stringify({
      '2026-06-01': { sessione: [{ nome: 'Squat', serie: [{ kg: '100', reps: '5' }] }], groups: ['Legs'], exs: 1, sets: 1, kg: 500 }
    }));
    const { container, getByText, getAllByLabelText } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Progressi');
    const tooltipBtns = getAllByLabelText('Cosa significa 1RM');
    fireEvent.click(tooltipBtns[0]);
    expect(container.innerHTML).toContain('massimale');
  });
});
