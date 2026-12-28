import { describe, it, expect } from 'vitest';
import { timerDaCondizionamento, etichettaTimer } from './lib/timerDaCondizionamento.js';
import { COND_WORKOUTS } from './data/conditioning.js';
import { FAMOUS_WODS, generateRandomWOD, wodToTimerConfig } from './data/wods.js';

const w = (nome, schema = [], corpo = []) => ({ nome, schema, corpo });

describe('Riconoscimento del formato dal testo del circuito', () => {
  it('AMRAP con durata dichiarata', () => {
    const c = timerDaCondizionamento(w('ABC CORE', ["AMRAP 10'", '10 Sit-up']));
    expect(c.mode).toBe('amrap');
    expect(c.cfg.amrapMin).toBe(10);
  });

  it('AMRAP scritto al contrario ("45 minuti AMRAP")', () => {
    const c = timerDaCondizionamento(w('TACTICAL GRINDER', ['45 minuti AMRAP', '400 metri corsa']));
    expect(c.mode).toBe('amrap');
    expect(c.cfg.amrapMin).toBe(45);
  });

  it('EMOM con durata', () => {
    const c = timerDaCondizionamento(w('CORE EMOM 12', ["Ogni minuto per 12'", '15 Sit-up']));
    expect(c.mode).toBe('emom');
    expect(c.cfg.emomRounds).toBe(12);
    expect(c.cfg.emomIntSec).toBe(60);
  });

  it('Tabata riconosciuto anche dalla notazione 20"/10"', () => {
    const c = timerDaCondizionamento(w('CORE TABATA PLUS', ['20"/10"', '8 round']));
    expect(c.mode).toBe('tabata');
    expect(c.cfg.tabRounds).toBe(8);
    expect(c.cfg.tabWorkSec).toBe(20);
    expect(c.cfg.tabRestSec).toBe(10);
  });

  it('Death by dal nome o dalla descrizione', () => {
    expect(timerDaCondizionamento(w('GC#20 — DEATH BY BURPEE')).mode).toBe('deathby');
    expect(timerDaCondizionamento(w('X', ['Ogni minuto parte un nuovo round.'])).mode).toBe('deathby');
  });

  it('senza formato dichiarato parte il cronometro, senza tetto', () => {
    const c = timerDaCondizionamento(w('GC#19 — CHIPPER', ['Completa nel minor tempo possibile.', '100 Air Squat']));
    expect(c.mode).toBe('fortime');
    expect(c.cfg.capMin).toBe(0);
  });

  it('un timer dichiarato "da 30 a 120 minuti" diventa un tetto', () => {
    const c = timerDaCondizionamento(w('PEGGY', ['Imposta un timer da 30 a 120 minuti.']));
    expect(c.mode).toBe('fortime');
    expect(c.cfg.capMin).toBe(30);
  });

  it('estrae gli esercizi con le ripetizioni dallo schema', () => {
    const c = timerDaCondizionamento(w('X', ['5 round:', '20 Sit-up · 20 Squat', 'Riposo 30"']));
    // "5 round" e "Riposo" non sono esercizi
    expect(c.esercizi).toEqual([
      { reps: 20, nome: 'Sit-up' },
      { reps: 20, nome: 'Squat' },
    ]);
  });

  it('la riga che dichiara il formato non diventa un esercizio', () => {
    const c = timerDaCondizionamento(w('GC#22', ['45 minuti AMRAP', '400 metri corsa', '20 Squat']));
    expect(c.esercizi.some(e => /AMRAP/i.test(e.nome))).toBe(false);
    // la distanza resta intera: 400 sono metri, non ripetizioni
    expect(c.esercizi).toContainEqual({ reps: null, nome: '400 metri corsa' });
    expect(c.esercizi).toContainEqual({ reps: 20, nome: 'Squat' });
  });

  it('nessun workout: nessuna configurazione inventata', () => {
    expect(timerDaCondizionamento(null)).toBeNull();
  });
});

describe('Etichetta del pulsante', () => {
  it('dice cosa parte prima di toccarlo', () => {
    expect(etichettaTimer({ mode: 'amrap', cfg: { amrapMin: 10 } })).toBe("AMRAP 10'");
    expect(etichettaTimer({ mode: 'emom', cfg: { emomRounds: 12 } })).toBe("EMOM 12'");
    expect(etichettaTimer({ mode: 'tabata', cfg: { tabRounds: 8 } })).toBe('Tabata 8×');
    expect(etichettaTimer({ mode: 'deathby', cfg: {} })).toBe('Death by');
    expect(etichettaTimer({ mode: 'fortime', cfg: { capMin: 0 } })).toBe('Cronometro');
    expect(etichettaTimer({ mode: 'fortime', cfg: { capMin: 20 } })).toBe("A tempo 20'");
  });
});

