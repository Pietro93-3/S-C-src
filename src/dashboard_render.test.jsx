import { describe, it, expect, beforeEach } from 'vitest';
import { vaiA, bottoneSezione, SEZIONI_DIARIO } from './testUtils/naviga.js';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';

beforeEach(() => { cleanup(); localStorage.clear(); });

describe('Dashboard render — bug allVals/progressData', () => {
  it('Progressi con savedCycles (grafico 1RM) non crasha', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80, squat1rm: 120, bench1rm: 90, dead1rm: 150 }));
    localStorage.setItem('pb_saved_cycles', JSON.stringify([
      { id: 'c1', type: 'Strength', date: '2026-01-01', squat1rm: 100, bench1rm: 80, dead1rm: 130 },
      { id: 'c2', type: 'Strength', date: '2026-03-01', squat1rm: 120, bench1rm: 90, dead1rm: 150 },
    ]));
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Progressi');
    const html = container.innerHTML;
    expect(html).not.toContain('Qualcosa è andato storto');
    expect(html).not.toContain('allVals is not defined');
    expect(html).not.toContain('progressData is not defined');
  });

  it('Progressi con localStorage vuoto non crasha', () => {
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Progressi');
    expect(container.innerHTML).not.toContain('Qualcosa è andato storto');
  });
});
