import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { aggiornaSedute, generaSlotCalendario, buildSessioneProtocollo } from './lib/schedule.js';
import { compilaProtocollo } from './lib/metodi.js';
import { giorniPrima, oggiChiave } from './lib/dateKeys.js';

const es = nome => ({ nome, metodo: 'libero', serie: 3, reps: '8', pct: 70, passo: 0 });
const proto = (nomi, settimane) => ({ id: 'p', nome: 'P', settimane, sedute: nomi.map((n, i) => ({ nome: 'ABC'[i], esercizi: [es(n)] })) });
const tre = ['Lun', 'Mer', 'Ven'];
const nomi = s => Object.keys(s).sort().map(k => `${k.slice(5)} ${s[k].sessione[0].nome}`);

describe('Aggiornare un protocollo a sedute in corso', () => {
  const cal = (p, sposta = 0) => { const c = compilaProtocollo(p); return Object.fromEntries(generaSlotCalendario({ protocollo: c, giorni: tre, dataDal: '2026-11-02' }).map(x => [giorniPrima(x.date, -sposta), { ...buildSessioneProtocollo(c, x.giornoTipoIdx, x.settimana), giornoNellaSettimana: x.giornoNellaSettimana }])); };
  const opz = { giorni: tre, dal: '2026-11-02', oggi: '2026-11-04', libero: g => !g?.fatta, rms: {}, bw: 0 };
  it('cambia quelle da fare al loro posto, anche spostate; le passate no', () => {
    const s = cal(proto(['Squat', 'Panca Piana'], 2), 1);
    s['2026-11-05'].fatta = true;
    expect(nomi(aggiornaSedute(compilaProtocollo(proto(['Leg press', 'Dip'], 2)), s, opz))).toEqual(['11-03 Squat', '11-05 Panca Piana', '11-07 Leg press', '11-10 Dip', '11-12 Leg press', '11-14 Dip']);
  });
  it('più corto toglie, più lungo aggiunge in fondo', () => {
    const s = cal(proto(['Squat', 'Panca Piana'], 2));
    expect(Object.keys(aggiornaSedute(compilaProtocollo(proto(['Squat', 'Panca Piana'], 1)), s, opz))).toHaveLength(3);
    expect(nomi(aggiornaSedute(compilaProtocollo(proto(['Squat', 'Panca Piana'], 3)), s, opz)).slice(6)).toEqual(['11-16 Squat', '11-18 Panca Piana', '11-20 Squat']);
  });
});

describe('Nell\'app', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); });
  const tocca = t => { const b = [...document.querySelectorAll('button')].find(x => (x.getAttribute('aria-label') || x.textContent.trim()).startsWith(t)); if (!b) throw new Error(`manca "${t}"`); fireEvent.click(b); };
  const legge = k => JSON.parse(localStorage.getItem(k));
  const avvia = () => {
    localStorage.setItem('pb_miei_protocolli', JSON.stringify([{ ...proto(['Squat', 'Panca Piana'], 2), calendario: { giorni: ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'], ordine: null } }]));
    const r = render(<PowerbuildingAppRoot />);
    vaiA(r.container, 'Protocolli'); tocca('Metti in calendario'); tocca('Avvia');
    return r.container;
  };
  it('il tasto porta le modifiche nel diario', () => {
    const c = avvia();
    vaiA(c, 'Protocolli'); tocca('Modifica');
    fireEvent.click(document.querySelector('button[aria-expanded]')); tocca('Togli esercizio'); tocca('Conferma');
    expect(document.body.textContent).toContain('✓ Calendario aggiornato');
    expect(new Set(Object.values(legge('pb_sessions')).map(x => x.sessione[0].nome))).toEqual(new Set(['Panca Piana']));
  });
  it('il diario resta com\'era finché non confermi, e uscendo te lo chiede', () => {
    const c = avvia(), prima = nomi(legge('pb_sessions')), piano = legge('pb_miei_protocolli');
    vaiA(c, 'Protocolli'); tocca('Modifica');
    expect(document.body.textContent).not.toContain('Vuoi confermare');
    fireEvent.click(document.querySelector('button[aria-expanded]')); tocca('Togli esercizio');
    expect(nomi(legge('pb_sessions'))).toEqual(prima);
    vaiA(c, 'Progressi');
    expect(document.querySelector('[role="dialog"]').textContent).toContain('Vuoi confermare le modifiche?');
    tocca('Decido dopo');
    expect(document.querySelector('[role="dialog"]')).toBe(null);
    vaiA(c, 'Protocolli'); tocca('Scarta');
    expect(legge('pb_miei_protocolli')).toEqual(piano);
    expect(nomi(legge('pb_sessions'))).toEqual(prima);
    vaiA(c, 'Progressi');
    expect(document.querySelector('[role="dialog"]')).toBe(null);
  });
  it('pausa e ripresa in un giorno di allenamento non perdono sedute', () => {
    const c = avvia(), prima = nomi(legge('pb_sessions'));
    expect(prima[0].startsWith(oggiChiave().slice(5))).toBe(true);
    vaiA(c, 'Protocolli'); tocca('Metti in pausa'); tocca('Riprendi');
    expect(nomi(legge('pb_sessions'))).toEqual(prima);
  });
});
