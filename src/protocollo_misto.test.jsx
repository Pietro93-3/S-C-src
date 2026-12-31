import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { intervalloRecupero, scriviRecupero, durataRecupero } from './lib/recupero.js';
import { compilaProtocollo, nomeCopia } from './lib/metodi.js';
import { buildSessioneProtocollo, generaSlotCalendario, ordineSolito, ordineScelto } from './lib/schedule.js';
import { sedutaToccata, sedutaFatta } from './lib/progressoProtocollo.js';
import { creaLink, leggiLink, pacchettoProtocollo } from './lib/condividi.js';

const aft = { tipo: 'cyclette', min: 40, n: 4, sec: 30, riposo: 90 };
const p = { id: 'p', nome: 'Misto', settimane: 3, sedute: [{ nome: 'A', esercizi: [
  { nome: 'Squat', metodo: 'pct', serie: 3, reps: '5', pct: 70, passo: 2.5 },
  { t: 'circ', id: 'cbi-4', v: 'classica', aft, piuMin: 5 },
  { t: 'cardio', tipo: 'corsa', durataMin: 30, distanzaKm: 5, intensita: 'facile', piuMin: 10 },
] }] };

describe('Circuiti e cardio in un protocollo a sedute', () => {
  it('in diario coi minuti che salgono ogni settimana', () => {
    const c = compilaProtocollo(p), s = [0, 2].map(w => buildSessioneProtocollo(c, 0, w, { squat: 100 }, 70));
    expect(s[0].sessione.map(e => e.nome)).toEqual(['Squat', expect.stringMatching(/afterburner/i), 'Corsa']);
    expect(s[0].sessione[1].aft).toEqual(aft);
    expect(s[0].sessione[2].previsto).toEqual({ tipo: 'corsa', durataMin: 30, distanzaKm: 5, intensita: 'facile' });
    expect(s[1].sessione[0].serie[0].kg).toBe('75');
    expect(s[1].sessione[1].aft.min).toBe(50);
    expect(s[1].sessione[2].previsto.durataMin).toBe(50);
    expect(s.some(sedutaToccata) || s.some(sedutaFatta)).toBe(false);
    expect(s[1].sessione.every(e => e.fromProtocol && e.settimana === 2)).toBe(true);
  });
  it('si manda con un link', async () => {
    const r = await leggiLink(await creaLink(pacchettoProtocollo(p).dati, 'https://x/'));
    expect(r.protocollo.sedute).toEqual(p.sedute);
  });
});

describe('Da 3 a 5 serie per 8-10', () => {
  const q = { id: 'q', nome: 'Q', settimane: 2, sedute: [{ nome: 'A', esercizi: [
    { nome: 'Curl martello', metodo: 'libero', serie: 3, serieMax: 5, reps: '8-10', pct: 70, passo: 2.5, rec: "2'-4'" },
    { nome: 'Squat', metodo: 'pct', serie: 3, serieMax: 4, reps: '4-6', pct: 70, passo: 0 },
  ] }] };
  it('in diario nascono le tre serie da 8-10, le altre a scelta', () => {
    const [a, b] = buildSessioneProtocollo(compilaProtocollo(q), 0, 0, { squat: 100 }, 70).sessione;
    expect(a.serie.map(s => s.reps)).toEqual(['8-10', '8-10', '8-10']);
    expect([a.serieMax, b.serieMax, b.serie.length]).toEqual([5, 4, 3]);
    expect(a.commento).toBe('Serie: 3-5x8-10');
    expect([a.rec, durataRecupero(a), b.rec]).toEqual(["2'-4'", 120, undefined]);
  });
  it('il recupero si legge e si riscrive', () => {
    for (const [t, da, a] of [["2'-4'", 2, 4], ["1'30''", 1.5, null], ["45''-1'15''", 0.75, 1.25]]) { expect(intervalloRecupero(t)).toEqual([da, a]); expect(scriviRecupero(da, a)).toBe(t); }
    expect([intervalloRecupero('90 s'), intervalloRecupero('2-3 min'), intervalloRecupero(''), scriviRecupero(0, 4)]).toEqual([[1.5, null], [2, 3], [null, null], '']);
  });
  it('si manda uguale', async () => {
    expect((await leggiLink(await creaLink(pacchettoProtocollo(q).dati, 'https://x/'))).protocollo.sedute).toEqual(q.sedute);
  });
});

