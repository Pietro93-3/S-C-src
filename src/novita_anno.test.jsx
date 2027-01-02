import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, cleanup, fireEvent, screen, act } from '@testing-library/react';
import App from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { pacchettoSeduta, pacchettoCircuito, creaLink, leggiLink, apriPacchetto, mandaLink } from './lib/condividi.js';
import { puntoTraguardo, passoAlGiorno, stimaCorsa } from './lib/traguardi.js';
import { dischiAnno, riquadriAnno } from './lib/bilanciereAnno.js';
import { raccontaAnno, annoDaRaccontare, paragone } from './lib/anno.js';
import { fraseEsercizi, fraseFase, fraseSerie, esercizioTabata, durataAVoce, pezzoNome } from './lib/voceGuida.js';
import { dici, impostaVoceGuida } from './lib/suonoTimer.js';
import { sessionsToArray } from './lib/progressStats.js';
import { MODELLO } from './lib/fasi.js';
import { COND_WORKOUTS } from './data/conditioning.js';
import { oggiChiave, giorniPrima } from './lib/dateKeys.js';

const O = oggiChiave(), ls = k => JSON.parse(localStorage.getItem(k));
const TRIAD = COND_WORKOUTS.find(w => w.nome === 'Tripla alla sbarra');
const SEDUTA = { sessione: [
  { nome: 'Panca piana', rec: "3 min", rir: 2, superset: true, commento: 'segreto', serie: [{ reps: 5, kg: 100, ts: 1, sforzo: 'hard' }, { reps: '8-10', kg: 80 }] },
  { nome: 'Plank', serie: [{ sec: 30, reps: '' }] },
  { nome: 'Tripla alla sbarra', condData: { condId: TRIAD.id, versione: 'avanzata' }, finisher: { fatti: 3 } },
  { nome: 'Scatti', condData: { condId: 'mio-1', mio: { cardio: 'intensa', timer: { mode: 'fasi', cfg: MODELLO.cai, esercizi: [] } } } },
  { nome: 'Vecchio schema', hicData: {} },
] };
beforeEach(() => { cleanup(); localStorage.clear(); history.replaceState(null, '', '/'); impostaVoceGuida(false); });

