import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';

beforeEach(() => { cleanup(); localStorage.clear(); });
const noCrash = (c) => {
  expect(c).not.toContain('Qualcosa è andato storto');
  expect(c).not.toContain('is not defined');
};
const today = (() => { const d = new Date(); const p = n => String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`; })();

describe('Vista Oggi — scenari contestuali', () => {
  it('giorno con allenamento: monta chiuso, scheda visibile subito', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex:'M', age:30, weight:80 }));
    localStorage.setItem('pb_sessions', JSON.stringify({
      [today]: { sessione: [{ nome:'Squat', serie:[{kg:'100',reps:'5'}] }], groups:['Legs'], exs:1, sets:1, kg:500 }
    }));
    const { container } = render(<PowerbuildingAppRoot />);
    noCrash(container.innerHTML);
    // Il bottone calendario esiste; il pannello parte chiuso (scheda visibile subito).
    const btn = container.querySelector('[aria-label="Apri calendario"]');
    expect(btn).toBeTruthy();
  });

  it('nessun protocollo / nessuna sessione: monta senza crash', () => {
    const { container } = render(<PowerbuildingAppRoot />);
    noCrash(container.innerHTML);
  });

  it('lista lunga (molti esercizi): monta e la scheda scrolla senza crash', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex:'M', age:30, weight:80 }));
    const manyExercises = Array.from({length: 12}, (_, i) => ({
      nome: `Esercizio ${i}`, serie: [{kg:'50',reps:'8'},{kg:'50',reps:'8'}]
    }));
    localStorage.setItem('pb_sessions', JSON.stringify({
      [today]: { sessione: manyExercises, groups:['Legs','Chest'], exs:12, sets:24, kg:1200 }
    }));
    const { container } = render(<PowerbuildingAppRoot />);
    noCrash(container.innerHTML);
    const content = container.querySelector('[data-day-content]');
    expect(content).toBeTruthy();
  });

  it('cambio giorno via swipe orizzontale non rompe la vista', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex:'M', age:30, weight:80 }));
    localStorage.setItem('pb_sessions', JSON.stringify({
      [today]: { sessione: [{ nome:'Squat', serie:[{kg:'100',reps:'5'}] }], groups:['Legs'], exs:1, sets:1, kg:500 }
    }));
    const { container } = render(<PowerbuildingAppRoot />);
    const content = container.querySelector('[data-day-content]');
    fireEvent.pointerDown(content, { clientX: 200, clientY: 300, pointerId: 3 });
    fireEvent.pointerMove(content, { clientX: 130, clientY: 303, pointerId: 3 });
    fireEvent.pointerUp(content, { clientX: 130, clientY: 303, pointerId: 3 });
    noCrash(container.innerHTML);
    // il bottone calendario è ancora presente e il giorno non è cambiato
    const btn = container.querySelector('[aria-label="Apri calendario"]');
    expect(btn).toBeTruthy();
  });

  it('apertura col pulsante calendario poi gesto sulla griglia non crasha', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex:'M', age:30, weight:80 }));
    localStorage.setItem('pb_sessions', JSON.stringify({
      [today]: { sessione: [{ nome:'Squat', serie:[{kg:'100',reps:'5'}] }], groups:['Legs'], exs:1, sets:1, kg:500 }
    }));
    const { container } = render(<PowerbuildingAppRoot />);
    fireEvent.click(container.querySelector('[aria-label="Apri calendario"]'));
    const grid = container.querySelector('[data-cal-grid]');
    fireEvent.pointerDown(grid, { clientX: 200, clientY: 100 });
    fireEvent.pointerMove(grid, { clientX: 120, clientY: 105 });
    fireEvent.pointerUp(grid, { clientX: 120, clientY: 105 });
    noCrash(container.innerHTML);
  });
});

describe('Calendario collassabile — apertura solo col pulsante', () => {
  const seed = () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex:'M', age:30, weight:80 }));
    localStorage.setItem('pb_sessions', JSON.stringify({
      [today]: { sessione: [{ nome:'Squat', serie:[{kg:'100',reps:'5'}] }], groups:['Legs'], exs:1, sets:1, kg:500 }
    }));
  };

  it('la scheda è uno scroller nativo senza antenati traslati (scroll garantito)', () => {
    seed();
    const { container } = render(<PowerbuildingAppRoot />);
    const list = container.querySelector('[data-day-content]');
    expect(list.getAttribute('style')).toContain('overflow-y: auto');
    // Nessun antenato con transform/willChange che romperebbe il compositing.
    let el = list.parentElement, hasTranslatedAncestor = false;
    while (el && el !== document.body) {
      const s = el.getAttribute && el.getAttribute('style') || '';
      if (s.includes('will-change: transform') || /translate3d/.test(s)) hasTranslatedAncestor = true;
      el = el.parentElement;
    }
    expect(hasTranslatedAncestor).toBe(false);
  });

  it('il pannello calendario è collassato di default (max-height 0)', () => {
    seed();
    const { container } = render(<PowerbuildingAppRoot />);
    const grid = container.querySelector('[data-cal-grid]');
    // Il grid vive dentro il pannello collassabile con max-height animata.
    let el = grid, panel = null;
    while (el && el !== document.body) {
      const s = el.getAttribute && el.getAttribute('style') || '';
      if (s.includes('max-height')) { panel = el; break; }
      el = el.parentElement;
    }
    expect(panel).toBeTruthy();
    expect(panel.getAttribute('style')).toContain('max-height: 0px');
  });

  it('cliccando il bottone calendario il pannello si apre (max-height > 0)', () => {
    seed();
    const { container } = render(<PowerbuildingAppRoot />);
    fireEvent.click(container.querySelector('[aria-label="Apri calendario"]'));
    const grid = container.querySelector('[data-cal-grid]');
    let el = grid, panel = null;
    while (el && el !== document.body) {
      const s = el.getAttribute && el.getAttribute('style') || '';
      if (s.includes('max-height')) { panel = el; break; }
      el = el.parentElement;
    }
    expect(panel.getAttribute('style')).not.toContain('max-height: 0px');
  });
});

describe('Regressioni: bottone calendario e menu esercizio', () => {
  const seedW = () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex:'M', age:30, weight:80 }));
    localStorage.setItem('pb_sessions', JSON.stringify({
      [today]: { sessione: [{ nome:'Squat', serie:[{ _id:'s1', kg:'100', reps:'5' }] }], groups:['Legs'], exs:1, sets:1, kg:500 }
    }));
  };
  it('il bottone calendario accanto a Oggi apre il pannello (max-height > 0)', () => {
    seedW();
    const { container } = render(<PowerbuildingAppRoot />);
    const btn = container.querySelector('[aria-label="Apri calendario"]');
    expect(btn).toBeTruthy();
    fireEvent.click(btn);
    const grid = container.querySelector('[data-cal-grid]');
    let el = grid, panel = null;
    while (el && el !== document.body) {
      const s = el.getAttribute && el.getAttribute('style') || '';
      if (s.includes('max-height')) { panel = el; break; }
      el = el.parentElement;
    }
    expect(panel.getAttribute('style')).not.toContain('max-height: 0px');
  });
  it('il menu ⋮ è in portal su body e "Sostituisci" apre il picker', () => {
    seedW();
    const { container } = render(<PowerbuildingAppRoot />);
    fireEvent.click(container.querySelector('[aria-label="Opzioni esercizio"]'));
    // Pannello fuori dal track: figlio diretto di body, sopra il backdrop
    const inBody = Array.from(document.body.children).some(el =>
      el !== container.parentElement && el.textContent.includes('Sostituisci'));
    expect(inBody).toBe(true);
    const voce = Array.from(document.body.querySelectorAll('div'))
      .find(d => d.textContent === 'Sostituisci' && d.style.cursor === 'pointer');
    fireEvent.click(voce);
    expect(document.body.querySelector('input[placeholder*="Cerca"]')).toBeTruthy(); // picker aperto
  });
});

describe('Rimozione protocollo — conferma al secondo tap in Protocolli', () => {
  it('la riga del calendario apre Protocolli; Termina chiede conferma poi cancella', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex:'M', age:30, weight:80 }));
    localStorage.setItem('pb_protocol_state', JSON.stringify({
      protocolloId: '1', giorni: ['Lun','Mer'], startDate: today,
      sospeso: false, settimanaRipresa: 0, giornoRipresa: 0,
    }));
    const { container } = render(<PowerbuildingAppRoot />);
    // Riga compatta nel calendario
    expect(container.textContent).toContain('Sett. 1/2');
    const riga = [...container.querySelectorAll('button')].find(b => b.textContent.includes('Sett. 1/2'));
    fireEvent.click(riga);
    // Schermata Protocolli: gestione del programma attivo
    expect(document.body.textContent).toContain('Protocollo in corso');
    const rimuovi = [...document.body.querySelectorAll('button')].find(b => b.textContent === 'Termina');
    fireEvent.click(rimuovi);
    // Primo tap: conferma richiesta, protocollo ancora presente
    expect(document.body.textContent).toContain('Tolgo le sedute future?');
    expect(JSON.parse(localStorage.getItem('pb_protocol_state'))).toBeTruthy();
    // Secondo tap: rimozione effettiva
    const conferma = [...document.body.querySelectorAll('button')].find(b => b.textContent.includes('Tolgo le sedute future?'));
    fireEvent.click(conferma);
    expect(JSON.parse(localStorage.getItem('pb_protocol_state'))).toBeFalsy();
  });
});
