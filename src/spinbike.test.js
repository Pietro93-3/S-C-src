import { describe, it, expect } from 'vitest';
import { COND_WORKOUTS, schemaDi } from './data/conditioning.js';
import { SCHEMI_VERSIONI } from './data/versioniCircuiti.js';
import { timerDelCircuito } from './lib/fasiCatalogo.js';
import { tappeFasi, totaleFasi, FASE_NOME_MAX } from './lib/fasi.js';
import { etichettaTimer } from './lib/timerDaCondizionamento.js';
import { bozzaCardio } from './lib/cardioCircuito.js';
import { sessioniConNomi, wodConNomi } from './lib/nomiCircuiti.js';
import { FAMOUS_WODS } from './data/wods.js';

const SPIN = COND_WORKOUTS.filter(w => w.mezzo === 'cyclette');
const ex = (w, versione = 'classica') => ({ nome: w.nome, condData: { condId: w.id, categoria: w.categoria, versione } });
const di = id => COND_WORKOUTS.find(w => w.id === id);
const minuti = (id, v) => totaleFasi(timerDelCircuito(ex(di(id), v)).cfg) / 60;

describe('Circuiti per la spinbike', () => {
  it('ognuno ha tre versioni, ognuna col suo schema e un timer che la segue', () => {
    expect(SPIN).toHaveLength(14);
    for (const w of SPIN) {
      expect(Object.keys(SCHEMI_VERSIONI[w.id]), w.id).toEqual(['base', 'avanzata']);
      const durate = ['base', 'classica', 'avanzata'].map(v => {
        const c = timerDelCircuito(ex(w, v)); expect(c.mode, `${w.id} ${v}`).not.toBe('fortime');
        if (c.mode === 'fasi') { for (const t of tappeFasi(c.cfg)) { expect((t.nome || '').length).toBeLessThanOrEqual(FASE_NOME_MAX); expect(t.sec).toBeGreaterThan(0); } return totaleFasi(c.cfg); }
        return (c.cfg.amrapMin || c.cfg.emomRounds) * 60;
      });
      expect(durate[0] < durate[1] && durate[1] < durate[2], `${w.id} ${durate}`).toBe(true);
      expect(schemaDi(ex(w, 'base').condData)).not.toEqual(w.schema);
    }
  });
  it('durano quanto dicono', () => {
    expect([minuti('cbi-7'), minuti('cbi-7', 'base'), minuti('cbi-8'), minuti('cbi-8', 'avanzata'), minuti('cbi-9'), minuti('cbi-9', 'base')]).toEqual([45, 36, 50, 80, 20, 15]);
    expect(tappeFasi(timerDelCircuito(ex(di('cai-43'))).cfg).filter(t => t.tipo === 'forte').map(t => t.sec / 60)).toEqual([1, 2, 3, 4, 3, 2, 1]);
    expect(tappeFasi(timerDelCircuito(ex(di('cai-40'))).cfg).filter(t => t.tipo === 'forte')).toHaveLength(24);
    expect(etichettaTimer(timerDelCircuito(ex(di('wc-50'))))).toBe("EMOM 24'");
  });
  it('partono dalla cyclette anche se l’ultimo CAI era di corsa', () => {
    const ieri = { '2026-12-01': { sessione: [{ ...ex(di('cai-6')), runData: { tipo: 'corsa', sec: 2400 } }] } };
    expect(bozzaCardio(ex(di('cai-42')), ieri).tipo).toBe('cyclette');
    expect(bozzaCardio(ex(di('cai-9')), ieri).tipo).toBe('corsa');
  });
});

it('il WOD che ha cambiato nome tiene i risultati', () => {
  const nuovo = FAMOUS_WODS.find(w => w.id === 'murph').nome;
  const log = { a: [{ wodId: 'murph', nome: 'X', risultato: { min: 50, sec: 0 } }] };
  expect(wodConNomi(log).a[0]).toEqual({ wodId: 'murph', nome: nuovo, risultato: { min: 50, sec: 0 } });
  expect(sessioniConNomi({ a: { sessione: [{ nome: 'X', wodData: { wodId: 'murph' } }] } }).a.sessione[0].nome).toBe(nuovo);
});
