import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { CardioModal } from './components/CardioModal.jsx';
import { AppContext } from './store/AppContext.jsx';

beforeEach(() => { cleanup(); localStorage.clear(); });

// Minimal context wrapper to render CardioModal in isolation
function renderCardio(ctxOverrides = {}) {
  const ctx = {
    cardioModal: { dkey: '2026-06-29' },
    cardioDraft: { tipo: 'corsa', durataMin: '', intensita: 'facile', distanzaKm: '', nota: '' },
    setCardioDraft: () => {}, setCardioModal: () => {}, logCardio: () => true,
    exNote: null, lastTimeView: null, sessions: {},
    setExNote: () => {}, setLastTimeView: () => {}, setExerciseComment: () => {},
    ...ctxOverrides,
  };
  return render(
    <AppContext.Provider value={ctx}><CardioModal /></AppContext.Provider>
  );
}

describe('BUG 4 — CARDIO_TYPES', () => {
  it('CardioModal si apre senza ReferenceError CARDIO_TYPES', () => {
    const { container } = renderCardio();
    const html = container.innerHTML;
    expect(html).not.toContain('CARDIO_TYPES is not defined');
    expect(html).toContain('Aggiungi attività aerobica');
  });

  it('mostra i tipi cardio (Corsa, Bici, Nuoto)', () => {
    const { container } = renderCardio();
    const html = container.innerHTML;
    expect(html).toContain('Corsa');
    expect(html).toContain('Bici');
    expect(html).toContain('Nuoto');
  });

  it('mostra le intensità (Facile, Moderata, Intensa)', () => {
    const { container } = renderCardio();
    const html = container.innerHTML;
    expect(html).toContain('Facile');
    expect(html).toContain('Moderata');
    expect(html).toContain('Intensa');
  });
});