it('giorni e ordine viaggiano col protocollo; con una seduta in più si torna all\'alternanza', async () => {
  const q = { ...p, sedute: [...p.sedute, { nome: 'B', esercizi: p.sedute[0].esercizi }], calendario: { giorni: ['Lun', 'Ven'], ordine: [0, 1, 1, 1], n: 2 } };
  expect((await leggiLink(await creaLink(pacchettoProtocollo(q).dati, 'https://x/'))).protocollo.calendario).toEqual(q.calendario);
  expect(ordineScelto(q, 2)).toEqual([0, 1, 1, 1]);
  expect(ordineScelto({ ...q, sedute: [...q.sedute, q.sedute[0]] }, 2)).toBeNull();
});

describe('Settimana per settimana', () => {
  const q = { id: 'q', nome: 'Q', settimane: 3, sedute: [{ nome: 'A', esercizi: [
    { nome: 'Squat', metodo: 'pct', serie: 4, reps: '8', pct: 70, passo: 2.5, rec: "2'", perSett: [null, { serie: 5, serieMax: 6, reps: '3-5', pct: 85, rec: "3'-4'" }, null] },
    { nome: 'Curl martello', metodo: 'libero', serie: 3, reps: '10', pct: 70, passo: 0, perSett: [null, null, { serie: 2, reps: '12', pct: 70 }] },
  ] }] };
  it('solo quella cambiata è diversa', () => {
    const di = w => buildSessioneProtocollo(compilaProtocollo(q), 0, w, { squat: 100 }, 70).sessione.map(e => [e.serie.length, e.serie[0].reps, e.serie[0].kg, e.serieMax, e.rec]);
    expect(di(0)).toEqual([[4, '8', '70', undefined, "2'"], [3, '10', '', undefined, undefined]]);
    expect(di(1)).toEqual([[5, '3-5', '85', 6, "3'-4'"], [3, '10', '', undefined, undefined]]);
    expect(di(2)).toEqual([[4, '8', '75', undefined, "2'"], [2, '12', '', undefined, undefined]]);
  });
  it('si manda uguale', async () => {
    expect((await leggiLink(await creaLink(pacchettoProtocollo(q).dati, 'https://x/'))).protocollo.sedute).toEqual(q.sedute);
  });
});

describe('Superset e copie', () => {
  const e = (nome, x) => ({ nome, metodo: 'libero', serie: 3, reps: '8', pct: 70, passo: 0, ...x });
  const q = { id: 'q', nome: 'Q', settimane: 2, sedute: [{ nome: 'A', esercizi: [e('Panca Piana', { ss: true }), e('Rematore bilanciere'), { t: 'circ', id: 'cai-40', v: 'classica', ss: true }, e('Plank', { ss: true })] }] };
  it('il superset arriva in diario, tranne sull\'ultimo, e si manda', async () => {
    expect(buildSessioneProtocollo(compilaProtocollo(q), 0, 0, {}).sessione.map(x => !!x.superset)).toEqual([true, false, true, false]);
    expect((await leggiLink(await creaLink(pacchettoProtocollo(q).dati, 'https://x/'))).protocollo.sedute).toEqual(q.sedute);
  });
  it('i nomi delle copie', () => {
    expect([nomeCopia('Grey man'), nomeCopia('Grey man 2'), nomeCopia('Grey man', ['Grey man 2']), nomeCopia('')]).toEqual(['Grey man 2', 'Grey man 3', 'Grey man 3', 'Protocollo 2']);
    expect(nomeCopia('x'.repeat(40)).length).toBeLessThanOrEqual(40);
  });
});

describe('L\'ordine delle sedute', () => {
  const tre = ['Lun', 'Mer', 'Ven'], lettere = (n, giorni, x = {}) => {
    const s = generaSlotCalendario({ protocollo: { giorni: Array(n).fill({}), settimane: 4 }, giorni, dataDal: '2027-01-04', ...x });
    const out = []; for (const q of s) out[q.settimana] = (out[q.settimana] || '') + 'ABC'[q.giornoTipoIdx]; return out;
  };
  it('due sedute in tre giorni: ABA, BAB, ABA, BAB', () => {
    expect(lettere(2, tre)).toEqual(['ABA', 'BAB', 'ABA', 'BAB']);
    expect(lettere(3, ['Lun', 'Gio'])).toEqual(['AB', 'CA', 'BC', 'AB']);
    expect(ordineSolito(2, 4)).toEqual([0, 1, 0, 1]);
  });
  it('scelto a mano, anche riprendendo a metà', () => {
    const ordine = [0, 0, 1, 1, 1, 0];
    expect(lettere(2, tre, { ordine })).toEqual(['AAB', 'BBA', 'AAB', 'BBA']);
    const s = generaSlotCalendario({ protocollo: { giorni: [{}, {}], settimane: 4 }, giorni: tre, dataDal: '2027-01-04', ordine, settimanaStart: 1, giornoStart: 2 });
    expect(s.slice(0, 4).map(x => x.giornoTipoIdx)).toEqual([0, 0, 0, 1]);
  });
});

