// Helper di test per la navigazione. Le sezioni si raggiungono dalla barra fissa
// in basso (BarraSezioni): Diario, Progressi, Timer e Nutrizione stanno nella
// barra, Condizionamento, Protocolli e Impostazioni (col Backup) dietro il tasto "Altro".
//
// Prima stavano nel piè di pagina della scheda del giorno, e i test cercavano lì.
// Le etichette del vecchio drawer restano tradotte negli alias, così i test
// storici continuano a leggersi come sono sempre stati scritti.
import { fireEvent } from '@testing-library/react';

const ALIAS = {
  'Backup e ripristino': 'Backup',
};

// I WOD benchmark non sono una sezione: si aprono da Condizionamento.
export const SEZIONI_DIARIO = [
  'Progressi', 'Nutrizione', 'Protocolli', 'Condizionamento', 'Impostazioni',
];

const trova = (root, label) =>
  root ? [...root.querySelectorAll('button')].find(b => b.textContent.trim() === label) : undefined;

export function bottoneSezione(container, etichetta) {
  const label = ALIAS[etichetta] || etichetta;
  const nav = container.querySelector('nav[aria-label="Sezioni"]');

  if (nav) {
    const diretto = trova(nav, label);
    if (diretto) return diretto;

    // Dietro "Altro". Il foglio è in portal su document.body, quindi fuori dal
    // container di render: va cercato lì, non dentro l'albero della vista.
    const altro = trova(nav, 'Altro');
    if (altro) {
      const aperto = () => trova(document.querySelector('[data-foglio-altro="true"]'), label);
      if (aperto()) return aperto();
      fireEvent.click(altro);
      const voce = aperto();
      if (voce) return voce;
    }
  }

  // Ripiego: qualche test monta un sotto-albero senza la barra.
  const panel = container.querySelector('[data-current-panel="true"]') || container;
  return trova(panel, label);
}

export function vaiA(container, etichetta) {
  if (/^Backup/.test(etichetta)) {
    vaiA(container, 'Impostazioni'); etichetta = 'Backup';
    fireEvent.click([...container.querySelectorAll('button')].find(b => /^Backup/.test(b.textContent)));
  }
  const btn = etichetta === 'Backup' ? trova(container, 'Backup e ripristino›') : bottoneSezione(container, etichetta);
  if (!btn) throw new Error(`Pulsante di sezione "${etichetta}" non trovato`);
  fireEvent.click(btn);
  return btn;
}
