import { it, expect } from 'vitest';
import { testoEsercizio } from './lib/testoEsercizio.js';
import { compilaProtocollo } from './lib/metodi.js';
import { buildSessioneProtocollo } from './lib/schedule.js';

const scheda = e => buildSessioneProtocollo(compilaProtocollo({ id: 'x', nome: 'x', settimane: 1, sedute: [{ nome: 'A', esercizi: [e] }] }), 0, 0, { squat: 100, bench: 80 }).sessione[0];

it('percentuale: una riga sola, niente commento che la ripete', () => {
  const ex = scheda({ nome: 'Squat', metodo: 'pct', serie: 4, serieMax: 5, reps: '8', pct: 70, passo: 0, rec: "2'-5'" });
  expect(testoEsercizio(ex)).toEqual({ riga: '4-5×8 @ 70%', rec: "2'-5'", commento: '', istruzioni: [] });
  expect(testoEsercizio({ ...ex, commento: `${ex.commento}\nSchiena ferma` }).commento).toBe('Schiena ferma');
});

it('serie libere: la riga viene dalle serie del protocollo', () => {
  expect(testoEsercizio(scheda({ nome: 'Leg press', metodo: 'libero', serie: 3, serieMax: 5, reps: '8-10' }))).toMatchObject({ riga: '3-5×8-10', commento: '' });
});

it('i metodi col loro riquadro non lasciano niente in corsivo, gli altri tengono le istruzioni', () => {
  for (const metodo of ['531', 'evat', 'pyr7', 'wave6', 'russianBear', 'tsbo', '605']) {
    const nome = metodo === 'tsbo' ? 'Panca Piana' : 'Squat';
    expect(testoEsercizio(scheda({ nome, metodo })).commento, metodo).not.toMatch(/Metodo|Recupero|Allenamento/);
  }
  const a = testoEsercizio(scheda({ nome: 'Squat', metodo: 'apree' }));
  expect(a.commento).not.toMatch(/ª serie|•|__|──/);
  expect(a.istruzioni[0]).toMatch(/^1ª serie/);
});

it('fuori dai protocolli il commento è dell\'utente e non si tocca', () => {
  const c = "Settimana 5:\n3-5x5 80% 2'-5'\nRecupero: lungo";
  expect(testoEsercizio({ nome: 'Squat', commento: c }).commento).toBe(c);
});
