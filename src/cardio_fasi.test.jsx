import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, act } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { MODELLO, tappeFasi, totaleFasi, riassuntoFasi, righeFasi, nomeProposto, passoTempo } from './lib/fasi.js';
import { setTimerSession, getTimerSession } from './lib/timerStore.js';
import { riepilogoCardio } from './lib/statsCardio.js';
import { oggiChiave } from './lib/dateKeys.js';

const O = oggiChiave(), ls = k => JSON.parse(localStorage.getItem(k));

describe('Fasi', () => {
  it('riscaldamento, blocchi, defaticamento', () => {
    const cfg = { ...MODELLO.cai, blocchi: [{ volte: 2, forte: 30, lento: 90 }, { volte: 1, forte: 60, lento: 60 }] };
    expect(tappeFasi(cfg).map(t => t.tipo[0] + t.sec)).toEqual(['r600', 'f30', 'l90', 'f30', 'l90', 'f60', 'l60', 'd300']);
    expect(tappeFasi(cfg).filter(t => t.tipo === 'forte').map(t => `${t.n}/${t.tot}`)).toEqual(['1/3', '2/3', '3/3']);
    expect(totaleFasi(MODELLO.cai)).toBe(600 + 6 * 120 + 300);
    expect(riassuntoFasi(MODELLO.cai)).toBe(`Corsa, 6 × 30" veloce + 1'30" lento`);
    expect(riassuntoFasi(MODELLO.cbi)).toBe("Corsa, 40' a ritmo costante");
    expect(righeFasi(cfg).at(-1)).toBe("In tutto 21'");
    expect(nomeProposto({ ...MODELLO.cai, mezzo: 'bici' })).toBe(`Bici 6 × 30"/1'30"`);
  });
  it('i passi + e − tornano sempre sui propri passi', () => {
    for (let s = 5; s < 3600;) { const su = passoTempo(s, 1); expect(su).toBeGreaterThan(s); expect(passoTempo(su, -1)).toBe(s); s = su; }
  });
});

describe('Nell\'app', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); act(() => setTimerSession(null)); });
  afterEach(() => { act(() => setTimerSession(null)); vi.useRealTimers(); });

  it('creo un CAI in bici, lo faccio col cronometro e finisce fra il cardio intenso', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    const { container, getByText, getByLabelText, queryByText, getAllByText } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Condizionamento');
    fireEvent.click(getByText('CAI'));
    fireEvent.click(getByText('+ Crea il tuo CAI'));
    fireEvent.click(getByText('Bici'));
    fireEvent.click(getByLabelText('Volte: meno'));
    fireEvent.click(getByLabelText('Veloce: più'));
    fireEvent.click(getByText('+ Aggiungi un altro blocco'));
    fireEvent.click(getByLabelText('Togli blocco 2'));
    fireEvent.click(getByText('Salva'));
    const c = ls('pb_miei_circuiti')[0];
    expect(c).toMatchObject({ mode: 'fasi', cardio: 'intensa', nome: `Bici 5 × 35"/1'30"`, cfg: { mezzo: 'bici', tipo: 'cai', blocchi: [{ volte: 5, forte: 35, lento: 90 }] } });

    fireEvent.click(getByText(c.nome));               // sta nella scheda CAI
    fireEvent.click(getAllByText('+ Aggiungi al diario')[0]);
    expect(queryByText('Segna il risultato')).toBeNull();
    fireEvent.click(getByText('▶ Avvia'));
    getByText('Preparati');
    act(() => { vi.advanceTimersByTime(11000); });
    getByText('Riscaldamento');
    act(() => { vi.advanceTimersByTime(600 * 1000); });
    getByText('Veloce 1 di 5');
    act(() => { vi.advanceTimersByTime(35 * 1000); });
    getByText('Lento');
    act(() => { vi.advanceTimersByTime(3600 * 1000); });
    getByText(/È già nel diario/);
    expect(ls('pb_timerwod_log')[O]).toHaveLength(1);
    const ex = ls('pb_sessions')[O].sessione;
    expect(ex).toHaveLength(1);
    expect(ex[0].runData).toMatchObject({ tipo: 'bici', intensita: 'intensa', sec: 600 + 5 * 125 + 300 });
    expect(riepilogoCardio({}, { todayKey: O, sessions: ls('pb_sessions') }).perTipo.bici.sessioni).toBe(1);
    fireEvent.click(getByText('Vai al diario'));
    fireEvent.click(getByLabelText('Rimuovi cardio dal circuito'));
    expect(ls('pb_timerwod_log')[O]).toBeUndefined();
    expect(ls('pb_sessions')[O].sessione[0].fatto).toBeUndefined();
  });

  it('un CBI costante, e la modifica resta nello stesso allenamento', () => {
    const { container, getByText, getByLabelText, queryByText } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Condizionamento');
    fireEvent.click(getByText('MIEI'));
    fireEvent.click(getByText('+ Crea circuito'));
    fireEvent.click(getByText('Cardio CAI o CBI'));
    fireEvent.click(getByText('CBI · facile'));
    expect(queryByText('Riscaldamento')).toBeNull();
    fireEvent.click(getByLabelText('Durata: più'));
    fireEvent.click(getByText('Salva'));
    expect(ls('pb_miei_circuiti')[0]).toMatchObject({ nome: "Corsa 45'", cardio: 'facile' });
    fireEvent.click(getByText("Corsa 45'"));
    fireEvent.click(getByText('Modifica'));
    fireEvent.click(getByText('Veloce e lento'));
    fireEvent.click(getByText('Salva'));
    expect(ls('pb_miei_circuiti')).toHaveLength(1);
    expect(ls('pb_miei_circuiti')[0]).toMatchObject({ nome: "Corsa 45'", cfg: { tipo: 'cbi', blocchi: [{ volte: 6 }] } });
    expect(getTimerSession()).toBeNull();
  });
});
