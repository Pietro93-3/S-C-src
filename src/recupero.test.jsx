import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, screen, act } from '@testing-library/react';
import App from './App.jsx';
import { leggiRecupero, prossimaSerie, avviaRecupero, recuperoDopoAggiunta, getRecupero, fermaRecupero, accendiRecupero, durataRecupero, impostaRecupero, cambiaPrefRecupero } from './lib/recupero.js';
import { setTimerSession } from './lib/timerStore.js';
import { timerOccupato } from './lib/etichettaTimer.js';
import { oggiChiave } from './lib/dateKeys.js';

const OGGI = oggiChiave();
const S = (id, x = {}) => ({ _id: id, kg: '100', reps: '5', daFare: true, ...x });
const F = (id, x = {}) => S(id, { daFare: undefined, eseguita: true, ...x });
const seduta = (...sessione) => ({ groups: [], exs: 1, sets: 1, kg: 0, sessione });
beforeEach(() => { cleanup(); fermaRecupero(); setTimerSession(null); localStorage.clear(); });
afterEach(() => vi.useRealTimers());

it('legge il recupero come è scritto, e di un intervallo prende il più corto', () => {
  const casi = { "3 min": 180, "3'": 180, "2'-3'": 120, "2'30''-3'": 150, "1'30''": 90, "1'30\"": 90, '90"': 90, "90 s": 90, "90 sec": 90, "2-3 min": 120, "60-90 s": 60, "1:30": 90, "1,5 min": 90, "3": 180, "90": 90, "1 min 30 s": 90, "0": 0 };
  for (const [t, sec] of Object.entries(casi)) expect([t, leggiRecupero(t)]).toEqual([t, sec]);
  for (const t of ["", null, undefined, "a sensazione"]) expect(leggiRecupero(t)).toBeNull();
  expect(durataRecupero({ nome: 'X', rec: '' })).toBe(120);
});

describe('quando parte', () => {
  it('non dopo l\'ultima serie della seduta', () => {
    expect(avviaRecupero(seduta({ nome: 'A', serie: [F('1'), S('2')] }), OGGI, 0, 0)).toBe(true);
    expect(avviaRecupero(seduta({ nome: 'A', serie: [F('1'), F('2')] }), OGGI, 0, 1)).toBe(false);
    expect(getRecupero()).toBeNull();
  });

  it('nei superset solo a giro finito, e poi tocca di nuovo al primo', () => {
    const a = { nome: 'A', superset: true }, b = { nome: 'B' };
    expect(avviaRecupero(seduta({ ...a, serie: [F('1'), S('2')] }, { ...b, serie: [S('3'), S('4')] }), OGGI, 0, 0)).toBe(false);
    const dopo = seduta({ ...a, serie: [F('1'), S('2')] }, { ...b, serie: [F('3'), S('4')] });
    expect(avviaRecupero(dopo, OGGI, 1, 0)).toBe(true);
    expect(prossimaSerie(dopo, 1)).toEqual({ ei: 0, si: 1 });
  });

  it('non con un cronometro in corso, ma uno scaduto non lo blocca', () => {
    const s = seduta({ nome: 'A', serie: [F('1'), S('2')] });
    const amrap = min => ({ mode: 'amrap', cfg: { amrapMin: 10 }, startTs: Date.now() - min * 60000, pausedAt: null, fermato: null });
    setTimerSession(amrap(3));
    expect(avviaRecupero(s, OGGI, 0, 0)).toBe(false);
    setTimerSession(amrap(30));
    expect(timerOccupato(amrap(30))).toBe(false);
    expect(avviaRecupero(s, OGGI, 0, 0)).toBe(true);
  });

  it('spento dall\'interruttore non parte', () => {
    accendiRecupero(false);
    expect(avviaRecupero(seduta({ nome: 'A', serie: [F('1'), S('2')] }), OGGI, 0, 0)).toBe(false);
  });

  it('chi aggiunge le serie una alla volta: conta da quando ha finito l\'ultima', () => {
    const s = seduta({ nome: 'A', serie: [F('1', { ts: Date.now() - 40000 }), S('2')] });
    expect(recuperoDopoAggiunta(s, OGGI, 0)).toBe(true);
    expect(Date.now() - getRecupero().startTs).toBeGreaterThanOrEqual(40000);
    fermaRecupero();
    expect(recuperoDopoAggiunta(seduta({ nome: 'A', serie: [F('1', { ts: Date.now() - 400000 }), S('2')] }), OGGI, 0)).toBe(false);
  });
});

