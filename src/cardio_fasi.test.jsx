import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, act } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { MODELLO, tappeFasi, totaleFasi, riassuntoFasi, righeFasi, nomeProposto, passoTempo, passoMetri, normale, valida, soloTempo, kmPrevisti, riepilogoTratti, passoMezzo } from './lib/fasi.js';
import { posizione, segnaTappa, riapriTappa } from './lib/afterburner.js';
import { tempoTimer, timerOccupato } from './lib/etichettaTimer.js';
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
  it('quelli salvati nella prima forma restano uguali', () => {
    const vecchio = { mezzo: 'corsa', tipo: 'cai', riscaldamento: 600, blocchi: [{ volte: 6, forte: 30, lento: 90 }], defaticamento: 300 };
    expect(normale(vecchio)).toEqual(MODELLO.cai);
    expect(tappeFasi(vecchio)).toEqual(tappeFasi(MODELLO.cai));
    expect(normale({ mezzo: 'corsa', tipo: 'cbi', riscaldamento: 0, blocchi: [{ volte: 1, forte: 0, lento: 2400 }], defaticamento: 0 })).toEqual(MODELLO.cbi);
  });
  it('metri, tocco, nomi miei, ultimo recupero saltato', () => {
    const cfg = { ...MODELLO.cai, blocchi: [{ volte: 3, senzaFine: true, fasi: [{ tipo: 'forte', nome: 'Salita', m: 400 }, { tipo: 'fermo', libera: true }] }] };
    const t = tappeFasi(cfg);
    expect(t).toHaveLength(7);
    expect(t[1]).toEqual({ tipo: 'forte', nome: 'Salita', sec: null, m: 400, n: 1, tot: 3 });
    expect(righeFasi(cfg)[1]).toBe("3 × 400 m Salita + a tocco riposo, tranne l'ultima volta");
    expect(righeFasi(cfg).at(-1)).toBe("In tutto 1,2 km + 15' + 2 fasi a tocco");
    expect(soloTempo(cfg)).toBe(false);
    expect(kmPrevisti(cfg)).toBeNull();
    expect(kmPrevisti({ ...cfg, riscaldamento: { tipo: 'riscaldamento', m: 1000 }, defaticamento: null })).toBe(2.2);
    expect(valida(cfg)).toBe(true);
    expect(valida({ ...cfg, riscaldamento: { tipo: 'riscaldamento', sec: 0 } })).toBe(false);
  });
  it('una fase aperta finisce solo quando si tocca, e ci si può ripensare', () => {
    const t0 = [{ tipo: 'forte', sec: null, m: 400 }, { tipo: 'lento', sec: 60 }];
    expect(posizione(t0, 5000).i).toBe(0);
    const s = { mode: 'tappe', cfg: {}, tappe: t0, startTs: 0, pausedAt: null, fermato: null };
    expect(tempoTimer(s, 92000)).toBe('1:32');
    expect(timerOccupato(s, 9e6)).toBe(true);
    const t1 = segnaTappa(t0, 92);
    expect(t1[0]).toMatchObject({ sec: 92, fatta: true });
    expect(segnaTappa(t1, 95)).toBe(t1);
    expect(posizione(riapriTappa(t1, 95), 95)).toMatchObject({ i: 0, inFase: 95 });
  });
  it('i tratti: tempi, media e passo del mezzo giusto', () => {
    const [g] = riepilogoTratti([{ nome: 'Veloce', m: 400, sec: 90 }, { nome: 'Veloce', m: 400, sec: 94 }], 'corsa');
    expect(g).toEqual({ titolo: 'Veloce 400 m', tempi: [`1'30"`, `1'34"`], media: `media 1'32", 3:50 al km` });
    expect(passoMezzo('bici', 1000, 120)).toBe('30,0 km/h');
    expect(passoMezzo('vogatore', 1000, 240)).toBe('2:00 ogni 500 m');
    expect(riepilogoTratti([{ nome: 'Medio', sec: 50 }], 'corsa')[0].media).toBeNull();
  });
  it('i passi + e − tornano sempre sui propri passi', () => {
    for (let s = 5; s < 3600;) { const su = passoTempo(s, 1); expect(su).toBeGreaterThan(s); expect(passoTempo(su, -1)).toBe(s); s = su; }
    for (let m = 25; m < 90000;) { const su = passoMetri(m, 1); expect(passoMetri(su, -1)).toBe(m); m = su; }
  });
});

