import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';

beforeEach(() => { cleanup(); localStorage.clear(); });

// Costruisce una sessione con esercizi 605/531/evat e la mette in localStorage,
// poi monta l'app per verificare che i banner del DayLog non causino crash.
function seedSession(sessione, protocolState) {
  // Data LOCALE (non toISOString/UTC): dopo la mezzanotte locale i due giorni
  // divergono e l'app seleziona il giorno locale
  const _d = new Date();
  const today = `${_d.getFullYear()}-${String(_d.getMonth() + 1).padStart(2, "0")}-${String(_d.getDate()).padStart(2, "0")}`;
  localStorage.setItem('pb_sessions', JSON.stringify({
    [today]: { fromProtocol: true, protocolloId: '4A', giornoNome: 'G1', settimana: 0,
      groups: ['gambe'], exs: sessione.length, sets: 0, kg: 0, sessione }
  }));
  localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80, squat1rm: 150, bench1rm: 100, dead1rm: 180 }));
  if (protocolState) localStorage.setItem('pb_protocol_state', JSON.stringify(protocolState));
}

describe('DayLog — rendering banner nuovi metodi', () => {
  it('monta con esercizio 605 (input 6RM) senza crash', () => {
    seedSession([
      { nome: 'Panca piana', lift: 'bench', tipo: '605', fromProtocol: true, settimana: 0,
        serie: [{ _id: 's1', reps: '', kg: '100', tipo: '605' }] }
    ], { protocolloId: '4A', sixRM: { bench: 100 } });
    const { container } = render(<PowerbuildingAppRoot />);
    expect(container.innerHTML).not.toContain('Qualcosa è andato storto');
    expect(container.innerHTML.length).toBeGreaterThan(100);
  });

  it('monta con esercizio 531 (banner TM) senza crash', () => {
    seedSession([
      { nome: 'Squat', lift: 'squat', tipo: '531', fromProtocol: true, settimana: 2,
        serie: [{ _id: 's1', reps: '5', kg: '67.5', tipo: '531' },
                { _id: 's2', reps: '', kg: '85.5', tipo: '531', amrap: true }] }
    ], { protocolloId: '3B', trainingMax: { squat: 90 } });
    const { container } = render(<PowerbuildingAppRoot />);
    expect(container.innerHTML).not.toContain('Qualcosa è andato storto');
  });

  it('monta con esercizio EVAt (banner base 70%) senza crash', () => {
    seedSession([
      { nome: 'Squat', lift: 'squat', tipo: 'evat', fromProtocol: true, settimana: 0,
        serie: [{ _id: 's1', reps: '6', kg: '105', tipo: 'evat' }] }
    ], { protocolloId: '4A' });
    const { container } = render(<PowerbuildingAppRoot />);
    expect(container.innerHTML).not.toContain('Qualcosa è andato storto');
  });
});

describe('DayLog — rendering banner P4B', () => {
  it('monta con esercizio Russian Bear senza crash', () => {
    seedSession([
      { nome: 'Squat', lift: 'squat', tipo: 'russianBear', fromProtocol: true, settimana: 0,
        serie: [{ _id: 's1', reps: '5', kg: '80', tipo: 'russianBear', ruolo: 'money' },
                { _id: 's2', reps: '5', kg: '72.5', tipo: 'russianBear', ruolo: 'backoff90' },
                { _id: 's3', reps: '5', kg: '65', tipo: 'russianBear', ruolo: 'backoff80' }] }
    ], { protocolloId: '4B' });
    const { container } = render(<PowerbuildingAppRoot />);
    expect(container.innerHTML).not.toContain('Qualcosa è andato storto');
  });
  it('monta con esercizio TS-BO senza crash', () => {
    seedSession([
      { nome: 'Panca piana', lift: null, tipo: 'tsbo', fromProtocol: true, settimana: 0,
        serie: [{ _id: 's1', reps: '5', kg: '64', tipo: 'tsbo', ruolo: 'top' },
                { _id: 's2', reps: '5', kg: '54.5', tipo: 'tsbo', ruolo: 'backoff' }] }
    ], { protocolloId: '4B' });
    const { container } = render(<PowerbuildingAppRoot />);
    expect(container.innerHTML).not.toContain('Qualcosa è andato storto');
  });
});

describe('DayLog — rendering banner P5', () => {
  it('monta con Pyr7 (front squat) senza crash', () => {
    seedSession([
      { nome: 'Front squat', lift: 'frontSquat', tipo: 'pyr7', fromProtocol: true, settimana: 0,
        serie: [{ _id: 's1', reps: '5', kg: '58.5', tipo: 'pyr7' }] }
    ], { protocolloId: '5A' });
    const { container } = render(<PowerbuildingAppRoot />);
    expect(container.innerHTML).not.toContain('Qualcosa è andato storto');
  });
  it('monta con Wave6 senza crash', () => {
    seedSession([
      { nome: 'Squat', lift: 'squat', tipo: 'wave6', fromProtocol: true, settimana: 0,
        serie: [{ _id: 's1', reps: '4', kg: '78', tipo: 'wave6' }] }
    ], { protocolloId: '5B' });
    const { container } = render(<PowerbuildingAppRoot />);
    expect(container.innerHTML).not.toContain('Qualcosa è andato storto');
  });
});

describe('A.P.R.E.E. — suggerimento back-off da B (caso utente)', () => {
  it('serie4 = 95 kg → back-off 85%B suggerito 81 kg, con rec 3\'', () => {
    seedSession([
      { nome: 'Squat', lift: 'squat', tipo: 'percentuale', recupero: "3'", fromProtocol: true,
        settimana: 0, settimaneData: { blocco: '6RM' },
        serie: [
          { _id: 'w1', reps: '10', kg: '50', pct: 50, ref: 'A', tipo: 'warmup' },
          { _id: 'w2', reps: '6',  kg: '75', pct: 75, ref: 'A', tipo: 'warmup' },
          { _id: 't3', reps: '2',  kg: '100', pct: 100, ref: 'A', tipo: 'top' },
          { _id: 't4', reps: '2',  kg: '95',  pct: 100, ref: 'B', tipo: 'top' },
          { _id: 'b5', reps: '',   kg: '',    pct: 85,  ref: 'B', tipo: 'backoff' },
        ] }
    ], { protocolloId: '2' });
    const { container } = render(<PowerbuildingAppRoot />);
    expect(container.textContent).toContain('81 kg');       // 95 × 85% = 80.75 → 81
    expect(container.textContent).toContain('85% di B');
    expect(container.textContent).toContain("rec 3'");
  });
  it('lift zavorrato: serie4 zavorra 20 (bw 80) → 85% del totale 100 = 85 → zavorra 5 kg', () => {
    seedSession([
      { nome: 'Trazioni zavorrate', lift: 'pullupZav', tipo: 'percentuale', recupero: "3'", fromProtocol: true,
        settimana: 0, settimaneData: { blocco: '6RM' },
        serie: [
          { _id: 't3', reps: '2', kg: '15', pct: 100, ref: 'A', tipo: 'top' },
          { _id: 't4', reps: '2', kg: '20', pct: 100, ref: 'B', tipo: 'top' },
          { _id: 'b5', reps: '',  kg: '',   pct: 85,  ref: 'B', tipo: 'backoff' },
        ] }
    ], { protocolloId: '2' });
    const { container } = render(<PowerbuildingAppRoot />);
    expect(container.textContent).toContain('5 kg');
  });
});