describe('nell\'app', () => {
  const barra = () => screen.queryByRole('button', { name: /^Recupero, / });
  const avanti = s => act(() => { vi.advanceTimersByTime(s * 1000); });
  const apri = () => {
    vi.useFakeTimers({ now: new Date(`${OGGI}T10:00:00`) });
    localStorage.setItem('pb_sessions', JSON.stringify({ [OGGI]: seduta({ nome: 'Panca piana', lift: 'bench', rec: "2'-3'", serie: [S('1'), S('2'), S('3')] }) }));
    render(<App />);
  };

  it('spunta → parte; ±30 si ricorda; alla fine sparisce', () => {
    apri();
    fireEvent.click(screen.getAllByLabelText('Segna fatta la serie 1')[0]);
    expect(barra().getAttribute('aria-label')).toBe('Recupero, 2:00');
    avanti(30);
    fireEvent.click(barra());
    expect(screen.getByRole('dialog', { name: 'Recupero' }).textContent).toMatch(/Recupero, Bench press1:30Poi serie 2: 100 kg × 5/);
    fireEvent.click(screen.getByLabelText('Più 30 secondi'));
    expect(screen.getByRole('timer').textContent).toBe('2:00');
    avanti(121);
    expect(barra()).toBeNull();
    expect(screen.queryByRole('dialog', { name: 'Recupero' })).toBeNull();
    fireEvent.click(screen.getAllByLabelText('Segna fatta la serie 2')[0]);
    expect(barra().getAttribute('aria-label')).toBe('Recupero, 2:30');
    fireEvent.click(screen.getAllByLabelText(/^Serie 2 fatta/)[0]);
    expect(barra()).toBeNull();
  });

  it('scrivere il peso e toccare subito la spunta non la toglie', () => {
    apri();
    const campo = screen.getAllByDisplayValue('100')[0];
    fireEvent.focus(campo); fireEvent.change(campo, { target: { value: '102,5' } }); fireEvent.blur(campo);
    fireEvent.click(screen.getAllByLabelText(/^Serie 1 fatta/)[0]);
    expect(screen.getAllByLabelText(/^Serie 1 fatta/).length).toBeGreaterThan(0);
    expect(barra()).toBeTruthy();
  });

  it('si fissa prima di cominciare, per uno o per tutti; vibrazione e suono si spengono', () => {
    const vibrate = vi.fn(); navigator.vibrate = vibrate;
    vi.useFakeTimers({ now: new Date(`${OGGI}T10:00:00`) });
    localStorage.setItem('pb_sessions', JSON.stringify({ [OGGI]: seduta({ nome: 'Panca piana', rec: '', serie: [S('1'), S('2'), S('3')] }, { nome: 'Squat', rec: '', serie: [S('4'), S('5')] }) }));
    render(<App />);
    fireEvent.click(screen.getAllByLabelText("Recupero di Bench press: 2'")[0]);
    fireEvent.click(screen.getByRole('radio', { name: "3'" }));
    fireEvent.click(screen.getByText('Salva'));
    screen.getAllByLabelText("Recupero di Bench press: 3'");
    expect(durataRecupero({ nome: 'Squat', rec: '' })).toBe(120);
    fireEvent.click(screen.getAllByLabelText("Recupero di Bench press: 3'")[0]);
    fireEvent.click(screen.getByText('Tutti quelli di oggi'));
    fireEvent.click(screen.getByText('Salva'));
    expect(durataRecupero({ nome: 'Squat', rec: '' })).toBe(180);

    fireEvent.click(screen.getAllByLabelText('Segna fatta la serie 1')[0]);
    expect(barra().getAttribute('aria-label')).toBe('Recupero, 3:00');
    vibrate.mockClear(); avanti(181);
    expect(vibrate).toHaveBeenCalledWith([500, 150, 500, 150, 500]);
    fireEvent.click(screen.getAllByLabelText('Segna fatta la serie 2')[0]);
    expect(barra().getAttribute('aria-label')).toBe('Recupero, 3:00');
    fireEvent.click(barra());
    fireEvent.click(screen.getByRole('switch', { name: 'Vibrazione' }));
    vibrate.mockClear(); avanti(181);
    expect(barra()).toBeNull();
    expect(vibrate).not.toHaveBeenCalled();
    delete navigator.vibrate;
  });

  it('si avvia e si ferma a mano dalla scheda, anche con l\'automatico spento', () => {
    accendiRecupero(false);
    apri();
    fireEvent.click(screen.getAllByLabelText('Avvia il recupero di Bench press')[0]);
    expect(barra().getAttribute('aria-label')).toBe('Recupero, 2:00');
    avanti(20);
    expect(barra().getAttribute('aria-label')).toBe('Recupero, 1:40');
    expect(screen.getAllByLabelText('Ferma il recupero di Bench press')[0].textContent).toBe('');   // il tempo solo in basso
    fireEvent.click(screen.getAllByLabelText('Ferma il recupero di Bench press')[0]);
    expect(barra()).toBeNull();
  });

  it('avviato a mano e serie spuntata subito dopo: il conto continua; più tardi riparte', () => {
    apri();
    const avvia = () => fireEvent.click(screen.getAllByLabelText('Avvia il recupero di Bench press')[0]);
    avvia(); avanti(20);
    fireEvent.click(screen.getAllByLabelText('Segna fatta la serie 1')[0]);
    expect(barra().getAttribute('aria-label')).toBe('Recupero, 1:40');
    avanti(101); avvia(); avanti(60);
    fireEvent.click(screen.getAllByLabelText('Segna fatta la serie 2')[0]);
    expect(barra().getAttribute('aria-label')).toBe('Recupero, 2:00');
  });

  it('a mano non parte sopra un cronometro in corso', () => {
    vi.useFakeTimers({ now: new Date(`${OGGI}T10:00:00`) });
    localStorage.setItem('pb_sessions', JSON.stringify({ [OGGI]: seduta({ nome: 'Panca piana', serie: [S('1')] }) }));
    setTimerSession({ mode: 'amrap', cfg: { amrapMin: 10 }, startTs: Date.now() - 60000, pausedAt: null, fermato: null });
    render(<App />);
    expect(screen.queryAllByLabelText('Avvia il recupero di Bench press')).toEqual([]);
  });

  it('durata di base, e nessun recupero per un esercizio', () => {
    cambiaPrefRecupero({ base: 180 });
    expect(durataRecupero({ nome: 'X', rec: '' })).toBe(180);
    expect(durataRecupero({ nome: 'X', rec: "90 s" })).toBe(90);
    const s = seduta({ nome: 'A', serie: [F('1'), S('2')] });
    impostaRecupero(s.sessione, 0);
    expect(avviaRecupero(s, OGGI, 0, 0)).toBe(false);
  });
});
