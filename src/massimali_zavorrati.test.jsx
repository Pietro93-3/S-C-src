import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { carichiRiferimento, riferimentiTutti, indiceEsercizi, pannelloCarichi } from './lib/carichiRiferimento.js';
import { bodyweightAt } from './lib/weightedLifts.js';
import { buildSessioneProtocollo } from './lib/schedule.js';
import { compilaProtocollo } from './lib/metodi.js';
import { giorniPrima, oggiChiave } from './lib/dateKeys.js';

const OGGI = '2026-12-27';
const fa = n => giorniPrima(OGGI, n);
const g = (nome, ...serie) => ({ sessione: [{ nome, serie }] });
const rif = (sessions, profile, bwLog) => carichiRiferimento(sessions, profile, { bwLog, todayKey: OGGI }).pullupZav;

describe('Massimali di trazioni e dip zavorrati', () => {
  // A mano: (80 + 20) × (1 + 3/30) = 110 totali → 30 di zavorra
  const tre = { [fa(3)]: g('Trazioni Zavorrate', { kg: 20, reps: 3, ts: 1 }) };

  it('Epley sul totale, non sulla sola zavorra', () => {
    expect(rif(tre, { weight: 80 })).toBe(110);
    expect(carichiRiferimento({ [fa(3)]: g('Dip Zavorrati', { kg: 40, reps: 5, ts: 1 }) }, { weight: 80 }, { todayKey: OGGI }).dipZav).toBe(140);
  });

  it('usa il peso di quel giorno, non quello di oggi', () => {
    const bwLog = { [fa(20)]: { kg: 80 }, [fa(1)]: { kg: 84 } };
    expect(rif(tre, { weight: 75 }, bwLog)).toBe(110);
    expect(bodyweightAt(bwLog, { weight: 75 }, fa(1))).toBe(84);
    expect(bodyweightAt(bwLog, { weight: 75 }, fa(300))).toBe(80);
    expect(bodyweightAt({}, { weight: 75 }, OGGI)).toBe(75);
  });

  it('pannello e calendario danno la stessa zavorra anche col profilo non aggiornato', () => {
    const bwLog = { [fa(20)]: { kg: 80 } }, profile = { weight: 70 };
    const riferimenti = carichiRiferimento(tre, profile, { bwLog, todayKey: OGGI, dettaglio: true });
    const p = pannelloCarichi({ nome: 'Trazioni Zavorrate' }, { riferimenti, indice: indiceEsercizi(tre, { profile, bwLog, todayKey: OGGI }), pesoCorporeo: 80 });
    const proto = compilaProtocollo({ id: 'x', nome: 'x', settimane: 1, sedute: [{ nome: 'A', esercizi: [{ nome: 'Trazioni Zavorrate', metodo: 'pct', serie: 1, reps: '3', pct: 90, passo: 0 }] }] });
    const s = buildSessioneProtocollo(proto, 0, 0, riferimentiTutti(tre, profile, { bwLog, todayKey: OGGI }), 80);
    expect(p.righe.find(r => r.pct === 90).kg).toBe(19); // 110 × 90% − 80
    expect(s.sessione[0].serie[0].kg).toBe('19');
  });

  it('una serie a corpo libero segnata conta; un campo mai toccato no', () => {
    expect(rif({ [fa(3)]: g('Trazioni Zavorrate', { kg: '', reps: 6, ts: 1 }) }, { weight: 80 })).toBe(96);
    expect(rif({ [fa(3)]: g('Trazioni Zavorrate', { kg: '', reps: 6 }) }, { weight: 80 })).toBeUndefined();
  });

  it('senza peso corporeo non si inventa un totale', () => {
    expect(rif(tre, {})).toBeUndefined();
  });
});

describe('Test dei massimali', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); });
  const bottone = re => [...document.body.querySelectorAll('button')].find(b => re.test(b.textContent.trim()));

  it('sulle trazioni stima dal totale, mostra la zavorra e si può salvare da solo', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80 }));
    const { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Protocolli');
    fireEvent.click(bottone(/^Test dei massimali$/));
    fireEvent.click(bottone(/^✓?Weighted pull-up/));
    fireEvent.click(bottone(/^Inizia il test/));
    fireEvent.change(document.body.querySelector('input[inputmode=decimal]'), { target: { value: '20' } });
    fireEvent.click(bottone(/^\+$/));
    fireEvent.click(bottone(/^Fine/));
    expect(document.body.textContent).toContain('+30');
    expect(document.body.textContent).toContain('110 kg col corpo');
    fireEvent.click(bottone(/^Conferma/));
    fireEvent.click(bottone(/^Salva massimali$/));
    const s = JSON.parse(localStorage.getItem('pb_sessions'))[oggiChiave()];
    expect(s.sessione[0].serie[0]).toMatchObject({ kg: '20', reps: '3', eseguita: true });
  });
});
