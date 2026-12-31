import { readFileSync } from 'node:fs';
import { alleggerisci } from './lib/alleggerisci.js';
import { versioneLeggibile } from './views/ImpostazioniView.jsx';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { transformSync } from '@babel/core';
import coloriDelTema from '../strumenti/coloriDelTema.js';
import App from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { TEMI, traduci, haColoriDelTema, scegliTema } from './lib/tema.js';
import { promemoria } from './lib/preferenze.js';
import { attrezzi, cambiaAttrezzi } from './lib/attrezzi.js';
import { dischiPerLato, serieAvvicinamento } from './lib/riscaldamento.js';

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); window.scrollTo = () => {}; });
afterEach(cleanup);
const lilla = TEMI.find(t => t.id === 'lilla');

describe('Colore dell\'app', () => {
  it('cambia lime e fondi, non i colori che hanno un significato', () => {
    expect(traduci('1px solid #CFEF32', lilla)).toBe('1px solid #BCA5FF');
    expect(traduci('rgba(207,239,50,0.14)', lilla)).toBe('rgba(188,165,255,0.14)');
    expect(traduci('#141416', lilla)).not.toBe('#141416');
    for (const c of ['#3FB950', '#F0883E', '#F85149', '#58A6FF', '#F2F3F5', '#9BCB2E', 'rgba(0,0,0,0.6)', '#A3A9B1']) expect(traduci(c, lilla), c).toBe(c);
    expect(traduci('#CFEF32 #141416', TEMI[0])).toBe('#CFEF32 #141416');
    expect(haColoriDelTema('#3FB950')).toBe(true); expect(haColoriDelTema('#FFFFFF')).toBe(false); expect(haColoriDelTema('inherit')).toBe(false);
  });
  it('il testo sopra un tasto pieno resta leggibile in ogni tema', () => {
    const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
    const contrasto = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    for (const t of TEMI) {
      expect(contrasto(t.accento, traduci('#1A1A00', t)), t.id).toBeGreaterThan(7);
      expect(contrasto(t.accento, traduci('#17181C', t)), t.id).toBeGreaterThan(t.neutri ? 6 : 7);
      expect(contrasto(traduci('#A3A9B1', t), traduci('#242428', t)), t.id).toBeGreaterThan(4.5);
    }
  });
  it('i temi con una scala loro cambiano anche i testi, e su Carta tutto si legge', () => {
    const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
    const contrasto = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    for (const t of TEMI.filter(x => x.neutri)) for (const fondo of ['#08090A', '#101114', '#17181C']) for (const testo of ['#F2F3F5', '#A3A9B1', '#8B9199', '#CFEF32', '#3FB950', '#F0883E', '#D9713C', '#F0625A', '#58A6FF', '#2BC4A3', '#9BCB2E'])
      expect(contrasto(traduci(testo, t), traduci(fondo, t)), `${t.id} ${testo} su ${fondo}`).toBeGreaterThan(4);
    const carta = TEMI.find(t => t.id === 'carta');
    expect(traduci('rgba(255,255,255,0.05)', carta)).toBe('rgba(70,60,40,0.08)');
    expect(traduci('0 12px 40px rgba(0,0,0,0.6)', carta)).toBe('0 12px 40px rgba(60,52,38,0.18)');
    expect(traduci('#FFFFFF', carta)).toBe('#FFFFFF');
    // il fondo prima che l'app si carichi è lo stesso
    const html = readFileSync('index.html', 'utf8');
    for (const t of TEMI.filter(x => x.neutri)) expect(html).toContain(`${t.id}: "${t.neutri[1][1]}"`);
  });
  it('in compilazione avvolge testi, attributi e template, e lascia stare il resto', () => {
    const js = transformSync('const A = "#CFEF32", B = "#FFFFFF"; const c = `1px solid #CFEF32 ${A}22`; const d = <path stroke="#CFEF32" fill="none" />;',
      { plugins: [coloriDelTema], parserOpts: { plugins: ['jsx'] }, configFile: false, babelrc: false, filename: '/x/a.jsx' }).code;
    expect(js).toContain('import { tinta as __tinta } from "/src/lib/tema.js"');
    expect(js).toContain('A = __tinta("#CFEF32")'); expect(js).toContain('B = "#FFFFFF"');
    expect(js).toContain('${__tinta("1px solid #CFEF32 ")}'); expect(js).toContain('${A}22'); expect(js).toContain('stroke={__tinta("#CFEF32")}');
  });
  it('la scelta si salva e ricarica, quella già in uso no', () => {
    const ricarica = vi.fn();
    scegliTema('lime', ricarica); scegliTema('inventato', ricarica); expect(ricarica).not.toHaveBeenCalled();
    scegliTema('rosa', ricarica); expect(ricarica).toHaveBeenCalledOnce();
    expect(localStorage.getItem('pb_colore')).toBe('"rosa"');
  });
});

