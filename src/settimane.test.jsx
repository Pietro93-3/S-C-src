import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { settimanaDalDiario, settimaneNelDiario, compilaSettimane, slotSettimane, sedutaDelGiorno, scartiUltimaVolta, riportaDopo, duplicaSettimana, copiaGiornoDopo, cambiaMetodo, riassuntoVoce, lunediDiRipresa, settimanaVuota } from './lib/settimane.js';
import { sedutaToccata, sedutaFatta } from './lib/progressoProtocollo.js';
import { riepilogoCardio } from './lib/statsCardio.js';
import { bozzaCardio } from './lib/cardioCircuito.js';
import { provePerBattiti } from './lib/battiti.js';
import { giorniPrima, lunediDi, oggiChiave } from './lib/dateKeys.js';

const LUN = '2026-11-02';
const g = n => giorniPrima(LUN, -n);
const fatta = (kg, reps, x = {}) => ({ _id: `${kg}${reps}${Math.random()}`, kg: String(kg), reps: String(reps), ts: 1, sforzo: 'medium', rir: '2', ...x });
const diario = {
  [g(0)]: { sessione: [
    { nome: 'Squat', rec: '3 min', superset: true, serie: [fatta(40, 5, { sforzo: 'warmup' }), fatta(100, 5), fatta(100, 5)] },
    { nome: 'Plank', serie: [{ kg: '', reps: '', sec: 60, ts: 1 }] },
  ] },
  [g(2)]: { sessione: [{ nome: 'Afterburner — Zona 2', condData: { condId: 'cbi-4', categoria: 'cbi', versione: 'classica' }, serie: [], fatto: true, runData: { tipo: 'cyclette', sec: 2400, bpm: 140, sprint: { n: 4, sec: 30, riposo: 90 } } }] },
};
const cardio = { [g(6)]: [{ id: 1, tipo: 'escursione', durataMin: 180, intensita: 'moderata', dislivello: 700, luogo: 'Monte Grappa', bpm: 120, nota: 'bella' }] };

describe('Dal diario al protocollo', () => {
  const s = settimanaDalDiario(diario, cardio, LUN);
  it('ogni allenamento nel suo giorno, senza risultati', () => {
    expect(s.map(v => v.length)).toEqual([2, 0, 1, 0, 0, 0, 1]);
    expect(s[0][0]).toEqual({ t: 'es', nome: 'Squat', rec: '3 min', ss: true, metodo: 'kg', righe: [{ kg: '100', reps: '5' }, { kg: '100', reps: '5' }] });
    expect(s[0][1].righe[0].sec).toBe(60);
    expect(s[2][0]).toEqual({ t: 'circ', id: 'cbi-4', v: 'classica', aft: { tipo: 'cyclette', min: 40, n: 4, sec: 30, riposo: 90 } });
    expect(s[6][0]).toEqual({ t: 'cardio', tipo: 'escursione', durataMin: 180, intensita: 'moderata', dislivello: 700, luogo: 'Monte Grappa' });
    expect(settimaneNelDiario(diario, cardio)).toEqual([{ lunedi: LUN, allenamenti: 3 }]);
  });
  const p = { id: 'mio_s', nome: 'X', piano: [s] };
  it('in calendario nasce tutto da fare, e ricopiato resta uguale', () => {
    const slot = slotSettimane(p, { lunedi: '2026-11-09', giri: 2 });
    expect(slot.map(x => x.date)).toEqual(['2026-11-09', '2026-11-11', '2026-11-15', '2026-11-16', '2026-11-18', '2026-11-22']);
    expect(slot[3]).toMatchObject({ settimana: 1, giro: 1 });
    const nuove = Object.fromEntries(slot.map(x => [x.date, sedutaDelGiorno(p, x)]));
    for (const d of Object.values(nuove)) { expect(sedutaFatta(d)).toBe(false); expect(sedutaToccata(d)).toBe(false); expect(JSON.stringify(d)).not.toMatch(/"ts"|bpm|runData|"rir":"2"|bella/); }
    expect(settimanaDalDiario(nuove, {}, '2026-11-09')).toEqual(s);
  });
});

