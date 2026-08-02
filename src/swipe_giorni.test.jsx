import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, cleanup, fireEvent, act } from '@testing-library/react';
import { SwipeGiorni } from './components/SwipeGiorni.jsx';

beforeEach(() => { cleanup(); vi.useRealTimers(); });

// jsdom non implementa il layout: clientWidth è 0 e scrollLeft non si muove da
// solo. Si simula una traccia larga 300px, che è quanto serve per verificare la
// logica di "quale pagina è al centro".
function montaTraccia(props = {}) {
  const onCambia = vi.fn();
  const utils = render(
    <SwipeGiorni dkey="2026-07-29" onCambia={onCambia} anteprima={(d) => <span>anteprima {d}</span>} {...props}>
      <div>contenuto del giorno</div>
    </SwipeGiorni>
  );
  const track = utils.container.querySelector('.pb-giorni-track');
  Object.defineProperty(track, 'clientWidth', { value: 300, configurable: true });
  return { ...utils, track, onCambia };
}

const scorriA = async (track, x) => {
  // La ricentratura al montaggio rilascia il proprio flag al frame successivo:
  // senza questa attesa lo scorrimento del test verrebbe scambiato per quello.
  await act(async () => { await new Promise(r => requestAnimationFrame(r)); });
  track.scrollLeft = x;
  await act(async () => {
    fireEvent.scroll(track);
    await new Promise(r => setTimeout(r, 200));   // oltre l'attesa di 120ms
  });
};

describe('Carosello dei giorni', () => {
  it('monta tre pagine: giorno prima, giorno corrente, giorno dopo', () => {
    const { track } = montaTraccia();
    expect(track.children).toHaveLength(3);
    expect(track.children[1].textContent).toBe('contenuto del giorno');
    expect(track.children[0].textContent).toBe('anteprima -1');
    expect(track.children[2].textContent).toBe('anteprima 1');
  });

  it('sulla pagina di sinistra torna al giorno precedente', async () => {
    const { track, onCambia } = montaTraccia();
    await scorriA(track, 0);
    expect(onCambia).toHaveBeenCalledWith(-1);
  });

  it('sulla pagina di destra avanza al giorno successivo', async () => {
    const { track, onCambia } = montaTraccia();
    await scorriA(track, 600);
    expect(onCambia).toHaveBeenCalledWith(1);
  });

  it('fermandosi al centro non cambia giorno', async () => {
    const { track, onCambia } = montaTraccia();
    await scorriA(track, 300);
    expect(onCambia).not.toHaveBeenCalled();
  });

  it('senza poter avanzare la terza pagina è un muro, non un giorno', async () => {
    const { track, onCambia } = montaTraccia({ puoAvanzare: false });
    expect(track.children[2].className).toContain('pb-giorni-muro');
    expect(track.children[2].textContent).toBe('');
    await scorriA(track, 600);
    expect(onCambia).not.toHaveBeenCalled();     // oltre oggi non si va
  });

  it('lo scorrimento programmatico di ricentratura non viene scambiato per un gesto', async () => {
    const { track, onCambia } = montaTraccia();
    // Il ricentraggio avviene al montaggio: se generasse un cambio giorno, qui
    // onCambia sarebbe già stato chiamato.
    await act(async () => { await new Promise(r => setTimeout(r, 200)); });
    expect(onCambia).not.toHaveBeenCalled();
  });
});
