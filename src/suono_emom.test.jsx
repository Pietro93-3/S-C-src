import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, act } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { bottoneSezione } from './testUtils/naviga.js';
import { minutiEmom, daMinuti, insieme } from './lib/emom.js';
import { creaCircuito, comeWorkout, firmaProva } from './lib/mieiCircuiti.js';
import { setTimerSession, getTimerSession } from './lib/timerStore.js';
import { STILI, impostaStileSuono, impostaVolumeTimer, sbloccaAudio, segnala } from './lib/suonoTimer.js';

const nomi = m => m.map(g => g.map(e => e.nome).join('+'));
const A = { nome: 'Pull-up', reps: 2 }, B = { nome: 'Squat', reps: 3 }, C = { nome: 'Sit-up', reps: 5 };

describe('Minuti di un EMOM', () => {
  it('insieme, a rotazione, e con un minuto di riposo', () => {
    expect(nomi(minutiEmom(insieme([A, B, C])))).toEqual(['Pull-up+Squat+Sit-up']);
    expect(nomi(minutiEmom([A, B, C]))).toEqual(['Pull-up', 'Squat', 'Sit-up']);
    const d = daMinuti([[A, B], [], [C]]);
    expect(nomi(minutiEmom(d.esercizi, d.emomMinuti))).toEqual(['Pull-up+Squat', '', 'Sit-up']);
    expect(nomi(minutiEmom(daMinuti([[A], []]).esercizi, 2))).toEqual(['Pull-up', '']);
    expect(minutiEmom([], 0)).toEqual([]);
  });
  it('nel diario si legge minuto per minuto, e spostare un esercizio cambia la prova', () => {
    const c = m => { const d = daMinuti(m); return creaCircuito({ nome: 'x', mode: 'emom', cfg: { emomRounds: 9, emomIntSec: 60, emomMinuti: d.emomMinuti }, esercizi: d.esercizi }); };
    expect(comeWorkout(c([[A, B, C]])).schema).toEqual(["Ogni 1' × 9", '2 Pull-up', '3 Squat', '5 Sit-up']);
    expect(comeWorkout(c([[A, B], [C], []])).schema.slice(1)).toEqual(['Minuto 1: 2 Pull-up + 3 Squat', 'Minuto 2: 5 Sit-up', 'Minuto 3: riposo']);
    expect(firmaProva(c([[A, B]]))).not.toBe(firmaProva(c([[A], [B]])));
  });
});

describe('Suoni', () => {
  let note;
  beforeEach(() => {
    note = 0;
    const par = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
    const nodo = () => ({ frequency: par(), gain: par(), connect() {}, start() { note++; }, stop() {} });
    window.AudioContext = class { state = 'running'; currentTime = 0; destination = {}; createOscillator = nodo; createGain = nodo; };
    sbloccaAudio(); impostaVolumeTimer(0.5);
  });
  afterEach(() => { impostaStileSuono('bip'); impostaVolumeTimer(0.5); delete window.speechSynthesis; delete window.SpeechSynthesisUtterance; });

  it('ogni stile sa dire ogni cosa, e a volume zero tace', () => {
    for (const s of STILI) for (const e of ['conta', 'via', 'riposo', 'fine', 'meta', 'recupero']) {
      impostaStileSuono(s.id); note = 0;
      expect(segnala(e, 2), `${s.id} ${e}`).toBe(true);
      expect(note).toBeGreaterThan(0);
    }
    impostaVolumeTimer(0); note = 0;
    expect(segnala('via')).toBe(false);
    expect(note).toBe(0);
  });
  it('la voce parla italiano; se sul telefono non c\'è, restano i bip', () => {
    const detti = []; let voci = [{ lang: 'it-IT' }];
    window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
    window.speechSynthesis = { cancel() {}, speak: u => detti.push(u.text), getVoices: () => voci };
    impostaStileSuono('voce');
    segnala('conta', 3); segnala('via'); segnala('meta'); segnala('recupero');
    expect(detti).toEqual(['tre', 'Via!', 'Recupero finito']);
    voci = [{ lang: 'en-US' }]; note = 0;
    expect(segnala('riposo')).toBe(true);
    expect(detti).toHaveLength(3);
    expect(note).toBeGreaterThan(0);
  });
});

describe('Nel Timer', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); act(() => setTimerSession(null)); });
  afterEach(() => { act(() => setTimerSession(null)); impostaStileSuono('bip'); });
  it('EMOM con più esercizi nello stesso minuto, e un secondo minuto diverso', () => {
    const { container, getByText, getByLabelText, queryByText } = render(<PowerbuildingAppRoot />);
    fireEvent.click(bottoneSezione(container, 'Timer'));
    fireEvent.click(getByText('EMOM'));
    fireEvent.click(getByText('+ Esercizi'));
    const metti = (dove, reps, nome) => {
      fireEvent.change(getByLabelText(`Ripetizioni${dove}`), { target: { value: reps } });
      fireEvent.change(getByLabelText(`Esercizio${dove}`), { target: { value: nome } });
      fireEvent.click(getByLabelText(`Aggiungi esercizio${dove}`));
    };
    metti('', '2', 'Pull-up'); metti('', '3', 'Air Squat');
    fireEvent.click(getByText('+ Aggiungi un minuto diverso'));
    metti(', minuto 2', '5', 'Sit-up');
    fireEvent.click(getByText('Avvia il timer'));
    expect(getTimerSession().esercizi.map(e => e.min)).toEqual([1, 1, 2]);
    act(() => setTimerSession(s => ({ ...s, startTs: Date.now() - 5000 })));
    getByText('2 × Pull-up'); getByText('3 × Air Squat'); getByText('poi: 5 × Sit-up');
    act(() => setTimerSession(s => ({ ...s, startTs: Date.now() - 65000 })));
    getByText('5 × Sit-up');
    expect(queryByText('2 × Pull-up')).toBeNull();
  });
  it('la scelta del suono resta', () => {
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    fireEvent.click(bottoneSezione(container, 'Timer'));
    fireEvent.click(getByText('Suoni'));
    fireEvent.click(getByText('Suono'));
    fireEvent.click(getByText('Campana'));
    fireEvent.click(getByText('Fatto'));
    expect(JSON.parse(localStorage.getItem('pb_timer_suono'))).toBe('campana');
  });
  it('un tocco solo per partire, e a lavoro iniziato chiudere o ricominciare chiede', () => {
    const { container, getByText, getByLabelText, queryByRole } = render(<PowerbuildingAppRoot />);
    fireEvent.click(bottoneSezione(container, 'Timer'));
    fireEvent.click(getByText('Avvia il timer'));
    expect(getTimerSession().startTs).toBeGreaterThan(Date.now());   // sta già contando la preparazione
    fireEvent.click(getByLabelText('Chiudi timer'));
    expect(getTimerSession()).toBeNull();                            // non è ancora partito: niente da perdere
    fireEvent.click(getByText('Avvia il timer'));
    act(() => setTimerSession(s => ({ ...s, startTs: Date.now() - 90500, marks: [40, 80] })));
    fireEvent.click(getByLabelText('Chiudi timer'));
    expect(queryByRole('dialog').textContent).toMatch(/Perdi 1:30 e 2 round/);
    fireEvent.click(getByText('Torna al timer'));
    expect(getTimerSession().marks).toHaveLength(2);
    fireEvent.click(getByLabelText('Ricomincia'));
    fireEvent.click(getByText('Ricomincia'));
    expect(getTimerSession()).toMatchObject({ startTs: null, marks: [] });
  });
});
