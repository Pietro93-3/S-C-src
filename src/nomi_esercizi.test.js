import { describe, it, expect } from 'vitest';
import { nomeEn, testoEn, chiaveNome, corrisponde } from './lib/nomiEsercizi.js';
import { EXERCISE_LIBRARY, EXERCISE_CATEGORIES, EXERCISE_GROUP, isTimedExercise } from './data/exercises.jsx';
import { gruppiSecondari } from './lib/gruppiSecondari.js';
import { colBilanciere } from './lib/riscaldamento.js';
import { liftOf } from './lib/liftOf.js';
import { eZavorrato } from './lib/carichiRiferimento.js';
import { COND_WORKOUTS } from './data/conditioning.js';

const ITALIANO = /panca|stacc[oh]|trazion|piegament|rematore|affond|croci|alzat|polpacc|spint[ae]|manubri|bilancier|\bcavi\b|iperest|zavorr|tirata|braccio|gamba|inclinat|presa |fermo|anelli|barchetta|\bcon\b|\balla?\b/i;
// Nomi che possono stare in un diario vecchio
const nomiProtocolli = ["Affondi", "Affondi con manubri", "Alzate laterali", "Alzate posteriori su panca inclinata", "Croci con manubri", "Croci manubri", "Croci manubri su panca piana", "Curl bilanciere", "Curl con bilanciere", "Curl con manubri", "Curl manubri", "Dip alle parallele", "Dip zavorrate", "French bilanciere", "French con bilanciere", "French press manubri", "Front squat", "Hammer curl", "Hip thrust", "Military press", "Panca inclinata con bilanciere", "Panca inclinata con manubri", "Panca inclinata manubri", "Panca piana", "Panca piana con manubri", "Piegamenti", "Rematore T-bar", "Rematore bilanciere", "Rematore con T-Bar", "Rematore con T-bar", "Rematore con bilanciere", "Rematore con manubri", "Rematore manubri", "Spider curl", "Spinte in alto manubri", "Spinte sopra la testa con manubri", "Squat", "Squat bulgaro", "Stacco a gambe tese con manubri", "Stacco a gambe tese manubri", "Stacco da terra", "Superset: Affondi + Stacco a gambe tese con manubri", "Superset: Alzate posteriori + Alzate laterali", "Superset: Curl con bilanciere + Piegamenti", "Superset: Curl con manubri + French con manubri", "Superset: Dip + Trazioni prone", "Superset: French bilanciere + Curl bilanciere", "Superset: Hammer curl + French con manubri", "Superset: Squat bulgaro + Stacco a gambe tese con manubri", "Trazione prone", "Trazioni prone", "Trazioni supine", "Trazioni zavorrate"];

describe('Nomi degli esercizi in inglese', () => {
  it('nessun nome italiano resta in libreria, protocolli e Titano', () => {
    const tutti = [...EXERCISE_LIBRARY, ...nomiProtocolli];
    expect([...new Set(tutti)].map(nomeEn).filter(n => ITALIANO.test(n))).toEqual([]);
  });

  it('due esercizi diversi della libreria non diventano lo stesso nome', () => {
    const lib = [...new Set(EXERCISE_LIBRARY)];
    expect(new Set(lib.map(n => nomeEn(n).toLowerCase())).size).toBe(lib.length);
  });

  it('gli esercizi scritti dall\'utente non si toccano', () => {
    expect(nomeEn('Panca Hammer di Gigi')).toBe('Panca Hammer di Gigi');
    expect(nomeEn(undefined)).toBeUndefined();
  });

  it('superset e varianti di metodo', () => {
    expect(nomeEn('Superset: Dip + Trazioni prone')).toBe('Superset: Dip + Overhand pull-up');
    expect(nomeEn('Panca Piana (Rest pause)')).toBe('Bench press (Rest pause)');
  });

  it('nei circuiti cambia l\'esercizio, non la frase', () => {
    expect(testoEn('Piegamenti × 100 → Corsa 400m')).toBe('Push-up × 100 → Corsa 400m');
    expect(testoEn("2' di corsa lenta")).toBe("2' di corsa lenta");
    expect(testoEn('400 metri corsa')).toBe('Corsa 400 m');
    expect(testoEn('push-press con bilanciere o manubri')).toBe('push-press con bilanciere o manubri');
  });

  it('nessuna riga dei circuiti tiene piegamenti, trazioni o affondi', () => {
    const righe = COND_WORKOUTS.flatMap(w => [...(w.schema || []), ...(w.corpo || []), w.base, w.avanzata, w.alternativa]).filter(Boolean);
    expect(righe.map(testoEn).filter(r => /piegament|trazion|affond|iperest|barchetta/i.test(r))).toEqual([]);
  });

  it('la ricerca trova inglese e italiano, e il nome inglese porta alla chiave salvata', () => {
    expect(corrisponde('Panca Piana', 'bench')).toBe(true);
    expect(corrisponde('Panca Piana', 'panca')).toBe(true);
    expect(chiaveNome('bench press', EXERCISE_LIBRARY)).toBe('Panca Piana');
    expect(chiaveNome('Mio esercizio', EXERCISE_LIBRARY)).toBe('Mio esercizio');
  });

  it('ogni esercizio ha un gruppo, e i nomi non si ripetono cambiando solo le maiuscole', () => {
    expect(EXERCISE_LIBRARY.filter(n => !EXERCISE_GROUP[n])).toEqual([]);
    const lib = [...new Set(EXERCISE_LIBRARY)];
    expect(new Set(lib.map(n => n.toLowerCase())).size).toBe(lib.length);
  });

  it('gli esercizi nuovi finiscono nel posto giusto nei conti', () => {
    const g = n => [EXERCISE_GROUP[n], ...gruppiSecondari(n, EXERCISE_GROUP[n]).sort()].join(' ');
    expect(g('Panca inclinata con bilanciere')).toBe('Chest Arms Shoulders');
    expect(g('Pulley basso')).toBe('Back Arms Shoulders');
    expect(g('Shoulder press alla macchina')).toBe('Shoulders Arms');
    expect(g('Face pull')).toBe('Shoulders');
    expect(g('Curl panca Scott')).toBe('Arms');
    expect(g('Iperestensioni')).toBe('Legs Back');
    expect(g('Wall sit')).toBe('Legs');
    expect(['Dead hang', 'Copenhagen plank', 'Wall sit'].every(isTimedExercise)).toBe(true);
    // il calcolo dei dischi solo dove c'è un bilanciere da 20
    expect(['Stacco sumo', 'Power clean', 'Affondi con bilanciere'].every(colBilanciere)).toBe(true);
    expect(['Hack squat', 'Squat al multipower', 'Stacco con trapbar', 'Panca declinata con manubri', 'Leg press 45°'].some(colBilanciere)).toBe(false);
    // le varianti non entrano nei massimali dei tre fondamentali, le macchine non sono zavorra
    const nuovi = Object.values(EXERCISE_CATEGORIES).flat().filter(n => !['Squat', 'Panca Piana', 'Deadlift'].includes(n));
    expect(nuovi.filter(n => liftOf(n))).toEqual([]);
    expect(eZavorrato('Macchina per dip da seduto')).toBe(false);
  });
});
