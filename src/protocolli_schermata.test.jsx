import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { vaiA } from './testUtils/naviga.js';

beforeEach(() => { cleanup(); localStorage.clear(); });

const chiave = (d) => { const p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const fa = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return chiave(d); };
const fra = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return chiave(d); };
const oggi = chiave(new Date());

// Una settimana chiusa (3 sedute svolte) su un protocollo da 12 sedute totali.
function protocolloConPrimaSettimanaFatta() {
  const sessions = {};
  const svolta = { fromProtocol: true, protocolloId: '1', settimana: 0,
    sessione: [{ nome: 'Squat', serie: [{ kg: '100', reps: '5', ts: 1 }] }] };
  const futura = { fromProtocol: true, protocolloId: '1', settimana: 1,
    sessione: [{ nome: 'Squat', serie: [{ kg: '105', reps: '5' }] }] };
  [5, 3, 1].forEach(g => { sessions[fa(g)] = JSON.parse(JSON.stringify(svolta)); });
  for (let i = 1; i <= 9; i++) sessions[fra(i * 2)] = JSON.parse(JSON.stringify(futura));
  return sessions;
}

// "Protocolli" sta dietro il tasto "Altro" della barra in basso: vaiA apre il
// foglio e poi tocca la voce.
function apriProtocolli(container) { vaiA(container, 'Protocolli'); }

describe('Schermata dei protocolli in corso', () => {
  it('la prima settimana finita non vale più 0%', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80 }));
    localStorage.setItem('pb_protocol_state', JSON.stringify({
      protocolloId: '1', giorni: ['Lun', 'Mer', 'Ven'], startDate: fa(6),
      sospeso: false, settimanaRipresa: 0, giornoRipresa: 0,
    }));
    localStorage.setItem('pb_sessions', JSON.stringify(protocolloConPrimaSettimanaFatta()));

    const { container } = render(<PowerbuildingAppRoot />);
    apriProtocolli(container);

    const testo = document.body.textContent;
    expect(testo).toContain('Protocollo in corso');
    expect(testo).toContain('25%');                 // 3 sedute su 12
    expect(testo).toContain('3 sedute su 12');
    expect(testo).not.toContain('0%');
  });

  it('gli altri protocolli si guardano senza entrare nel cambio protocollo', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80 }));
    localStorage.setItem('pb_protocol_state', JSON.stringify({
      protocolloId: '1', giorni: ['Lun', 'Mer'], startDate: oggi,
      sospeso: false, settimanaRipresa: 0, giornoRipresa: 0,
    }));
    const { container } = render(<PowerbuildingAppRoot />);
    apriProtocolli(container);

    expect(document.body.textContent).toContain('Gli altri protocolli');
    expect(document.body.textContent).not.toContain('Kratos');   // chiuso di default

    const mostra = [...document.body.querySelectorAll('button')].find(b => /Gli altri protocolli/i.test(b.textContent || ''));
    fireEvent.click(mostra);

    const testo = document.body.textContent;
    expect(testo).toContain('Kratos');
    expect(testo).toContain('Blocco Base');
    expect(testo).toContain('Titano 4');
    // e il protocollo in corso è ancora lì: guardare non è cambiare
    expect(testo).toContain('Protocollo in corso');
  });

  it('più protocolli attivi stanno in una lista sola, non in due sezioni diverse', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80 }));
    localStorage.setItem('pb_protocol_state', JSON.stringify({
      protocolloId: '1', giorni: ['Lun', 'Mer'], startDate: fa(3),
      sospeso: false, settimanaRipresa: 0, giornoRipresa: 0,
    }));
    localStorage.setItem('pb_zulu', JSON.stringify({
      startDate: fa(3), durataSettimane: 6, giorni: ['Mar', 'Gio'],
    }));
    const { container } = render(<PowerbuildingAppRoot />);
    apriProtocolli(container);

    const testo = document.body.textContent;
    expect(testo).toContain('Protocolli in corso');
    expect(testo).toContain('2 attivi');
    expect(testo).toContain('Titano 4');
    expect(testo).not.toContain('Protocollo forza');   // la vecchia sezione separata
  });
});
