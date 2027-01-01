import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, act } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { vaiA, bottoneSezione } from './testUtils/naviga.js';
import { creaCircuito, riassunto, firmaProva, comeWorkout } from './lib/mieiCircuiti.js';
import { stessaProva, confrontabile } from './lib/recordCardio.js';
import { eAfterburner } from './lib/afterburner.js';
import { siRegistraComeCardio } from './lib/cardioCircuito.js';
import { setTimerSession } from './lib/timerStore.js';
import { oggiChiave } from './lib/dateKeys.js';

const O = oggiChiave(), ls = k => JSON.parse(localStorage.getItem(k));
const TAB = { tabWorkSec: 20, tabRestSec: 10, tabRounds: 8, tabSets: 1, tabSetRest: 60 };
const tab = (altro = {}) => creaCircuito({ nome: 'Tabata KB', mode: 'tabata', cfg: { ...TAB, amrapMin: 12, prepSec: 5 }, esercizi: [{ nome: 'Burpees', reps: 10 }], cardio: 'intensa', ...altro });

describe('Circuito mio: dati', () => {
  it('tiene solo i tempi del suo formato e li racconta', () => {
    const c = tab();
    expect(c.cfg).toEqual(TAB);
    expect(riassunto(c)).toBe('Tabata 8 × 20/10');
    expect(riassunto({ mode: 'emom', cfg: { emomRounds: 12, emomIntSec: 90, emomSets: 2 } })).toBe(`Ogni 1'30" × 12 × 2 set`);
    expect(riassunto({ mode: 'fortime', cfg: { capMin: 0 } })).toBe('A tempo');
    expect(comeWorkout(c).schema).toEqual(['Tabata 8 × 20/10', '10 Burpees']);
  });
  it('cambiare tempi o esercizi cambia la prova, il nome no', () => {
    const c = tab({ mode: 'amrap', cfg: { amrapMin: 15 } });
    expect(firmaProva({ ...c, nome: 'Altro' })).toBe(firmaProva(c));
    expect(firmaProva({ ...c, cfg: { amrapMin: 20 } })).not.toBe(firmaProva(c));
    const e = x => ({ mode: 'amrap', sub: "AMRAP 15'", cond: { id: c.id, mio: comeWorkout(x).mio } });
    expect(stessaProva(e(c), e(c))).toBe(true);
    expect(stessaProva(e(c), e({ ...c, esercizi: [] }))).toBe(false);
    expect(confrontabile({ mode: 'fortime', cond: { id: c.id } })).toBe(true);
  });
  it('un nome qualsiasi non lo fa scambiare per altro; il cardio lo decide lui', () => {
    const ex = c => { const w = comeWorkout(c); return { nome: c.nome, condData: { condId: w.id, categoria: 'mio', mio: w.mio } }; };
    expect(eAfterburner(ex(tab({ nome: 'Afterburner corto' })))).toBe(false);
    expect(siRegistraComeCardio(ex(tab()))).toBe(true);
    expect(siRegistraComeCardio(ex(tab({ cardio: null })))).toBe(false);
  });
});

describe('Circuito mio: nell\'app', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); act(() => setTimerSession(null)); });
  afterEach(() => { act(() => setTimerSession(null)); vi.useRealTimers(); });
  const semina = c => localStorage.setItem('pb_miei_circuiti', JSON.stringify([c]));

  it('si crea da Condizionamento, si mette in diario, si modifica e si elimina', () => {
    const { container, getByText, getByLabelText, getByPlaceholderText, queryByText, getAllByText } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Condizionamento');
    fireEvent.click([...document.body.querySelectorAll('button[aria-expanded="false"]')].find(x => x.textContent.startsWith('I miei')));
    fireEvent.click(getByText('+ Crea circuito'));
    fireEvent.click(getByText('Circuito con esercizi'));
    fireEvent.click(getByText('EMOM'));
    fireEvent.change(getByPlaceholderText('es. Pull-up'), { target: { value: 'Swing' } });
    fireEvent.keyDown(getByPlaceholderText('es. Pull-up'), { key: 'Enter' });
    fireEvent.click(getByText('Continua'));
    expect(getByText('Salva').disabled).toBe(true);
    fireEvent.change(getByLabelText('Nome'), { target: { value: 'EMOM garage' } });
    fireEvent.click(getByText('No'));
    fireEvent.click(getByText('Salva'));
    expect(ls('pb_miei_circuiti')[0]).toMatchObject({ nome: 'EMOM garage', mode: 'emom', cardio: null, esercizi: [{ nome: 'Swing' }] });
    expect(ls('pb_timer_cfg')).toBeNull();          // le impostazioni del Timer non si toccano

    fireEvent.click(getByText('EMOM garage'));
    fireEvent.click(getByText('Modifica'));
    getByText('EMOM garage');
    fireEvent.click(getByText('AMRAP'));
    fireEvent.click(getByText('Continua'));
    fireEvent.click(getByText('Salva'));
    expect(ls('pb_miei_circuiti')).toHaveLength(1);
    expect(ls('pb_miei_circuiti')[0].mode).toBe('amrap');

    fireEvent.click(getByText('EMOM garage'));
    fireEvent.click(getByText('+ Aggiungi al diario'));
    expect(ls('pb_sessions')[O].sessione[0]).toMatchObject({ nome: 'EMOM garage', condData: { categoria: 'mio', mio: { timer: { mode: 'amrap' } } } });
    getByLabelText("AMRAP 12'"); getByText('Segna il risultato');

    vaiA(container, 'Condizionamento');
    fireEvent.click(getAllByText('EMOM garage').at(-1));
    fireEvent.click(getByText('Elimina circuito'));
    fireEvent.click(getByText('Elimina'));
    expect(ls('pb_miei_circuiti')).toEqual([]);
    expect(ls('pb_sessions')[O].sessione).toHaveLength(1);
    expect(queryByText('EMOM garage')).toBeNull();
  });

  it('dal Timer: finito, entra nel diario come svolto, coi minuti del cardio', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    semina(tab());
    const { container, getByText } = render(<PowerbuildingAppRoot />);
    fireEvent.click(bottoneSezione(container, 'Timer'));
    fireEvent.click(getByText('I miei circuiti'));
    fireEvent.click(getByText('Tabata KB'));
    act(() => setTimerSession(s => ({ ...s, startTs: Date.now() })));
    act(() => { vi.advanceTimersByTime(260 * 1000); });
    fireEvent.click(getByText('Salva nel diario'));
    const ex = ls('pb_sessions')[O].sessione;
    expect(ex).toHaveLength(1);
    expect(ex[0]).toMatchObject({ nome: 'Tabata KB', fatto: true, runData: { tipo: 'altro', intensita: 'intensa', km: null } });
    expect(ex[0].runData.sec).toBeGreaterThanOrEqual(230);
    expect(ex[0].runData.sec).toBeLessThanOrEqual(240);
    expect(ls('pb_timerwod_log')[O][0].cond.id).toMatch(/^mio-/);
  });
});
