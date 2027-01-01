import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, screen, act } from '@testing-library/react';
import App from './App.jsx';
import { pianoAfterburner, tappeAfterburner, allungaTappa, posizione, saltaTappa, finisciQui, risultatoTappe, confrontoAfterburner } from './lib/afterburner.js';
import { setTimerSession } from './lib/timerStore.js';
import { tempoTimer, timerInCorso } from './lib/etichettaTimer.js';
import { oggiChiave, giorniPrima } from './lib/dateKeys.js';
import { vaiA } from './testUtils/naviga.js';

const OGGI = oggiChiave(), IERI = giorniPrima(OGGI, 1), DOMANI = giorniPrima(OGGI, -1);
const aft = (extra = {}, versione = 'base') => ({ nome: 'Afterburner (AFT)', serie: [], condData: { condId: 'cbi-4', categoria: 'cbi', schema: ['x'], versione }, ...extra });
const giorno = (...sessione) => ({ sessione, groups: [], exs: 1, sets: 0, kg: 0 });
const semina = s => localStorage.setItem('pb_sessions', JSON.stringify(s));
const leggi = (k = OGGI) => JSON.parse(localStorage.getItem('pb_sessions'))[k].sessione[0];
const ieri = { runData: { tipo: 'cyclette', sec: 2400, sprint: { n: 3, sec: 30 } } };
const tocca = nome => fireEvent.click(screen.getAllByRole('button', { name: nome }).at(-1));
beforeEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); setTimerSession(null); });
afterEach(() => { vi.useRealTimers(); });

describe('Afterburner: il piano e le tappe', () => {
  it('riparte da minuti e mezzo dell\'ultima volta, gli sprint li dà la versione', () => {
    expect(pianoAfterburner(aft(), {}, OGGI)).toEqual({ tipo: 'corsa', min: 30, n: 3, sec: 30, riposo: 120 });
    const s = { [IERI]: giorno(aft(ieri)) };
    expect(pianoAfterburner(aft({}, 'avanzata'), s, OGGI)).toMatchObject({ tipo: 'cyclette', min: 40, n: 5, sec: 60 });
    expect(pianoAfterburner(aft({ aft: { min: 50 } }), s, OGGI).min).toBe(50);
  });

  it('passa da una tappa all\'altra e finisce dopo l\'ultimo sprint', () => {
    const t = tappeAfterburner({ min: 1, n: 2, sec: 30, riposo: 60 });
    expect(t.map(x => x.tipo)).toEqual(['zona2', 'sprint', 'riposo', 'sprint']);
    expect([-3, 0, 59.9, 60, 90, 150, 180].map(x => posizione(t, x).i)).toEqual([-1, 0, 0, 1, 2, 3, 4]);
    expect(posizione(t, 180).finito).toBe(true);
  });

  it('chi salta o si ferma prima registra solo ciò che ha fatto', () => {
    let t = tappeAfterburner({ min: 40, n: 3, sec: 30, riposo: 120 });
    t = saltaTappa(t, 1807.35);                       // Zona 2 chiusa a 30 min
    expect(posizione(t, 1807.4).i).toBe(1);
    expect(risultatoTappe(t)).toEqual({ sec: 1807, sprint: { n: 3, sec: 30, riposo: 120 } });
    const f = finisciQui(t, 1807.35 + 160.2);         // durante il secondo sprint
    expect(posizione(f, 1807.35 + 160.2).finito).toBe(true);
    expect(risultatoTappe(f).sprint).toEqual({ n: 1, sec: 30 });
    expect(risultatoTappe(finisciQui(tappeAfterburner({ min: 40, n: 3, sec: 30, riposo: 120 }), 600)).sprint).toBeNull();
  });

  it('confronta solo lo stesso mezzo', () => {
    expect(confrontoAfterburner({ tipo: 'cyclette', sec: 2700 }, { tipo: 'cyclette', sec: 2400 })).toBe("5 min più dell'ultima volta");
    expect(confrontoAfterburner({ tipo: 'corsa', sec: 2700 }, { tipo: 'cyclette', sec: 2400 })).toBeNull();
  });
});

