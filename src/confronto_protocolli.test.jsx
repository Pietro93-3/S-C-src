import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { protocolliFatti, confrontaProtocolli } from './lib/fineProtocollo.js';
import { giorniPrima, oggiChiave } from './lib/dateKeys.js';

const oggi = oggiChiave(), fa = n => giorniPrima(oggi, n);
const s = (kg, reps, x = {}) => ({ kg, reps, ts: 1, ...x });
const sed = (id, w, g, es, fatta = true) => ({ fromProtocol: true, protocolloId: id, settimana: w, giornoNellaSettimana: g, sessione: Object.entries(es).map(([nome, serie]) => ({ nome, fromProtocol: true, serie: serie.map(q => (fatta ? q : { ...q, ts: undefined })) })) });
// A: 3 settimane, poi B: 3 settimane
const diario = () => ({
  [fa(60)]: sed('a', 0, 0, { Squat: [s(80, 5)], 'Trazioni zavorrate': [s(5, 5)], Plank: [s('', '', { sec: 40 })] }),
  [fa(53)]: sed('a', 1, 0, { Squat: [s(90, 5)], 'Panca Piana': [s(70, 5)] }),
  [fa(46)]: sed('a', 2, 0, { Squat: [s(60, 5)], 'Leg press': [s(200, 8)] }),
  [fa(30)]: sed('b', 0, 0, { Squat: [s(85, 10)], 'Trazioni zavorrate': [s(10, 5)], Plank: [s('', '', { sec: 60 })] }),
  [fa(23)]: sed('b', 1, 0, { 'Panca Piana': [s(70, 5)], 'Military press': [s(40, 5)] }),
  [fa(16)]: sed('b', 2, 0, { 'Leg press': [s(180, 8)] }),
});

describe('Un protocollo contro un altro', () => {
  it('si ricavano dal diario, e rifarlo ne fa un altro', () => {
    expect(protocolliFatti(diario()).map(r => [r.id, r.da, r.a, r.fatte])).toEqual([['a', fa(60), fa(46), 3], ['b', fa(30), fa(16), 3]]);
    const due = {};
    [0, 1, 2, 0, 1, 2].forEach((w, i) => { due[fa(50 - i * 7)] = sed('a', w, 0, { Squat: [s(80, 5)] }); });
    expect(protocolliFatti(due).map(r => r.fatte)).toEqual([3, 3]);
    // una seduta rimandata oltre quella dopo non è un altro protocollo
    const sposta = {}; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([w, g], i) => { sposta[fa(30 - i)] = sed('a', w, g, { Squat: [s(80, 5)] }); });
    expect(protocolliFatti(sposta)).toHaveLength(1);
  });
  it('conta il massimale che vale la serie, non i kg', () => {
    const d = diario(), [a, b] = protocolliFatti(d);
    const c = confrontaProtocolli(d, a, b, { profile: { weight: 64 } });
    const di = n => c.esercizi.find(e => e.nome === n);
    expect(di('Squat')).toMatchObject({ tipo: 'kg', prima: { kg: 90, reps: 5 }, poi: { kg: 85, reps: 10 } });
    expect(di('Squat').delta).toBeCloseTo(8.5);
    expect(di('Trazioni zavorrate').delta).toBe(6);
    expect(di('Plank')).toMatchObject({ tipo: 'sec', delta: 20 });
    expect(di('Panca Piana').delta).toBe(0);
    expect(di('Leg press').delta).toBeLessThan(0);
    expect(di('Military press')).toBeUndefined();
    expect([c.meglio, c.pari, c.peggio, c.peso]).toEqual([3, 1, 1, null]);
  });
  it('niente in comune: niente confronto', () => {
    const d = { [fa(9)]: sed('a', 0, 0, { Squat: [s(80, 5)] }), [fa(3)]: sed('b', 0, 0, { Dip: [s('', 8)] }) };
    expect(confrontaProtocolli(d, { id: 'a', da: fa(9), a: fa(9), inizio: fa(9), fine: fa(9), fatte: 1 }, { id: 'b', da: fa(3), a: fa(3), inizio: fa(3), fine: fa(3), fatte: 1 })).toBeNull();
  });
});

describe('Nell\'app', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); });
  const tocca = t => fireEvent.click([...document.querySelectorAll('button')].find(b => b.textContent.trim().startsWith(t)));
  const p = (id, nome) => ({ id, nome, settimane: 3, sedute: [{ nome: 'A', esercizi: [{ nome: 'Squat', metodo: 'libero', serie: 1, reps: '5' }] }] });
  it('nel riepilogo finale e fra i protocolli fatti; quello in corso no', () => {
    localStorage.setItem('pb_miei_protocolli', JSON.stringify([p('a', 'Autunno'), p('b', 'Grey man')]));
    localStorage.setItem('pb_protocol_state', JSON.stringify({ protocolloId: 'b', giorni: ['Lun'], inizio: fa(30), startDate: fa(30) }));
    localStorage.setItem('pb_sessions', JSON.stringify({ ...diario(), [fa(-3)]: sed('b', 3, 0, { Squat: [s(85, 5)] }, false) }));
    let { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Protocolli');
    expect([...document.querySelectorAll('button')].filter(b => b.textContent.includes('3 allenamenti'))).toHaveLength(1);
    cleanup();
    localStorage.setItem('pb_sessions', JSON.stringify(diario()));
    ({ container } = render(<PowerbuildingAppRoot />));
    vaiA(container, 'Protocolli'); tocca('Com\'è andato');
    expect(document.body.textContent).toContain('Rispetto a «Autunno»');
    expect(document.body.textContent).toContain('Migliorato in');
  });
});