describe('Nell\'app', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); act(() => setTimerSession(null)); });
  afterEach(() => { act(() => setTimerSession(null)); vi.useRealTimers(); });

  it('creo un CAI in bici, lo faccio col cronometro e finisce fra il cardio intenso', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    const { container, getByText, getByLabelText, queryByText, getAllByText } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Condizionamento');
    fireEvent.click([...document.body.querySelectorAll('button[aria-expanded="false"]')].find(x => x.textContent.startsWith('Intenso')));
    fireEvent.click(getByText('+ Crea il tuo CAI'));
    fireEvent.click(getByText('Bici'));
    fireEvent.click(getByLabelText('Volte: meno'));
    fireEvent.click(getByLabelText('Veloce: più'));
    fireEvent.click(getByText('+ Aggiungi un altro blocco'));
    fireEvent.click(getByLabelText('Togli blocco 2'));
    fireEvent.click(getByText('Salva'));
    const c = ls('pb_miei_circuiti')[0];
    expect(c).toMatchObject({ mode: 'fasi', cardio: 'intensa', nome: `Bici 5 × 35"/1'30"`, cfg: { mezzo: 'bici', tipo: 'cai', blocchi: [{ volte: 5, fasi: [{ tipo: 'forte', sec: 35 }, { tipo: 'lento', sec: 90 }] }] } });

    fireEvent.click(getByText(c.nome));               // sta nella scheda CAI
    fireEvent.click(getAllByText('+ Aggiungi al diario')[0]);
    expect(queryByText('Segna il risultato')).toBeNull();
    fireEvent.click(getByLabelText('Avvia'));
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
    fireEvent.click(getByLabelText(/^Apri la scheda/));
    fireEvent.click(getByLabelText('Rimuovi cardio dal circuito'));
    expect(ls('pb_timerwod_log')[O]).toBeUndefined();
    expect(ls('pb_sessions')[O].sessione[0].fatto).toBeUndefined();
  });

  it('ripetute a metri: tocco Fatto, tempi e chilometri finiscono nel diario', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    const { container, getByText, getByLabelText, getAllByText, queryByText } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Condizionamento');
    fireEvent.click([...document.body.querySelectorAll('button[aria-expanded="false"]')].find(x => x.textContent.startsWith('Intenso')));
    fireEvent.click(getByText('+ Crea il tuo CAI'));
    for (let k = 0; k < 4; k++) fireEvent.click(getByLabelText('Volte: meno'));
    fireEvent.click(getByLabelText('Personalizza Veloce'));
    fireEvent.click(getByText('A metri'));
    fireEvent.change(getByLabelText('Metri'), { target: { value: '0' } });
    expect(getByText('Salva').disabled).toBe(true);
    fireEvent.change(getByLabelText('Metri'), { target: { value: '800' } });
    fireEvent.change(getByLabelText('Nome della fase'), { target: { value: 'Pista' } });
    fireEvent.click(getByLabelText('Personalizza Lento'));
    fireEvent.click(getByText('Riposo'));
    fireEvent.change(getByLabelText('Minuti'), { target: { value: '2' } });
    fireEvent.change(getByLabelText('Secondi'), { target: { value: '0' } });
    fireEvent.click(getByText(/l'ultima volta/));
    for (const chi of ['Riscaldamento', 'Defaticamento']) while (!getByLabelText(`${chi}: meno`).disabled) fireEvent.click(getByLabelText(`${chi}: meno`));
    fireEvent.click(getByText('Moderata'));
    fireEvent.click(getByText('Salva'));
    const c = ls('pb_miei_circuiti')[0];
    expect(c).toMatchObject({ nome: "Corsa 2 × 800 m/2'", cardio: 'moderata', cfg: { riscaldamento: null, blocchi: [{ volte: 2, senzaFine: true, fasi: [{ tipo: 'forte', nome: 'Pista', m: 800 }, { tipo: 'fermo', sec: 120 }] }] } });
    fireEvent.click(getByText(c.nome));
    fireEvent.click(getAllByText('+ Aggiungi al diario')[0]);
    fireEvent.click(getByLabelText('Avvia'));
    const passano = s => act(() => { vi.advanceTimersByTime(s * 1000); });
    passano(10 + 100); getByText('Pista 1 di 2');
    fireEvent.click(getByText('Fatto')); getByText('Riposo');
    fireEvent.click(getByText("Annulla l'ultimo Fatto")); getByText('Pista 1 di 2');
    passano(100); fireEvent.click(getByText('Fatto'));
    passano(120.4); getByText('Pista 2 di 2');
    expect(queryByText("Annulla l'ultimo Fatto")).toBeNull();
    passano(190); fireEvent.click(getByText('Fatto'));
    getByText(/1,6 km in 8'30". È già nel diario/);
    expect(queryByText('Aggiungi i chilometri')).toBeNull();
    const rd = ls('pb_sessions')[O].sessione[0].runData;
    expect(rd).toMatchObject({ tipo: 'corsa', km: 1.6, sec: 510, intensita: 'moderata', tratti: [{ nome: 'Pista', m: 800, sec: 200 }, { nome: 'Pista', m: 800, sec: 190 }] });
    fireEvent.click(getByText('Vai al diario'));
    fireEvent.click(getByLabelText(/^Apri la scheda/));
    getByText(`3'20" · 3'10"`);
  });

  it('un CBI costante, e la modifica resta nello stesso allenamento', () => {
    const { container, getByText, getByLabelText, queryByText } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Condizionamento');
    fireEvent.click([...document.body.querySelectorAll('button[aria-expanded="false"]')].find(x => x.textContent.startsWith('I miei')));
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
