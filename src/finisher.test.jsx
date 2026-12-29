import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent, act } from '@testing-library/react';
import { setTimerSession } from './lib/timerStore.js';
import { vaiA } from './testUtils/naviga.js';
import PowerbuildingAppRoot from './App.jsx';
import { COND_WORKOUTS } from './data/conditioning.js';
import { leggiFinisher, serieFinisher, totaliFinisher, eserciziFinisher, giriDalTimer } from './lib/finisher.js';
import { recalcSession } from './lib/calc.js';
import { sessionsToArray } from './lib/progressStats.js';
import { serieSettimanaliPerGruppo } from './lib/statsIpertrofia.js';
import { sedutaFatta } from './lib/progressoProtocollo.js';
import { giorniPrima, oggiChiave } from './lib/dateKeys.js';

const FIN = COND_WORKOUTS.filter(w => w.categoria === 'finisher');
const id = nome => FIN.find(w => w.nome === nome).id;
const ex = (nome, finisher, extra = {}) => ({ nome, serie: [], gruppo: 'Core', condData: { condId: id(nome), categoria: 'finisher', schema: FIN.find(w => w.nome === nome).schema, ...extra }, ...(finisher ? { finisher } : {}) });
const OGGI = '2026-07-30';
const ieri = giorniPrima(OGGI, 1);

describe('Finisher — lettura', () => {
  // [giri, numero di esercizi, ripetizioni del primo giro, secondi del primo giro]
  const ATTESI = {
    'TRIPLA ALLA SBARRA': [5, 3, 15, 0], 'BARCHETTA, PLANK': [2, 4, 0, 80], 'AB LADDER': [1, 6, 45, 0], 'DEAD BUG FINISHER': [3, 4, 40, 90],
    'CORE CARRY': [5, 3, 0, 30], 'HANGING GAUNTLET': [5, 4, 15, 10], 'RUSSIAN CORE': [4, 4, 60, 30], 'CORE EMOM': [5, 3, 10, 60],
    'CRAWL FINISHER': [5, 4, 20, 20], 'ANTI-ROTATION': [4, 4, 20, 90], '100 CORE CHALLENGE': [1, 4, 100, 0], 'CORE DEATH LADDER': [10, 5, 17, 5],
    'HOLLOW HELL': [5, 4, 30, 60], 'NAVAL CORE': [5, 4, 80, 30], 'CRUNCH PYRAMID': [10, 3, 30, 0], 'ABC CORE': [null, 3, 40, 0],
    'SIX MINUTES OF PAIN': [1, 6, 0, 360], 'CORE BURNER': [4, 4, 55, 30], 'INFANTRY CORE': [5, 4, 70, 0], 'CORE TABATA PLUS': [4, 3, 0, 40],
    'MARINE SIX PACK': [4, 5, 60, 60], 'PYRAMID HOLD': [3, 4, 0, 80], '300 CORE': [1, 6, 350, 0], 'SPARTAN CORE': [5, 5, 80, 30],
    'CORE EMOM 12': [4, 3, 55, 30], 'HELL CORE 500': [1, 5, 800, 0], 'AB APOCALYPSE': [10, 5, 40, 30],
  };
  it('ogni finisher del catalogo è letto per intero', () => {
    const letti = Object.fromEntries(FIN.map(w => {
      const l = leggiFinisher({ condId: w.id }), t = totaliFinisher(ex(w.nome, { fatti: 1 }));
      return [w.nome, [l.giri, l.esercizi.length, t.reps, t.sec]];
    }));
    expect(letti).toEqual(ATTESI);
  });

  it('scale, piramidi e chiusure cambiano dose a ogni giro', () => {
    expect(totaliFinisher(ex('CRUNCH PYRAMID', { fatti: 10 })).reps).toBe(165);
    expect(totaliFinisher(ex('PYRAMID HOLD', { fatti: 3 })).sec).toBe(320);
    expect(totaliFinisher(ex('CORE TABATA PLUS', { fatti: 4 }))).toMatchObject({ serie: 9, sec: 280 });
  });

  it('la versione avanzata di Ab Triad vale 10 ripetizioni', () => {
    expect(totaliFinisher(ex('TRIPLA ALLA SBARRA', { fatti: 3 }, { versioneTesto: '10 ripetizioni per esercizio, tutti i round senza riposo.' })).reps).toBe(90);
  });

  it('un finisher già in diario con lo schema tagliato si rilegge intero dal catalogo', () => {
    expect(serieFinisher(ex('AB LADDER', { fatti: 1 }, { schema: ['Protocollo:', '10 Sit-up'] }))).toHaveLength(6);
  });
});

