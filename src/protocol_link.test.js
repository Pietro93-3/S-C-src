import { describe, it, expect } from 'vitest';
import { buildSessioneProtocollo } from './lib/schedule.js';

// Protocollo minimale di test con un esercizio 605 e uno 531
const protoTest = {
  id: 'test', nome: 'Test', settimane: 8,
  giorni: [{
    nome: 'Giorno 1',
    esercizi: [
      { nome: 'Panca piana', lift: 'bench', recupero: "3'", tipo: '605', numSerie: 4, settimane: [] },
      { nome: 'Squat', lift: 'squat', recupero: "4'", tipo: 'percentuale_531', settimane: [] },
    ],
  }],
};

describe('Integrazione 605 nel flusso protocolli', () => {
  // 6RM 100 kg → variante 610 (fascia 90-140): −10 kg a serie, +5 kg a seduta.
  it('genera i carichi 605 dal 6RM (allenamento 1): 100/90/80/70', () => {
    const rms = { bench: 0, bench_6rm: 100 };
    const sess = buildSessioneProtocollo(protoTest, 0, 0, rms, 80);
    const panca = sess.sessione.find(e => e.nome === 'Panca piana');
    expect(panca.serie.map(s => s.kg)).toEqual(['100', '90', '80', '70']);
  });
  it('genera i carichi 605 all\'allenamento 3 (settimanaIdx=2): 110/100/90/80', () => {
    const rms = { bench: 0, bench_6rm: 100 };
    const sess = buildSessioneProtocollo(protoTest, 0, 2, rms, 80);
    const panca = sess.sessione.find(e => e.nome === 'Panca piana');
    expect(panca.serie.map(s => s.kg)).toEqual(['110', '100', '90', '80']);
  });
  it('la variante dipende dalla fascia del 6RM', () => {
    // 6RM 70 kg → variante 605 (fascia 50-90): −5 kg a serie
    const sess = buildSessioneProtocollo(protoTest, 0, 0, { bench: 0, bench_6rm: 70 }, 80);
    const panca = sess.sessione.find(e => e.nome === 'Panca piana');
    expect(panca.serie.map(s => s.kg)).toEqual(['70', '65', '60', '55']);
  });
  it('senza 6RM mostra il promemoria', () => {
    const sess = buildSessioneProtocollo(protoTest, 0, 0, { bench: 0 }, 80);
    const panca = sess.sessione.find(e => e.nome === 'Panca piana');
    expect(panca.commento).toContain('6RM');
  });
});

describe('Integrazione 5/3/1 nel flusso protocolli', () => {
  it('settimana 1: carichi sul TM (TM=90) → 75/80/85% = 67.5/72/76.5', () => {
    const rms = { squat: 100, squat_tm: 90 };
    const sess = buildSessioneProtocollo(protoTest, 0, 0, rms, 80);
    const squat = sess.sessione.find(e => e.nome === 'Squat');
    expect(squat.serie.map(s => s.kg)).toEqual(['67.5', '72', '76.5']);
  });
  it('settimana 3 (settimanaIdx=2): la 3ª serie è AMRAP @95% TM = 85.5', () => {
    const rms = { squat: 100, squat_tm: 90 };
    const sess = buildSessioneProtocollo(protoTest, 0, 2, rms, 80);
    const squat = sess.sessione.find(e => e.nome === 'Squat');
    expect(squat.serie[2].kg).toBe('85.5');
    expect(squat.serie[2].amrap).toBe(true);
    expect(squat.serie[2].reps).toBe(''); // AMRAP: reps vuote
  });
  it('i carichi 531 sono sul TM, non sul 1RM (85% di 90 = 76.5, non 85)', () => {
    const rms = { squat: 100, squat_tm: 90 };
    const sess = buildSessioneProtocollo(protoTest, 0, 0, rms, 80);
    const squat = sess.sessione.find(e => e.nome === 'Squat');
    expect(squat.serie[2].kg).toBe('76.5'); // NON 85
  });
  it('senza TM mostra il promemoria', () => {
    const sess = buildSessioneProtocollo(protoTest, 0, 0, { squat: 0, squat_tm: 0 }, 80);
    const squat = sess.sessione.find(e => e.nome === 'Squat');
    expect(squat.commento).toContain('Training Max');
  });
});

describe('Integrazione EVAt nel flusso protocolli', () => {
  const protoEvat = {
    id: 'testE', nome: 'TestEVAt', settimane: 7,
    giorni: [{ nome: 'G1', esercizi: [
      { nome: 'Squat', lift: 'squat', recupero: "3'", tipo: 'evat', settimane: [] },
    ]}],
  };
  it('genera 6×6 al base 70% in settimana 1 (1RM 150 → base 105)', () => {
    const sess = buildSessioneProtocollo(protoEvat, 0, 0, { squat: 150 }, 80);
    const squat = sess.sessione.find(e => e.nome === 'Squat');
    expect(squat.serie.length).toBe(6);
    expect(squat.serie.map(s => s.kg)).toEqual(['105','105','105','105','105','105']);
    expect(squat.serie[0].reps).toBe('6');
  });
  // La fascia dell'incremento si legge sul carico di lavoro (105 kg → +5),
  // non sul 1RM: così l'esempio torna.
  it('settimana 3 (1RM 150, base 105, inc 5): 115/110/105×4', () => {
    const sess = buildSessioneProtocollo(protoEvat, 0, 2, { squat: 150 }, 80);
    const squat = sess.sessione.find(e => e.nome === 'Squat');
    expect(squat.serie.map(s => s.kg)).toEqual(['115','110','105','105','105','105']);
  });
  it('il commento riporta recupero e incremento della fascia', () => {
    const sess = buildSessioneProtocollo(protoEvat, 0, 0, { squat: 150 }, 80);
    const squat = sess.sessione.find(e => e.nome === 'Squat');
    expect(squat.commento).toContain("Recupero 3'");
    expect(squat.commento).toContain('+5 kg');
  });
  it('senza 1RM mostra il promemoria', () => {
    const sess = buildSessioneProtocollo(protoEvat, 0, 0, { squat: 0 }, 80);
    const squat = sess.sessione.find(e => e.nome === 'Squat');
    expect(squat.commento).toContain('1RM');
  });
});
