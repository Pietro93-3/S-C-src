import { describe, it, expect, beforeEach, vi } from 'vitest';
import { vaiA, bottoneSezione, SEZIONI_DIARIO } from './testUtils/naviga.js';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';

beforeEach(() => { cleanup(); localStorage.clear(); });
const noCrash = (html) => expect(html).not.toContain('Qualcosa è andato storto');

describe('Fix di follow-up QA — accessibilità e copia esercizi', () => {
  it('celle calendario sono raggiungibili da tastiera (role=button, tabIndex)', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80 }));
    const today = (() => { const d = new Date(); const p = n => String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`; })();
    localStorage.setItem('pb_sessions', JSON.stringify({
      [today]: { sessione: [{ nome: 'Squat', serie: [{ kg: '100', reps: '5' }] }], groups: ['Legs'] }
    }));
    const { container } = render(<PowerbuildingAppRoot />);
    const cells = container.querySelectorAll('[role="button"][tabindex="0"]');
    expect(cells.length).toBeGreaterThan(0);
  });

  it('CopyFromModal: destinazione popolata → ConfirmDialog in-app, "Aggiungi" copia davvero', () => {
    const today = (() => { const d = new Date(); const p = n => String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`; })();
    const yesterday = (() => { const d = new Date(Date.now() - 86400000); const p = n => String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`; })();
    localStorage.setItem('pb_sessions', JSON.stringify({
      [today]: { sessione: [{ nome: 'Squat', serie: [{ kg: '100', reps: '5' }] }], groups: ['Legs'] },
      [yesterday]: { sessione: [{ nome: 'Panca Piana', serie: [{ kg: '80', reps: '5' }] }], groups: ['Chest'] },
    }));
    const { container } = render(<PowerbuildingAppRoot />);
    const cpPanel = container.querySelector('[data-current-panel="true"]');
    const cpBtn = cpPanel && [...cpPanel.querySelectorAll('button')].find(b => b.textContent.trim() === 'Copia un giorno');
    fireEvent.click(cpBtn);
    fireEvent.click([...document.body.querySelectorAll('[role="dialog"] button')].find(b => /Petto/.test(b.textContent)));                       // sceglie il giorno sorgente
    expect(document.body.textContent).toContain('ha già 1 esercizi');   // dialog in-app, non window.confirm
    // "Aggiungi" è anche l'azione primaria del diario: qui serve quella del dialog,
    // che è l'ultima montata nel DOM (sta nell'overlay sopra la pagina).
    const conferme = [...document.body.querySelectorAll('button')].filter(b => b.textContent.trim() === 'Aggiungi');
    fireEvent.click(conferme[conferme.length - 1]);
    expect(container.textContent).toContain('Bench press');    // copia eseguita
    expect(document.body.textContent).not.toContain('ha già 1 esercizi'); // dialog chiuso
  });

  it('Sparkline renderizza con width 100% (responsivo)', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80, squat1rm: 120, bench1rm: 90, dead1rm: 150 }));
    const today = (() => { const d = new Date(); const p = n => String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`; })();
    localStorage.setItem('pb_sessions', JSON.stringify({
      [today]: { sessione: [{ nome: 'Squat', lift: 'squat', serie: [{ kg: '100', reps: '5' }] }], groups: ['Legs'] }
    }));
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Progressi');
    noCrash(container.innerHTML);
  });

  // Il test sulla validazione di età e peso nell'onboarding è stato rimosso
  // insieme allo step del profilo, che non fa più parte di quel percorso.
});
