import { it, expect } from 'vitest';
import { COND_WORKOUTS } from './data/conditioning.js';
import { sessioniConNomi, risultatiConNomi } from './lib/nomiCircuiti.js';

const w = COND_WORKOUTS.find(x => x.id === 'cai-9');
it('i circuiti già in diario prendono il nome e il testo di oggi, e nient’altro cambia', () => {
  const vecchio = { nome: 'NOME DI PRIMA', fatto: true, runData: { sec: 1800 }, commento: 'bene', condData: { condId: 'cai-9', versione: 'base', versioneTesto: 'testo di prima' } };
  const mio = { nome: 'Il mio', condData: { condId: 'mio-1', mio: {} } }, panca = { nome: 'Panca Piana', serie: [] };
  const prima = { a: { titolo: 'Oggi NOME DI PRIMA', sessione: [panca, vecchio, mio] }, b: { sessione: [panca] } };
  const dopo = sessioniConNomi(prima);
  expect(dopo.a.sessione[1]).toEqual({ ...vecchio, nome: w.nome, condData: { ...vecchio.condData, versioneTesto: w.base } });
  expect(dopo.a.titolo).toBe(`Oggi ${w.nome}`);
  expect([dopo.a.sessione[0], dopo.a.sessione[2], dopo.b]).toEqual([panca, mio, prima.b]);
  expect(sessioniConNomi(dopo)).toBe(dopo);   // la seconda volta non c'è niente da fare
  const log = { a: [{ id: 'x', risultato: '30:00', cond: { id: 'cai-9', nome: 'NOME DI PRIMA' } }] };
  expect(risultatiConNomi(log).a[0]).toEqual({ id: 'x', risultato: '30:00', cond: { id: 'cai-9', nome: w.nome } });
});
it('nomi unici e corti, e nessuno sembra un formato di timer', () => {
  const nomi = COND_WORKOUTS.map(x => x.nome);
  expect(new Set(nomi).size).toBe(nomi.length);
  for (const n of nomi) expect(n.length, n).toBeLessThanOrEqual(32);
});
