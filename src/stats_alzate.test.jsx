import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { tutteLeAlzate, verdettoForza } from './lib/statsAlzate.js';
import { carichiRiferimento } from './lib/carichiRiferimento.js';
import { classifyLift } from './data/strengthStandards.js';
import { verdettoMuscoli } from './components/ProgMuscoli.jsx';
import { giorniPrima, oggiChiave } from './lib/dateKeys.js';

const OGGI = oggiChiave(), fa = n => giorniPrima(OGGI, n);
const ses = (nome, ...serie) => ({ sessione: [{ nome, serie: serie.map(([kg, reps, x]) => ({ kg, reps, ts: 1, ...x })) }] });
const di = (sessions, chiave, profile = { weight: 80 }, bwLog) => {
  const r = tutteLeAlzate(sessions, profile, { bwLog, todayKey: OGGI });
  return [...r.principali, ...r.altri].find(a => a.chiave === chiave);
};

describe('Massimali nel tempo', () => {
  it('trazioni zavorrate: totale col corpo, crescita e serie migliori', () => {
    const s = { [fa(80)]: ses('Trazioni Zavorrate', [10, 3]), [fa(3)]: ses('Trazioni Zavorrate', [20, 3], [10, 5], [5, 5]) };
    const a = di(s, 'pullupZav');
    expect(a.valore).toBe(110);                      // (80+20)·(1+3/30)
    expect(a.delta).toBe(11);                        // era (80+10)·1,1 = 99
    expect(a.stato).toBe('cresce');
    expect(a.serie.map(x => [x.reps, x.kg])).toEqual([[3, 20], [5, 10]]);
    expect(a.record).toEqual({ valore: 110, data: fa(3) });
  });

  it('l\'ultima serie da stanco non abbassa il massimale', () => {
    // Military del 1° gennaio: 9, 8 e 6 ripetizioni con lo stesso peso
    const prima = { [fa(0)]: ses('Military Press', [32.5, 9], [32.5, 8]) }, dopo = { [fa(0)]: ses('Military Press', [32.5, 9], [32.5, 8], [32.5, 6]) };
    expect(di(prima, 'military').valore).toBe(42.5);
    expect(di(dopo, 'military').valore).toBe(42.5);
    expect(carichiRiferimento(dopo, {}, { todayKey: OGGI }).military).toBe(42.5);
    // anche in giorni diversi; ma una serie lunga più leggera continua a non contare
    expect(di({ [fa(9)]: ses('Military Press', [32.5, 9]), [fa(1)]: ses('Military Press', [32.5, 6]) }, 'military').valore).toBe(42.5);
    expect(di({ [fa(2)]: ses('Military Press', [35, 3], [32.5, 9]) }, 'military').valore).toBe(38.5);
  });

  it('il numero è sempre quello dei Carichi di riferimento', () => {
    const s = { [fa(70)]: ses('Squat', [170, 5]), [fa(5)]: ses('Squat', [140, 5]), [fa(2)]: ses('Squat', [120, 10]) };
    const a = di(s, 'squat', { weight: 80, squat1rm: 150 });
    expect(a.valore).toBe(carichiRiferimento(s, { weight: 80, squat1rm: 150 }, { todayKey: OGGI }).squat);
    expect(a.punti.at(-1).v).toBe(a.valore);
    expect(a.stato).toBe('calo');
  });

  it('ferma se il record ha più di quattro settimane; assente se non la fai da un mese', () => {
    const ferma = { [fa(60)]: ses('Military Press', [50, 5]), [fa(35)]: ses('Military Press', [52, 5]), [fa(3)]: ses('Military Press', [52, 5]) };
    expect(di(ferma, 'military')).toMatchObject({ stato: 'ferma', settimaneFerma: 5 });
    expect(di({ [fa(60)]: ses('Trazioni Zavorrate', [10, 5]), [fa(50)]: ses('Trazioni Zavorrate', [12, 5]) }, 'pullupZav').stato).toBe('assente');
  });

  it('chi risale dopo un calo non è fermo dal vecchio record', () => {
    const s = { [fa(190)]: ses('Squat', [110, 5]), [fa(85)]: ses('Squat', [70, 5]), [fa(40)]: ses('Squat', [75, 5]), [fa(4)]: ses('Squat', [80, 5]) };
    expect(di(s, 'squat').stato).toBe('cresce');
    // risalito, ma da sei settimane non migliora: fermo da sei, non da ventisette
    const t = { [fa(190)]: ses('Squat', [110, 5]), [fa(85)]: ses('Squat', [70, 5]), [fa(42)]: ses('Squat', [80, 5]), [fa(4)]: ses('Squat', [80, 5]) };
    expect(di(t, 'squat')).toMatchObject({ stato: 'ferma', settimaneFerma: 6 });
  });

  it('le serie programmate e non svolte non entrano', () => {
    const s = { [fa(3)]: { fromProtocol: true, sessione: [{ nome: 'Squat', fromProtocol: true, serie: [{ kg: '200', reps: '5' }] }] } };
    expect(di(s, 'squat').valore).toBe(0);
  });

  it('senza serie resta il profilo, e lo dice', () => {
    expect(di({}, 'bench', { weight: 80, bench1rm: 100 })).toMatchObject({ valore: 100, daProfilo: true, delta: null, stato: 'senza' });
  });

  it('anche gli altri esercizi: carico, ripetizioni a corpo libero, secondi', () => {
    const s = {
      [fa(20)]: { sessione: [{ nome: 'Piegamenti', serie: [{ kg: '', reps: 20, ts: 1 }] }, { nome: 'Plank', serie: [{ kg: '', reps: '', sec: 60, ts: 1 }] }] },
      [fa(2)]: { sessione: [{ nome: 'Piegamenti', serie: [{ kg: '', reps: 25, ts: 1 }, { kg: '', reps: 40 }] }, { nome: 'Curl con manubri', serie: [{ kg: 14, reps: 10, ts: 1 }] }] },
    };
    expect(di(s, 'piegamenti')).toMatchObject({ metrica: 'rip', valore: 25, delta: 5 });
    expect(di(s, 'plank')).toMatchObject({ metrica: 'sec', valore: 60 });
    expect(di(s, 'curl con manubri').valore).toBe(18.5);
  });

  it('la frase in cima', () => {
    const a = (nome, stato) => ({ nome, stato });
    expect(verdettoForza([a('Squat', 'cresce'), a('Panca', 'ferma'), a('Dip', 'assente')])).toEqual({ testo: 'Cresci in 1 alzata su 2', daSmuovere: ['Panca'] });
    expect(verdettoForza([a('Squat', 'cresce'), a('Panca', 'cresce')]).testo).toBe('Cresci in tutte le alzate');
    expect(verdettoForza([a('Squat', 'senza')])).toBeNull();
  });

  it('la barra del livello misura la strada verso il prossimo, non è sempre piena', () => {
    const c = classifyLift(150, 80, 'M', 30, 'squat');
    expect(c.pct).toBe(Math.round((150 - c.thresholds[c.idx]) / (c.next - c.thresholds[c.idx]) * 100));
    expect(c.pct).toBeLessThan(100);
  });

  it('la frase dei muscoli', () => {
    const g = o => Object.fromEntries(['Legs', 'Chest', 'Back', 'Shoulders', 'Arms', 'Core'].map(k => [k, { serie: 1, serieSettimana: o[k] ?? 12 }]));
    expect(verdettoMuscoli(g({ Chest: 7, Shoulders: 8 }))).toBe('Petto e spalle hanno bisogno di più serie');
    expect(verdettoMuscoli(g({ Chest: 7 }))).toBe('Petto ha bisogno di più serie');
    expect(verdettoMuscoli(g({}))).toBe('Tutti i muscoli lavorano abbastanza');
    expect(verdettoMuscoli(g({ Legs: 25 }))).toBe('Gambe hanno più serie del necessario');
  });
});

