// Una sola scala di grandezze e due soli grigi per il testo, in tutta l'app: a
// forza di aggiustamenti locali erano diventate più di trenta e una quindicina.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';

const file = readdirSync('src', { recursive: true })
  .filter(f => /\.jsx?$/.test(f) && !/\.test\.|testUtils|DebugGesture/.test(f))
  .map(f => [f, readFileSync(`src/${f}`, 'utf8')]);
const SCALA = [13, 15, 17, 20, 26, 34];

describe('Stile unico', () => {
  it('ogni testo usa una delle sei grandezze, salvo le cifre giganti', () => {
    const fuori = file.flatMap(([f, s]) => [...s.matchAll(/fontSize: ?([\d.]+)/g)]
      .map(m => Number(m[1])).filter(v => v < 45 && !SCALA.includes(v) && !(v === 11 && f.endsWith('BarraSezioni.jsx'))).map(v => `${f}: ${v}`));
    expect(fuori).toEqual([]);
  });

  it('nessun testo con i grigi vecchi, troppo spenti', () => {
    const fuori = file.flatMap(([f, s]) => [...s.matchAll(/[ {]color: ?"(#(?:71717A|5F5E5A|63686F|4E535A|3A3A40|555|666|777|888))"/gi)].map(m => `${f}: ${m[1]}`));
    expect(fuori).toEqual([]);
  });
});
