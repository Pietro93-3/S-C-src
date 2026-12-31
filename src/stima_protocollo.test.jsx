import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { stimaProtocollo } from './lib/stimaProtocollo.js';
import { serieSettimanaliPerGruppo } from './lib/statsIpertrofia.js';
import { compilaProtocollo } from './lib/metodi.js';
import { buildSessioneProtocollo, generaSlotCalendario } from './lib/schedule.js';

const es = (nome, x = {}) => ({ nome, metodo: 'libero', serie: 3, reps: '8', pct: 70, passo: 0, ...x });
const p = (sedute, settimane = 4) => ({ id: 'p', nome: 'P', settimane, sedute: sedute.map((esercizi, i) => ({ nome: 'ABC'[i], esercizi })) });
const tre = ['Lun', 'Mer', 'Ven'];

describe('Serie per muscolo di un protocollo', () => {
  it('sono quelle che si ritrovano in Progressi dopo averlo fatto', () => {
    const q = p([[es('Panca Piana'), es('Squat', { serie: 4 })], [es('Rematore bilanciere', { serie: 5 })]]);
    const s = stimaProtocollo(q, { giorni: tre });
    const c = compilaProtocollo(q), fatte = generaSlotCalendario({ protocollo: c, giorni: tre, dataDal: '2026-11-02' })
      .map(x => ({ date: x.date, sessione: buildSessioneProtocollo(c, x.giornoTipoIdx, x.settimana, {}).sessione }));
    const vere = serieSettimanaliPerGruppo(fatte, { settimane: 4, todayKey: '2026-11-29' });
    for (const g of Object.keys(vere)) expect(s.gruppi[g].da).toBe(vere[g].serieSettimana);
    expect(s.gruppi.Chest).toEqual({ da: 4.5, a: 4.5, volte: 1.5 });
    expect(s.pct).toBeNull();
  });
  it('3-5 serie per 8-10 dà un intervallo, i cedimenti contano, i riscaldamenti no', () => {
    const s = stimaProtocollo(p([[es('Panca Piana', { serie: 3, serieMax: 5, reps: '8-10' })]]), { giorni: tre });
    expect([s.gruppi.Chest.da, s.gruppi.Chest.a]).toEqual([9, 15]);
    expect(stimaProtocollo(p([[es('Panca Piana', { metodo: 'apree' })]], 1), { giorni: ['Lun'] }).gruppi.Chest.da).toBe(3);
  });
  it('l\'intensità è del massimale anche dove il metodo usa Training Max o 6RM', () => {
    const di = (m, x) => stimaProtocollo(p([[es('Squat', { metodo: m, ...x })]], 1), { giorni: ['Lun'] }).pct?.media;
    expect(di('pct', { pct: 72.5 })).toBe(73);
    expect(di('531')).toBe(72);
    expect(di('rirr')).toBe(80);
    expect(di('apree')).toBe(84);
    for (const m of ['evat', '605', 'pyr7', 'wave6', 'russianBear']) { expect(di(m)).toBeGreaterThan(60); expect(di(m)).toBeLessThan(95); }
    const s = stimaProtocollo(p([[es('Squat', { metodo: 'pct', passo: 5 }), es('Leg press', { metodo: 'pct', pct: 60 })]], 3), { giorni: ['Lun'], rif: { squat: 137 } });
    expect(s.pct).toEqual({ media: 68, settimane: [65, 68, 70], esercizi: [{ nome: 'Squat', da: 70, a: 80 }, { nome: 'Leg press', da: 60, a: 60 }] });
  });
  it('coi kg serve un massimale, senza non si inventa', () => {
    const q = { id: 'x', nome: '', piano: [[[{ t: 'es', nome: 'Squat', metodo: 'kg', righe: [{ kg: '80', reps: '5' }, { kg: '80', reps: '' }] }], [], [], [], [], [], []]] };
    expect(stimaProtocollo(q)).toMatchObject({ pct: null, gruppi: { Legs: { da: 2 } } });
    expect(stimaProtocollo(q, { rif: { squat: 100 } }).pct.media).toBe(80);
  });
  it('vuoto: niente da dire', () => {
    expect(stimaProtocollo(p([[]]), { giorni: ['Lun'] })).toBeNull();
  });
});

