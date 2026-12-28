import { describe, it, expect } from 'vitest';
import { liftOf, nomiPerAlzata } from './lib/liftOf.js';
import { tutteLeAlzate } from './lib/statsAlzate.js';

const massimale = (sessions, chiave, oggi) => tutteLeAlzate(sessions, {}, { todayKey: oggi }).principali.find(a => a.chiave === chiave).valore;

describe('Riconoscimento delle alzate — solo i tre fondamentali', () => {
  it('riconosce squat, panca piana e stacco da terra', () => {
    expect(liftOf('Squat')).toBe('squat');
    expect(liftOf('Panca Piana')).toBe('bench');
    expect(liftOf('Stacco da terra')).toBe('dead');
  });

  it('accetta le diverse scritture usate da libreria e protocolli', () => {
    // La libreria dice "Deadlift", i protocolli "Stacco da terra": stessa alzata.
    expect(liftOf('Deadlift')).toBe('dead');
    expect(liftOf('panca piana')).toBe('bench');   // maiuscole indifferenti
    expect(liftOf('  Squat  ')).toBe('squat');     // spazi di troppo
    expect(liftOf('Panca  piana')).toBe('bench');  // doppio spazio
  });

  it('NON conta le varianti dei fondamentali', () => {
    expect(liftOf('Squat LowBar')).toBeNull();
    expect(liftOf('Squat Highbar')).toBeNull();
    expect(liftOf('Front squat')).toBeNull();
    expect(liftOf('Squat fermo in buca 2s')).toBeNull();
    expect(liftOf('Panca piana con manubri')).toBeNull();
    expect(liftOf('Panca Inclinata con manubri')).toBeNull();
    expect(liftOf('Panca presa stretta')).toBeNull();
    expect(liftOf('Stacco Rumeno')).toBeNull();
    expect(liftOf('Stacco deficit')).toBeNull();
    expect(liftOf('Squat sumo')).toBeNull();
  });

  it('NON conta gli esercizi che si fanno soltanto sopra una panca', () => {
    expect(liftOf('Curl manubri panca inclinata')).toBeNull();
    expect(liftOf('Croci con manubri su panca piana')).toBeNull();
    expect(liftOf('Alzate laterali su panca inclinata')).toBeNull();
    expect(liftOf('Crunch su panca declinata')).toBeNull();
    expect(liftOf('French press con bilanciere sagomato su panca inclinata')).toBeNull();
    expect(liftOf('Dip su panca')).toBeNull();
    expect(liftOf('Pullover su panca')).toBeNull();
  });

  it('NON conta gli squat e gli stacchi che sono altri esercizi', () => {
    expect(liftOf('Air Squat')).toBeNull();
    expect(liftOf('Goblet Squat')).toBeNull();
    expect(liftOf('Pistol squat')).toBeNull();
    expect(liftOf('Bulgarian Split Squat')).toBeNull();
    expect(liftOf('Kettlebell Stacco rumeno')).toBeNull();
    expect(liftOf('Landmine Squat')).toBeNull();
    expect(liftOf('Stacco con trapbar')).toBeNull();
  });

  it('il campo lift dei protocolli vale solo per i tre fondamentali', () => {
    expect(liftOf('Squat', 'squat')).toBe('squat');
    expect(liftOf('Stacco da terra', 'dead')).toBe('dead');
    // Le varianti nei protocolli hanno un identificativo proprio, non squat/bench/dead
    expect(liftOf('Front squat', 'frontSq')).toBeNull();
    expect(liftOf('Squat sumo', 'sumoSq')).toBeNull();
    expect(liftOf('Panca inclinata', 'benchInc')).toBeNull();
  });

  it('nome vuoto o sconosciuto non produce falsi positivi', () => {
    expect(liftOf('')).toBeNull();
    expect(liftOf(null)).toBeNull();
    expect(liftOf('Leg press')).toBeNull();
  });

  it('ogni alzata ha le sue scritture e nessun accessorio', () => {
    expect(nomiPerAlzata('bench')).toContain('panca piana');
    expect(nomiPerAlzata('dead')).toContain('stacco da terra');
    expect(nomiPerAlzata('squat')).toContain('squat');
    const tutti = [...nomiPerAlzata('squat'), ...nomiPerAlzata('bench'), ...nomiPerAlzata('dead')];
    expect(tutti.some(n => n.includes('curl') || n.includes('croci') || n.includes('manubri'))).toBe(false);
  });
});

describe('Statistiche di forza — entrano solo i tre fondamentali', () => {
  it('un curl da 14,5 kg per 10 reps non finisce fra le panche', () => {
    const sessioni = ({
      '2026-07-20': { groups: ['Chest'], sessione: [
        { nome: 'Panca Piana', serie: [{ kg: '85', reps: '5' }, { kg: '80', reps: '8' }] },
        { nome: 'Curl manubri panca inclinata', serie: [{ kg: '14.5', reps: '10' }] },
      ] },
    });
    expect(massimale(sessioni, 'bench', '2026-07-20')).toBe(99);   // 85×5, non il curl
  });

  it('nemmeno la panca coi manubri entra nella colonna della panca', () => {
    const sessioni = ({
      '2026-07-20': { groups: ['Chest'], sessione: [
        { nome: 'Panca piana con manubri', serie: [{ kg: '30', reps: '10' }] },
      ] },
    });
    expect(massimale(sessioni, 'bench', '2026-07-20')).toBe(0);
  });

  it('lo stacco rumeno non alza il massimale stimato di stacco', () => {
    const sessioni = ({
      '2026-07-20': { groups: ['Legs'], sessione: [
        { nome: 'Stacco da terra', serie: [{ kg: '140', reps: '3' }] },
        { nome: 'Stacco Rumeno', serie: [{ kg: '120', reps: '10' }] },   // Epley darebbe 160
      ] },
    });
    expect(massimale(sessioni, 'dead', '2026-07-20')).toBe(154);   // solo lo stacco vero
  });

  it('gli addominali su panca non alterano il massimale stimato di panca', () => {
    const sessioni = ({
      '2026-07-20': { groups: ['Core'], sessione: [
        { nome: 'Crunch su panca declinata', serie: [{ kg: '20', reps: '15' }] },
      ] },
    });
    expect(massimale(sessioni, 'bench', '2026-07-20')).toBe(0);
  });
});
