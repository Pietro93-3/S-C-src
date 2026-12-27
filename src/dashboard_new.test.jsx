import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { vaiA } from './testUtils/naviga.js';

beforeEach(() => { cleanup(); localStorage.clear(); });
// Progressi sta nella barra fissa in basso, non più nel piede del diario:
// vaiA sa dove cercarlo (e sa aprire il foglio "Altro" per ciò che ci sta dietro).
const openProgressi = (getByText, container) => vaiA(container, 'Progressi');
const noCrash = (html) => {
  expect(html).not.toContain('Qualcosa è andato storto');
  expect(html).not.toContain('is not defined');
  expect(html).not.toContain('NaN');
};

describe('Nuova Dashboard Progressi', () => {
  it('SENZA dati: mostra empty state con CTA, nessun grafico rotto', () => {
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    openProgressi(getByText, container);
    noCrash(container.innerHTML);
    // L'empty state mostra un'anteprima di cosa comparirà, con la chiamata
    // all'azione per iniziare: si verificano quelli, non la frase esatta.
    expect(container.textContent).toContain('Inizia qui');
    expect(container.textContent).toMatch(/registra i tuoi allenamenti/i);
  });

  it('SOLO profilo (massimali, no log): mostra i massimali e il livello', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80, squat1rm: 120, bench1rm: 90, dead1rm: 150 }));
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    openProgressi(getByText, container);
    noCrash(container.innerHTML);
    expect(container.textContent).toContain('dal tuo profilo');
    fireEvent.click(getByText('Livello ed equilibrio'));
    expect(container.textContent).toContain('Totale: 360 kg'); // 120+90+150
  });

  it('POCHI dati (1 sessione): non crasha, gestisce grafici insufficienti', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80, squat1rm: 120 }));
    localStorage.setItem('pb_sessions', JSON.stringify({
      '2026-06-01': { sessione: [{ nome: 'Squat', lift: 'squat', serie: [{ kg: '100', reps: '5' }] }], groups: ['Legs'], exs: 1, sets: 1, kg: 500 }
    }));
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    openProgressi(getByText, container);
    noCrash(container.innerHTML);
    expect(container.innerHTML).toContain('Massimale stimato');
  });

  it('MOLTI dati: massimali e livello visibili; sezioni rimosse assenti', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80, squat1rm: 140, bench1rm: 100, dead1rm: 180 }));
    const sessions = {};
    // 12 sessioni con squat progressivo
    for (let i = 0; i < 12; i++) {
      const d = new Date(2026, 2, 1 + i * 7);
      const p = n => String(n).padStart(2, '0');
      const key = `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;
      sessions[key] = {
        sessione: [{ nome: 'Squat', lift: 'squat', serie: [{ kg: String(100 + i * 2), reps: '5' }] }],
        groups: ['Legs'], exs: 1, sets: 1, kg: 500,
      };
    }
    localStorage.setItem('pb_sessions', JSON.stringify(sessions));
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    openProgressi(getByText, container);
    const html = container.innerHTML;
    noCrash(html);
    expect(html).toContain('Massimale stimato');
    expect(html).toContain('Livello');
    expect(html).not.toContain('giorni di fila');
    expect(html).not.toContain('Statistiche');
    expect(html).not.toContain('Costanza');
  });

  it('filtro evoluzione 1RM: cambia periodo senza crash', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80, squat1rm: 140 }));
    const sessions = {};
    for (let i = 0; i < 6; i++) {
      const d = new Date(2026, 3, 1 + i * 10);
      const p = n => String(n).padStart(2, '0');
      const key = `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;
      sessions[key] = { sessione: [{ nome: 'Squat', lift: 'squat', serie: [{ kg: String(100 + i * 3), reps: '5' }] }], groups: ['Legs'] };
    }
    localStorage.setItem('pb_sessions', JSON.stringify(sessions));
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    openProgressi(getByText, container);
    fireEvent.click(getByText('Squat'));
    fireEvent.click(getByText('1 mese'));
    noCrash(container.innerHTML);
    fireEvent.click(getByText('Tutto'));
    noCrash(container.innerHTML);
  });

  it('database vuoto {}: empty state pulito', () => {
    localStorage.setItem('pb_sessions', '{}');
    localStorage.setItem('pb_profile', '{}');
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    openProgressi(getByText, container);
    noCrash(container.innerHTML);
  });

  it('backup vecchio (sessioni senza campi nuovi): non crasha', () => {
    // Simula dati legacy: serie senza ts/sforzo
    localStorage.setItem('pb_sessions', JSON.stringify({
      '2026-05-01': { sessione: [{ nome: 'Squat', serie: [{ kg: '100', reps: '5' }] }], groups: ['Legs'] }
    }));
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    openProgressi(getByText, container);
    noCrash(container.innerHTML);
  });
});
