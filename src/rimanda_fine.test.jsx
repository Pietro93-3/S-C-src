import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { rimandi, applicaRimando } from './lib/rimanda.js';
import { protocolloFinito, raccontaProtocollo } from './lib/fineProtocollo.js';
import { ricolloca, slotSettimane, sedutaDelGiorno, settimanaVuota } from './lib/settimane.js';
import { creaLink, leggiLink, pacchettoProtocollo, apriPacchetto } from './lib/condividi.js';
import { creaCircuito, comeWorkout } from './lib/mieiCircuiti.js';
import { giorniPrima, oggiChiave } from './lib/dateKeys.js';

const LUN = '2026-11-02', g = n => giorniPrima(LUN, -n);
const da = (n, x = {}) => ({ protocolloId: 'p', fromProtocol: true, n, sessione: [{ nome: 'Squat', fromProtocol: true, serie: [{ kg: '100', reps: '5', ...x }] }] });
// Lun, mer, ven per due settimane; il primo lunedì è fatto
const cal = () => Object.fromEntries([0, 2, 4, 7, 9, 11].map((d, i) => [g(d), da(i, i ? {} : { ts: 1 })]));
const ordine = s => Object.keys(s).sort().map(k => [Math.round((new Date(k + 'T12:00') - new Date(LUN + 'T12:00')) / 864e5), s[k].n]);

describe('Rimandare', () => {
  const prova = (id, dal, oggi, s = cal()) => { const r = rimandi(s, 'p', dal, oggi), c = r.scelte.find(x => x.id === id); return ordine(applicaRimando(s, c.mappa)); };
  it('al prossimo allenamento: scalano tutti, negli stessi giorni', () => {
    expect(prova('prossimo', g(2), g(2))).toEqual([[0, 0], [4, 1], [7, 2], [9, 3], [11, 4], [14, 5]]);
    // saltati mercoledì e venerdì, me ne accorgo sabato
    expect(prova('prossimo', g(2), g(5))).toEqual([[0, 0], [7, 1], [9, 2], [11, 3], [14, 4], [16, 5]]);
  });
  it('di un giorno, da oggi, di una settimana', () => {
    expect(prova('giorno', g(2), g(1))).toEqual([[0, 0], [3, 1], [5, 2], [8, 3], [10, 4], [12, 5]]);
    expect(prova('giorno', g(2), g(5))[1]).toEqual([5, 1]);
    expect(prova('settimana', g(2), g(5))).toEqual([[0, 0], [9, 1], [11, 2], [14, 3], [16, 4], [18, 5]]);
  });
  it('non passa sopra a quello che c\'è già', () => {
    const s = { ...cal(), [g(14)]: { n: 'mio', sessione: [{ nome: 'Panca', serie: [] }] } };
    expect(prova('prossimo', g(2), g(2), s).slice(-2)).toEqual([[14, 'mio'], [16, 5]]);
    expect(rimandi({ ...cal(), [g(3)]: { sessione: [{ nome: 'x' }] } }, 'p', g(2), g(2)).scelte.find(x => x.id === 'giorno').occupati).toBe(1);
  });
  it('una fatta non si rimanda', () => expect(rimandi(cal(), 'p', g(0), g(0))).toBeNull());
});

it('aggiornando il calendario gli allenamenti spostati restano dove sono', () => {
  const v = nome => ({ t: 'es', nome, metodo: 'kg', righe: [{ kg: '50', reps: '5' }] });
  const p = { id: 'p', nome: 'P', piano: [[[v('Squat')], [], [v('Panca Piana')], [], [], [], []]] };
  const slots = q => slotSettimane(q, { lunedi: LUN, giri: 2 });
  let s = Object.fromEntries(slots(p).map(x => [giorniPrima(x.date, -1), sedutaDelGiorno(p, x)]));  // rimandato di un giorno
  const q = { ...p, piano: [[[v('Leg press')], [], [], [], [v('Dip')], [], []]] };
  s = ricolloca(q, s, { slots: slots(q), oggi: LUN, dal: LUN, libero: () => true, dati: {} });
  expect(Object.keys(s).sort().map(k => [k, s[k].sessione[0].nome])).toEqual([[g(1), 'Leg press'], [g(5), 'Dip'], [g(8), 'Leg press'], [g(12), 'Dip']]);
});

