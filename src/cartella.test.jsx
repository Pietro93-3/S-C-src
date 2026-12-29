import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { scriviCopia, daTogliere, GIORNI_TENUTI, statoCartella, copiaDelGiorno } from './lib/cartella.js';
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
  it('tiene l\'ultima di ogni giorno per sette giorni e non tocca i file degli altri', async () => {
    const d = cartellaFinta({ 'foto.jpg': 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx', 'S-C appunti.json': '{}' });
    for (let g = 1; g <= 12; g++) { await scriviCopia(d, `{"n":${g + 10}}`, il(g)); await scriviCopia(d, `{"n":${g + 10}}`, il(g, 20)); }
    const mie = [...d.f.keys()].filter(n => n.startsWith('S-C copia'));
    expect(mie.filter(n => n.endsWith(' 2005.json'))).toHaveLength(GIORNI_TENUTI);
    expect(mie).toContain('S-C copia 2026-12-12 2005.json'); expect(mie).not.toContain('S-C copia 2026-12-05 2005.json');
    expect(d.f.has('foto.jpg') && d.f.has('S-C appunti.json')).toBe(true);
  });
  it('la copia più pesante non si butta mai, anche se è vecchia', () => {
    const c = Array.from({ length: 9 }, (_, i) => ({ nome: `c${9 - i}`, giorno: `g${9 - i}`, peso: i === 8 ? 5000 : 10 }));
    expect(daTogliere(c)).toEqual(['c2']);
  });
  it('se la scrittura si interrompe lo dice, e le copie di prima restano', async () => {
    const buone = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`S-C copia 2026-12-0${i + 1} 0900.json`, '{"ok":1}']));
    const d = cartellaFinta(buone, { tronca: true });
    await expect(scriviCopia(d, '{"tanti":"dati"}', il(20))).rejects.toThrow();
    for (const n in buone) expect(d.f.get(n)).toBe('{"ok":1}');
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