describe('scambiarsi un allenamento', () => {
  it('va e torna, senza note né risultati, e i pesi solo se lo si chiede', async () => {
    const { dati, saltati } = pacchettoSeduta(SEDUTA);
    expect(saltati).toEqual(['Vecchio schema']);
    const link = await creaLink(dati, 'https://x/S-C/');
    expect(link.length).toBeLessThan(700);
    expect(JSON.stringify(dati)).not.toMatch(/segreto|100/);
    const p = await leggiLink(`Provalo!\n${link}\nciao`);
    expect(p.esercizi.map(e => e.nome)).toEqual(['Panca piana', 'Plank', 'Tripla alla sbarra', 'Scatti']);
    expect(p.esercizi[0]).toMatchObject({ superset: true, rec: '3 min', serie: [{ reps: 5, kg: '' }, { reps: '8-10', kg: '' }] });
    expect(p.esercizi[2].workout.id).toBe(TRIAD.id);
    expect(p.esercizi[3].workout.mio.timer.cfg.blocchi).toEqual(MODELLO.cai.blocchi);
    expect((await leggiLink(await creaLink(pacchettoSeduta(SEDUTA, { pesi: true }).dati, 'x'))).esercizi[0].serie[0].kg).toBe(100);
  });
  it('quello che non torna si scarta, non rompe', async () => {
    for (const x of [null, 5, [], { v: 2, t: 's' }, { v: 1, t: 's', e: 'a' }, { v: 1, t: 's', e: [null, 3, { n: {} }, { n: 'x', x: [5] }] }, { v: 1, t: 'c', c: { nome: 'a', mode: '__proto__' } },
      { v: 1, t: 'c', c: { nome: 'a', mode: 'constructor', cfg: {} } }, { v: 1, t: 'c', c: { nome: 'a', mode: 'emom', cfg: { emomRounds: 'x' } } }, { v: 1, t: 'c', c: { nome: 'a', mode: 'fasi', cfg: { blocchi: [{}] } } }]) expect(apriPacchetto(x)).toBeNull();
    const p = apriPacchetto({ v: 1, t: 's', e: [{ n: 'Squat', r: { a: 1 }, x: [[{ a: 1 }, null, 1e9], ['5', -3, 60]] }] });
    expect(p.esercizi[0]).toMatchObject({ rec: '', serie: [{ reps: '', kg: '' }, { reps: '5', kg: 60 }] });
    for (const l of ['', 'ciao', 'https://x/#ricevi=zAAAA', 'https://x/#ricevi=j!!!']) expect(await leggiLink(l)).toBeNull();
  });
  it('senza condivisione copia; chi annulla ha annullato', async () => {
    const writeText = vi.fn(async () => {});
    expect(await mandaLink('L', 'T', { clipboard: { writeText } })).toBe('copiato');
    expect(await mandaLink('L', 'T', { share: async () => { throw Object.assign(new Error(), { name: 'AbortError' }); } })).toBe('annullato');
  });
  it("nell'app: apro il link e finisce nel diario, da fare", async () => {
    const link = await creaLink(pacchettoSeduta(SEDUTA, { nome: 'Petto' }).dati, '/');
    history.replaceState(null, '', link);
    render(<App />);
    await screen.findByText('Petto');
    expect(location.hash).toBe('');
    fireEvent.click(screen.getByText('Metti nel diario'));
    const s = ls('pb_sessions')[O].sessione;
    expect(s).toHaveLength(4);
    expect(s[0]).toMatchObject({ nome: 'Panca piana', superset: true, serie: [{ reps: 5, daFare: true }, { daFare: true }] });
    expect(s[2]).toMatchObject({ finisher: { fatti: 0 }, condData: { versione: 'avanzata' } });
    expect(screen.queryByText('Metti nel diario')).toBeNull();
  });
  it('un circuito incollato a mano; la seconda volta ce l\'ho già', async () => {
    const link = await creaLink(pacchettoCircuito({ nome: 'EMOM di Pietro', mode: 'emom', cfg: { emomRounds: 10, emomIntSec: 60, emomMinuti: 2 }, esercizi: [{ nome: 'Squat', reps: 5, min: 1 }, { nome: 'Plank', reps: null, min: 2 }], cardio: null }), 'https://x/');
    render(<App />);
    const incolla = async () => {
      fireEvent.click(screen.getByLabelText('Azioni sul giorno')); fireEvent.click(screen.getByText('Incolla un allenamento'));
      fireEvent.change(screen.getByLabelText('Messaggio ricevuto'), { target: { value: link } }); fireEvent.click(screen.getByText('Apri'));
      await screen.findByText('EMOM di Pietro');
    };
    await incolla(); fireEvent.click(screen.getByText('Salva nei miei circuiti'));
    expect(ls('pb_miei_circuiti')[0]).toMatchObject({ nome: 'EMOM di Pietro', cfg: { emomRounds: 10 }, esercizi: [{ min: 1 }, { min: 2 }] });
    fireEvent.click(screen.getByText('Diario'));
    await incolla(); expect(screen.getByText(/Ce l'hai già/)).toBeTruthy();
  });
});

describe('traguardi', () => {
  const punti = (da, passo, n) => Array.from({ length: n }, (_, i) => ({ data: giorniPrima(O, (n - 1 - i) * 7), v: da + passo * i }));
  const a = p => ({ chiave: 'bench', nome: 'Panca Piana', metrica: 'kg', valore: p.at(-1).v, punti: p, peso: 80 });
  const t = (valore, giorni, x = {}) => ({ id: '1', tipo: 'forza', chiave: 'bench', unita: 'kg', valore, entro: giorniPrima(O, -giorni), dal: giorniPrima(O, 10), partenza: 90, ...x });
  it('in tempo, in ritardo, fermo, pochi dati, raggiunto, scaduto', () => {
    const su = a(punti(90, 1, 9)), p = (x, al = su) => puntoTraguardo(x, { alzate: [al], oggi: O });
    expect(passoAlGiorno(su.punti)).toBeCloseTo(1 / 7);
    expect(p(t(102, 60))).toMatchObject({ stato: 'bene', ora: 98, quota: 8 / 12, quando: giorniPrima(O, -28) });
    expect(p(t(120, 30)).stato).toBe('ritardo');
    expect(p(t(120, 30), a(punti(98, 0, 9))).stato).toBe('fermo');
    expect(p(t(120, 30), a(punti(98, 1, 2))).stato).toBe('pochi');
    expect(p(t(98, 30)).stato).toBe('fatto');
    expect(p(t(120, -1)).stato).toBe('scaduto');
    expect(puntoTraguardo(t(15, 60, { zavorra: true, partenza: 5 }), { alzate: [{ ...su, zavorra: true }], oggi: O })).toMatchObject({ ora: 18, stato: 'fatto' });
  });
  it('nella corsa conta averla corsa: una stima non basta', () => {
    const runs = [{ date: O, km: 5, sec: 1400 }], x = { tipo: 'corsa', km: 10, sec: 3000, entro: giorniPrima(O, -30), dal: O };
    expect(stimaCorsa(runs, 10, O)).toBeLessThan(3000);
    expect(puntoTraguardo(x, { runs, oggi: O }).stato).toBe('pochi');
    expect(puntoTraguardo(x, { runs: [...runs, { date: O, km: 10, sec: 2990 }], oggi: O }).stato).toBe('fatto');
    expect(stimaCorsa([{ date: O, km: 1, sec: 200 }], 10, O)).toBeNull();
  });
});

it("l'anno: conta solo quello fatto e quell'anno", () => {
  const s = (kg, x = {}) => ({ sessione: [{ nome: 'Squat', lift: 'squat', serie: [{ kg, reps: 5, eseguita: true, ts: 1, ...x }] }], kg: kg * 5, sets: 1, exs: 1, groups: [] });
  const sessions = { '2025-12-30': s(90), '2026-02-02': s(100), '2026-02-09': s(110), '2026-02-16': s(120), '2026-03-01': s(200, { daFare: true, ts: undefined, eseguita: false }) };
  const r = raccontaAnno({ anno: 2026, sessions, sessArr: sessionsToArray(sessions), cardioLog: { '2026-02-03': [{ tipo: 'corsa', durataMin: 60, distanzaKm: 10, intensita: 'facile' }] }, profile: { weight: 80 }, oggi: '2026-12-28' });
  expect(r).toMatchObject({ giorni: 4, pesi: 3, kg: 1650, record: 3, fila: 3, inCorso: true, mese: { nome: 'febbraio', n: 4 }, giorno: { nome: 'lunedì', n: 3 }, preferito: { nome: 'Squat', n: 3 }, cardio: { ore: 1, km: 10 } });
  expect(r.forza[0].piu).toBeGreaterThan(20);
  expect(raccontaAnno({ anno: 2020, sessions, sessArr: [], oggi: '2026-12-28' })).toBeNull();
  expect(['2026-12-01', '2027-01-31', '2027-02-01'].map(annoDaRaccontare)).toEqual([2026, 2026, null]);
  expect(paragone(60000)).toBe('circa 10 elefanti');
});

describe('la voce', () => {
  it('frasi e lingua', () => {
    expect(fraseEsercizi([{ nome: 'Trazioni', reps: 5 }])).toEqual([['Poi, 5', 'it'], ['Pull-up', 'en']]);
    expect(fraseEsercizi([])).toEqual([['Poi, riposo', 'it']]);
    expect(pezzoNome('Spinte con elastico rosso')[1]).toBe('it');
    expect(durataAVoce(90)).toBe('un minuto e 30 secondi');
    expect(fraseSerie('Squat', 2, { kg: 102.5 }, true)).toEqual([['Poi', 'it'], ['serie 3, 102,5 chili', 'it']]);
    const f = [{ tipo: 'fermo', sec: 60 }, { tipo: 'forte', nome: 'Salita', sec: null, m: 400 }];
    expect(fraseFase(f, 0)).toEqual([['Poi, Salita, 400 metri', 'it']]);
    expect(fraseFase([...f].reverse(), 0)).toBeNull();
    const e = ['a', 'b', 'c'];
    expect([0, 1, 2, 3].map(r => esercizioTabata(e, r, 0))).toEqual(['a', 'b', 'c', 'a']);
    expect(esercizioTabata(e, 5, 1, { tabSets: 3 })).toBe('b');
  });
  it('parla solo se accesa', () => {
    const speak = vi.fn();
    window.speechSynthesis = { speak, getVoices: () => [] }; window.SpeechSynthesisUtterance = function (t) { this.text = t; };
    expect(dici([['Poi', 'it']])).toBe(false);
    impostaVoceGuida(true);
    expect(dici([['Poi', 'it'], ['Squat', 'en']])).toBe(true);
    expect(speak.mock.calls.map(([u]) => u.lang)).toEqual(['it-IT', 'en-US']);
    delete window.speechSynthesis; delete window.SpeechSynthesisUtterance;
  });
});

it("nell'app: creo un traguardo, lo cambio, lo elimino; e l'anno si apre e si chiude", async () => {
  const serie = kg => [{ kg, reps: 3, ts: 1, eseguita: true }];
  localStorage.setItem('pb_sessions', JSON.stringify(Object.fromEntries([28, 21, 14, 7, 0].map((g, i) => [giorniPrima(O, g), { groups: [], exs: 1, sets: 1, kg: 300, sessione: [{ nome: 'Panca piana', lift: 'bench', serie: serie(90 + i * 2) }] }]))));
  const { container } = render(<App />);
  vaiA(container, 'Progressi');
  fireEvent.click(screen.getByText('+ Un peso da raggiungere'));
  expect(screen.getByText('Salva').disabled).toBe(true);
  fireEvent.change(screen.getByLabelText(/Massimale, in kg/), { target: { value: '120' } });
  fireEvent.click(screen.getByText('Salva'));
  expect(ls('pb_traguardi')).toMatchObject([{ tipo: 'forza', chiave: 'bench', valore: 120, entro: giorniPrima(O, -90) }]);
  expect(screen.getByText(/Con questo passo/)).toBeTruthy();
  fireEvent.click(screen.getByLabelText(/^Modifica traguardo/)); fireEvent.click(screen.getByText('Elimina traguardo'));
  expect(ls('pb_traguardi')).toEqual([]);
  fireEvent.click(screen.getByText(/^Il tuo (anno|\d{4})$/));
  expect(screen.getByText(/di allenamento/)).toBeTruthy();
  fireEvent.click(screen.getByText('record battuti'));                       // i dettagli stanno dietro il riquadro
  expect(screen.getByRole('dialog').textContent).toMatch(/Bench press.*massimale da 99 a 1/);
  await act(async () => { fireEvent.click(screen.getByLabelText('Chiudi')); });
  expect(screen.getByRole('tab', { name: 'Forza' })).toBeTruthy();
});

it('il bilanciere: il mese migliore è il più alto, i mesi vuoti restano sottili, i riquadri sono pari', () => {
  const d = dischiAnno([0, 5, 20, 10, 20, 0, 0, 0, 0, 0, 0, 1]);
  expect(d.map(x => x.meglio).indexOf(true)).toBe(2);
  expect(d.filter(x => x.meglio)).toHaveLength(1);
  expect(d[2].h).toBeGreaterThan(d[3].h); expect(d[11].h).toBeGreaterThan(d[0].h); expect(d[0].spento).toBe(true);
  const r = { kg: 0, forza: [], record: 0, cardio: null, salita: null, mese: { nome: 'marzo' }, fila: 1, giorno: { nome: 'lunedì' } };
  const virgola = n => String(Math.round(n));
  expect(riquadriAnno(r, { virgola }).map(v => v.n)).toEqual(['Marzo', 'Lunedì']);
  expect(riquadriAnno({ ...r, kg: 12000, paragone: 'circa 2 elefanti' }, { virgola })).toHaveLength(2);
});