describe('Afterburner: nel diario', () => {
  it('Avvia guida le tappe e alla fine registra da solo, una volta', () => {
    vi.useFakeTimers({ now: new Date(`${OGGI}T10:00:00`) });
    semina({ [IERI]: giorno(aft(ieri)), [OGGI]: giorno(aft()) });
    render(<App />);
    expect(document.body.textContent).toMatch(/Ultima volta: cyclette, 40 min/);
    tocca('Avvia');
    expect(document.body.textContent).toMatch(/Preparati/);
    const avanti = s => act(() => { vi.advanceTimersByTime(s * 1000); });
    avanti(11);
    expect(document.body.textContent).toMatch(/Zona 2/);
    avanti(2400);
    expect(document.body.textContent).toMatch(/Sprint 1 di 3/);
    expect(timerInCorso(JSON.parse(localStorage.getItem('pb_timer_session')))).toBe(true);
    avanti(400);
    expect(document.body.textContent).toMatch(/Afterburner finito.*È già nel diario/);
    const s = JSON.parse(localStorage.getItem('pb_timer_session'));
    expect([tempoTimer(s), timerInCorso(s)]).toEqual([null, false]);
    tocca('Vai al diario');
    avanti(2);
    expect(leggi().runData).toMatchObject({ tipo: 'cyclette', sec: 2400, intensita: 'facile', sprint: { n: 3, sec: 30 } });
    expect(document.body.textContent).toMatch(/40 min · Cyclette · 3 × 30 s/);
    fireEvent.click(screen.getByLabelText(/^Apri la scheda/));
    expect(document.body.textContent).toMatch(/Cyclette, 40 min3 sprint da 30 s, 2 min di riposoCome l'ultima volta/);
  });

  it('Segna fatto salva, si corregge e si toglie', async () => {
    semina({ [OGGI]: giorno(aft()) });
    render(<App />);
    tocca('✓ Segna fatto'); tocca('Cyclette'); tocca('Zona 2: più'); tocca('Sprint: meno'); tocca('Salva');
    await vi.waitFor(() => expect(leggi().runData).toMatchObject({ tipo: 'cyclette', sec: 1860, sprint: { n: 2, sec: 30 } }), 2000);
    tocca('Modifica Afterburner'); tocca('Segna come da fare');
    await vi.waitFor(() => expect(leggi().runData).toBeUndefined(), 2000);
  });

  it('sprint e pause uno per uno, scritti a mano', async () => {
    semina({ [OGGI]: giorno(aft()) });
    render(<App />);
    const scrivi = (nome, v) => {
      fireEvent.click(screen.getByLabelText(new RegExp(`^${nome}: .*tocca per scrivere`)));
      const c = screen.getByLabelText(`${nome}: scrivi`);
      fireEvent.change(c, { target: { value: v } }); fireEvent.blur(c);
    };
    tocca('✓ Segna fatto');
    scrivi('Zona 2', '33');
    fireEvent.click(screen.getByRole('switch', { name: 'Uno per uno' }));
    scrivi('Pausa 1', '100'); scrivi('Pausa 2', '150'); scrivi('Sprint 3', '20');
    tocca('Pausa 1: più');
    tocca('Salva');
    await vi.waitFor(() => expect(leggi().runData).toMatchObject({ sec: 1980, sprint: { n: 3, sec: 30, secs: [30, 30, 20], pause: [105, 150] } }), 2000);
    expect(document.body.textContent).toMatch(/Sprint: 30 s · 30 s · 20 sPause: 1 min 45 s · 2 min 30 s/);
    tocca('Modifica Afterburner');
    expect(screen.getByLabelText(/^Pausa 2: 2 min 30 s/)).toBeTruthy();
    fireEvent.click(screen.getByRole('switch', { name: 'Uno per uno' }));
    tocca('Salva');
    await vi.waitFor(() => expect(leggi().runData.sprint).toEqual({ n: 3, sec: 30, riposo: 105 }), 2000);
  });

  it('il piano con pause diverse guida il cronometro, e la pausa si allunga', () => {
    const t = tappeAfterburner({ min: 1, n: 3, sec: 30, riposo: 60, pause: [60, 90] });
    expect(t.map(x => x.sec)).toEqual([60, 30, 60, 30, 90, 30]);
    const lunga = allungaTappa(t, 100, 30);
    expect(risultatoTappe(lunga).sprint).toEqual({ n: 3, sec: 30, riposo: 90 });
    expect(risultatoTappe(saltaTappa(lunga, 140)).sprint.pause).toEqual([50, 90]);
  });

  it('in un giorno futuro si prepara ma non si registra', async () => {
    semina({ [DOMANI]: giorno(aft()) });
    render(<App />);
    const g = screen.queryAllByLabelText(new RegExp(`^Giorno ${Number(DOMANI.slice(8))}$`)).at(-1); // l'ultimo: il 31 c'è anche l'1 del mese che finisce
    if (!g) return;                                    // domani cade nella settimana dopo
    fireEvent.click(g);
    expect(screen.queryByRole('button', { name: '✓ Segna fatto' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Avvia' })).toBeNull();
    tocca('Cambia minuti, sprint e mezzo'); tocca('Zona 2: più'); tocca('Salva');
    await vi.waitFor(() => expect(leggi(DOMANI).aft.min).toBe(31), 2000);
  });

  it('aggiunto da Condizionamento non apre il vecchio modulo', () => {
    const { container } = render(<App />);
    vaiA(container, 'Condizionamento');
    const b = re => [...document.body.querySelectorAll('button')].filter(x => re.test(x.textContent.trim())).at(-1);
    fireEvent.click([...document.body.querySelectorAll('button[aria-expanded="false"]')].find(x => x.textContent.startsWith('Lento')));
    fireEvent.click(b(/AFTERBURNER/i)); fireEvent.click(b(/^Base/)); fireEvent.click(b(/Aggiungi al diario/));
    expect(document.body.textContent).not.toMatch(/come cardio/);
    expect(screen.getAllByLabelText('Avvia').length).toBeGreaterThan(0);
  });

  it('si aggiunge da Aggiungi → Aerobica, insieme agli esercizi già scelti', async () => {
    localStorage.setItem('sc_scheda_esercizi', 'aerobica');
    render(<App />);
    tocca('Aggiungi');
    const cerca = screen.getByPlaceholderText(/Cerca/);
    fireEvent.change(cerca, { target: { value: 'bench press' } });
    fireEvent.click(screen.getAllByText('Bench press').at(-1));
    fireEvent.change(cerca, { target: { value: 'aft' } });
    expect(screen.getByRole('button', { name: /^Afterburner/ })).toBeTruthy();
    fireEvent.change(cerca, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /^Afterburner/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Avanzata/ }));
    expect(screen.queryByPlaceholderText(/Cerca/)).toBeNull();
    await vi.waitFor(() => {
      const s = JSON.parse(localStorage.getItem('pb_sessions'))[OGGI].sessione;
      expect(s.map(e => e.nome)).toEqual(['Panca Piana', 'Afterburner (AFT)']);
      expect(s[1].condData.versione).toBe('avanzata');
    }, 2000);
    expect(document.body.textContent).toMatch(/5 × 60 s/);
  });

  it('gli altri CBI stanno in Aerobica: si aggiungono, e i minuti non si chiedono prima di farli', async () => {
    localStorage.setItem('sc_scheda_esercizi', 'aerobica');
    render(<App />);
    tocca('Aggiungi');
    for (const n of ['Afterburner', 'Cardio LSS', 'Corsa variabile', 'Trail run', 'Loaded carry', 'Ruck']) expect(screen.getByRole('button', { name: new RegExp(`^${n}`) })).toBeTruthy();
    const cerca = screen.getByPlaceholderText(/Cerca/);
    fireEvent.change(cerca, { target: { value: 'bench press' } });
    fireEvent.click(screen.getAllByText('Bench press').at(-1));
    fireEvent.change(cerca, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /^Trail run/ }));   // versione unica: niente scelta
    expect(document.body.textContent).not.toMatch(/TRAIL RUN come cardio/i);
    await vi.waitFor(() => {
      const s = JSON.parse(localStorage.getItem('pb_sessions'))[OGGI].sessione;
      expect(s.map(e => e.condData?.condId || e.nome)).toEqual(['Panca Piana', 'cbi-2']);
    }, 2000);
  });
});
