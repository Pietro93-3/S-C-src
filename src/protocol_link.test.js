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

import { getProtocollo } from './data/protocols.js';

describe('P3B reale — generazione 5/3/1 dal protocollo', () => {
  it('P3B esiste e ha 4 giorni con 6 fondamentali 531', () => {
    const p3b = getProtocollo('3B');
    expect(p3b).toBeTruthy();
    expect(p3b.nome).toContain('Forza 3B');
    const fond = [];
    p3b.giorni.forEach(g => g.esercizi.forEach(e => {
      if (e.tipo === 'percentuale_531') fond.push(e.nome);
    }));
    expect(fond).toContain('Squat');
    expect(fond).toContain('Panca piana');
    expect(fond).toContain('Military press');
    expect(fond.length).toBe(6);
  });
  it('genera i carichi 531 sul TM per lo Squat (G1 sett1)', () => {
    const p3b = getProtocollo('3B');
    const rms = { squat: 100, squat_tm: 90, bench: 80, bench_tm: 72 };
    const sess = buildSessioneProtocollo(p3b, 0, 0, rms, 80);
    const squat = sess.sessione.find(e => e.nome === 'Squat');
    expect(squat.serie.map(s => s.kg)).toEqual(['67.5', '72', '76.5']);
  });
  it('gli accessori EMOM conservano lo schema del protocollo', () => {
    const p3b = getProtocollo('3B');
    const g4 = p3b.giorni[3];   // Split B2
    const emom = g4.esercizi.find(e => e.nome.includes('supine'));
    expect(emom).toBeTruthy();
    expect(emom.settimane[0][0].reps).toContain('EMOM');
  });
  it('un EMOM genera una serie per minuto, non una sola', () => {
    const p3b = getProtocollo('3B');
    const sess = buildSessioneProtocollo(p3b, 3, 0, { military: 60, military_tm: 54 }, 80);
    const emom = sess.sessione.find(e => e.nome.includes('supine'));
    // "EMOM 4' · 5 reps" → 4 serie da 5
    expect(emom.serie.length).toBe(4);
    emom.serie.forEach(s => expect(s.reps).toBe('5'));
    expect(emom.serie[0].tipo).toBe('emom');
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
  // non sul 1RM: è così che l'esempio del documento torna.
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

describe('P4A reale — EVAt + 605 dal protocollo', () => {
  it('P4A esiste con Squat/Stacco EVAt e Panca 605', () => {
    const p4a = getProtocollo('4A');
    expect(p4a).toBeTruthy();
    const tipi = {};
    p4a.giorni.forEach(g => g.esercizi.forEach(e => {
      if (['evat','605'].includes(e.tipo)) tipi[e.nome] = e.tipo;
    }));
    expect(tipi['Squat']).toBe('evat');
    expect(tipi['Stacco da terra']).toBe('evat');
    expect(tipi['Panca piana']).toBe('605');
  });
  it('EVAt Squat genera dal 1RM (150 → base 105) in sett.1', () => {
    const p4a = getProtocollo('4A');
    const sess = buildSessioneProtocollo(p4a, 0, 0, { squat: 150 }, 80);
    const squat = sess.sessione.find(e => e.nome === 'Squat');
    expect(squat.serie.map(s => s.kg)).toEqual(['105','105','105','105','105','105']);
  });
  it('605 Panca genera dal 6RM (100 → 100/90/80/70) all\'allenamento 1', () => {
    const p4a = getProtocollo('4A');
    const sess = buildSessioneProtocollo(p4a, 0, 0, { bench: 0, bench_6rm: 100 }, 80);
    const panca = sess.sessione.find(e => e.nome === 'Panca piana');
    expect(panca.serie.map(s => s.kg)).toEqual(['100','90','80','70']);
  });
});

describe('P4B reale — Russian Bear + TS-BO', () => {
  it('P4B esiste con Squat/Stacco Russian Bear e Panca TS-BO', () => {
    const p4b = getProtocollo('4B');
    expect(p4b).toBeTruthy();
    const tipi = {};
    p4b.giorni.forEach(g => g.esercizi.forEach(e => {
      if (['russianBear','tsbo'].includes(e.tipo)) tipi[e.nome] = e.tipo;
    }));
    expect(tipi['Squat']).toBe('russianBear');
    expect(tipi['Stacco da terra']).toBe('russianBear');
    expect(tipi['Panca piana']).toBe('tsbo');
  });
  it('Russian Bear Squat all.1 (1RM 100): money 80, back-off 72.5 e 65', () => {
    const p4b = getProtocollo('4B');
    const sess = buildSessioneProtocollo(p4b, 0, 0, { squat: 100 }, 80);
    const squat = sess.sessione.find(e => e.nome === 'Squat');
    expect(squat.serie.map(s => s.kg)).toEqual(['80','72.5','65']);
  });
  // Il TS-BO parte dal 1RM della panca piana, non da una inclinata derivata.
  it('TS-BO Panca all.1 (1RM panca piana 100): top 80 + 4 back-off 68', () => {
    const p4b = getProtocollo('4B');
    const sess = buildSessioneProtocollo(p4b, 0, 0, { bench: 100 }, 80);
    const panca = sess.sessione.find(e => e.nome === 'Panca piana');
    expect(panca.serie[0].kg).toBe('80');
    expect(panca.serie.length).toBe(5); // 1 top + 4 back-off
    expect(panca.serie.slice(1).every(s => s.kg === '68')).toBe(true);
  });
});

describe('P5A/P5B reali — Pyr7 e Wave6', () => {
  it('P5A ha 4 lift Pyr7 incluso front squat', () => {
    const p5a = getProtocollo('5A');
    const pyr = [];
    p5a.giorni.forEach(g => g.esercizi.forEach(e => { if (e.tipo === 'pyr7') pyr.push(e.lift); }));
    expect(pyr).toContain('squat');
    expect(pyr).toContain('frontSquat');
    expect(pyr.length).toBe(4);
  });
  it('Pyr7 Squat all.1 (1RM 100): piramide 78/82/86/90/86/82/78', () => {
    const p5a = getProtocollo('5A');
    const sess = buildSessioneProtocollo(p5a, 0, 0, { squat: 100 }, 80);
    const squat = sess.sessione.find(e => e.nome === 'Squat');
    expect(squat.serie.map(s => s.kg)).toEqual(['78','82','86','90','86','82','78']);
  });
  it('Pyr7 Front squat deriva dal 1RM squat (100 → front 75)', () => {
    const p5a = getProtocollo('5A');
    const sess = buildSessioneProtocollo(p5a, 2, 0, { squat: 100 }, 80);
    const front = sess.sessione.find(e => e.nome === 'Front squat');
    // all.1 apice 90% di 75 = 67.5
    expect(front.serie[3].kg).toBe('67.5');
  });
  // Wave6 sono 6 serie: due onde identiche da 3, non 7 con una serie in più.
  it('Wave6 Squat all.1 (1RM 100): due onde da 78/82/86', () => {
    const p5b = getProtocollo('5B');
    const sess = buildSessioneProtocollo(p5b, 0, 0, { squat: 100 }, 80);
    const squat = sess.sessione.find(e => e.nome === 'Squat');
    const kg = squat.serie.map(s => s.kg);
    expect(kg).toEqual(['78','82','86','78','82','86']);
    expect(kg.slice(0, 3)).toEqual(kg.slice(3, 6));   // le due onde coincidono
  });
});

describe('A.P.R.E.E. — generazione: recupero nel commento e ref B senza prefill', () => {
  // La pausa dell'A.P.R.E.E. è 2'-4', come indicato nella tabella del metodo.
  it('P2 Squat sett.1: commento include Recupero 2\'-4\'; serie ref B nascono vuote', () => {
    const p2 = getProtocollo('2');
    const sess = buildSessioneProtocollo(p2, 0, 0, { squat: 140 }, 80);
    const squat = sess.sessione.find(e => e.nome === 'Squat');
    expect(squat.commento).toContain("Recupero: 2'-4'");
    const refB = squat.serie.filter(s => s.ref && s.ref !== 'A');
    expect(refB.length).toBeGreaterThan(0);
    expect(refB.every(s => s.kg === '')).toBe(true);
  });
});

describe('Protocolli 3 giorni — generazione sessioni', () => {
  it('P3A 3gg: Split A1 genera Squat e Panca RIRR', () => {
    const p = getProtocollo('3_3gg');
    expect(p).toBeTruthy();
    expect(p.giorni.length).toBe(3);
    const g = p.giorni[0];
    expect(g.esercizi.find(e => e.nome === 'Squat')?.tipo).toBe('percentuale_p3');
    expect(g.esercizi.find(e => e.nome === 'Panca piana')?.tipo).toBe('percentuale_p3');
  });
  it('P3B 3gg: Full C genera Dip e Trazioni con 5/3/1', () => {
    const p = getProtocollo('3B_3gg');
    const g = p.giorni[2];
    expect(g.esercizi.find(e => e.nome === 'Dip zavorrate')?.tipo).toBe('percentuale_531');
    expect(g.esercizi.find(e => e.nome === 'Trazioni zavorrate')?.tipo).toBe('percentuale_531');
  });
  // Nella versione a 3 giorni i metodi sono invertiti rispetto a quella a 4:
  // 4B_3gg usa EVAt e 605, mentre 4B a 4 giorni usa Russian Bear e TS-BO.
  it('P4B 3gg: Split A genera Squat EVAt e Panca 605', () => {
    const p = getProtocollo('4B_3gg');
    const g = p.giorni[0];
    expect(g.esercizi.find(e => e.nome === 'Squat')?.tipo).toBe('evat');
    expect(g.esercizi.find(e => e.nome === 'Panca piana')?.tipo).toBe('605');
  });
  it('P4B 3gg: Split B genera Stacco EVAt (1RM 100 → base 70)', () => {
    const p = getProtocollo('4B_3gg');
    const sess = buildSessioneProtocollo(p, 1, 0, { dead: 100 }, 80);
    const stacco = sess.sessione.find(e => e.nome === 'Stacco da terra');
    expect(stacco.serie[0].kg).toBe('70');       // 70% di 100
    expect(stacco.serie.length).toBe(6);         // 6×6
  });
  it('P5A 3gg: Full C genera Front squat Pyr7 derivato da squat', () => {
    const p = getProtocollo('5A_3gg');
    const g = p.giorni[2];
    expect(g.esercizi.find(e => e.nome === 'Front squat')?.tipo).toBe('pyr7');
    expect(g.esercizi.find(e => e.nome === 'Front squat')?.lift).toBe('frontSquat');
    const sess = buildSessioneProtocollo(p, 2, 0, { squat: 100 }, 80);
    const front = sess.sessione.find(e => e.nome === 'Front squat');
    expect(front.serie[3].kg).toBe('67.5'); // apice 90% di 75
  });
  it('P5B 3gg: Split A genera Squat e Panca Wave6', () => {
    const p = getProtocollo('5B_3gg');
    const g = p.giorni[0];
    expect(g.esercizi.find(e => e.nome === 'Squat')?.tipo).toBe('wave6');
    expect(g.esercizi.find(e => e.nome === 'Panca piana')?.tipo).toBe('wave6');
  });
});
