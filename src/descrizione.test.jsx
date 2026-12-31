import { it, expect, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { Descrizione } from './components/Descrizione.jsx';

afterEach(cleanup);

it('chiusa mostra il lavoro, non il riscaldamento; aperta mostra tutto in ordine', () => {
  const { container, getByText, getByLabelText, queryByText } = render(<Descrizione righe={['Riscaldamento: 10 min', 'Sprint 30 sec', 'Riposo: 2 min']} versione="Base" />);
  getByText('Sprint 30 sec');
  expect(queryByText('Riscaldamento: 10 min')).toBeNull();
  fireEvent.click(getByLabelText(/^Come si fa/));
  expect(container.textContent).toBe('Sprint 30 secRiscaldamento: 10 minSprint 30 secRiposo: 2 minBase');
});

it('una riga sola non ha niente da aprire', () => {
  const { queryByRole } = render(<Descrizione righe={['5 km, 80–85% FCmax']} />);
  expect(queryByRole('button').disabled).toBe(true);
});
