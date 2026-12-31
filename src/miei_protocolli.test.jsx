import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, cleanup, fireEvent, act } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { METODI, metodiPer, compilaProtocollo } from './lib/metodi.js';
import { buildSessioneProtocollo } from './lib/schedule.js';
import { riferimentiTutti } from './lib/carichiRiferimento.js';
import { giorniPrima, oggiChiave } from './lib/dateKeys.js';

const es = (nome, metodo, extra = {}) => ({ nome, metodo, serie: 5, reps: '5', pct: 70, passo: 2.5, ...extra });
const proto = (esercizi, settimane = 6) => ({ id: 'mio_1', nome: 'Il mio', settimane, sedute: [{ nome: 'Seduta A', esercizi }] });
const carichi = (p, w, rms, bw = 80) => buildSessioneProtocollo(compilaProtocollo(p), 0, w, rms, bw).sessione.map(e => e.serie.map(s => s.kg));

describe('Metodi in memoria', () => {
  it('ci sono tutti, e ognuno ha la sua tabella', () => {
    expect(METODI.filter(m => m.righe).map(m => m.nome)).toEqual(['5/3/1', 'RIRR', 'A.P.R.E.E.', 'EVAt', '605', 'Pyr7', 'Wave6', 'Russian Bear', 'TS-BO']);
    for (const m of METODI.filter(x => x.righe)) {
      for (const r of m.righe) {
        expect(r.celle).toHaveLength(m.intestazioni.length);
        expect(r.celle.join()).not.toMatch(/undefined|NaN|null/);
      }
    }
  });
  it('ogni metodo compare solo sulle alzate per cui è scritto', () => {
    const ids = n => metodiPer(n).map(m => m.id);
    expect(ids('Leg press')).toEqual(['libero', 'pct']);
    expect(ids('Panca Piana')).toContain('tsbo');
    expect(ids('Deadlift')).toEqual(ids('Stacco da terra'));
    expect(ids('Squat')).not.toContain('tsbo');
    expect(ids('Front squat')).toEqual(['libero', 'pct', 'pyr7', 'wave6']);
  });
});

describe('Dal protocollo personale ai carichi', () => {
  const rms = { squat: 100, bench: 100, squat_tm: 90 };
  it('ogni metodo scrive i kg della sua settimana', () => {
    expect(carichi(proto([es('Squat', '531')]), 0, rms)).toEqual([['67.5', '72', '76.5']]);
    expect(carichi(proto([es('Squat', 'rirr')]), 1, rms)).toEqual([Array(6).fill('84')]);
    expect(carichi(proto([es('Panca Piana', 'tsbo')]), 0, rms)).toEqual([['80', '68', '68', '68', '68']]);
    expect(carichi(proto([es('Squat', 'evat')]), 0, rms)).toEqual([Array(6).fill('70')]);
    expect(carichi(proto([es('Squat', 'russianBear')]), 5, rms)).toEqual([['92.5', '82.5', '75']]);
    expect(carichi(proto([es('Front squat', 'pyr7')]), 0, rms)[0][0]).toBe('58.5'); // 78% del 75% di 100
  });
  it('un metodo più corto del protocollo ricomincia', () => {
    const p = proto([es('Squat', '531')], 8);
    expect(carichi(p, 4, rms)).toEqual(carichi(p, 0, rms));
  });
  it('la percentuale a scelta sale ogni settimana e si ferma al 100', () => {
    expect(carichi(proto([es('Leg press', 'pct')]), 2, { 'leg press': 200 })).toEqual([Array(5).fill('150')]);
    expect(carichi(proto([es('Squat', 'pct', { pct: 95, passo: 5 })]), 3, rms)[0][0]).toBe('100');
  });
  it('A.P.R.E.E.: il 100% di A è il 6RM, non il massimale', () => {
    expect(carichi(proto([es('Squat', 'apree')]), 0, { squat: 120 })[0].slice(0, 3)).toEqual(['50', '75', '100']);
  });
  it('sugli zavorrati si scrive la zavorra, non il totale', () => {
    expect(carichi(proto([es('Trazioni Zavorrate', '531')]), 0, { pullupZav_tm: 120 })).toEqual([['10', '16', '22']]);
  });
  it('un metodo non valido per l\'esercizio diventa serie e ripetizioni', () => {
    expect(compilaProtocollo(proto([es('Leg press', '531')])).giorni[0].esercizi[0].tipo).toBe('standard');
  });
  it('i riferimenti valgono per ogni esercizio, tranne le trazioni senza zavorra', () => {
    const k = giorniPrima(oggiChiave(), 2);
    const r = riferimentiTutti({ [k]: { sessione: [{ nome: 'Leg press', serie: [{ kg: 200, reps: 1 }] }, { nome: 'Trazioni', serie: [{ kg: 10, reps: 1 }] }, { nome: 'Deadlift', serie: [{ kg: 180, reps: 1 }] }] } }, { weight: 80 });
    expect(r['leg press']).toBe(200);
    expect(r.trazioni).toBeUndefined();
    expect(r.dead).toBe(180);
  });
});

