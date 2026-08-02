import { describe, it, expect } from 'vitest';
import { buildSessioneProtocollo } from './lib/schedule.js';

// ── Minimal protocol stubs ────────────────────────────────────────────────────
const stdProto = {
  id: 'test', settimane: 2,
  giorni: [{
    nome: 'G1',
    esercizi: [{
      nome: 'Panca Piana',
      lift: 'bench',
      recupero: "2'",
      tipo: 'standard',
      settimane: [
        [{ serie: 2, reps: '6-8' }, { serie: 1, reps: '8-10' }],
        [{ serie: 3, reps: '6-8' }],
      ],
    }],
  }],
};

const pctP3Proto = {
  id: 'test3', settimane: 2,
  giorni: [{
    nome: 'G1',
    esercizi: [{
      nome: 'Squat',
      lift: 'squat',
      recupero: "3'",
      tipo: 'percentuale_p3',
      settimane: [
        { blocco: 'p3', serie: 5, reps: 4, pct: 80, rec: "3'" },
        { blocco: 'deload', serie: 2, reps: '6-8', pct: null, rec: "3'" },
      ],
    }],
  }],
};

const supersetProto = {
  id: 'testss', settimane: 1,
  giorni: [{
    nome: 'G1',
    esercizi: [{
      nome: 'Superset: Lat Machine + Pulley Basso',
      lift: null,
      recupero: "1'",
      tipo: 'standard',
      settimane: [[{ serie: 3, reps: '10-12' }]],
    }],
  }],
};

const supersetMultiProto = {
  id: 'testss2', settimane: 1,
  giorni: [{
    nome: 'G1',
    esercizi: [{
      nome: 'Superset: French press bil + curl bil + pushdown',
      lift: null,
      recupero: "1'",
      tipo: 'standard',
      settimane: [[{ serie: 3, reps: '6-10' }]],
    }],
  }],
};

// ── REGOLA 1: standard ────────────────────────────────────────────────────────
describe('REGOLA 1 — esercizi standard', () => {
  it('conserva serie/reps/recupero nel commento', () => {
    const sess = buildSessioneProtocollo(stdProto, 0, 0);
    const ex = sess.sessione[0];
    expect(ex.commento).toContain('Serie: 2x6-8;1x8-10');
    expect(ex.commento).toContain("Recupero: 2'");
  });

  it('reps delle serie è "-" (segnaposto)', () => {
    const sess = buildSessioneProtocollo(stdProto, 0, 0);
    sess.sessione[0].serie.forEach(s => {
      expect(s.reps).toBe('-');
    });
  });

  it('numero corretto di serie', () => {
    // settimana 0: [{serie:2, reps:"6-8"},{serie:1, reps:"8-10"}] = 3 serie totali
    const sess = buildSessioneProtocollo(stdProto, 0, 0);
    expect(sess.sessione[0].serie).toHaveLength(3);
  });

  it('settimana diversa → commento aggiornato', () => {
    const sess = buildSessioneProtocollo(stdProto, 0, 1);
    const ex = sess.sessione[0];
    expect(ex.commento).toContain('3x6-8');
  });
});

// ── REGOLA 2: percentuale_p3 ─────────────────────────────────────────────────
describe('REGOLA 2 — esercizi con percentuale (P3)', () => {
  it('commento contiene metodo, percentuale', () => {
    const sess = buildSessioneProtocollo(pctP3Proto, 0, 0);
    const ex = sess.sessione[0];
    expect(ex.commento).toContain('80%');
    expect(ex.commento).toContain('Percentuale:');
    expect(ex.commento).toContain('Metodo:');
  });

  it('kg calcolato correttamente quando RM disponibile', () => {
    const rms = { squat: 180 };
    const sess = buildSessioneProtocollo(pctP3Proto, 0, 0, rms);
    const serie = sess.sessione[0].serie;
    // 80% di 180 = 144 kg
    expect(serie[0].kg).toBe('144');
  });

  it('kg vuoto se RM non disponibile', () => {
    const sess = buildSessioneProtocollo(pctP3Proto, 0, 0, {});
    sess.sessione[0].serie.forEach(s => {
      expect(s.kg).toBe('');
    });
  });

  it('commento contiene RM quando disponibile', () => {
    const rms = { squat: 180 };
    const sess = buildSessioneProtocollo(pctP3Proto, 0, 0, rms);
    expect(sess.sessione[0].commento).toContain('RM: 180 kg');
  });

  it('commento senza RM quando non disponibile', () => {
    const sess = buildSessioneProtocollo(pctP3Proto, 0, 0, {});
    expect(sess.sessione[0].commento).not.toContain('RM:');
  });

  it('deload: pct null → nessun kg calcolato, nota deload', () => {
    const rms = { squat: 180 };
    const sess = buildSessioneProtocollo(pctP3Proto, 0, 1, rms);
    // settimana 1 = deload (pct null)
    sess.sessione[0].serie.forEach(s => {
      expect(s.kg).toBe('');
      expect(s.note).toBe('deload');
    });
  });

  it('arrotonda kg a 0.5', () => {
    // 80% di 183 = 146.4 → 146.5
    const rms = { squat: 183 };
    const sess = buildSessioneProtocollo(pctP3Proto, 0, 0, rms);
    expect(sess.sessione[0].serie[0].kg).toBe('146.5');
  });
});

