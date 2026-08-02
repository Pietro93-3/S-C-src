import { describe, it, expect } from 'vitest';
import { rfm, masse, ffmi, livelloFfmi, composizione, ripartizioneVariazione, ERRORE_RFM_PUNTI } from './lib/composizione.js';

describe('Relative Fat Mass da altezza e girovita', () => {
  it('uomo: 64 − 20 × (altezza / vita)', () => {
    // 178 cm, vita 82 → 64 − 20×2.1707 = 20.6
    expect(rfm({ altezzaCm: 178, vitaCm: 82, sesso: 'M' })).toBe(20.6);
  });

  it('donna: costante 76 al posto di 64', () => {
    expect(rfm({ altezzaCm: 165, vitaCm: 75, sesso: 'F' })).toBe(32);
  });

  it('un girovita più stretto abbassa la stima', () => {
    const largo = rfm({ altezzaCm: 178, vitaCm: 95 });
    const stretto = rfm({ altezzaCm: 178, vitaCm: 80 });
    expect(stretto).toBeLessThan(largo);
  });

  it('senza girovita o altezza non si stima niente', () => {
    expect(rfm({ altezzaCm: 178, vitaCm: 0 })).toBeNull();
    expect(rfm({ altezzaCm: 0, vitaCm: 82 })).toBeNull();
  });

  it('valori impossibili non producono numeri assurdi', () => {
    // vita minuscola rispetto all'altezza → percentuale negativa: si scarta
    expect(rfm({ altezzaCm: 180, vitaCm: 40 })).toBeNull();
  });
});

describe('Masse e indice di massa magra', () => {
  it('divide il peso in grasso e magra', () => {
    expect(masse({ pesoKg: 78, percentualeGrasso: 20 })).toEqual({ grasso: 15.6, magra: 62.4 });
  });

  it('FFMI rapporta la massa magra al quadrato dell\'altezza', () => {
    // 62.4 kg su 1.78 m → 19.7
    expect(ffmi({ massaMagraKg: 62.4, altezzaCm: 178 })).toBe(19.7);
  });

  it('legge il livello del FFMI', () => {
    expect(livelloFfmi(17).id).toBe('basso');
    expect(livelloFfmi(19).id).toBe('medio');
    expect(livelloFfmi(21).id).toBe('buono');
    expect(livelloFfmi(23).id).toBe('alto');
    expect(livelloFfmi(25).id).toBe('molto_alto');
  });

  it('quadro completo con margine dichiarato', () => {
    const c = composizione({ pesoKg: 78, altezzaCm: 178, vitaCm: 82 });
    expect(c.percentuale).toBe(20.6);
    expect(c.margine).toBe(ERRORE_RFM_PUNTI);
    expect(c.grassoKg).toBeCloseTo(16.1, 1);
    expect(c.magraKg).toBeCloseTo(61.9, 1);
    expect(c.ffmi).toBeGreaterThan(18);
  });
});

describe('Ripartizione della variazione durante una fase', () => {
  const alto = { altezzaCm: 178, sesso: 'M' };

  it('peso giù e girovita giù: calo attribuito soprattutto al grasso', () => {
    const r = ripartizioneVariazione({
      inizio: { pesoKg: 82, vitaCm: 88 },
      oggi: { pesoKg: 78, vitaCm: 82 },
      ...alto,
    });
    expect(r.deltaPeso).toBe(-4);
    expect(r.deltaGrasso).toBeLessThan(0);
    expect(r.quotaGrassoPct).toBeGreaterThanOrEqual(70);
    expect(r.lettura.id).toBe('cut_pulito');
  });

  it('peso giù ma girovita fermo: il calo pesa sulla massa magra', () => {
    const r = ripartizioneVariazione({
      inizio: { pesoKg: 82, vitaCm: 85 },
      oggi: { pesoKg: 78, vitaCm: 85 },
      ...alto,
    });
    expect(r.deltaMagra).toBeLessThan(0);
    expect(r.lettura.id).toBe('cut_sporco');
    expect(r.lettura.esito).toBe('attenzione');
  });

  it('peso fermo e girovita che cala: ricomposizione', () => {
    const r = ripartizioneVariazione({
      inizio: { pesoKg: 78, vitaCm: 88 },
      oggi: { pesoKg: 78.1, vitaCm: 83 },
      ...alto,
    });
    expect(r.lettura.id).toBe('ricomposizione');
    expect(r.lettura.esito).toBe('buono');
  });

  it('peso su col girovita fermo: massa pulita', () => {
    const r = ripartizioneVariazione({
      inizio: { pesoKg: 74, vitaCm: 82 },
      oggi: { pesoKg: 77, vitaCm: 82 },
      ...alto,
    });
    expect(r.lettura.id).toBe('massa_pulita');
  });

  it('peso su e girovita su: parte dell\'aumento è grasso', () => {
    const r = ripartizioneVariazione({
      inizio: { pesoKg: 74, vitaCm: 80 },
      oggi: { pesoKg: 79, vitaCm: 88 },
      ...alto,
    });
    expect(r.lettura.id).toBe('massa_sporca');
    expect(r.lettura.esito).toBe('attenzione');
  });

  it('niente si è mosso: non si inventa una lettura', () => {
    const r = ripartizioneVariazione({
      inizio: { pesoKg: 78, vitaCm: 82 },
      oggi: { pesoKg: 78.1, vitaCm: 82 },
      ...alto,
    });
    expect(r.lettura.id).toBe('fermo');
  });

  it('senza girovita a una delle due date non si stima', () => {
    expect(ripartizioneVariazione({
      inizio: { pesoKg: 82, vitaCm: 0 },
      oggi: { pesoKg: 78, vitaCm: 82 },
      ...alto,
    })).toBeNull();
  });
});
