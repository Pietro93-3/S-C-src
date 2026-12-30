// Un protocollo messo in calendario per il mese dopo segue i massimali finché non comincia.
import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { massimaliSaliti } from './lib/carichiInAttesa.js';
import { giorniPrima, oggiChiave } from './lib/dateKeys.js';

const legge = k => JSON.parse(localStorage.getItem(k)), scrive = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const tocca = t => { const b = [...document.querySelectorAll('button')].find(x => (x.getAttribute('aria-label') || x.textContent.trim()).startsWith(t)); if (!b) throw new Error(`manca "${t}"`); fireEvent.click(b); };
const svolto = (nome, kg, reps) => ({ fatta: true, sessione: [{ nome, serie: [{ _id: 'x', kg: String(kg), reps: String(reps), ts: 1, eseguita: true }] }] });
const fra = n => giorniPrima(oggiChiave(), -n);

describe('Protocollo non ancora cominciato', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); });
  const sue = () => Object.entries(legge('pb_sessions')).filter(([, s]) => s.protocolloId === 'p').sort();
  const kg = (nome = 'Squat') => sue().map(([, s]) => s.sessione.find(e => e.nome === nome).serie.map(x => x.kg));
  const riapri = () => { cleanup(); return render(<PowerbuildingAppRoot />).container; };
  const avvia = p => {
    scrive('pb_miei_protocolli', [p]); scrive('pb_profile', { weight: 64, squat1rm: 100, bench1rm: 80 });
    vaiA(riapri(), 'Protocolli'); tocca('Metti in calendario');
    tocca('Avvia');
    // si sposta tutto fra un mese, come scegliendo la data
    const s = legge('pb_sessions');
    const nuove = Object.fromEntries(Object.entries(s).map(([k, v]) => [giorniPrima(k, -28), v]));
    scrive('pb_sessions', nuove);
  };
  const E = (nome, x) => ({ nome, metodo: 'pct', serie: 2, reps: '8', pct: 70, passo: 5, ...x });
  const p = { id: 'p', nome: 'P', settimane: 2, sedute: [{ nome: 'A', esercizi: [E('Squat'), E('Panca Piana', { metodo: '531' })] }], calendario: { giorni: ['Lun'], ordine: null, n: 1 } };

  it('i kg salgono coi massimali, quelli scritti a mano restano', () => {
    avvia(p);
    expect(kg()).toEqual([['70', '70'], ['75', '75']]);
    const s = legge('pb_sessions'), [k1] = sue()[0];
    s[k1].sessione[0].serie[1].kg = '50';
    s[oggiChiave()] = svolto('Squat', 120, 1);
    scrive('pb_sessions', s);
    const c = riapri(), panca = kg('Panca Piana');
    const nuovo = kg();
    expect(Number(nuovo[0][0])).toBeGreaterThan(83); expect(nuovo[0][1]).toBe('50');
    expect(Number(nuovo[1][0])).toBeGreaterThan(89);
    vaiA(c, 'Protocolli'); expect(document.body.textContent).toContain('i kg si alzano da soli');
    // anche il Training Max del 5/3/1
    const t = legge('pb_sessions'); t[oggiChiave()].sessione.push(...svolto('Panca Piana', 100, 1).sessione); scrive('pb_sessions', t);
    riapri(); expect(Number(kg('Panca Piana')[0][0])).toBeGreaterThan(Number(panca[0][0]));
    // un massimale che scade non li abbassa
    const u = legge('pb_sessions'); delete u[oggiChiave()]; scrive('pb_sessions', u); riapri();
    expect(kg()).toEqual(nuovo);
  });
  it('cominciato, resta fermo', () => {
    avvia(p);
    const s = legge('pb_sessions'), [k1] = sue()[0];
    s[k1].sessione[0].serie[0] = { ...s[k1].sessione[0].serie[0], ts: 1, eseguita: true }; s[oggiChiave()] = svolto('Squat', 120, 1);
    scrive('pb_sessions', s); riapri();
    expect(kg()).toEqual([['70', '70'], ['75', '75']]);
  });
  it('vale anche per quelli a settimane', () => {
    const v = (pct) => ({ t: 'es', nome: 'Squat', metodo: 'pct', serie: 2, reps: '8', pct, passo: 0, sett: 1 }), sett = pct => Array.from({ length: 7 }, () => [v(pct)]);
    avvia({ id: 'p', nome: 'P', piano: [sett(70), sett(80)] });
    expect(kg().at(-1)).toEqual(['80', '80']);
    const s = legge('pb_sessions'); s[fra(0)] = svolto('Squat', 120, 1); scrive('pb_sessions', s); riapri();
    expect(Number(kg().at(-1)[0])).toBeGreaterThan(95);
  });
  it('solo in su, e il Training Max non scende', () => {
    expect(massimaliSaliti({ squat: 100 }, { squat: 90 })).toBeNull();
    expect(massimaliSaliti({ squat: 100, squat_tm: 95, bench: 80 }, { squat: 102, squat_tm: 91.8, bench: 70 })).toEqual({ squat: 102, squat_tm: 95, bench: 80 });
  });
});