describe('Fine del protocollo', () => {
  const st = { protocolloId: 'p', inizio: LUN };
  const f = (w, kg, reps) => ({ protocolloId: 'p', fromProtocol: true, settimana: w, sessione: [{ nome: 'Squat', serie: [{ kg, reps, ts: 1 }] }, { nome: 'Plank', serie: [{ sec: 30 + w * 10, reps: '', ts: 1 }] }, { nome: 'Corsa', serie: [], runData: { sec: 1200 } }] });
  const s = { [g(0)]: f(0, '80', '5'), [g(7)]: f(1, '90', '5'), [g(14)]: f(2, '60', '5') };
  it('finito solo se non resta niente davanti', () => {
    expect(protocolloFinito(s, st, g(15))).toBe(true);
    expect(protocolloFinito(s, { ...st, sospeso: true }, g(15))).toBe(false);
    expect(protocolloFinito({ ...s, [g(16)]: da(9) }, st, g(15))).toBe(false);
    expect(protocolloFinito({ ...s, [g(14)]: da(9) }, st, g(15))).toBe(true);
  });
  it('prima settimana contro la migliore dopo, non quella di scarico', () => {
    const r = raccontaProtocollo(s, st);
    expect(r).toMatchObject({ fatte: 3, pianificate: 3, minuti: 60 });
    expect(r.esercizi.map(e => [e.nome, e.kg, e.sec])).toEqual([['Squat', 10, 0], ['Plank', 0, 20]]);
  });
});

describe('Mandare un protocollo', () => {
  const mio = comeWorkout(creaCircuito({ nome: 'Il mio', mode: 'tabata', cfg: { tabWorkSec: 20, tabRestSec: 10, tabRounds: 8 }, esercizi: [{ nome: 'Burpee', reps: null }] }));
  const sett = [[{ t: 'es', nome: 'Squat', metodo: 'kg', rec: '3 min', ss: true, righe: [{ kg: '80', reps: '5' }] }, { t: 'es', nome: 'Panca Piana', metodo: '531', serie: 3, reps: '5', pct: 70, passo: 0, sett: 2 }],
    [{ t: 'circ', id: 'cbi-4', v: 'classica', aft: { tipo: 'cyclette', min: 40, n: 4, sec: 30, riposo: 90 } }, { t: 'circ', mio }], [], [], [{ t: 'cardio', tipo: 'escursione', durataMin: 180, distanzaKm: 9.5, intensita: 'moderata', dislivello: 700, luogo: 'Casa mia' }], [], []];
  const p = { id: 'mio_1', nome: 'Inverno', piano: [sett, settimanaVuota(), sett] };
  const giro = async (x, o) => leggiLink(await creaLink(pacchettoProtocollo(x, o).dati, 'https://x/'));
  it('coi pesi arriva uguale, senza il posto', async () => {
    const { protocollo: q, conPesi } = await giro(p, { pesi: true });
    expect(conPesi).toBe(true);
    expect(q.piano[0][0]).toEqual([{ ...sett[0][0], righe: [{ kg: 80, reps: '5' }] }, sett[0][1]]);
    expect(q.piano[0][1][0]).toEqual(sett[1][0]);
    expect(q.piano[0][4][0]).toEqual({ ...sett[4][0], luogo: undefined });
    expect(q.piano[0][1][1].mio.id).toBe(q.piano[2][1][1].mio.id);
    expect(q.piano[1].flat()).toEqual([]);
  });
  it('senza pesi restano le percentuali; quelli a sedute passano uguale', async () => {
    const r = await giro(p, {});
    expect(r.conPesi).toBe(false); expect(r.protocollo.piano[0][0][0].righe[0].kg).toBe('');
    const s = { id: 'x', nome: 'A', settimane: 8, sedute: [{ nome: 'Uno', esercizi: [{ nome: 'Squat', metodo: 'pct', serie: 4, reps: '6-8', pct: 72.5, passo: 2.5 }] }] };
    expect((await giro(s)).protocollo).toEqual({ nome: 'A', settimane: 8, sedute: s.sedute });
  });
  it('quello che non si conosce resta fuori', () => {
    for (const d of [{ v: 1, t: 'p' }, { v: 1, t: 'p', w: [[[{ c: 'boh' }]]] }, { v: 1, t: 'p', w: [null, 3] }, { v: 1, t: 'p', e: [{ e: [{ n: 'x', k: 'boh' }] }] }]) expect(apriPacchetto(d)).toBeNull();
    const r = apriPacchetto({ v: 1, t: 'p', w: [[[{ n: 'Squat', k: 'pct', a: 999, b: {}, p: 'x', w: -1, extra: 1 }]]] });
    expect(r.protocollo.piano[0][0][0]).toEqual({ t: 'es', nome: 'Squat', metodo: 'pct', serie: 3, reps: '8', pct: 70, passo: 0, sett: 1 });
  });
  it('un protocollo lungo sta in un link', async () => {
    const l = await creaLink(pacchettoProtocollo({ ...p, piano: Array.from({ length: 16 }, (_, w) => sett.map(v => v.map(x => (x.righe ? { ...x, righe: Array.from({ length: 5 }, (_, i) => ({ kg: 80 + w + i, reps: '5' })) } : x)))) }, { pesi: true }).dati, 'https://x/');
    expect(l.length).toBeLessThan(6000);
  });
});

