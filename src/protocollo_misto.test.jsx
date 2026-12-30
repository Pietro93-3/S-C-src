import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { compilaProtocollo } from './lib/metodi.js';
import { buildSessioneProtocollo } from './lib/schedule.js';
import { sedutaToccata, sedutaFatta } from './lib/progressoProtocollo.js';
import { creaLink, leggiLink, pacchettoProtocollo } from './lib/condividi.js';

const aft = { tipo: 'cyclette', min: 40, n: 4, sec: 30, riposo: 90 };
const p = { id: 'p', nome: 'Misto', settimane: 3, sedute: [{ nome: 'A', esercizi: [
  { nome: 'Squat', metodo: 'pct', serie: 3, reps: '5', pct: 70, passo: 2.5 },
  { t: 'circ', id: 'cbi-4', v: 'classica', aft, piuMin: 5 },
  { t: 'cardio', tipo: 'corsa', durataMin: 30, distanzaKm: 5, intensita: 'facile', piuMin: 10 },
] }] };

describe('Circuiti e cardio in un protocollo a sedute', () => {
  it('in diario coi minuti che salgono ogni settimana', () => {
    const c = compilaProtocollo(p), s = [0, 2].map(w => buildSessioneProtocollo(c, 0, w, { squat: 100 }, 70));
    expect(s[0].sessione.map(e => e.nome)).toEqual(['Squat', expect.stringMatching(/afterburner/i), 'Corsa']);
    expect(s[0].sessione[1].aft).toEqual(aft);
    expect(s[0].sessione[2].previsto).toEqual({ tipo: 'corsa', durataMin: 30, distanzaKm: 5, intensita: 'facile' });
    expect(s[1].sessione[0].serie[0].kg).toBe('75');
    expect(s[1].sessione[1].aft.min).toBe(50);
    expect(s[1].sessione[2].previsto.durataMin).toBe(50);
    expect(s.some(sedutaToccata) || s.some(sedutaFatta)).toBe(false);
    expect(s[1].sessione.every(e => e.fromProtocol && e.settimana === 2)).toBe(true);
  });
  it('si manda con un link', async () => {
    const r = await leggiLink(await creaLink(pacchettoProtocollo(p).dati, 'https://x/'));
    expect(r.protocollo.sedute).toEqual(p.sedute);
  });
});

describe('Nell\'app', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); });
  const tocca = t => { const b = [...document.querySelectorAll('button')].find(x => (x.getAttribute('aria-label') || x.textContent.trim()).startsWith(t)); if (!b) throw new Error(`manca "${t}"`); fireEvent.click(b); };
  it('un protocollo di solo cardio si crea e va in calendario', () => {
    const { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Protocolli');
    tocca('Crea protocollo'); tocca('Cardio: aggiungi'); tocca('Cyclette');
    tocca('Più aumento minuti');
    expect(document.body.textContent).toContain('30 → 31 → 32');
    tocca('Metti in calendario'); tocca('Avvia');
    const s = Object.values(JSON.parse(localStorage.getItem('pb_sessions')));
    expect(s.length).toBeGreaterThan(4);
    expect(s.map(x => x.sessione[0].previsto.durataMin)).toContain(32);
  });
});
