import { describe, it, expect } from 'vitest';
import { buildSessioneProtocollo } from './lib/schedule.js';
import { PROTOCOLLI } from './data/protocols.js';

// Il recupero del Pyr7/Wave6 è tabellato per allenamento: questo test lo verifica
// sulla scheda davvero generata, non solo sulla funzione che lo calcola.
function trovaTipo(tipo) {
  for (const p of Object.values(PROTOCOLLI)) {
    for (let g = 0; g < (p.giorni || []).length; g++) {
      if ((p.giorni[g].esercizi || []).some(e => e.tipo === tipo)) return { p, g };
    }
  }
  return null;
}

const rms = { squat: 140, bench: 100, dead: 180, military: 60 };

describe('Recupero nelle schede Pyr7 e Wave6', () => {
  it('Pyr7: cresce con gli allenamenti, come nella tabella', () => {
    const t = trovaTipo('pyr7');
    expect(t, 'nessun protocollo usa Pyr7').toBeTruthy();
    const atteso = { 0: "1'30-2'", 2: "2'", 5: "2'30''" };
    for (const sett of Object.keys(atteso).map(Number)) {
      if (sett >= t.p.settimane) continue;
      const ex = (buildSessioneProtocollo(t.p, t.g, sett, rms, 78)?.sessione || []).find(e => e.tipo === 'pyr7');
      expect(ex.recupero, `allenamento ${sett + 1}`).toBe(atteso[sett]);
      expect(ex.commento).toContain(`Recupero: ${atteso[sett]}`);
    }
  });

  it('Wave6: 2-3\' in tutti gli allenamenti', () => {
    const t = trovaTipo('wave6');
    if (!t) return;
    for (const sett of [0, 3, 5]) {
      if (sett >= t.p.settimane) continue;
      const ex = (buildSessioneProtocollo(t.p, t.g, sett, rms, 78)?.sessione || []).find(e => e.tipo === 'wave6');
      expect(ex.recupero, `allenamento ${sett + 1}`).toBe("2-3'");
    }
  });

  it('senza il massimale la scheda non inventa un recupero sbagliato', () => {
    const t = trovaTipo('pyr7');
    const ex = (buildSessioneProtocollo(t.p, t.g, 0, {}, 78)?.sessione || []).find(e => e.tipo === 'pyr7');
    expect(ex.commento).toContain('Manca il 1RM');
  });
});
