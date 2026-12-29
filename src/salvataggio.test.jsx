import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, cleanup, fireEvent, waitFor } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { copiaDaFare, statoCopia, segnaCopia, rimandaCopia, mandaFuori, proteggiDati } from './lib/salvataggio.js';
import { restoreBackup, buildBackup } from './lib/storage.js';
import { giorniPrima, oggiChiave } from './lib/dateKeys.js';

const OGGI = oggiChiave();
const fatta = { sessione: [{ nome: 'Squat', serie: [{ kg: '100', reps: '5', ts: 1 }] }], groups: [], exs: 1, sets: 1, kg: 0 };
const sedute = n => Object.fromEntries(Array.from({ length: n }, (_, i) => [giorniPrima(OGGI, i + 1), fatta]));
beforeEach(() => { cleanup(); localStorage.clear(); delete navigator.share; delete navigator.canShare; });

describe('Quando ricordare la copia', () => {
  it('mai salvato: solo dopo qualche seduta svolta', () => {
    expect(copiaDaFare(sedute(4), OGGI, {})).toBeNull();
    expect(copiaDaFare(sedute(5), OGGI, {})).toBe(Infinity);
  });
  it('dopo una settimana, o due se scelto nelle impostazioni', () => {
    expect(copiaDaFare({}, OGGI, { data: giorniPrima(OGGI, 6) })).toBeNull();
    expect(copiaDaFare({}, OGGI, { data: giorniPrima(OGGI, 7) })).toBe(7);
  });
  it('dopo due settimane, e tace una settimana se rimandato', () => {
    localStorage.setItem('pb_promemoria', '14');
    expect(copiaDaFare({}, OGGI, { data: giorniPrima(OGGI, 13) })).toBeNull();
    expect(copiaDaFare({}, OGGI, { data: giorniPrima(OGGI, 14) })).toBe(14);
    segnaCopia(giorniPrima(OGGI, 20)); rimandaCopia(OGGI);
    expect(copiaDaFare({}, giorniPrima(OGGI, -6))).toBeNull();
    expect(copiaDaFare({}, giorniPrima(OGGI, -7))).toBe(27);
  });
  it('la data riguarda il telefono: non entra nei backup e un ripristino non la tocca', () => {
    segnaCopia(OGGI);
    const b = buildBackup();
    expect(JSON.stringify(b)).not.toContain('sc_copia');
    restoreBackup(b);
    expect(statoCopia().data).toBe(OGGI);
  });
});

describe('Mandare la copia', () => {
  const soloTesto = share => ({ canShare: ({ files }) => files[0].type === 'text/plain', share });
  it('se il .json non si può condividere lo manda come testo', async () => {
    const share = vi.fn(async () => {});
    expect(await mandaFuori('{}', 'x.json', soloTesto(share))).toBe('condiviso');
    expect(share.mock.calls[0][0].files[0].name).toBe('x.txt');
    expect(statoCopia().data).toBe(OGGI);
  });
  it('un backup vecchio conta per la sua data, e non copre una copia più nuova', async () => {
    const nav = soloTesto(async () => {});
    await mandaFuori('{}', 'x.json', nav, '2026-01-10');
    expect(statoCopia().data).toBe('2026-01-10');
    await mandaFuori('{}', 'x.json', nav, '2026-01-05');
    expect(statoCopia().data).toBe('2026-01-10');
  });
  it('annullando non risulta salvato', async () => {
    const share = async () => { throw Object.assign(new Error(), { name: 'AbortError' }); };
    expect(await mandaFuori('{}', 'x.json', soloTesto(share))).toBe('annullato');
    expect(statoCopia().data).toBeUndefined();
  });
  it('chiede di proteggere i dati, e non si rompe dove non si può', async () => {
    const persist = vi.fn(async () => true);
    expect(await proteggiDati({ storage: { persisted: async () => false, persist } })).toBe(true);
    expect(await proteggiDati({})).toBe(false);
  });
});

describe('Avviso nel diario', () => {
  it('compare, salva con un tocco e sparisce', async () => {
    localStorage.setItem('pb_sessions', JSON.stringify(sedute(6)));
    navigator.canShare = () => true; navigator.share = vi.fn(async () => {});
    const { getByText, getByLabelText, queryByText } = render(<PowerbuildingAppRoot />);
    getByText('I tuoi dati sono solo su questo telefono');
    fireEvent.click(getByText('Salva'));
    await waitFor(() => getByText('Copia salvata fuori dal telefono.'));
    fireEvent.click(getByLabelText('Chiudi'));
    expect(queryByText(/Copia salvata/)).toBeNull();
    expect(statoCopia()).toEqual({ data: OGGI, rimandata: null });
  });
});
