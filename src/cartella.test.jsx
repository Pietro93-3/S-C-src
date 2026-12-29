import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { scriviCopia, statoCartella, copiaDelGiorno } from './lib/cartella.js';
import { AvvisoCopia } from './components/AvvisoCopia.jsx';
import { AppContext } from './store/AppContext.jsx';
import { buildBackup } from './lib/storage.js';

function cartellaFinta(iniziali = {}, { tronca } = {}) {
  const f = new Map(Object.entries(iniziali));
  const h = n => ({ kind: 'file', getFile: async () => ({ size: f.get(n).length, text: async () => f.get(n) }),
    createWritable: async () => { let t = ''; return { write: async x => { t += x; }, close: async () => { f.set(n, tronca ? t.slice(0, 3) : t); } }; } });
  return { f, getFileHandle: async n => { if (!f.has(n)) f.set(n, ''); return h(n); }, removeEntry: async n => { f.delete(n); },
    async *entries() { for (const n of [...f.keys()]) yield [n, h(n)]; } };
}
beforeEach(() => localStorage.clear()); afterEach(cleanup);
const il = (g, h = 9) => new Date(2026, 11, g, h, 5);

describe('Copia nella cartella', () => {
  it('la nuova sostituisce la vecchia, e i file degli altri non si toccano', async () => {
    const d = cartellaFinta({ 'foto.jpg': 'x'.repeat(50), 'Cassaforte di ghisa appunti.json': '{}', 'S-C copia 2026-12-28 0939.json': '{"n":1}' });
    for (let g = 1; g <= 4; g++) await scriviCopia(d, `{"n":${g}}`, il(g));
    expect([...d.f.keys()]).toEqual(['foto.jpg', 'Cassaforte di ghisa appunti.json', 'Cassaforte di ghisa 04-12-2026 ore 09.05.json']);
  });
  it('se l\'app riparte quasi vuota, la copia grande resta', async () => {
    const buona = 'Cassaforte di ghisa 01-12-2026 ore 09.05.json', d = cartellaFinta({ [buona]: 'x'.repeat(5000) });
    await scriviCopia(d, '{"n":1}', il(2)); await scriviCopia(d, '{"n":2}', il(3));
    expect([...d.f.keys()]).toEqual([buona, 'Cassaforte di ghisa 03-12-2026 ore 09.05.json']);
    await scriviCopia(d, 'y'.repeat(4000), il(4)); expect([...d.f.keys()]).toEqual(['Cassaforte di ghisa 04-12-2026 ore 09.05.json']);
  });
  it('se la scrittura si interrompe lo dice, e quella di prima resta', async () => {
    const prima = 'Cassaforte di ghisa 01-12-2026 ore 09.05.json', d = cartellaFinta({ [prima]: '{"ok":1}' }, { tronca: true });
    await expect(scriviCopia(d, '{"tanti":"dati"}', il(20))).rejects.toThrow();
    expect(d.f.get(prima)).toBe('{"ok":1}');
  });
  it('lo stato non entra nei backup, e senza cartella non succede niente', async () => {
    localStorage.setItem('sc_cartella', '{"nome":"S-C"}'); expect(JSON.stringify(buildBackup())).not.toContain('sc_cartella');
    localStorage.clear(); expect(await copiaDelGiorno()).toBeNull(); expect(statoCartella()).toBeNull();
  });
  it('se il telefono dimentica il permesso, sul diario c\'è il tasto per ridarlo', () => {
    localStorage.setItem('sc_cartella', '{"nome":"S-C","esito":"permesso"}');
    render(<AppContext.Provider value={{ sessions: {} }}><AvvisoCopia /></AppContext.Provider>);
    screen.getByText(/chiede di nuovo il permesso/); screen.getByRole('button', { name: 'Consenti' });
  });
});
