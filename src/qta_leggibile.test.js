import { describe, it, expect } from 'vitest';
import { qtaLeggibile } from './lib/nutrizione.js';
describe('Quantità a schermo', () => {
  it('mette l\'unità solo quando manca', () => {
    expect(['50', '1', '2', '12,5', '200 ml', '2 fette', '', undefined].map(qtaLeggibile)).toEqual(['50 g', '1 pezzo', '2 pezzi', '12,5 g', '200 ml', '2 fette', '', '']);
  });
});
