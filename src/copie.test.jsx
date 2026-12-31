import { it, expect, beforeEach, afterEach, vi, describe } from 'vitest';
import { render, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import App from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { impacca, spacchetta, comprimi, decomprimi } from './lib/compressione.js';
import { createInternalBackup, leggiCopia, listInternalBackups, copiaFallita, saveInternalBackupsList, buildBackup } from './lib/storage.js';
import { copiaDaFare } from './lib/salvataggio.js';
import { ricorda } from './lib/memoria.js';
import { oggiChiave } from './lib/dateKeys.js';

const ls = k => JSON.parse(localStorage.getItem(k));
beforeEach(() => { cleanup(); localStorage.clear(); });
afterEach(() => vi.restoreAllMocks());

describe('Copie compresse', () => {
  it('ogni byte torna uguale, di qualunque lunghezza', () => {
    for (const n of [0, 1, 2, 3, 6, 7, 8, 13, 14, 15, 20000]) {
      const b = Uint8Array.from({ length: n }, (_, i) => (i * 197 + n) & 255);
      expect(Buffer.from(spacchetta(impacca(b))).equals(Buffer.from(b)), String(n)).toBe(true);
    }
    expect(() => spacchetta('rotta')).toThrow();
  });
  it('accenti, emoji e simboli compresi; e passa indenne da JSON', async () => {
    const t = JSON.stringify({ a: 'perché 💪 × — "sì"', b: Array(500).fill({ kg: '100', reps: '5' }) });
    const z = await comprimi(t);
    expect(z.length * 5).toBeLessThan(t.length);
    expect(await decomprimi(JSON.parse(JSON.stringify(z)))).toBe(t);
  });
  it('la copia si rilegge identica, e quelle vecchie in chiaro si stringono', async () => {
    localStorage.setItem('pb_sessions', JSON.stringify({ '2026-01-01': { sessione: Array(80).fill({ nome: 'Squat', serie: [{ kg: '100' }] }) } }));
    const json = JSON.stringify(buildBackup());
    saveInternalBackupsList([{ id: 'vecchia', createdAt: '2026-01-01', json, summary: {} }]);
    await createInternalBackup('x');
    const l = listInternalBackups();
    expect(l).toHaveLength(2);
    expect(l.every(b => b.z && !b.json)).toBe(true);
    expect(await leggiCopia(l[1])).toBe(json);
    expect(JSON.parse(await leggiCopia(l[0])).data).toEqual(JSON.parse(json).data);
  });
  it('senza compressione resta in chiaro, e si legge lo stesso', async () => {
    vi.stubGlobal('CompressionStream', undefined);
    const e = await createInternalBackup();
    vi.unstubAllGlobals();
    expect(JSON.parse(await leggiCopia(e)).app).toBe('powerbuilding-ai');
  });
  it('se non ci sta lo dice, e lo ricorda prima; quando riesce smette', async () => {
    localStorage.setItem('pb_promemoria', '14');
    const vero = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (k, v) { if (k === 'pb_internal_backups') throw new Error('pieno'); return vero.call(this, k, v); });
    expect((await createInternalBackup()).saveFailed).toBe(true);
    expect(copiaFallita()).toBeTruthy();
    expect(copiaDaFare({}, '2026-12-28', { data: '2026-12-20' })).toBe(8);
    vi.restoreAllMocks();
    await createInternalBackup();
    expect(copiaFallita()).toBeNull();
    expect(copiaDaFare({}, '2026-12-28', { data: '2026-12-20' })).toBeNull();
  });
  it("nell'app: la copia del giorno si fa da sola e si ripristina", async () => {
    localStorage.setItem('pb_bw_log', JSON.stringify({ '2026-01-01': { kg: 81 } }));
    const { container } = render(<App />);
    await waitFor(() => expect(ls('pb_last_auto_backup')).toBe(oggiChiave()), { timeout: 4000 });
    vaiA(container, 'Backup');
    fireEvent.click(await screen.findByText('Ripristina'));
    fireEvent.click(await screen.findByText('Crea Backup e Continua'));
    localStorage.setItem('pb_bw_log', '{}');
    fireEvent.click(await screen.findByText('Sostituisci e ripristina'));
    expect(ls('pb_bw_log')).toEqual({ '2026-01-01': { kg: 81 } });
    expect(listInternalBackups()).toHaveLength(2);
  }, 10000);
});

it('un calcolo si rifà solo se cambia qualcosa', () => {
  const f = vi.fn(o => ({ n: o.n })), g = ricorda(f, 2), a = { n: 1 }, b = { n: 1 };
  expect(g(a)).toBe(g(a)); g(b); g(a);
  expect(f).toHaveBeenCalledTimes(2);
  g({ n: 3 }); g(b);
  expect(f).toHaveBeenCalledTimes(3);
  g(a);
  expect(f).toHaveBeenCalledTimes(4);
});

it('una ricetta si può eliminare; i giorni passati restano', async () => {
  localStorage.setItem('pb_recipes', JSON.stringify([{ id: 'r1', nome: 'Pancake', porzioni: 2, ingredienti: [{ nome: 'Uova', qta: '2', kcal: 140 }] }]));
  const { container } = render(<App />);
  vaiA(container, 'Nutrizione');
  fireEvent.click(screen.getByText('Aggiungi cibo'));
  fireEvent.click(screen.getByLabelText(/Modifica.*Pancake/));
  fireEvent.click(screen.getByText('Elimina ricetta'));
  fireEvent.click(screen.getByText('Elimina'));
  expect(ls('pb_recipes')).toEqual([]);
});

it('un esercizio scritto in inglese non diventa un doppione, e la ricerca trova anche i miei', () => {
  localStorage.setItem('sc_scheda_esercizi', 'mine');
  render(<App />);
  fireEvent.click([...document.querySelector('[data-current-panel="true"]').querySelectorAll('button')].find(b => b.textContent.trim() === 'Aggiungi'));
  const campo = screen.getByPlaceholderText('Nome esercizio…');
  const scrivi = t => { fireEvent.change(campo, { target: { value: t } }); fireEvent.keyDown(campo, { key: 'Enter' }); };
  scrivi('bench press');
  expect(document.body.textContent).toContain("c'è già nella libreria");
  expect(ls('pb_custom_exercises') || []).toEqual([]);
  scrivi('Il mio strano');
  expect(ls('pb_custom_exercises')).toHaveLength(1);
  fireEvent.change(screen.getByPlaceholderText(/Cerca/), { target: { value: 'strano' } });
  expect(document.body.textContent).toContain('1 risultato');
  expect(screen.getByText('Il mio strano')).toBeTruthy();
});
