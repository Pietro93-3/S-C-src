import { describe, it, expect } from 'vitest';
import { buildSessioneProtocollo } from './lib/schedule.js';
import { getProtocollo } from './data/protocols.js';

// Simula la logica di setSixRM sullo stato, poi verifica che la generazione
// lazy del 605 usi il nuovo 6RM.
function applySetSixRM(protocolState, lift, kg) {
  const base = protocolState || {};
  const six = { ...(base.sixRM || {}) };
  const val = Number(kg) || 0;
  if (val > 0) six[lift] = val; else delete six[lift];
  return { ...base, sixRM: six };
}

describe('Input 6RM → generazione 605 (flusso completo)', () => {
  it('setSixRM salva il 6RM nello stato', () => {
    let ps = { protocolloId: '4A' };
    ps = applySetSixRM(ps, 'bench', 100);
    expect(ps.sixRM.bench).toBe(100);
  });
  it('valore 0 o vuoto rimuove il 6RM', () => {
    let ps = { sixRM: { bench: 100 } };
    ps = applySetSixRM(ps, 'bench', 0);
    expect(ps.sixRM.bench).toBeUndefined();
  });
  it('dopo setSixRM, il 605 in P4A genera i carichi corretti', () => {
    let ps = { protocolloId: '4A' };
    ps = applySetSixRM(ps, 'bench', 100);
    // Costruisce _rms come fa useAppState: aggiunge bench_6rm da sixRM
    const rms = { bench: 0, bench_6rm: ps.sixRM.bench };
    const p4a = getProtocollo('4A');
    const sess = buildSessioneProtocollo(p4a, 0, 0, rms, 80);
    const panca = sess.sessione.find(e => e.nome === 'Panca piana');
    // 6RM 100 kg → variante 610 (fascia 90-140): −10 kg a serie
    expect(panca.serie.map(s => s.kg)).toEqual(['100','90','80','70']);
  });
  it('senza 6RM il 605 mostra il promemoria', () => {
    const p4a = getProtocollo('4A');
    const sess = buildSessioneProtocollo(p4a, 0, 0, { bench: 0 }, 80);
    const panca = sess.sessione.find(e => e.nome === 'Panca piana');
    expect(panca.commento).toContain('6RM');
  });
});
