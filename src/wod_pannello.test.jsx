import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { oggiChiave } from './lib/dateKeys.js';

const bottone = re => [...document.body.querySelectorAll('button')].find(b => re.test(b.textContent.trim()));
const campi = () => [...document.body.querySelectorAll('input[inputmode="numeric"]')];
const scrivi = (a, b) => { fireEvent.change(campi()[0], { target: { value: a } }); fireEvent.change(campi()[1], { target: { value: b } }); };
beforeEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });

describe('Scheda WOD', () => {
  it('0:00 non si salva, i secondi oltre 59 diventano minuti, e il campo non passa a un altro WOD', () => {
    const { container } = render(<PowerbuildingAppRoot />);
    vaiA(container, 'Condizionamento');
    fireEvent.click(bottone(/^WOD/));
    fireEvent.click(bottone(/^Fran/));
    scrivi('0', '0');
    expect(bottone(/^Salva$/).disabled).toBe(true);
    scrivi('7', '75');
    fireEvent.click(bottone(/^Annie/));
    expect(campi()[0].value).toBe('');
    fireEvent.click(bottone(/^Fran/));
    scrivi('7', '75');
    fireEvent.click(bottone(/^Salva$/));
    expect(JSON.parse(localStorage.getItem('pb_wod_log'))[oggiChiave()][0].risultato).toEqual({ tipo: 'time', min: 8, sec: 15 });
  });
});