describe('Pesi alla partenza', () => {
  const es = (nome, kg) => ({ t: 'es', nome, metodo: 'kg', righe: [{ kg, reps: '5' }] });
  const conEs = (...sett) => ({ id: 'mio_k', nome: 'K', piano: sett.map(v => [[v], ...Array(6).fill([])]) });
  const kg = (p, opz, giri = 1) => slotSettimane(p, { lunedi: LUN, giri }).map(x => sedutaDelGiorno(p, x, { pesi: opz }).sessione[0].serie[0].kg);
  const p = conEs(es('Squat', '80'), es('Squat', '82.5'));
  it('scritti, dall\'ultima volta, più qualcosa', () => {
    expect(kg(p, {})).toEqual(['80', '82.5']);
    expect(kg(p, { scarti: scartiUltimaVolta(p, diario) })).toEqual(['100', '102.5']);
    expect(kg(p, { piu: 2.5, perGiro: 5 }, 2)).toEqual(['82.5', '85', '87.5', '90']);
  });
  it('senza un peso scritto si prende l\'ultimo, o resta vuoto', () => {
    const q = conEs(es('Squat', ''));
    expect(kg(q, { scarti: scartiUltimaVolta(q, diario) })).toEqual(['100']);
    expect(kg(q, { piu: 5 })).toEqual(['']);
  });
  it('percentuali e metodi seguono il massimale e la loro settimana', () => {
    const q = conEs({ t: 'es', nome: 'Squat', metodo: 'pct', serie: 3, reps: '5', pct: 70 }, { t: 'es', nome: 'Squat', metodo: '531', sett: 3 });
    const [a, b] = slotSettimane(q, { lunedi: LUN }).map(x => sedutaDelGiorno(q, x, { rms: { squat: 200, squat_tm: 180 }, pesi: { piu: 50 } }).sessione[0]);
    expect(a.serie.map(x => x.kg)).toEqual(['140', '140', '140']);
    expect(b.settMetodo).toBe(2);
    expect(Number(b.serie.at(-1).kg)).toBe(171);
    const sess = { [g(0)]: { settimana: 7, sessione: [b] }, [g(1)]: { settimana: 7, sessione: [a] } };
    const ri = settimanaDalDiario(sess, {}, LUN);
    expect(ri[0][0]).toMatchObject({ metodo: '531', sett: 3 });
    expect(ri[1][0]).toMatchObject({ metodo: 'pct', pct: 70, serie: 3, reps: '5' });
  });
  it('riportare avanti con un aumento', () => {
    const vuote = [settimanaVuota(), settimanaVuota()];
    let x = riportaDopo([[[es('Squat', '80')], [], [], [], [], [], []], ...vuote], 0, 0, 0, 2.5);
    expect(x.map(s => s[0][0].righe[0].kg)).toEqual(['80', '82.5', '85']);
    x = riportaDopo(x, 0, 0, 0, 5);
    expect(x.map(s => s[0].map(v => v.righe[0].kg))).toEqual([['80'], ['85'], ['90']]);
    const m = [[{ t: 'es', nome: 'Squat', metodo: '531', sett: 3 }], [], [], [], [], [], []];
    expect(duplicaSettimana([m], 0)[1][0][0].sett).toBe(4);
    expect(copiaGiornoDopo([m, settimanaVuota()], 0, 0)[1][0]).toHaveLength(1);
  });
  it('cambiando metodo restano serie e ripetizioni', () => {
    const v = cambiaMetodo({ t: 'es', nome: 'Squat', metodo: 'kg', righe: [{ kg: '80', reps: '6' }, { kg: '80', reps: '6' }] }, 'pct');
    expect(riassuntoVoce(v)).toBe('2×6 @70%');
    expect(riassuntoVoce(cambiaMetodo(cambiaMetodo(v, '531'), 'kg'))).toBe('2×6 @80 kg');
    expect(riassuntoVoce(cambiaMetodo({ t: 'es', nome: 'Squat', metodo: 'pct', serie: 4, reps: '5', pct: 70 }, 'kg'))).toBe('4×5');
  });
  it('dopo una pausa riparte da questa settimana solo se si fa in tempo', () => {
    expect(lunediDiRipresa(4, g(3))).toBe(LUN);
    expect(lunediDiRipresa(1, g(3))).toBe(g(7));
  });
});