describe('A cosa è rivolto', () => {
  const di = (es, sett = 1) => stimaProtocollo(p([es], sett), { giorni: ['Lun'] }).fini;
  it('forza, massa, resistenza o misto', () => {
    expect(di([es('Squat', { reps: '3-5' })]).verso).toEqual(['forza']);
    expect(di([es('Squat', { reps: '8-10' }), es('Panca Piana', { reps: '12' })])).toMatchObject({ verso: ['massa'], quote: { forza: 0, massa: 100, resistenza: 0 } });
    expect(di([es('Squat', { reps: '20' })]).verso).toEqual(['resistenza']);
    expect(di([es('Squat', { reps: '5' }), es('Curl martello', { reps: '10' })]).verso).toEqual(['forza', 'massa']);
  });
  it('la percentuale corregge le ripetizioni', () => {
    expect(di([es('Squat', { metodo: 'pct', reps: '5', pct: 60 })]).verso).toEqual(['massa']);
    expect(di([es('Squat', { metodo: 'pct', reps: '6', pct: 87.5 })]).verso).toEqual(['forza']);
    expect(di([es('Squat', { metodo: 'pyr7' })]).verso).toEqual(['forza']);
    expect(di([es('Squat', { metodo: '605' })]).verso).toEqual(['massa']);
  });
  it('dice se cambia strada a metà', () => {
    const v = (reps, pct) => ({ serie: 4, reps, pct });
    expect(di([es('Squat', { metodo: 'pct', perSett: [v('10', 65), v('8', 70), v('4', 85), v('3', 90)] })], 4)).toMatchObject({ da: ['massa'], a: ['forza'] });
  });
});

it('con lo scarico in fondo si vede fin dove sale', () => {
  const s = stimaProtocollo(p([[es('Squat', { metodo: 'pct', passo: 5, perSett: [null, null, null, { serie: 2, reps: '8', pct: 70 }] })]]), { giorni: ['Lun'] });
  expect(s.pct.esercizi).toEqual([{ nome: 'Squat', da: 70, picco: 80, a: 70 }]);
});

describe('Cardio e condizionamento', () => {
  const di = (es, g = ['Lun', 'Gio']) => stimaProtocollo(p([es]), { giorni: g });
  it('minuti, intensità e quanti ne contano per l\'OMS', () => {
    const s = di([{ t: 'cardio', tipo: 'corsa', durataMin: 30, intensita: 'facile' }, { t: 'cardio', tipo: 'bici', durataMin: 20, intensita: 'intensa' }]);
    expect(s.fini).toBeNull();
    expect(s.cardio).toMatchObject({ minuti: 100, equivalenti: 140, volte: 4, intensita: { facile: 60, moderata: 0, intensa: 40 }, circuiti: {}, senza: [] });
  });
  it('Afterburner, circuiti col cronometro, e quelli senza durata', () => {
    const s = di([{ t: 'circ', id: 'cbi-4', v: 'classica', aft: { tipo: 'cyclette', min: 40, n: 4, sec: 30, riposo: 90 }, piuMin: 5 }, { t: 'circ', id: 'cai-40', v: 'classica' }, { t: 'circ', id: 'cai-7', v: 'classica' }], ['Lun']).cardio;
    expect(s.settimane[1] - s.settimane[0]).toBe(5);
    expect(s.settimane[0]).toBeGreaterThan(70); expect(s.settimane[0]).toBeLessThan(100);
    expect(s.circuiti).toEqual({ cbi: 1, cai: 2 });
    expect(s.senza).toHaveLength(1);
  });
});

describe('Nell\'app', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); });
  it('si vede mentre si compone, e cambia coi giorni', () => {
    localStorage.setItem('pb_miei_protocolli', JSON.stringify([p([[es('Panca Piana', { metodo: 'pct', serie: 5 })]])]));
    const { container } = render(<PowerbuildingAppRoot />);
    const tocca = t => fireEvent.click([...document.querySelectorAll('button')].find(b => b.textContent.trim() === t));
    const apri = () => fireEvent.click([...document.querySelectorAll('button[aria-expanded]')].find(b => b.textContent.includes('70%Poche')));
    vaiA(container, 'Protocolli'); fireEvent.click(document.querySelector('button[aria-label^="Modifica"]'));
    expect(document.body.textContent).toContain('Massa · 70%Poche serie per');
    apri();
    expect(document.querySelector('[aria-label="Petto: 5 serie a settimana"]')).toBeTruthy();
    expect(document.body.textContent).toContain('Intensità media70%');
    tocca('Metti in calendario'); apri(); tocca('Gio');
    expect(document.querySelector('[aria-label="Petto: 10 serie a settimana"]')).toBeTruthy();
  });
  it('la riga in breve dice anche dove le serie sono troppe', () => {
    localStorage.setItem('pb_miei_protocolli', JSON.stringify([{ ...p([[es('Panca Piana', { serie: 8 })]]), calendario: { giorni: tre, ordine: null, n: 1 } }]));
    const { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Protocolli'); fireEvent.click(document.querySelector('button[aria-label^="Modifica"]'));
    expect(document.body.textContent).toContain('Poche serie per gambe, schiena, addome; tante per petto');
  });
});
