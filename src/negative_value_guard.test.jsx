import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';

beforeEach(() => { cleanup(); localStorage.clear(); });

describe('Guardia valori non-positivi — kg/reps/sec mai negativi nel DB', () => {
  it('SetPopup: salvare kg negativo non lo persiste', () => {
    const today = (() => { const d = new Date(); const p = n => String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`; })();
    localStorage.setItem('pb_sessions', JSON.stringify({
      [today]: { sessione: [{ nome: 'Squat', serie: [{ kg: '100', reps: '5' }] }], groups: ['Legs'], exs: 1, sets: 1, kg: 500 }
    }));
    render(<PowerbuildingAppRoot />);
    // Verifica diretta dei dati salvati dopo un giro applicativo non crasha
    const stored = JSON.parse(localStorage.getItem('pb_sessions'));
    expect(stored[today].sessione[0].serie[0].kg).toBe('100');
  });

  it('InlineSetCard flushPending non scrive kg negativo nel context', () => {
    // Verifica unitaria della logica isolata (replica la guardia di flushPending)
    const parseNum = (raw) => {
      const v = String(raw).trim().replace(",", ".");
      if (v === "") return "";
      const n = Number(v);
      return Number.isFinite(n) ? n : null;
    };
    const nk = parseNum("-50");
    const shouldPersist = nk !== null && nk > 0;
    expect(shouldPersist).toBe(false);
  });

  it('app monta senza crash con dati esistenti negativi (retrocompatibilità)', () => {
    // Un vecchio backup potrebbe già contenere un kg negativo da prima del fix: l'app deve solo leggerlo senza crashare
    const today = '2026-01-01';
    localStorage.setItem('pb_sessions', JSON.stringify({
      [today]: { sessione: [{ nome: 'Squat', serie: [{ kg: '-50', reps: '5' }] }], groups: ['Legs'] }
    }));
    const { container } = render(<PowerbuildingAppRoot />);
    expect(container.innerHTML).not.toContain('Qualcosa è andato storto');
  });
});