describe('Bilanciere e dischi', () => {
  it('senza scelte è come prima', () => {
    expect(attrezzi()).toEqual({ barra: 20, dischi: [25, 20, 15, 10, 5, 2.5, 1.25] });
    expect(dischiPerLato(75)).toEqual({ dischi: [25, 2.5], resto: 0 });
  });
  it('col bilanciere da 15 e senza dischi da 25 e 1,25', () => {
    cambiaAttrezzi({ barra: 15, dischi: [20, 15, 10, 5, 2.5] });
    expect(dischiPerLato(75)).toEqual({ dischi: [20, 10], resto: 0 });
    expect(serieAvvicinamento(75, 5)[0]).toEqual({ kg: 15, reps: 10 });
    // ogni passo del riscaldamento si può caricare con quei dischi
    for (let kg = 30; kg < 200; kg += 2.5) for (const s of serieAvvicinamento(kg, 5)) expect(dischiPerLato(s.kg).resto, `${kg} → ${s.kg}`).toBe(0);
  });
  it('l\'ultimo disco non si può spegnere', () => {
    cambiaAttrezzi({ dischi: [10] }); expect(cambiaAttrezzi({ dischi: [] }).dischi).toEqual([10]);
  });
});

describe('La schermata', () => {
  const bottone = t => screen.getByRole('button', { name: t });
  it('si apre da Altro, e indietro torna passo per passo', () => {
    const { container } = render(<App />);
    vaiA(container, 'Impostazioni');
    fireEvent.click(bottone(/^Allenamento/)); fireEvent.click(screen.getByRole('radio', { name: '15 kg' }));
    fireEvent.click(bottone('‹ Impostazioni')); expect(bottone(/^Allenamento/)).toBeTruthy(); expect(attrezzi().barra).toBe(15);
    fireEvent.click(bottone(/^Timer e suoni/)); screen.getByText('Durata di base');
    fireEvent.popState(window); bottone(/^Timer e suoni/);
    fireEvent.click(bottone(/^Backup/)); fireEvent.click(screen.getByRole('radio', { name: '14 giorni' })); expect(promemoria()).toBe(14);
    screen.getByText(/Con questo browser non si può/);
    fireEvent.click(bottone(/^Backup e ripristino/)); screen.getByText('Salva fuori dal telefono');
  });
  it('i dati si aprono da Nutrizione e si torna lì', () => {
    localStorage.setItem('pb_nutri_tab', 'piano');
    const { container } = render(<App />);
    vaiA(container, 'Nutrizione'); fireEvent.click(bottone(/^I tuoi dati/));
    fireEvent.change(screen.getByLabelText('Altezza (cm)'), { target: { value: '181' } });
    fireEvent.change(screen.getByLabelText('Sesso'), { target: { value: 'F' } });
    fireEvent.click(bottone('‹ Nutrizione')); bottone(/^I tuoi dati/);
    expect(JSON.parse(localStorage.getItem('pb_profile'))).toMatchObject({ heightCm: 181, sex: 'F' });
    expect(within(container).queryByText('Impostazioni')).toBeNull();
  });
});

it('la versione si legge come 1.36, non v136', () => {
  expect(['v136', 'v205', undefined].map(versioneLeggibile)).toEqual(['1.36', '2.05', '']);
});

it('il diario si alleggerisce senza perdere niente di quello che hai scritto', () => {
  const id = '65e1ccf5-d94f-40c9-9e74-0de1b08a2b65', q = { _id: id, reps: '8', kg: '60', pct: 60, note: '8 @ 60%', nota: 'dolore al gomito', ts: 1 };
  const s = { '2026-12-01': { sessione: [{ nome: 'Squat', serie: [q] }, { nome: 'Vecchio', fromHybrid: true, serie: [{ _id: 'corto', note: '5x5' }] }, { nome: 'AMRAP' }] } };
  const a = alleggerisci(s);
  expect(a['2026-12-01'].sessione[0].serie[0]).toEqual({ _id: '65e1ccf5', reps: '8', kg: '60', pct: 60, nota: 'dolore al gomito', ts: 1 });
  expect(a['2026-12-01'].sessione[1]).toBe(s['2026-12-01'].sessione[1]);
  expect(alleggerisci(a)).toBe(a); expect(alleggerisci(undefined)).toEqual({});
});
