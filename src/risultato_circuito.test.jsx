import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { testoRisultato } from './components/RisultatoCircuito.jsx';
import { recordCircuiti } from './lib/recordCardio.js';
import { COND_WORKOUTS } from './data/conditioning.js';
import { oggiChiave, giorniPrima } from './lib/dateKeys.js';

const O = oggiChiave(), log = () => JSON.parse(localStorage.getItem('pb_timerwod_log'))[O] || [];
const semina = (condId, prima, giorno = O) => {
  const w = COND_WORKOUTS.find(x => x.id === condId);
  localStorage.setItem('pb_sessions', JSON.stringify({ [giorno]: { groups: [], exs: 1, sets: 0, kg: 0, sessione: [{ nome: w.nome, serie: [], condData: { condId, categoria: w.categoria, schema: w.schema, versioneLabel: 'Classica' } }] } }));
  if (prima) localStorage.setItem('pb_timerwod_log', JSON.stringify({ [giorniPrima(O, 7)]: [{ id: 'v', ts: 1, giri: [{ n: 1, durata: 785, completo: false }], cond: { id: condId, versione: 'Classica' }, ...prima }] }));
  return render(<PowerbuildingAppRoot />);
};
beforeEach(() => { cleanup(); localStorage.clear(); });

describe('Risultato di un circuito scritto a mano', () => {
  it('testo salvato', () => {
    expect(testoRisultato('fortime', '12', '75')).toBe('13:15');
    expect(testoRisultato('fortime', '', '')).toBeNull();
    expect(testoRisultato('amrap', '7', '12')).toBe('7 round + 12 rip');
    expect(testoRisultato('deathby', '9')).toBe('round 9');
  });

  it('a tempo: si segna, batte quello del timer, si corregge e si cancella', () => {
    const { getByText, getByLabelText, queryByText } = semina('wc-21', { mode: 'fortime', sub: 'FOR TIME', risultato: '13:05' });
    fireEvent.click(getByText('Segna il risultato'));
    fireEvent.change(getByLabelText('Minuti'), { target: { value: '12' } });
    fireEvent.change(getByLabelText('Secondi'), { target: { value: '30' } });
    fireEvent.click(getByText('Salva'));
    getByLabelText('Nuovo record: 12:30, era 13:05');
    fireEvent.click(getByLabelText('Modifica risultato: 12:30'));
    fireEvent.change(getByLabelText('Minuti'), { target: { value: '14' } });
    fireEvent.click(getByText('Salva'));
    expect(log().map(e => e.risultato)).toEqual(['14:30']);
    fireEvent.click(getByLabelText('Modifica risultato: 14:30'));
    fireEvent.click(getByText('Cancella il risultato'));
    expect(log()).toEqual([]);
    expect(queryByText('Segna il risultato')).toBeTruthy();
  });

  it('AMRAP: confrontabile col timer, e a pari giri decidono le ripetizioni', () => {
    const { getByText, getByLabelText } = semina('wc-22', { mode: 'amrap', sub: "AMRAP 45'", risultato: '7 round' });
    fireEvent.click(getByText('Segna il risultato'));
    fireEvent.change(getByLabelText('Giri interi'), { target: { value: '7' } });
    fireEvent.change(getByLabelText('Rip. in più'), { target: { value: '12' } });
    fireEvent.click(getByText('Salva'));
    getByLabelText('Nuovo record: 7 giri + 12 rip., erano 7');
  });

  it('dove non c\'è niente da battere, o è un giorno futuro, il pulsante non c\'è', () => {
    for (const id of ['cbi-1', 'cai-1', 'wc-16', 'wc-10']) {
      const { queryByText } = semina(id);
      expect(queryByText('Segna il risultato'), id).toBeNull();
      cleanup(); localStorage.clear();
    }
  });

  it('col risultato del timer non si segna due volte', () => {
    localStorage.setItem('pb_timerwod_log', JSON.stringify({ [O]: [{ id: 't', ts: 1, mode: 'fortime', sub: 'FOR TIME', risultato: '12:30', giri: [], cond: { id: 'wc-21' } }] }));
    const { queryByText } = semina('wc-21');
    expect(queryByText('Segna il risultato')).toBeNull();
    expect(recordCircuiti(JSON.parse(localStorage.getItem('pb_timerwod_log')), O)).toEqual({});
  });
});