describe('Nell\'app', () => {
  beforeEach(() => {
    cleanup(); localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-28T10:00:00')); // lunedì
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80, squat1rm: 100, bench1rm: 80 }));
  });
  afterEach(() => vi.useRealTimers());
  const leggi = k => JSON.parse(localStorage.getItem(k));
  const bottone = t => [...document.body.querySelectorAll('button')].find(b => b.textContent.trim() === t);
  const semina = (p, sessions = {}) => { localStorage.setItem('pb_miei_protocolli', JSON.stringify([p])); localStorage.setItem('pb_sessions', JSON.stringify(sessions)); };

  it('i protocolli pronti non si trovano più', () => {
    const { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Protocolli');
    expect(document.body.textContent).not.toMatch(/Titano|Kratos|Gladiator|Zeus|Definizione 5A|Blocco Base/);
    expect(document.body.textContent).not.toContain('Russian Bear');                 // i metodi stanno chiusi
    fireEvent.click(document.querySelector('button[aria-expanded="false"]'));
    expect(document.body.textContent).toContain('Russian Bear');
  });

  it('si crea, si compone e si mette in calendario', () => {
    const { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Protocolli');
    fireEvent.click(bottone('Crea protocollo'));
    fireEvent.click(bottone('Esercizi'));
    fireEvent.click([...document.body.querySelectorAll('button')].find(b => b.textContent.replace('+', '').trim() === 'Squat'));
    fireEvent.click(bottone('Aggiungi 1 esercizio'));
    fireEvent.click([...document.body.querySelectorAll('button[aria-expanded]')].find(b => b.textContent.includes('Squat')));
    fireEvent.click(bottone('5/3/1'));
    fireEvent.click(bottone('Metti in calendario'));
    fireEvent.click([...document.body.querySelectorAll('button')].find(b => /^Avvia: 6 sedute/.test(b.textContent)));
    const s = leggi('pb_sessions');
    expect(Object.keys(s).sort()).toEqual(['2026-12-28', '2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25', '2027-02-01']);
    expect(s['2026-12-28'].sessione[0].serie.map(x => x.kg)).toEqual(['67.5', '72', '76.5']);
    expect(leggi('pb_protocol_state').trainingMax).toEqual({ squat: 90 });
  });

  it('le sedute vecchie restano finché non le tolgo, e quelle svolte non si toccano', () => {
    const futura = { fromHybrid: true, tipoHybrid: 'zulu', sessione: [{ nome: 'Squat', serie: [{ kg: '80', reps: '5' }] }] };
    semina(proto([es('Squat', 'libero')]), { '2026-12-30': futura, '2027-01-02': { sessione: [{ nome: 'Dip', serie: [{ kg: '', reps: 5 }] }] } });
    const { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Protocolli');
    expect(Object.keys(leggi('pb_sessions'))).toHaveLength(2);
    fireEvent.click(bottone('Togli dal calendario'));
    fireEvent.click(bottone('Toglierle tutte? Non si recuperano'));
    expect(Object.keys(leggi('pb_sessions'))).toEqual(['2027-01-02']);
  });

  it('nel giorno occupato sostituisce la seduta generata, mai quella scritta da me', () => {
    const vecchia = { fromProtocol: true, protocolloId: '1', sessione: [{ nome: 'Dip', fromProtocol: true, serie: [{ kg: '5', reps: '5' }] }] };
    const mia = { sessione: [{ nome: 'Dip', serie: [{ kg: '5', reps: '5' }] }] };
    semina(proto([es('Squat', 'libero')], 2), { '2026-12-28': vecchia, '2027-01-04': mia });
    const { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Protocolli');
    fireEvent.click(bottone('Avvia'));
    fireEvent.click([...document.body.querySelectorAll('button')].find(b => /^Avvia: 1 sedut/.test(b.textContent)));
    const s = leggi('pb_sessions');
    expect(s['2026-12-28'].protocolloId).toBe('mio_1');
    expect(s['2027-01-04'].sessione[0].nome).toBe('Dip');
  });

  it('aprire un giorno e uscirne non segna le serie come svolte', () => {
    semina(proto([]), { '2026-12-28': { fromProtocol: true, protocolloId: '1', sessione: [{ nome: 'Dip', fromProtocol: true, serie: [{ kg: '5', reps: '5' }] }] } });
    const { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Protocolli');
    expect(leggi('pb_sessions')['2026-12-28'].sessione[0].serie[0].ts).toBeUndefined();
  });

  it('5/3/1: la terza settimana alza il Training Max una volta sola e aggiorna le sedute dopo', () => {
    const p = proto([es('Squat', '531')], 8);
    const rms = { squat: 100, squat_tm: 90 };
    const date = ['2026-12-14', '2026-12-21', '2026-12-28', '2027-01-04', '2027-01-11'];
    semina(p, Object.fromEntries(date.map((d, w) => [d, buildSessioneProtocollo(compilaProtocollo(p), 0, w, rms, 80)])));
    localStorage.setItem('pb_protocol_state', JSON.stringify({ protocolloId: 'mio_1', giorni: ['Lun'], startDate: '2026-12-14', inizio: '2026-12-14', trainingMax: { squat: 90 } }));
    const { container } = render(<PowerbuildingAppRoot />);
    const scrivi = n => {
      fireEvent.click([...container.querySelectorAll('span')].filter(x => x.textContent === '⋯').at(-1));
      fireEvent.change([...document.body.querySelectorAll('input[inputmode=decimal]')].at(-2), { target: { value: n } });
      fireEvent.click(bottone('Salva'));
    };
    scrivi('4'); scrivi('5');
    expect(leggi('pb_protocol_state').trainingMax.squat).toBe(95);
    const s = leggi('pb_sessions');
    expect(s['2027-01-11'].sessione[0].serie.map(x => x.kg)).toEqual(['71.5', '76', '81']);
    expect(s['2026-12-21'].sessione[0].serie[0].kg).toBe('72');
  });
});
