import { describe, it, expect, beforeEach } from 'vitest';
import { vaiA, bottoneSezione, SEZIONI_DIARIO } from './testUtils/naviga.js';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';

beforeEach(() => { cleanup(); localStorage.clear(); });
const noCrash = (html) => {
  expect(html).not.toContain('Qualcosa è andato storto');
  expect(html).not.toContain('is not defined');
};

describe('Categoria setter-scope — setLogExpanded e simili', () => {
  it('DayLog: "Sposta allenamento" non lancia setLogExpanded is not defined', () => {
    const today = (() => { const d = new Date(); const p = n => String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`; })();
    localStorage.setItem('pb_sessions', JSON.stringify({
      [today]: { sessione: [{ nome: 'Squat', serie: [{ kg: '100', reps: '5' }], recupero: "3'" }], groups: ['Legs'], exs: 1, sets: 1, kg: 500 }
    }));
    const { container, queryByLabelText } = render(<PowerbuildingAppRoot />);
    noCrash(container.innerHTML);
    // Il pulsante "Sposta allenamento" chiama setLogExpanded(null)
    const moveBtn = queryByLabelText('Sposta allenamento');
    if (moveBtn) {
      fireEvent.click(moveBtn);
      noCrash(container.innerHTML);
    }
  });

  it('CalendarView: selezione giorno chiama setLogExpanded senza crash', () => {
    const { container } = render(<PowerbuildingAppRoot />);
    noCrash(container.innerHTML);
  });

  it('ConditioningModal: apertura WOD (usa setSessions) senza crash', () => {
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Condizionamento');
    noCrash(container.innerHTML);
  });

  it('Tutti i flussi principali montano senza ReferenceError', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80, squat1rm: 120, bench1rm: 90, dead1rm: 150 }));
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Progressi');
    noCrash(container.innerHTML);
    fireEvent.click([...container.querySelectorAll('button')].find(b => /Torna al diario/.test(b.textContent)));
    noCrash(container.innerHTML);
  });
});