describe('Applicato al catalogo vero', () => {
  it('ogni lavoro produce una configurazione valida', () => {
    for (const wk of COND_WORKOUTS) {
      const c = timerDaCondizionamento(wk);
      expect(c, wk.nome).toBeTruthy();
      expect(['amrap', 'emom', 'tabata', 'deathby', 'fortime'], wk.nome).toContain(c.mode);
      // niente durate assurde o negative
      const durate = [c.cfg.amrapMin, c.cfg.emomRounds, c.cfg.tabRounds, c.cfg.capMin].filter(v => v != null);
      durate.forEach(v => expect(v, `${wk.nome} → ${v}`).toBeGreaterThanOrEqual(0));
      durate.forEach(v => expect(v, `${wk.nome} → ${v}`).toBeLessThanOrEqual(180));
    }
  });

  it('i formati dichiarati nei nomi vengono riconosciuti', () => {
    const perNome = (n) => timerDaCondizionamento(COND_WORKOUTS.find(w => w.nome === n));
    expect(perNome('GC#20 — DEATH BY BURPEE').mode).toBe('deathby');
    expect(perNome('CORE EMOM 12').mode).toBe('emom');
    expect(perNome('ABC CORE').mode).toBe('amrap');
  });
});

describe('Circuiti che aprivano il timer sbagliato', () => {
  const di = (id, corpo) => {
    const wk = COND_WORKOUTS.find(x => x.id === id);
    return timerDaCondizionamento({ nome: wk.nome, schema: wk.schema, corpo });
  };
  it.each([
    ['wc-6', "3 × AMRAP 5'"], ['wc-40', "AMRAP 30'"], ['wc-30', "EMOM 30'"], ['fin-1', 'Tabata 8×'],
    ['wc-9', "Parte A · AMRAP 10'"], ['wc-10', 'Parte B · Tabata 4×'], ['wc-18', "Parte B · AMRAP 3'"],
    ['cai-4', "A tempo 30'"], ['cai-38', "A tempo 30'"],
  ])('%s → %s', (id, atteso) => expect(etichettaTimer(di(id))).toBe(atteso));

  it('tempi e riposi sono quelli scritti', () => {
    expect(di('wc-6').cfg.amrapExtra).toEqual([{ rest: 60, min: 5 }, { rest: 60, min: 5 }]);
    expect(di('wc-10').cfg).toMatchObject({ tabWorkSec: 30, tabRestSec: 10 });
    expect(di('fin-1').cfg).toMatchObject({ tabRounds: 4, tabSets: 2, tabSetRest: 60 });
  });

  it('la descrizione non cambia il formato, la durata della versione sì', () => {
    for (const wk of COND_WORKOUTS) {
      const senza = di(wk.id), con = di(wk.id, [wk.corpo.join(' ')]);
      expect(con.mode, wk.id).toBe(senza.mode);
    }
    expect(di('cai-38', ['Timer 120 minuti senza pause, pesi oltre 20 kg.']).cfg.capMin).toBe(120);
  });

  it('nessuna riga di soli numeri fra gli esercizi', () => {
    for (const wk of COND_WORKOUTS) for (const e of timerDaCondizionamento(wk).esercizi)
      expect(e.nome, wk.id).toMatch(/[a-z]{2}/i);
  });

  it('la virgola fra parentesi non spezza un esercizio dei WOD', () => {
    for (const x of FAMOUS_WODS) for (const s of ['rx', 'scaled']) for (const e of wodToTimerConfig(x, s).esercizi) {
      expect((e.nome.match(/\(/g) || []).length, `${x.nome}: ${e.nome}`).toBe((e.nome.match(/\)/g) || []).length);
    }
  });

  it('un WOD generato, scelto Scaled, porta al timer i movimenti Scaled', () => {
    for (let seed = 1; seed < 40; seed++) {
      const x = generateRandomWOD(seed);
      const nomi = s => wodToTimerConfig(x, s).esercizi.map(e => `${e.reps} ${e.nome}`).join(', ');
      expect(x.scaled.startsWith(nomi('scaled')), x.scaled).toBe(true);
      expect(x.rx.startsWith(nomi('rx')), x.rx).toBe(true);
    }
  });
});
