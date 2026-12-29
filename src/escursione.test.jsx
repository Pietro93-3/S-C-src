import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent, renderHook, act, screen } from '@testing-library/react';
import App from './App.jsx';
import { useAppState } from './store/useAppState.js';
import { normalizeCardio } from './lib/schedule.js';
import { riepilogoCardio, settimanaCardio } from './lib/statsCardio.js';
import { provePerBattiti } from './lib/battiti.js';
import { MEZZI_CIRCUITO, bozzaDi } from './data/cardio.js';
import { collectRuns } from './lib/runningStats.js';
import { raccontaAnno, paragoneSalita } from './lib/anno.js';
import { oggiChiave, giorniPrima } from './lib/dateKeys.js';

const OGGI = oggiChiave();
const log = () => JSON.parse(localStorage.getItem('pb_cardio_log'))[OGGI];
beforeEach(() => { cleanup(); localStorage.clear(); });

describe('Escursione', () => {
  it('tiene luogo e dislivello, gli altri tipi no; cifre impossibili rifiutate', () => {
    const e = { tipo: 'escursione', durataMin: '270', luogo: '  Monte Grappa ', dislivello: '850', bpm: '128' };
    expect(normalizeCardio(e)).toMatchObject({ durataMin: 270, luogo: 'Monte Grappa', dislivello: 850, bpm: 128 });
    expect(normalizeCardio({ ...e, tipo: 'corsa' })).not.toHaveProperty('luogo');
    expect(normalizeCardio({ ...e, dislivello: '85000' })).toBeNull();
    expect('luogo' in normalizeCardio({ ...e, luogo: '', dislivello: '' })).toBe(false);
    expect(MEZZI_CIRCUITO.some(t => t.id === 'escursione')).toBe(false);
  });

  it('dal diario: ore e minuti, luogo, dislivello e battiti; poi si corregge', () => {
    localStorage.setItem('pb_cardio_log', JSON.stringify({ [OGGI]: [{ id: 'x', tipo: 'escursione', durataMin: 90, durataSec: 0, intensita: 'moderata' }] }));
    render(<App />);
    fireEvent.click(screen.getByLabelText('Modifica Escursione'));
    const scrivi = (nome, v) => fireEvent.change(screen.getByLabelText(nome), { target: { value: v } });
    expect([screen.getByLabelText('Ore').value, screen.getByLabelText('Minuti').value]).toEqual(['1', '30']);
    scrivi('Ore', '4'); scrivi('Dove — opzionale', 'Monte Grappa'); scrivi('Dislivello (m)', '1250'); scrivi('Battiti medi', '128');
    fireEvent.change(screen.getByPlaceholderText('es. 8'), { target: { value: '12,5' } });
    fireEvent.click(screen.getByText('Salva modifiche'));
    expect(log()[0]).toMatchObject({ durataMin: 270, luogo: 'Monte Grappa', dislivello: 1250, distanzaKm: 12.5, bpm: 128 });
    expect(screen.getByLabelText('Modifica Escursione').textContent).toContain('Monte Grappa · 4 h 30 min · 12,5 km · 1250 m di salita · 128 battiti');
  });

  it('il dislivello si somma nei Progressi, e salire conta per i 150 minuti', () => {
    const { result: r } = renderHook(() => useAppState());
    act(() => { r.current.logCardio({ ...bozzaDi('escursione'), durataMin: '200', dislivello: '800' }, OGGI); });
    act(() => { r.current.logCardio({ ...bozzaDi('escursione'), durataMin: '100', dislivello: '450' }, OGGI); });
    expect(riepilogoCardio(r.current.cardioLog, { todayKey: OGGI }).perTipo.escursione).toMatchObject({ dislivello: 1250, sessioni: 2 });
    expect(settimanaCardio(r.current.cardioLog, { todayKey: OGGI }).fatti).toBe(300);
  });

  it('i battiti si confrontano solo nello stesso posto', () => {
    const e = (luogo, bpm) => ({ tipo: 'escursione', durataMin: 200, intensita: 'moderata', bpm, ...(luogo ? { luogo } : {}) });
    const g = provePerBattiti({ [giorniPrima(OGGI, 9)]: [e('Monte Grappa', 135)], [giorniPrima(OGGI, 5)]: [e('Pasubio', 140), e('', 120)], [OGGI]: [e('monte grappa', 128)] }, {}, OGGI);
    expect(g.map(x => [x.nome, x.prove.length])).toEqual([['Escursione, Monte Grappa', 2], ['Escursione, Pasubio', 1]]);
  });

  it('anche bici e trail; il trail non entra nei tempi di corsa', () => {
    const { result: r } = renderHook(() => useAppState());
    const fai = x => act(() => { r.current.logCardio({ durataMin: '90', distanzaKm: '14', luogo: 'Colli', dislivello: '600', ...x }, OGGI); });
    fai({ tipo: 'trail' }); fai({ tipo: 'bici' }); fai({ tipo: 'corsa' });
    expect(r.current.cardioLog[OGGI].map(e => e.dislivello)).toEqual([600, 600, undefined]);
    expect(collectRuns(r.current.cardioLog, {})).toHaveLength(1);
    expect(MEZZI_CIRCUITO.map(t => t.id)).toContain('bici');
    // la bici senza posto e senza salita si confronta come prima, con la salita no
    const b = x => ({ tipo: 'bici', durataMin: 60, intensita: 'facile', bpm: 130, ...x });
    expect(provePerBattiti({ [OGGI]: [b(), b({ dislivello: 500 }), b({ luogo: 'Colli', dislivello: 500 })] }, {}, OGGI).map(g => g.nome).sort()).toEqual(['Bici facile', 'Bici, Colli']);
  });

  it('"Il tuo anno" somma i metri e trova la salita più lunga', () => {
    const e = (tipo, dislivello, luogo) => ({ tipo, durataMin: 120, intensita: 'moderata', dislivello, luogo });
    const cardioLog = { '2026-05-02': [e('escursione', 1250, 'Monte Grappa'), e('bici', 900)], '2026-06-02': [e('trail', 3000, 'Pasubio')], '2025-06-02': [e('bici', 5000)] };
    const { salita } = raccontaAnno({ anno: 2026, cardioLog, oggi: '2026-12-29' });
    expect(salita).toMatchObject({ metri: 5150, paragone: 'più dell\'altezza del Monte Bianco', top: { luogo: 'Pasubio', metri: 3000 } });
    expect(salita.tipi.map(t => t.label)).toEqual(['Trail', 'Escursione', 'Bici']);
    expect(paragoneSalita(17700)).toBe("2 volte l'altezza dell'Everest");
    expect(raccontaAnno({ anno: 2026, cardioLog: { '2026-05-02': [e('bici')] }, oggi: '2026-12-29' }).salita).toBeNull();
  });
});
