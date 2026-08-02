import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';

beforeEach(() => { cleanup(); localStorage.clear(); });

describe('UX — Empty state primo avvio', () => {
  it('mostra il messaggio di benvenuto con CTA quando non c\'è protocollo', () => {
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    // L'app parte sul calendario; senza protocollo deve mostrare la guida
    expect(container.innerHTML).toContain('Benvenuto');
    expect(getByText('Inizia qui')).toBeTruthy();
  });

  it('il CTA "Inizia qui" porta al questionario senza crash', () => {
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    fireEvent.click(getByText('Inizia qui'));
    expect(container.innerHTML).not.toContain('Qualcosa è andato storto');
    // Deve mostrare il questionario (step 0 = profilo)
    expect(container.innerHTML).toContain('Il tuo profilo');
  });

  it('NON mostra il benvenuto se esiste già un protocollo', () => {
    localStorage.setItem('pb_protocol_state', JSON.stringify({ protocolloId: '1', settimanaRipresa: 0 }));
    localStorage.setItem('pb_sessions', JSON.stringify({
      '2026-06-29': { sessione: [], groups: [], exs: 0, sets: 0, kg: 0, fromProtocol: true, protocolloId: '1' }
    }));
    const { container } = render(<PowerbuildingAppRoot />);
    expect(container.innerHTML).not.toContain('Benvenuto');
  });
});
