import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';

beforeEach(() => { cleanup(); localStorage.clear(); });

describe('Onboarding — selezione protocollo per fase', () => {
  it('monta la schermata onboarding senza crash', () => {
    const { container } = render(<PowerbuildingAppRoot />);
    expect(container.innerHTML).not.toContain('Qualcosa è andato storto');
    expect(container.innerHTML.length).toBeGreaterThan(100);
  });
});