describe('Nell\'app', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); });
  const tocca = t => { const b = [...document.querySelectorAll('button')].find(x => (x.getAttribute('aria-label') || x.textContent.trim()).startsWith(t)); if (!b) throw new Error(`manca "${t}"`); fireEvent.click(b); };
  it('un protocollo di solo cardio si crea e va in calendario', () => {
    const { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Protocolli');
    tocca('Crea protocollo'); tocca('Cardio: aggiungi'); tocca('Cyclette');
    tocca('Più aumento minuti');
    expect(document.body.textContent).toContain('30 → 31 → 32');
    tocca('Metti in calendario'); tocca('Avvia');
    const s = Object.values(JSON.parse(localStorage.getItem('pb_sessions')));
    expect(s.length).toBeGreaterThan(4);
    expect(s.map(x => x.sessione[0].previsto.durataMin)).toContain(32);
  });
  it('la griglia mostra ABA e BAB e si cambia toccando', () => {
    const sed = nome => ({ nome, esercizi: [{ nome: nome === 'Petto' ? 'Panca Piana' : 'Squat', metodo: 'libero', serie: 3, reps: '8', pct: 70, passo: 0 }] });
    localStorage.setItem('pb_miei_protocolli', JSON.stringify([{ id: 'q', nome: 'Q', settimane: 4, sedute: [sed('Petto'), sed('Seduta B')] }]));
    const { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Protocolli'); tocca('Metti in calendario');
    tocca('Lun'); tocca('Lun'); tocca('Mar');
    const griglia = () => [...document.querySelectorAll('button[aria-label^="Settimana "]')].map(b => b.textContent).join('');
    expect(griglia()).toBe('ABABAB');
    expect(document.body.textContent).toContain('A = Petto');
    tocca('Settimana 2, '); expect(griglia()).toBe('ABAAAB');
    tocca('Avvia');
    const st = JSON.parse(localStorage.getItem('pb_protocol_state'));
    expect(st.ordine).toEqual([0, 1, 0, 0, 0, 1]);
    const s = Object.entries(JSON.parse(localStorage.getItem('pb_sessions'))).sort().map(([, x]) => 'AB'[x.giornoTipoIdx]).join('');
    expect(s).toBe('ABAAABABAAAB');
  });
  it('si scrive da 3 a 5 per 8-10, e la quarta si aggiunge dal riquadro', () => {
    const es = { nome: 'Curl martello', metodo: 'libero', serie: 3, reps: '8', pct: 70, passo: 0 };
    localStorage.setItem('pb_miei_protocolli', JSON.stringify([{ id: 'q', nome: 'Q', settimane: 1, sedute: [{ nome: 'A', esercizi: [es] }] }]));
    const { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Protocolli'); tocca('Modifica');
    fireEvent.click(document.querySelector('button[aria-expanded]'));
    const scrivi = (nome, ...v) => { const i = document.querySelector(`input[aria-label="${nome}"]`); fireEvent.focus(i); for (const x of v) fireEvent.change(i, { target: { value: x } }); fireEvent.blur(i); };
    scrivi('Serie, fino a', '5'); scrivi('Ripetizioni, fino a', '1', '10');
    scrivi('Recupero in minuti', '2'); scrivi('Recupero in minuti, fino a', '4');
    const salvato = () => JSON.parse(localStorage.getItem('pb_miei_protocolli'))[0].sedute[0].esercizi[0];
    expect(salvato()).toMatchObject({ serie: 3, serieMax: 5, reps: '8-10', rec: "2'-4'" });
    scrivi('Recupero in minuti', '0'); expect(salvato().rec).toBeUndefined();
    scrivi('Recupero in minuti', '1.5'); expect(salvato().rec).toBe("1'30''"); scrivi('Recupero in minuti, fino a', '3');
    expect(document.body.textContent).toContain('3-5×8-10');
    scrivi('Serie, fino a', '2'); expect(salvato().serieMax).toBeUndefined();
    scrivi('Serie, fino a', '5');
    tocca('Metti in calendario'); tocca('Avvia'); tocca('Aggiungi la serie 4');
    const s = Object.values(JSON.parse(localStorage.getItem('pb_sessions')))[0].sessione[0].serie;
    expect(s.map(x => x.reps)).toEqual(['8-10', '8-10', '8-10', '8-10']);
    tocca('Aggiungi la serie 5');
    expect(document.body.textContent).not.toContain('fino a 5');
  });
  it('si cambia una settimana, la si porta avanti e si torna indietro', () => {
    localStorage.setItem('pb_miei_protocolli', JSON.stringify([{ id: 'q', nome: 'Q', settimane: 4, sedute: [{ nome: 'A', esercizi: [{ nome: 'Squat', metodo: 'pct', serie: 3, reps: '8', pct: 70, passo: 2.5 }] }] }]));
    const { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Protocolli'); tocca('Modifica');
    fireEvent.click(document.querySelector('button[aria-expanded]'));
    const es = () => JSON.parse(localStorage.getItem('pb_miei_protocolli'))[0].sedute[0].esercizi[0];
    tocca('Cambia settimana per settimana'); tocca('Settimana 2: 3×8 @72,5%'); tocca('Più percentuale settimana 2');
    expect(es().perSett).toEqual([null, { serie: 3, pct: 75 }, null, null]);
    tocca('Uguale nelle settimane dopo'); expect(es().perSett.map(x => x?.pct)).toEqual([undefined, 75, 75, 75]);
    tocca('Rimetti com\'era'); expect(es().perSett.map(x => x?.pct)).toEqual([undefined, undefined, 75, 75]);
    tocca('Settimana 3'); tocca('Rimetti'); tocca('Settimana 4'); tocca('Rimetti');
    expect(es().perSett).toBeUndefined();
  });
  it('tolta una seduta, l\'altra mostra i suoi numeri e i nomi non si ripetono', () => {
    const E = (nome, serie, reps) => ({ nome, metodo: 'libero', serie, reps, pct: 70, passo: 0 });
    localStorage.setItem('pb_miei_protocolli', JSON.stringify([{ id: 'q', nome: 'Q', settimane: 4, sedute: [{ nome: 'Seduta A', esercizi: [E('Squat', 7, '3')] }, { nome: 'Seduta B', esercizi: [E('Panca Piana', 4, '12')] }] }]));
    const { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Protocolli'); tocca('Modifica'); fireEvent.click(document.querySelector('button[aria-expanded]'));
    fireEvent.click(document.querySelector('[aria-label="Togli Seduta A"]').closest('button')); tocca('Tolgo?');
    fireEvent.click(document.querySelector('button[aria-expanded]'));
    expect(['Serie', 'Ripetizioni'].map(n => document.querySelector(`input[aria-label="${n}"]`).value)).toEqual(['4', '12']);
    tocca('+ Aggiungi seduta');
    expect(JSON.parse(localStorage.getItem('pb_miei_protocolli'))[0].sedute.map(s => s.nome)).toEqual(['Seduta B', 'Seduta A']);
  });
  it('a corpo libero salgono le ripetizioni, e le tenute vanno a secondi', async () => {
    const E = (nome, reps) => ({ nome, metodo: 'libero', serie: 3, reps, pct: 70, passo: 0 });
    localStorage.setItem('pb_miei_protocolli', JSON.stringify([{ id: 'q', nome: 'Q', settimane: 4, sedute: [{ nome: 'A', esercizi: [E('Piegamenti', '8-10'), E('Plank', '30')] }] }]));
    const p = () => JSON.parse(localStorage.getItem('pb_miei_protocolli'))[0], fatte = i => [0, 1, 2, 3].map(w => buildSessioneProtocollo(compilaProtocollo(p()), 0, w).sessione[i].serie.map(x => x.sec || x.reps).join());
    const { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Protocolli'); tocca('Modifica');
    fireEvent.click(document.querySelectorAll('button[aria-expanded]')[0]); tocca('Più aumento'); tocca('Più aumento');
    expect(document.body.textContent).toContain('8-10 → 10-12 → 12-14 → 14-16');
    // cambiare le serie di una settimana non ferma le ripetizioni; lo scarico scritto a mano resta
    tocca('Cambia settimana per settimana'); tocca('Settimana 2');
    const ser = [...document.querySelectorAll('input[aria-label="Serie"]')].at(-1); fireEvent.change(ser, { target: { value: '4' } }); fireEvent.blur(ser);
    tocca('Stesse serie nelle settimane dopo'); tocca('Settimana 4');
    const rip = [...document.querySelectorAll('input[aria-label="Ripetizioni"]')].at(-1); fireEvent.change(rip, { target: { value: '6' } }); fireEvent.blur(rip);
    tocca('Meno aumento');
    expect(fatte(0)).toEqual(['8-10,8-10,8-10', '9-11,9-11,9-11,9-11', '10-12,10-12,10-12,10-12', '6-16,6-16,6-16,6-16'.replace(/6-16/g, p().sedute[0].esercizi[0].perSett[3].reps)]);
    fireEvent.click([...document.querySelectorAll('button[aria-expanded]')].find(b => b.textContent.startsWith('Plank'))); 
    expect(document.querySelector('input[aria-label="Secondi"]').value).toBe('30'); tocca('Più aumento');
    expect(fatte(1)).toEqual(['30,30,30', '35,35,35', '40,40,40', '45,45,45']);
    expect(buildSessioneProtocollo(compilaProtocollo(p()), 0, 0).sessione[1].serie[0]).toMatchObject({ sec: '30', reps: '' });
    // e viaggia nel link
    const { pacchettoProtocollo, creaLink, leggiLink } = await import('./lib/condividi.js');
    const r = (await leggiLink(await creaLink(pacchettoProtocollo(p()).dati, 'https://x/'))).protocollo;
    expect([0, 1, 2, 3].map(w => buildSessioneProtocollo(compilaProtocollo(r), 0, w).sessione.map(e => e.serie.map(x => x.sec || x.reps).join()))).toEqual([0, 1, 2, 3].map(w => [fatte(0)[w], fatte(1)[w]]));
  });
  it('nei protocolli a settimane "Ogni volta" alza ripetizioni e secondi', async () => {
    const { riportaDopo } = await import('./lib/settimane.js');
    const sett = r => [[{ t: 'es', nome: 'X', metodo: 'kg', righe: [r] }], [], [], [], [], [], []], dopo = (r, piu) => riportaDopo([sett(r), sett(r), sett(r)], 0, 0, 0, piu).map(s => s[0][0].righe[0]);
    expect(dopo({ kg: '', reps: '8-10' }, 1).map(r => r.reps)).toEqual(['8-10', '9-11', '10-12']);
    expect(dopo({ kg: '', reps: '', sec: '30' }, 5).map(r => r.sec)).toEqual(['30', '35', '40']);
    expect(dopo({ kg: '20', reps: '8' }, 2.5).map(r => `${r.kg}x${r.reps}`)).toEqual(['20x8', '22.5x8', '25x8']);
  });
  it('cambiare le serie non ferma la percentuale, e quelle già ferme si rimettono in riga', () => {
    const metti = perSett => localStorage.setItem('pb_miei_protocolli', JSON.stringify([{ id: 'q', nome: 'Q', settimane: 3, sedute: [{ nome: 'A', esercizi: [{ nome: 'Squat', metodo: 'pct', serie: 3, reps: '8', pct: 60, passo: 0, perSett }] }] }]));
    const es = () => JSON.parse(localStorage.getItem('pb_miei_protocolli'))[0].sedute[0].esercizi[0];
    const kg = () => [0, 1, 2].map(w => buildSessioneProtocollo(compilaProtocollo(JSON.parse(localStorage.getItem('pb_miei_protocolli'))[0]), 0, w, { squat: 100 }, 70).sessione[0].serie[0].kg);
    const apri = () => { cleanup(); const { container } = render(<PowerbuildingAppRoot />); vaiA(container, 'Protocolli'); tocca('Modifica'); fireEvent.click(document.querySelector('button[aria-expanded]')); };
    metti(); apri();
    tocca('Cambia settimana per settimana'); tocca('Settimana 1');
    const piu = [...document.querySelectorAll('input[aria-label="Serie"]')].at(-1); fireEvent.change(piu, { target: { value: '5' } }); fireEvent.blur(piu);
    tocca('Stesse serie nelle settimane dopo');
    expect(es().perSett.map(x => [x.serie, x.pct])).toEqual([[5, undefined], [5, undefined], [5, undefined]]);
    for (let i = 0; i < 10; i++) tocca('Più aumento');
    expect(kg()).toEqual(['60', '65', '70']);
    // salvate prima della correzione: la percentuale era rimasta quella del momento
    const v = { serie: 4, reps: '8', pct: 60 };
    metti([v, v, v]); apri();
    for (let i = 0; i < 10; i++) tocca('Più aumento');
    expect(kg()).toEqual(['60', '65', '70']);
    metti([null, { ...v, pct: 62.5 }, v]); apri();
    tocca('Più aumento'); expect(document.body.textContent).toContain('non segue l\'aumento');
    tocca('Fai salire'); expect(es().perSett.map(x => x?.pct)).toEqual([undefined, undefined, undefined]);
  });
  it('ABA e BAB si scelgono già modificando, e contano nelle serie a settimana', () => {
    const e = (nome, serie) => ({ nome, metodo: 'libero', serie, reps: '8', pct: 70, passo: 0 });
    localStorage.setItem('pb_miei_protocolli', JSON.stringify([{ id: 'q', nome: 'Q', settimane: 4, sedute: [{ nome: 'Seduta A', esercizi: [e('Panca Piana', 4)] }, { nome: 'Seduta B', esercizi: [e('Squat', 4)] }] }]));
    const { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Protocolli'); tocca('Modifica');
    const petto = () => document.querySelector('[aria-label^="Petto:"]').getAttribute('aria-label');
    fireEvent.click([...document.querySelectorAll('button[aria-expanded]')].at(-1));
    expect(petto()).toBe('Petto: 4 serie a settimana');
    tocca('Sab'); expect(petto()).toBe('Petto: 6 serie a settimana');
    tocca('Settimana 2, Lun'); expect(petto()).toBe('Petto: 8 serie a settimana');
    const cal = () => JSON.parse(localStorage.getItem('pb_miei_protocolli'))[0].calendario;
    expect(cal()).toEqual({ giorni: ['Lun', 'Gio', 'Sab'], ordine: [0, 1, 0, 0, 0, 1], n: 2 });
    tocca('Metti in calendario'); tocca('Avvia');
    const lettere = () => Object.entries(JSON.parse(localStorage.getItem('pb_sessions'))).sort().map(([, x]) => (x.sessione[0].nome === 'Squat' ? 'B' : 'A')).join('');
    expect(lettere()).toBe('ABAAABABAAAB');
    // in corso: si cambia l'ordine e si aggiorna
    vaiA(container, 'Protocolli'); tocca('Modifica'); tocca('Settimana 1'); tocca('Aggiorna il calendario');
    expect(lettere()).toBe('BBAAABBBAAAB');
  });
  it('copia una seduta e tutto il protocollo, cambia un esercizio tenendo i numeri', () => {
    localStorage.setItem('pb_miei_protocolli', JSON.stringify([{ id: 'q', nome: 'Grey man', settimane: 4, sedute: [{ nome: 'Seduta A', esercizi: [{ nome: 'Panca Piana', metodo: '531', serie: 4, reps: '6-8', pct: 75, passo: 2.5, rec: "3'" }] }] }]));
    const { container } = render(<PowerbuildingAppRoot />);
    const tutti = () => JSON.parse(localStorage.getItem('pb_miei_protocolli'));
    vaiA(container, 'Protocolli'); tocca('Modifica');
    tocca('Duplica Seduta A');
    expect(tutti()[0].sedute.map(s => [s.nome, s.esercizi[0].nome])).toEqual([['Seduta A', 'Panca Piana'], ['Seduta B', 'Panca Piana']]);
    fireEvent.click(document.querySelectorAll('button[aria-expanded]')[1]); tocca('Cambia esercizio');
    fireEvent.change(document.querySelector('input[placeholder*="erca"]'), { target: { value: 'hammer' } });
    fireEvent.click([...document.querySelectorAll('button, [role=button]')].find(b => /hammer|martello/i.test(b.textContent) && b.textContent.length < 60));
    expect(tutti()[0].sedute[1].esercizi[0]).toMatchObject({ metodo: 'libero', serie: 4, reps: '6-8', rec: "3'" });
    expect(tutti()[0].sedute[1].esercizi[0].nome).not.toBe('Panca Piana');
    tocca('Fanne una copia');
    expect(tutti().map(x => x.nome)).toEqual(['Grey man', 'Grey man 2']);
    expect(document.querySelector('input[aria-label="Nome del protocollo"]').value).toBe('Grey man 2');
    expect(tutti()[1].id).not.toBe('q');
  });
});