// ── REGOLA 3/4: superset ─────────────────────────────────────────────────────
describe('REGOLA 3/4 — superset', () => {
  it('superset 2 esercizi → 2 esercizi distinti in sessione', () => {
    const sess = buildSessioneProtocollo(supersetProto, 0, 0);
    expect(sess.sessione).toHaveLength(2);
    expect(sess.sessione[0].nome).toBe('Lat Machine');
    expect(sess.sessione[1].nome).toBe('Pulley Basso');
  });

  it('entrambi hanno supersetId uguale', () => {
    const sess = buildSessioneProtocollo(supersetProto, 0, 0);
    expect(sess.sessione[0].supersetId).toBeDefined();
    expect(sess.sessione[0].supersetId).toBe(sess.sessione[1].supersetId);
  });

  it('primo esercizio ha superset:true, secondo superset:false', () => {
    const sess = buildSessioneProtocollo(supersetProto, 0, 0);
    expect(sess.sessione[0].superset).toBe(true);
    expect(sess.sessione[1].superset).toBe(false);
  });

  it('superset multiplo (A+B+C) → 3 esercizi distinti', () => {
    const sess = buildSessioneProtocollo(supersetMultiProto, 0, 0);
    expect(sess.sessione).toHaveLength(3);
    expect(sess.sessione[0].nome).toBe('French press bil');
    expect(sess.sessione[1].nome).toBe('curl bil');
    expect(sess.sessione[2].nome).toBe('pushdown');
  });

  it('tutti nel superset multiplo hanno lo stesso supersetId', () => {
    const sess = buildSessioneProtocollo(supersetMultiProto, 0, 0);
    const ids = sess.sessione.map(e => e.supersetId);
    expect(ids[0]).toBe(ids[1]);
    expect(ids[1]).toBe(ids[2]);
  });

  it('ogni esercizio superset ha le stesse serie originali', () => {
    const sess = buildSessioneProtocollo(supersetProto, 0, 0);
    // 3 serie (3x10-12)
    expect(sess.sessione[0].serie).toHaveLength(3);
    expect(sess.sessione[1].serie).toHaveLength(3);
  });

  it('superset: serie con reps "-" e commento con serie originale', () => {
    const sess = buildSessioneProtocollo(supersetProto, 0, 0);
    sess.sessione.forEach(ex => {
      expect(ex.serie[0].reps).toBe('-');
      expect(ex.commento).toContain('3x10-12');
    });
  });
});

// ── REGOLA 5: conservazione ────────────────────────────────────────────────────
describe('REGOLA 5 — conservazione dati', () => {
  it('exs conta esercizi espansi (superset espanso)', () => {
    const sess = buildSessioneProtocollo(supersetProto, 0, 0);
    expect(sess.exs).toBe(2);
  });

  it('recupero sempre presente', () => {
    const sess = buildSessioneProtocollo(stdProto, 0, 0);
    expect(sess.sessione[0].recupero).toBe("2'");
  });

  it('pct salvato nelle serie P3', () => {
    const sess = buildSessioneProtocollo(pctP3Proto, 0, 0);
    sess.sessione[0].serie.forEach(s => {
      expect(s.pct).toBe(80);
    });
  });

  it('fromProtocol sempre true', () => {
    const sess = buildSessioneProtocollo(stdProto, 0, 0);
    expect(sess.fromProtocol).toBe(true);
    sess.sessione.forEach(ex => expect(ex.fromProtocol).toBe(true));
  });
});
