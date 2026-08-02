// Helper di test per la navigazione: il menu laterale non esiste più, ogni
// sezione si raggiunge dai pulsanti in fondo al diario. Le etichette del vecchio
// drawer vengono tradotte in quelle dei pulsanti, così i test storici restano leggibili.
import { fireEvent } from '@testing-library/react';

const ALIAS = {
  'Backup e ripristino': 'Backup',
};

// I WOD benchmark non sono una sezione del diario: si aprono da Condizionamento.
export const SEZIONI_DIARIO = [
  'Progressi', 'Nutrizione', 'Protocolli', 'Condizionamento', 'Backup',
];

export function bottoneSezione(container, etichetta) {
  const label = ALIAS[etichetta] || etichetta;
  const panel = container.querySelector('[data-current-panel="true"]') || container;
  return [...panel.querySelectorAll('button')].find(b => b.textContent.trim() === label);
}

export function vaiA(container, etichetta) {
  const btn = bottoneSezione(container, etichetta);
  if (!btn) throw new Error(`Pulsante di sezione "${etichetta}" non trovato nel diario`);
  fireEvent.click(btn);
  return btn;
}
