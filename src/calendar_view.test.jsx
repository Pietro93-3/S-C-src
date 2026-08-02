import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';

beforeEach(() => { cleanup(); localStorage.clear(); });
const noCrash = (html) => {
  expect(html).not.toContain('Qualcosa è andato storto');
  expect(html).not.toContain('is not defined');
};
const today = (() => { const d = new Date(); const p = n => String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`; })();

const seedWorkout = () => {
  localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80 }));
  localStorage.setItem('pb_sessions', JSON.stringify({
    [today]: { sessione: [{ nome: 'Squat', serie: [{ kg: '100', reps: '5' }] }], groups: ['Legs'], exs: 1, sets: 1, kg: 500 }
  }));
};

// Il calendario è un pannello CSS collassabile: l'affordance di apertura è il
// bottone calendario nella barra azioni (aria-label="Apri/Chiudi calendario").
const findCalButton = (container) =>
  container.querySelector('[aria-label="Apri calendario"]') ||
  container.querySelector('[aria-label="Chiudi calendario"]');

describe('Calendario collassabile — struttura e accessibilità', () => {
  it('monta senza crash e mostra subito la scheda del giorno', () => {
    seedWorkout();
    const { container } = render(<PowerbuildingAppRoot />);
    noCrash(container.innerHTML);
    expect(container.innerHTML.length).toBeGreaterThan(200);
  });

  it('non esiste più la label testuale "Mostra calendario"', () => {
    seedWorkout();
    const { container } = render(<PowerbuildingAppRoot />);
    expect(container.textContent).not.toContain('Mostra calendario');
    expect(container.textContent).not.toContain('Nascondi calendario');
  });

  it('il bottone calendario esiste ed è cliccabile', () => {
    seedWorkout();
    const { container } = render(<PowerbuildingAppRoot />);
    const btn = findCalButton(container);
    expect(btn).toBeTruthy();
  });

  it('tap sul bottone calendario non crasha (apre il pannello)', () => {
    seedWorkout();
    const { container } = render(<PowerbuildingAppRoot />);
    const btn = findCalButton(container);
    fireEvent.click(btn);
    noCrash(container.innerHTML);
  });

  it('doppio tap sul bottone calendario (apri/chiudi) non crasha', () => {
    seedWorkout();
    const { container } = render(<PowerbuildingAppRoot />);
    fireEvent.click(findCalButton(container));
    fireEvent.click(findCalButton(container));
    noCrash(container.innerHTML);
  });
});

describe('Calendario — scheda scrollabile e navigazione mese', () => {
  it('la griglia del mese esiste', () => {
    seedWorkout();
    const { container } = render(<PowerbuildingAppRoot />);
    expect(container.querySelector('[data-cal-grid]')).toBeTruthy();
  });

  it('la scheda è uno scroller nativo (overflow-y auto, nessun antenato traslato)', () => {
    seedWorkout();
    const { container } = render(<PowerbuildingAppRoot />);
    const list = container.querySelector('[data-day-content]');
    expect(list).toBeTruthy();
    expect(list.getAttribute('style')).toContain('overflow-y: auto');
  });

  it('pointer verticale sulla scheda non crasha (scroll nativo)', () => {
    seedWorkout();
    const { container } = render(<PowerbuildingAppRoot />);
    const content = container.querySelector('[data-day-content]');
    fireEvent.pointerDown(content, { clientX: 200, clientY: 300, pointerId: 1 });
    fireEvent.pointerMove(content, { clientX: 202, clientY: 200, pointerId: 1 });
    fireEvent.pointerUp(content, { clientX: 202, clientY: 200, pointerId: 1 });
    noCrash(container.innerHTML);
  });

  it('il drag orizzontale sulla griglia mese NON cambia il mese (gesto rimosso)', () => {
    seedWorkout();
    const { container } = render(<PowerbuildingAppRoot />);
    const grid = container.querySelector('[data-cal-grid]');
    const before = grid.textContent;
    fireEvent.pointerDown(grid, { clientX: 200, clientY: 100 });
    fireEvent.pointerMove(grid, { clientX: 120, clientY: 105 });
    fireEvent.pointerUp(grid, { clientX: 120, clientY: 105 });
    noCrash(container.innerHTML);
    expect(container.querySelector('[data-cal-grid]').textContent).toBe(before);
  });

  // Il pager è stato riscritto: lo swipe usa i pointer events e monta solo il
  // giorno corrente, senza scroll-snap né overflow orizzontale. Si verifica il
  // comportamento che serve — una sola scheda, scrollabile in verticale — non
  // la tecnica con cui è ottenuto.
  it('il pager monta solo il giorno corrente ed è scrollabile in verticale', () => {
    seedWorkout();
    const { container } = render(<PowerbuildingAppRoot />);
    const pager = container.querySelector('[data-day-pager]');
    expect(pager).toBeTruthy();
    const pagerStyle = pager.getAttribute('style');
    expect(pagerStyle).toContain('overflow-y: auto');
    expect(pagerStyle).toContain('overflow-x: hidden');

    // Una sola scheda nel DOM: niente pagine laterali precaricate
    expect(container.querySelectorAll('[data-current-panel="true"]').length).toBe(1);
    const center = container.querySelector('[data-current-panel="true"]');
    expect(center.textContent).toContain('Squat');
  });

  it('la scheda giorno non ha antenati con transform (nessun blocco compositing)', () => {
    seedWorkout();
    const { container } = render(<PowerbuildingAppRoot />);
    const center = container.querySelector('[data-current-panel="true"]');
    let el = center, transformato = false;
    while (el && el !== document.body) {
      const s = (el.getAttribute && el.getAttribute('style')) || '';
      if (/transform|translate|will-change/.test(s)) transformato = true;
      el = el.parentElement;
    }
    expect(transformato).toBe(false);
  });
});
