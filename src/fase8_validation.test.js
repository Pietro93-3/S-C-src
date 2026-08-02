import { describe, it, expect } from 'vitest';
import { getProtocollo, protocolliPerFase, FASI_ORDINE, PROTOCOLLI } from './data/protocols.js';
import { buildSessioneProtocollo } from './lib/schedule.js';

// ═══ CONTROLLI FASE 8 ═══
// Verifica che tutti i protocolli del file siano implementati, con nome/durata/
// metadati corretti e che i calcoli coincidano con i documenti.

describe('Fase 8 — completezza protocolli', () => {
  const ATTESI = ['1','2','3','3B','4A','4B','5A','5B','3_3gg','3B_3gg','4B_3gg','5A_3gg','5B_3gg'];
  it('tutti gli 8 protocolli del file sono presenti, nessuno manca', () => {
    ATTESI.forEach(id => expect(getProtocollo(id)).toBeTruthy());
  });
  it('nessun protocollo duplicato (id unici)', () => {
    const ids = ATTESI.map(id => getProtocollo(id).id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('ogni protocollo ha nome, durata, livello, obiettivo, frequenza, descrizione, fase', () => {
    ATTESI.forEach(id => {
      const p = getProtocollo(id);
      expect(p.nome).toBeTruthy();
      expect(p.durataTxt).toBeTruthy();
      expect(p.livello).toBeTruthy();
      expect(p.obiettivo).toBeTruthy();
      expect(p.frequenza).toBeTruthy();
      expect(p.descrizione).toBeTruthy();
      expect(p.fase).toBeTruthy();
    });
  });
  it('i nomi sono in italiano dal file', () => {
    expect(getProtocollo('1').nome).toContain('Adattamento');
    expect(getProtocollo('3').nome).toContain('Forza');
    expect(getProtocollo('4A').nome).toContain('Ipertrofia');
    expect(getProtocollo('5A').nome).toContain('Definizione');
  });
  // Conta i protocolli invece di fissare un numero: aggiungerne uno nuovo non
  // deve rompere il test, ma dimenticarsi di assegnargli una fase sì.
  it('raggruppamento per fase copre tutti i protocolli', () => {
    const perFase = protocolliPerFase();
    const totale = FASI_ORDINE.reduce((n, f) => n + (perFase[f]?.length || 0), 0);
    expect(totale).toBe(Object.keys(PROTOCOLLI).length);
  });
});

// Durate senza le settimane di scarico, rimosse dai protocolli e spostate fra
// i consigli di fine scheda.
describe('Fase 8 — durate corrette (dal file)', () => {
  const DURATE = { '1': 2, '2': 6, '3': 8, '3B': 8, '4A': 6, '4B': 6, '5A': 6, '5B': 6 };
  it('settimane coincidono col file', () => {
    Object.entries(DURATE).forEach(([id, w]) => {
      expect(getProtocollo(id).settimane).toBe(w);
    });
  });
});

describe('Fase 8 — calcoli coincidono coi documenti', () => {
  it('P3 RIRR: sett.1 = 5×4 @80% 1RM (squat 100 → 80kg)', () => {
    const sess = buildSessioneProtocollo(getProtocollo('3'), 0, 0, { squat: 100 }, 80);
    const squat = sess.sessione.find(e => e.nome === 'Squat');
    expect(squat.serie.length).toBe(5);
    expect(squat.serie[0].kg).toBe('80');
  });
  it('P3B 5/3/1: carichi sul TM (TM 90 → 85% = 76.5)', () => {
    const sess = buildSessioneProtocollo(getProtocollo('3B'), 0, 0, { squat: 100, squat_tm: 90 }, 80);
    const squat = sess.sessione.find(e => e.nome === 'Squat');
    expect(squat.serie[2].kg).toBe('76.5');
  });
  it('P4A EVAt: base 70% 1RM (squat 150 → 105)', () => {
    const sess = buildSessioneProtocollo(getProtocollo('4A'), 0, 0, { squat: 150 }, 80);
    const squat = sess.sessione.find(e => e.nome === 'Squat');
    expect(squat.serie[0].kg).toBe('105');
  });
  it('P4A 605: 6RM 100 → 100/90/80/70 (variante 610)', () => {
    const sess = buildSessioneProtocollo(getProtocollo('4A'), 0, 0, { bench: 0, bench_6rm: 100 }, 80);
    const panca = sess.sessione.find(e => e.nome === 'Panca piana');
    expect(panca.serie.map(s => s.kg)).toEqual(['100','90','80','70']); // variante 610
  });
  it('P4B Russian Bear: 1RM 100 → money 80, back-off 72.5/65', () => {
    const sess = buildSessioneProtocollo(getProtocollo('4B'), 0, 0, { squat: 100 }, 80);
    const squat = sess.sessione.find(e => e.nome === 'Squat');
    expect(squat.serie.map(s => s.kg)).toEqual(['80','72.5','65']);
  });
  it('P4B TS-BO: 1RM panca piana 100 → top 80', () => {
    const sess = buildSessioneProtocollo(getProtocollo('4B'), 0, 0, { bench: 100 }, 80);
    const panca = sess.sessione.find(e => e.nome === 'Panca piana');
    expect(panca.serie[0].kg).toBe('80');  // 80% del 1RM di panca piana
  });
  it('P5A Pyr7: piramide 78/82/86/90/86/82/78 (1RM 100)', () => {
    const sess = buildSessioneProtocollo(getProtocollo('5A'), 0, 0, { squat: 100 }, 80);
    const squat = sess.sessione.find(e => e.nome === 'Squat');
    expect(squat.serie.map(s => s.kg)).toEqual(['78','82','86','90','86','82','78']);
  });
  it('P5A Pyr7 front squat: derivato 75% squat', () => {
    const sess = buildSessioneProtocollo(getProtocollo('5A'), 2, 0, { squat: 100 }, 80);
    const front = sess.sessione.find(e => e.nome === 'Front squat');
    expect(front.serie[3].kg).toBe('67.5'); // apice 90% di 75
  });
  it('P5B Wave6: due onde da 78/82/86 (1RM 100)', () => {
    const sess = buildSessioneProtocollo(getProtocollo('5B'), 0, 0, { squat: 100 }, 80);
    const squat = sess.sessione.find(e => e.nome === 'Squat');
    expect(squat.serie.map(s => s.kg)).toEqual(['78','82','86','78','82','86']);
  });
});

