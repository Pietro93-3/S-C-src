import { it, expect, vi, afterEach } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { useState } from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { CampoNumero } from './components/CampoNumero.jsx';
afterEach(cleanup);
const monta = (v, extra = {}) => {
  const sel = vi.spyOn(HTMLInputElement.prototype, 'select'), scritto = vi.fn();
  const C = () => { const [x, setX] = useState(v); return <CampoNumero value={x} onChange={e => { scritto(e.target.value); setX(e.target.value); }} {...extra} />; };
  const { container } = render(<C />); return { i: container.querySelector('input'), sel, scritto };
};
it('si tocca e si scrive sopra, senza selezionare niente', () => {
  const { i, sel, scritto } = monta('82.5');
  expect(i.value).toBe('82,5');
  fireEvent.focus(i); expect(i.value).toBe(''); expect(i.placeholder).toBe('82,5'); expect(sel).not.toHaveBeenCalled();
  fireEvent.change(i, { target: { value: '85' } }); fireEvent.blur(i);
  expect(i.value).toBe('85'); expect(scritto).toHaveBeenLastCalledWith('85');
});
it('uscire senza scrivere lascia il numero, cancellare lo toglie', () => {
  const { i, scritto } = monta('15');
  fireEvent.focus(i); fireEvent.blur(i); expect(i.value).toBe('15'); expect(scritto).not.toHaveBeenCalled();
  fireEvent.focus(i); fireEvent.keyDown(i, { key: 'Backspace' }); fireEvent.blur(i); expect(i.value).toBe('');
});
it('il tocco lungo non apre il menu, e gli interi non prendono la virgola', () => {
  const { i, scritto } = monta('5', { intero: true });
  expect(fireEvent.contextMenu(i)).toBe(false); expect(i.inputMode).toBe('numeric');
  fireEvent.change(i, { target: { value: '5,5' } }); expect(scritto).not.toHaveBeenCalled();
});
it('nessuna casella seleziona il numero al tocco', () => {
  for (const d of ['src/components', 'src/views']) for (const f of readdirSync(d)) if (f.endsWith('.jsx') && f !== 'CampoNumero.jsx') expect(readFileSync(`${d}/${f}`, 'utf8'), f).not.toMatch(/target\.select\(\)|<input[^>]*type="number"/);
});
