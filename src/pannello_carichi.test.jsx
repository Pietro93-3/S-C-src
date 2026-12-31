import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { carichiRiferimento, indiceEsercizi, pannelloCarichi } from './lib/carichiRiferimento.js';
import { giorniPrima, oggiChiave } from './lib/dateKeys.js';

const OGGI = '2026-07-30';
const fa = n => giorniPrima(OGGI, n);
const giorno = (nome, serie, extra = {}) => ({ sessione: [{ nome, serie, ...extra }] });
const pannello = (nome, sessions, profile = { weight: 80 }, extra = {}) => pannelloCarichi({ nome, ...extra }, {
  riferimenti: carichiRiferimento(sessions, profile, { todayKey: OGGI, dettaglio: true }),
  indice: indiceEsercizi(sessions, { profile, todayKey: OGGI }),
  pesoCorporeo: profile.weight || 0,
});

describe('Pannello carichi — calcolo', () => {
  it('le otto percentuali, e il 100% è davvero il riferimento', () => {
    const p = pannello('Squat', {}, { weight: 80, squat1rm: 140 });
    expect(p.righe.map(r => r.pct)).toEqual([100, 95, 90, 85, 80, 75, 70, 65]);
    expect(p.righe.map(r => r.kg)).toEqual([140, 133, 126, 119, 112, 105, 98, 91]);
    expect(p.righe.map(r => r.rm)).toEqual([1, 2, 3, 5, 8, 10, 13, 16]);
  });

  it('vale per qualsiasi esercizio; con sole serie lunghe la stima è indicativa', () => {
    const p = pannello('Leg press', { [fa(2)]: giorno('Leg press', [{ kg: 150, reps: 10 }]) });
    expect(p).toMatchObject({ valore: 200, fonte: 'indicativo' });
  });

  it('una serie pesante recente batte una stima indicativa più alta', () => {
    const p = pannello('Leg press', { [fa(2)]: giorno('Leg press', [{ kg: 150, reps: 12 }, { kg: 160, reps: 3 }]) });
    expect(p).toMatchObject({ valore: 176, fonte: 'recente' });
  });

  it('fuori dai 30 giorni vale l\'ultima seduta, non il vecchio record', () => {
    const p = pannello('Leg press', {
      [fa(200)]: giorno('Leg press', [{ kg: 300, reps: 1 }]),
      [fa(60)]: giorno('Leg press', [{ kg: 100, reps: 1 }, { kg: 120, reps: 1 }]),
    });
    expect(p).toMatchObject({ valore: 120, fonte: 'storico', data: fa(60) });
  });

  it('oltre le 12 ripetizioni non si stima niente', () => {
    expect(pannello('Leg press', { [fa(2)]: giorno('Leg press', [{ kg: 100, reps: 20 }]) })).toEqual({ manca: 'serie' });
  });

  it('una serie solo programmata non conta, una svolta sì', () => {
    const s = { kg: 100, reps: 5 };
    expect(pannello('Leg press', { [fa(2)]: giorno('Leg press', [s], { fromProtocol: true }) })).toEqual({ manca: 'serie' });
    expect(pannello('Leg press', { [fa(2)]: giorno('Leg press', [{ ...s, ts: 1 }], { fromProtocol: true }) }).fonte).toBe('recente');
  });

  it('sulle trazioni la percentuale è sul totale e si mostra la zavorra, mai sotto zero', () => {
    const p = pannello('Trazioni presa larga', { [fa(2)]: giorno('Trazioni presa larga', [{ kg: 20, reps: 1 }]) });
    expect(p.righe.map(r => r.kg)).toEqual([20, 15, 10, 5, 0, 0, 0, 0]);
    expect(pannello('Trazioni Zavorrate', {}, {})).toEqual({ manca: 'peso' });
  });

  it('niente pannello per isometrie, corpo libero e circuiti', () => {
    expect(pannello('Plank', {})).toBeNull();
    expect(pannello('Piegamenti', {})).toBeNull();
    expect(pannello('GC #1', {}, { weight: 80 }, { condData: {} })).toBeNull();
  });
});

describe('Pannello carichi — nella scheda del giorno', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); });
  it('si apre su un esercizio non fondamentale e mostra le otto caselle', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80 }));
    localStorage.setItem('pb_sessions', JSON.stringify({
      [oggiChiave()]: { groups: ['Legs'], exs: 1, sets: 1, kg: 0, ...giorno('Leg press', [{ _id: 's1', kg: 200, reps: 1 }]) },
    }));
    const { container, getAllByLabelText } = render(<PowerbuildingAppRoot />);
    expect(container.querySelectorAll('[data-pct]').length).toBe(0);
    fireEvent.click(getAllByLabelText(/^Carichi di riferimento/)[0]);
    expect(container.querySelectorAll('[data-pct]').length).toBe(8);
    expect(container.querySelector('[data-pct="85"]').textContent).toBe('85%170≈ 5RM');
  });
  it('compatto: il massimale e il recupero stanno nei tasti, senza ripeterli', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80 }));
    const g = giorno('Leg press', [{ _id: 's1', kg: 102.5, reps: 5 }]);
    g.sessione[0].rec = "3'";
    localStorage.setItem('pb_sessions', JSON.stringify({ [oggiChiave()]: { groups: ['Legs'], exs: 1, sets: 1, kg: 0, ...g } }));
    const { container, getAllByLabelText } = render(<PowerbuildingAppRoot />);
    expect(getAllByLabelText(/^Carichi di riferimento/)[0].textContent).toMatch(/^Max\d/);
    expect(getAllByLabelText(/^Recupero di Leg press/)[0].textContent).toBe("3'");
    expect(container.textContent).not.toContain("rec 3'");
    // "102,5" in un quarto di riga: carattere più piccolo, mai tagliato
    expect(getAllByLabelText('Kg, serie 1')[0].style.fontSize).toBe('17px');
  });
});
