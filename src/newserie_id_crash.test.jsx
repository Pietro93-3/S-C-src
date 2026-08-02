import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';

beforeEach(() => { cleanup(); localStorage.clear(); });
const noCrash = (html) => {
  expect(html).not.toContain('Qualcosa è andato storto');
  expect(html).not.toContain('newSerieId is not defined');
  expect(html).not.toContain('is not defined');
};
const today = (() => { const d = new Date(); const p = n => String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`; })();

describe('CRITICO — newSerieId mancante in useAppState.js (ReferenceError su 3 funzioni)', () => {
  it('addSetToEx: il pulsante "Aggiungi serie" esegue senza ReferenceError', () => {
    localStorage.setItem('pb_sessions', JSON.stringify({
      [today]: { sessione: [{ nome: 'Squat', serie: [{ kg: '100', reps: '5' }] }], groups: ['Legs'], exs: 1, sets: 1, kg: 500 }
    }));
    const { container, getByLabelText } = render(<PowerbuildingAppRoot />);
    noCrash(container.innerHTML);

    const addSetBtn = getByLabelText('Aggiungi serie');
    fireEvent.click(addSetBtn);
    noCrash(container.innerHTML);

    // Verifica che la serie sia stata REALMENTE aggiunta (2 serie ora invece di 1)
    const stored = JSON.parse(localStorage.getItem('pb_sessions'));
    expect(stored[today].sessione[0].serie.length).toBe(2);
    // La nuova serie deve avere un _id stabile (prova che newSerieId() è stato chiamato con successo)
    expect(stored[today].sessione[0].serie[1]._id).toBeTruthy();
  });

  it('flusso end-to-end aggiungi esercizio: cerca, seleziona, verifica _id', () => {
    localStorage.setItem('pb_sessions', JSON.stringify({
      [today]: { sessione: [], groups: [], exs: 0, sets: 0, kg: 0 }
    }));
    const { container } = render(<PowerbuildingAppRoot />);
    noCrash(container.innerHTML);

    // Il pulsante ora si chiama "Aggiungi" e apre la libreria a schermo intero,
    // resa in un portale su document.body (quindi fuori da `container`).
    const currentPanel = container.querySelector('[data-current-panel="true"]');
    const addExBtn = currentPanel && [...currentPanel.querySelectorAll('button')].find(b => b.textContent.trim() === 'Aggiungi');
    expect(addExBtn).toBeTruthy();
    fireEvent.click(addExBtn);
    noCrash(document.body.innerHTML);

    const input = document.body.querySelector('input[placeholder*="Cerca"]');
    expect(input).toBeTruthy();
    fireEvent.change(input, { target: { value: 'Panca Piana' } });
    noCrash(document.body.innerHTML);

    // In selezione le righe sono bottoni che iniziano con la casella 19×19
    const riga = [...document.body.querySelectorAll('button')].find(b => {
      const sp = b.firstElementChild;
      return sp?.tagName === 'SPAN'
        && (sp.getAttribute('style') || '').includes('width: 19px')
        && b.textContent.trim() === 'Panca Piana';
    });
    expect(riga).toBeTruthy();
    fireEvent.click(riga);

    const conferma = [...document.body.querySelectorAll('button')].find(b => /Aggiungi 1 esercizio/.test(b.textContent));
    expect(conferma).toBeTruthy();
    fireEvent.click(conferma);
    noCrash(document.body.innerHTML);

    const stored = JSON.parse(localStorage.getItem('pb_sessions'));
    const added = stored[today].sessione.find(ex => ex.nome === 'Panca Piana');
    expect(added).toBeTruthy();
    expect(added.serie[0]._id).toBeTruthy();
  });

  it('copyExercisesFromDay: copiare crea serie con _id validi (no ReferenceError)', () => {
    const yesterday = (() => { const d = new Date(Date.now() - 86400000); const p = n => String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`; })();
    localStorage.setItem('pb_sessions', JSON.stringify({
      [yesterday]: { sessione: [{ nome: 'Stacco da terra', serie: [{ kg: '120', reps: '5' }] }], groups: ['Legs'], exs: 1, sets: 1, kg: 600 },
      [today]: { sessione: [{ nome: 'Squat', serie: [{ kg: '100', reps: '5' }] }], groups: ['Legs'], exs: 1, sets: 1, kg: 500 },
    }));
    const { container } = render(<PowerbuildingAppRoot />);
    noCrash(container.innerHTML);

    const currentPanel2 = container.querySelector('[data-current-panel="true"]');
    const copyBtn = currentPanel2 && [...currentPanel2.querySelectorAll('button')].find(b => /copia da un altro giorno/i.test(b.textContent));
    expect(copyBtn).toBeTruthy();
    fireEvent.click(copyBtn);
    noCrash(container.innerHTML);
    expect(container.innerHTML).toContain('Copia esercizi da');

    const dayRow = [...container.querySelectorAll('div')]
      .find(d => d.children.length === 2 && /esercizi · Legs/.test(d.textContent));
    expect(dayRow).toBeTruthy();
    fireEvent.click(dayRow);
    noCrash(container.innerHTML);
    // Destinazione popolata → ConfirmDialog in-app al posto di window.confirm
    const aggiungi = [...document.body.querySelectorAll('button')].find(b => b.textContent === 'Aggiungi');
    expect(aggiungi).toBeTruthy();
    fireEvent.click(aggiungi);

    const stored = JSON.parse(localStorage.getItem('pb_sessions'));
    const copied = stored[today].sessione.find(ex => ex.nome === 'Stacco da terra');
    expect(copied).toBeTruthy();
    expect(copied.serie[0]._id).toBeTruthy();
  });
});