describe('Finisher — nei progressi', () => {
  const stat = (e, sess = {}) => {
    const arr = sessionsToArray({ [ieri]: { ...sess, sessione: [e] } });
    return { arr, g: serieSettimanaliPerGruppo(arr, { settimane: 1, todayKey: OGGI }) };
  };

  it('contano i giri segnati, con la dose corretta', () => {
    const { arr, g } = stat(ex('RUSSIAN CORE', { fatti: 3, dosi: { 0: 15 } }));
    expect(g.Core).toMatchObject({ serie: 12, finisher: 12, serieDure: 0 });
    const l = eserciziFinisher(arr, { todayKey: OGGI });
    expect(l.find(e => e.nome === 'Russian Twist')).toMatchObject({ serie: 3, reps: 45 });
    expect(l.find(e => e.nome === 'Hollow Hold')).toMatchObject({ serie: 3, sec: 90, reps: 0 });
  });

  it('ogni esercizio va al suo muscolo', () => {
    const { g } = stat(ex('INFANTRY CORE', { fatti: 5 }));
    expect([g.Core.serie, g.Chest.serie, g.Legs.serie]).toEqual([10, 5, 5]);
  });

  it('i due lati del plank si sommano', () => {
    const { arr } = stat(ex('MARINE SIX PACK', { fatti: 2 }));
    expect(eserciziFinisher(arr, { todayKey: OGGI }).find(e => e.nome === 'Side Plank')).toMatchObject({ serie: 4, sec: 120 });
  });

  it('zero giri non contano; i vecchi mai segnati restano contati come prima', () => {
    expect(stat(ex('RUSSIAN CORE', { fatti: 0 })).g.Core.serie).toBe(0);
    expect(stat(ex('RUSSIAN CORE')).g.Core.serie).toBeGreaterThan(0);
  });

  it('entra anche dalle sedute ibride e segna la seduta come svolta', () => {
    const s = { fromHybrid: true, tipoHybrid: 'fr', sessione: [ex('TRIPLA ALLA SBARRA', { fatti: 3 })] };
    expect(sedutaFatta(s)).toBe(true);
    expect(stat(ex('TRIPLA ALLA SBARRA', { fatti: 3 }), { fromHybrid: true }).g.Core.serie).toBe(9);
    expect(recalcSession(s).sets).toBe(9);
  });
});

describe('Finisher — scheda', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); });
  it('tocco i giri, correggo una dose, resta salvato', async () => {
    const k = oggiChiave();
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80 }));
    localStorage.setItem('pb_sessions', JSON.stringify({ [k]: { groups: ['Core'], exs: 1, sets: 0, kg: 0, sessione: [ex('RUSSIAN CORE', { fatti: 0 })] } }));
    const { getByLabelText, getByText, unmount } = render(<PowerbuildingAppRoot />);
    fireEvent.click(getByLabelText('Giro 3'));
    expect(getByText("12 serie · 180 reps · 1'30\"")).toBeTruthy();
    fireEvent.click(getByLabelText('Giro 3'));
    expect(getByText("8 serie · 120 reps · 1'")).toBeTruthy();
    fireEvent.click(getByLabelText('Correggi Russian Twist'));
    const campo = getByLabelText('Dose di Russian Twist');
    fireEvent.change(campo, { target: { value: '15' } });
    fireEvent.blur(campo);
    expect(getByText("8 serie · 110 reps · 1'")).toBeTruthy();
    unmount();
    const salvato = JSON.parse(localStorage.getItem('pb_sessions'))[k];
    expect(salvato.sessione[0].finisher).toMatchObject({ fatti: 2, dosi: { 0: 15 } });
    expect(salvato.sets).toBe(8);
  });

  it('i giri del cronometro si segnano da soli, e il risultato si vede una volta sola', () => {
    const k = oggiChiave(), giri = n => Array.from({ length: n }, (_, i) => ({ n: i + 1, durata: 70, completo: true }));
    const cd = { condId: id('TRIPLA ALLA SBARRA') };
    expect(giriDalTimer(cd, { mode: 'fortime', giri: [...giri(2), { durata: 5, completo: false }] })).toBe(2);
    expect(giriDalTimer(cd, { mode: 'fortime', giri: [] })).toBeNull();
    expect(giriDalTimer({ condId: id('100 CORE CHALLENGE') }, { mode: 'fortime', giri: [] })).toBe(1);
    expect(giriDalTimer({ condId: id('CORE EMOM') }, { mode: 'emom' })).toBe(5);

    const attuale = {};
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80 }));
    localStorage.setItem('pb_sessions', JSON.stringify({ [k]: { groups: ['Core'], exs: 1, sets: 0, kg: 0, sessione: [ex('TRIPLA ALLA SBARRA')] } }));
    const { container, getByText, getByLabelText, queryByLabelText, queryByText } = render(<PowerbuildingAppRoot />);
    fireEvent.click(getByText('Cronometro'));
    act(() => { setTimerSession(s => ({ ...s, startTs: Date.now() - 152000, marks: [74, 150] })); });
    fireEvent.click(getByText(/TRAGUARDO|Traguardo/)); fireEvent.click(getByText('Salva nel diario'));
    attuale.s = JSON.parse(localStorage.getItem('pb_sessions'))[k];
    expect(attuale.s.sessione[0].finisher).toMatchObject({ fatti: 2 });
    expect(attuale.s.sets).toBe(6);
    vaiA(container, 'Diario');
    expect(queryByLabelText('Rimuovi workout')).toBeNull();
    expect(queryByText('Le volte precedenti')).toBeNull();
    fireEvent.click(getByLabelText('Rimuovi il risultato'));
    expect(JSON.parse(localStorage.getItem('pb_sessions'))[k].sessione[0].finisher.fatti).toBe(0);
  });
});