it('un cardio programmato, una volta fatto, conta come gli altri', () => {
  const ex = { nome: 'Escursione', serie: [], fromProtocol: true, previsto: { tipo: 'escursione', durataMin: 180, intensita: 'moderata', dislivello: 700, luogo: 'Monte Grappa' } };
  expect(bozzaCardio(ex)).toMatchObject({ tipo: 'escursione', durataMin: '180', luogo: 'Monte Grappa', dislivello: '700' });
  const sess = { [g(6)]: { sessione: [{ ...ex, runData: { tipo: 'escursione', sec: 10800, intensita: 'moderata', dislivello: 700, luogo: 'Monte Grappa', bpm: 118 } }] } };
  expect(riepilogoCardio({}, { dal: LUN, todayKey: g(6), sessions: sess }).perTipo.escursione).toMatchObject({ minuti: 180, dislivello: 700 });
  expect(provePerBattiti({ [g(5)]: cardio[g(6)] }, sess)[0].prove).toHaveLength(2);
});

describe('Nell\'app', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); });
  const tocca = t => { const b = [...document.querySelectorAll('button')].find(x => (x.getAttribute('aria-label') || x.textContent.trim()) === t); if (!b) throw new Error(`manca "${t}"`); fireEvent.click(b); return b; };
  const legge = k => JSON.parse(localStorage.getItem(k));
  it('copia una settimana, la cambia, la mette in calendario, aggiorna, sospende e riprende', () => {
    const lun = lunediDi(giorniPrima(oggiChiave(), 7));
    localStorage.setItem('pb_sessions', JSON.stringify({ [lun]: diario[g(0)], [giorniPrima(lun, -3)]: { sessione: [{ nome: 'Panca Piana', serie: [fatta(70, 8)] }] } }));
    localStorage.setItem('pb_cardio_log', JSON.stringify({}));
    const { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Protocolli');
    tocca('Crea dalle settimane fatte');
    fireEvent.click(document.querySelector('input[type=checkbox]'));
    tocca('Crea con 1 settimana');
    tocca('Aggiungi a Martedì'); tocca('Cardio'); tocca('Cyclette');
    fireEvent.change(document.querySelector('input[aria-label="Minuti"]'), { target: { value: '45' } });
    tocca('Duplica');
    expect(legge('pb_miei_protocolli')[0].piano).toHaveLength(2);
    tocca('Metti in calendario'); tocca('La prossima');
    tocca('Avvia: 6 allenamenti');
    const pros = giorniPrima(lunediDi(oggiChiave()), -7);
    let s = legge('pb_sessions');
    expect(s[pros].sessione[0]).toMatchObject({ nome: 'Squat', superset: true, fromProtocol: true });
    expect(s[giorniPrima(pros, -1)].sessione[0].previsto).toMatchObject({ tipo: 'cyclette', durataMin: '45' });
    expect(s[lun]).toEqual(diario[g(0)]);
    // Tolgo il giovedì dalla prima settimana e aggiorno
    vaiA(container, 'Protocolli'); tocca('Modifica');
    fireEvent.click([...document.querySelectorAll('button[aria-expanded]')].at(-1)); tocca('Togli');
    tocca('Aggiorna il calendario');
    s = legge('pb_sessions');
    expect(s[giorniPrima(pros, -3)]).toBeUndefined();
    expect(s[giorniPrima(pros, -10)]).toBeTruthy();
    vaiA(container, 'Protocolli'); tocca('‹ Protocolli');
    expect(document.body.textContent).toContain('Settimana 1 di 2');
    tocca('Metti in pausa');
    expect(legge('pb_sessions')[pros]).toBeUndefined();
    tocca('Riprendi');
    s = legge('pb_sessions');
    expect(Object.values(s).filter(x => x.protocolloId)).toHaveLength(5);
  });
});
