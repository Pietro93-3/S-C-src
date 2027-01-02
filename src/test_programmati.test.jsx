import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, cleanup, fireEvent, screen, within } from '@testing-library/react';
import App from './App.jsx';
import { programmaTest, spostaTest, togliTest } from './lib/testProgrammati.js';
import { anelliGiorno } from './lib/anelliGiorno.js';
import { prossimaSeduta } from './lib/prossimaSeduta.js';
import { oggiChiave, giorniPrima } from './lib/dateKeys.js';

const O = oggiChiave(), ls = k => JSON.parse(localStorage.getItem(k));
const squat = (kg, x) => ({ nome: 'Squat', serie: [{ _id: 'a' + kg, kg, reps: 5, ...x }] });
beforeEach(() => { cleanup(); localStorage.clear(); });
afterEach(cleanup);

describe('Test dei massimali in programma', () => {
  it('si aggiungono, si spostano unendosi, si tolgono', () => {
    const a = programmaTest({}, '2027-01-04', ['Squat', 'Squat']);
    expect(a).toEqual({ '2027-01-04': ['Squat'] });
    const b = spostaTest(programmaTest(a, '2027-01-06', ['Panca Piana']), '2027-01-04', '2027-01-06');
    expect(b).toEqual({ '2027-01-06': ['Panca Piana', 'Squat'] });
    expect(spostaTest(b, '2027-01-06', '2027-01-06')).toBe(b);
    expect(togliTest(b, '2027-01-06', ['Squat'])).toEqual({ '2027-01-06': ['Panca Piana'] });
    expect(togliTest(b, '2027-01-06')).toEqual({});
  });
  it('nel calendario è in programma, mai fatto; il giorno di riposo lo annuncia', () => {
    expect(anelliGiorno({ test: ['Squat'], quando: 'futuro' }).pesi).toBe('previsto');
    expect(anelliGiorno({ test: ['Squat'], quando: 'passato' }).pesi).toBe(0);
    expect(prossimaSeduta({}, '2027-01-02', '2027-01-02', n => n, { '2027-01-04': ['Squat'] })).toMatchObject({ chiave: '2027-01-04', cosa: 'test Squat' });
    expect(prossimaSeduta({ '2027-01-04': { sessione: [squat(80), squat(70)] } }, '2027-01-02', '2027-01-02', n => n, { '2027-01-04': ['Squat'] }).cosa).toBe('test Squat + 2 esercizi');
  });
  it('dal diario: avvisa del doppione, parte, e una volta salvato sparisce', () => {
    localStorage.setItem('pb_sessions', JSON.stringify({ [giorniPrima(O, 7)]: { groups: [], sessione: [squat(90, { ts: 1, eseguita: true })] }, [O]: { groups: [], sessione: [squat(80, { daFare: true }), { nome: 'Panca Piana', serie: [{ _id: 'p', kg: 60, reps: 5, daFare: true }] }] } }));
    localStorage.setItem('pb_test_programmati', JSON.stringify({ [O]: ['Squat'] }));
    render(<App />);
    const scheda = () => within(screen.getByLabelText('Test dei massimali in programma'));
    fireEvent.click(scheda().getByText('Togli quello'));
    expect(ls('pb_sessions')[O].sessione.map(e => e.nome)).toEqual(['Panca Piana']);
    fireEvent.click(scheda().getByText(/Inizia il test/));
    fireEvent.change(screen.getByLabelText('Peso (kg)'), { target: { value: '100' } });
    fireEvent.click(screen.getByLabelText('2 ripetizioni'));
    fireEvent.click(screen.getByText('Vedi il risultato'));
    fireEvent.click(screen.getByText('Salva nel diario'));
    expect(ls('pb_test_programmati')).toEqual({});
    expect(ls('pb_sessions')[O].sessione.at(-1)).toMatchObject({ nome: 'Squat', testMax: true });
    expect(screen.queryByLabelText('Test dei massimali in programma')).toBeNull();
  });
  it('toccando un esercizio si parte da quello; prima del giorno dice quando si segnano i pesi', () => {
    localStorage.setItem('pb_test_programmati', JSON.stringify({ [O]: ['Squat', 'Panca Piana'] }));
    render(<App />);
    expect(screen.queryByText(/I pesi li segni/)).toBeNull();
    fireEvent.click(screen.getByLabelText('Inizia il test: Bench press'));
    expect(ls('pb_test_max')).toMatchObject({ passo: 'prova', i: 0, scelti: ['Panca Piana', 'Squat'] });
    cleanup(); localStorage.clear();
    localStorage.setItem('pb_test_programmati', JSON.stringify({ [giorniPrima(O, -1)]: ['Squat'] }));
    render(<App />);
    fireEvent.click(screen.getByText(/test Squat/));
    expect(screen.getByText(/I pesi li segni da qui, domani/)).toBeTruthy();
    expect(screen.queryByLabelText('Inizia il test: Squat')).toBeNull();
  });
  it('si toglie con Annulla', () => {
    localStorage.setItem('pb_test_programmati', JSON.stringify({ [O]: ['Squat'] }));
    render(<App />);
    fireEvent.click(screen.getByLabelText('Sposta o togli il test'));
    fireEvent.click(screen.getByText('Togli'));
    expect(ls('pb_test_programmati')).toEqual({});
    fireEvent.click(screen.getByText('Annulla'));
    expect(ls('pb_test_programmati')).toEqual({ [O]: ['Squat'] });
  });
});