describe('Nell\'app', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); });
  const tocca = t => { const b = [...document.querySelectorAll('button')].find(x => (x.getAttribute('aria-label') || x.textContent.trim()).startsWith(t)); if (!b) throw new Error(`manca "${t}"`); fireEvent.click(b); };
  const legge = k => JSON.parse(localStorage.getItem(k));
  const oggi = oggiChiave(), fra = n => giorniPrima(oggi, -n);
  const p = { id: 'p', nome: 'Inverno', piano: [[[{ t: 'es', nome: 'Squat', metodo: 'kg', righe: [{ kg: '80', reps: '5' }] }], [], [], [], [], [], []]] };
  it('rimanda dal menu del giorno, e si annulla', () => {
    localStorage.setItem('pb_miei_protocolli', JSON.stringify([p]));
    localStorage.setItem('pb_protocol_state', JSON.stringify({ protocolloId: 'p', inizio: oggi, startDate: oggi, giri: 1 }));
    localStorage.setItem('pb_sessions', JSON.stringify({ [oggi]: { ...da(0), settimana: 0 }, [fra(2)]: { ...da(1), settimana: 0 } }));
    render(<PowerbuildingAppRoot />);
    tocca('Azioni sul giorno'); tocca('Rimanda da qui in poi'); tocca('Di un giorno');
    expect(Object.keys(legge('pb_sessions')).sort()).toEqual([fra(1), fra(3)]);
    tocca('Annulla');
    expect(Object.keys(legge('pb_sessions')).sort()).toEqual([oggi, fra(2)]);
  });
  it('a protocollo finito lo dice nel diario, e si rifà un gradino sopra', () => {
    localStorage.setItem('pb_miei_protocolli', JSON.stringify([p]));
    localStorage.setItem('pb_protocol_state', JSON.stringify({ protocolloId: 'p', inizio: fra(-10), startDate: fra(-10), giri: 1, lunedi: fra(-10), pesi: { piu: 0 } }));
    localStorage.setItem('pb_sessions', JSON.stringify({ [fra(-10)]: { ...da(0, { ts: 1 }), settimana: 0 }, [fra(-3)]: { ...da(1, { ts: 1, kg: '105' }), settimana: 1 } }));
    const { container } = render(<PowerbuildingAppRoot />);
    expect(document.body.textContent).toContain('Hai finito «Inverno»');
    tocca('Com\'è andato');
    expect(document.body.textContent).toContain('+5 kg');
    tocca('Rifallo');
    expect(document.body.textContent).toContain('1×5 @82,5 kg');
    tocca('La prossima'); tocca('Avvia');
    expect(Object.values(legge('pb_sessions'))).toHaveLength(3);
    expect(legge('pb_protocol_state').inizio > oggi).toBe(true);
    vaiA(container, 'Protocolli');
    expect(document.body.textContent).toContain('0 sedute su 1');
  });
});
