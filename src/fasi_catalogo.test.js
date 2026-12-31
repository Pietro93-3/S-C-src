import { describe, it, expect } from 'vitest';
import { COND_WORKOUTS, schemaDi } from './data/conditioning.js';
import { SCHEMI_VERSIONI } from './data/versioniCircuiti.js';
import { versioni } from './lib/versioni.js';
import { timerDelCircuito, fasiDelCircuito } from './lib/fasiCatalogo.js';
import { tappeFasi, valida, totaleFasi, testoTotale, FASE_NOME_MAX } from './lib/fasi.js';
import { etichettaTimer } from './lib/timerDaCondizionamento.js';
import { minutiEmom, testoEsercizio } from './lib/emom.js';

const ex = (id, versione = 'classica', altro = {}) => {
  const w = COND_WORKOUTS.find(x => x.id === id), v = versioni(w).find(x => x.id === versione);
  expect(v, `${id} ${versione}`).toBeTruthy();
  return { nome: w.nome, condData: { condId: id, categoria: w.categoria, versione, versioneTesto: v.testo }, ...altro };
};
const t = (id, v, altro) => timerDelCircuito(ex(id, v, altro));

describe('Intervalli del catalogo sul cronometro a fasi', () => {
  it('ogni versione di ogni circuito dà fasi buone, coi nomi che ci stanno', () => {
    for (const w of COND_WORKOUTS) for (const v of versioni(w)) {
      const c = t(w.id, v.id); if (c.mode !== 'fasi') continue;
      expect(valida(c.cfg), `${w.id} ${v.id}`).toBe(true);
      const tappe = tappeFasi(c.cfg);
      expect(tappe.length, w.id).toBeLessThan(120);
      for (const f of tappe) expect((f.nome || '').length, `${w.id}: ${f.nome}`).toBeLessThanOrEqual(FASE_NOME_MAX);
    }
  });
  it('4×4 Norwegian dura i 40 minuti scritti, il Fartlek 38', () => {
    expect(totaleFasi(t('cai-6').cfg) / 60).toBe(40);
    expect(totaleFasi(t('cai-28').cfg) / 60).toBe(38);
    expect(testoTotale(t('cai-36', 'avanzata').cfg)).toBe("56'");
  });
  it('i giri sono quelli della versione, e quelli scelti vincono', () => {
    const g = (...a) => t(...a).cfg.blocchi[0].volte;
    expect([g('cai-32', 'base'), g('cai-32', 'avanzata'), g('cai-9'), g('cai-9', 'base')]).toEqual([15, 30, 6, 4]);
    expect(g('cai-32', 'base', { giriCircuito: 18 })).toBe(18);
    expect(t('cai-25', 'classica', { giriCircuito: 5 }).giri).toBeNull();
  });
  it('dove conta il tempo o il lavoro è libero resta il cronometro', () => {
    for (const [id, v] of [['cai-7'], ['cai-8'], ['cai-18', 'avanzata'], ['cai-28', 'alternativa'], ['cbi-1'], ['wc-7']]) expect(t(id, v).mode, id).toBe('fortime');
    expect(fasiDelCircuito({ condId: 'mio-x' })).toBeNull();
  });
});

describe('Ogni versione ha il suo schema e il suo timer', () => {
  it('gli schemi scritti corrispondono a versioni che esistono', () => {
    for (const [id, suoi] of Object.entries(SCHEMI_VERSIONI)) for (const v of Object.keys(suoi)) { ex(id, v); expect(schemaDi(ex(id, v).condData)).toBe(suoi[v]); }
  });
  it('la scala Base non ha i burpees, e il circuito a tempo dura quanto dice', () => {
    expect(schemaDi(ex('wc-2', 'base').condData).join()).not.toMatch(/burpees/i);
    expect(['classica', 'base', 'avanzata'].map(v => etichettaTimer(t('cai-15', v)))).toEqual(["AMRAP 20'", "AMRAP 15'", "AMRAP 30'"]);
  });
  it('Salite a tempo: Avanzata parte da un’ora, e la durata si sceglie', () => {
    expect([t('cai-4').cfg.capMin, t('cai-4', 'avanzata').cfg.capMin, t('cai-5', 'avanzata').cfg.capMin, t('cai-38', 'avanzata').cfg.capMin]).toEqual([30, 60, 60, 120]);
    expect(t('cai-4').durate).toEqual([30, 45, 60, 90, 120]);
    expect(t('cai-4', 'avanzata').durate).toEqual([60, 90, 120]);
  });
});

describe('EMOM: ogni esercizio nel suo minuto', () => {
  const minuti = id => { const c = t(id); return minutiEmom(c.esercizi, c.cfg.emomMinuti).map(g => g.map(testoEsercizio).join(' + ')); };
  it('minuti pari e dispari, numerati, e la corsa ogni cinque', () => {
    expect(minuti('fin-8')).toEqual(['10 Hanging Knee Raise', '30" Plank + 30" Side Plank']);
    expect(minuti('wc-16')).toEqual(['15 KB Swing', '10 Burpees', '15 Squat']);
    expect(minuti('wc-44')).toEqual(['15 Swing', '5 Clean + 5 Push Press per lato']);
    expect(minuti('wc-30')).toEqual(['5 Burpees', '5 Burpees', '5 Burpees', '5 Burpees', '5 Burpees + 400 metri corsa']);
    expect(minuti('fin-25')).toHaveLength(3);
    expect([t('fin-17').cfg.emomRounds, minuti('fin-17').length]).toEqual([6, 6]);
  });
  it('nei Tabata si sa cosa tocca', () => {
    expect(t('fin-20').esercizi.map(e => e.nome)).toEqual(['Hollow Hold', 'Bicycle Crunch']);
    expect(t('wc-10').esercizi).toHaveLength(4);
  });
});

it('i recuperi scritti nel testo si leggono anche nello schema', () => {
  const persi = COND_WORKOUTS.filter(w => /ripos|recuper/i.test(w.corpo.join(' ')) && !/ripos|recuper|\+ \d+' lento/i.test(w.schema.join(' '))).map(w => w.nome);
  // In questi il recupero è scritto in altro modo: ritorno camminando, corsa lenta, il resto del minuto, i tempi del Tabata
  expect(persi.sort()).toEqual(['100 m e swing', 'Giri brevi e dieci sprint', 'Jogging, burpees e core', 'Ripetute 800 m', 'Salita con piegamenti', 'Swing, burpees, squat a minuti', 'Tripla alla sbarra'].filter(n => persi.includes(n)));
});