describe('Schermate', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); });
  const bottone = re => [...document.body.querySelectorAll('button')].filter(b => re.test(b.textContent.trim())).at(-1);
  it('ogni pagina di Progressi si apre, torna indietro e non mostra valori rotti', () => {
    const sessions = {
      [fa(40)]: { sessione: [{ nome: 'Squat', serie: [{ kg: 100, reps: 5, ts: 1 }] }, { nome: 'Curl con manubri', serie: [{ kg: 12, reps: 10, ts: 1 }] }] },
      [fa(2)]: { sessione: [{ nome: 'Squat', serie: [{ kg: 110, reps: 5, ts: 1 }] }, { nome: 'Trazioni Zavorrate', serie: [{ kg: 20, reps: 3, ts: 1 }] }, { nome: 'Curl con manubri', serie: [{ kg: 14, reps: 10, ts: 1 }] }] },
    };
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80 }));
    localStorage.setItem('pb_sessions', JSON.stringify(sessions));
    localStorage.setItem('pb_cardio_log', JSON.stringify({ [fa(1)]: [{ id: 'c', tipo: 'corsa', durataMin: 30, intensita: 'moderata', distanzaKm: 5, ts: 1 }] }));
    const { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Progressi');
    expect(container.textContent).toContain('+30 kg');
    expect(container.textContent).toContain('110 kg col corpo');
    const pulito = () => expect(document.body.textContent).not.toMatch(/NaN|undefined|Infinity|\[object/);
    const giro = {
      Forza: [/^Squat/, /^Weighted pull-up/, /^Livello ed equilibrio/],
      Muscoli: [/^Gambe/, /^Finisher/, /^Volume e ripetizioni/],
      Cardio: [/^Passo e tempi/, /^Intensità e carico/],
    };
    for (const [scheda, righe] of Object.entries(giro)) {
      fireEvent.click(bottone(new RegExp(`^${scheda}$`)));
      pulito();
      for (const r of righe) { fireEvent.click(bottone(r)); pulito(); fireEvent.click(bottone(new RegExp(`^‹ ${scheda}`))); }
    }
    fireEvent.click(bottone(/^Forza$/)); fireEvent.click(bottone(/^Tutti gli altri/));
    fireEvent.click(bottone(/^Dumbbell curl/i)); pulito();
    fireEvent.click(bottone(/^‹ Altri esercizi/)); fireEvent.click(bottone(/^‹ Forza/));
    expect(container.textContent).toContain('Massimale stimato');
  });
});
