import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { SuonoTimer } from './components/SuonoTimer.jsx';

// Un iPhone finto: l'audio può essere "interrupted" e c'è la sessione audio di Safari
let ctx, note, S;
beforeEach(async () => {
  cleanup(); localStorage.clear(); vi.resetModules(); note = 0;
  const par = () => ({ setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const nodo = () => ({ frequency: par(), gain: par(), connect() {}, start() { note++; }, stop() {} });
  window.AudioContext = class { state = 'running'; currentTime = 0; destination = {}; createOscillator = nodo; createGain = nodo; constructor() { ctx = this; this.resume = vi.fn(async () => { this.state = 'running'; }); } };
  navigator.audioSession = { type: 'auto' };
  S = await import('./lib/suonoTimer.js');
});
afterEach(() => { delete navigator.audioSession; });
const attesa = () => new Promise(r => setTimeout(r, 10));

describe('Suoni su iPhone', () => {
  it('dopo un\'interruzione si risveglia, e il suono esce una volta sola', async () => {
    S.sbloccaAudio();
    ctx.state = 'interrupted';
    expect(S.segnala('via')).toBe(true);
    expect(note).toBe(0);
    await attesa();
    expect(ctx.state).toBe('running');
    expect(note).toBe(1);
  });
  it('se non si risveglia le note non si accumulano, e al tocco dopo ci riprova', async () => {
    S.sbloccaAudio();
    ctx.state = 'interrupted'; ctx.resume = vi.fn(() => Promise.reject(new Error('no')));
    S.segnala('conta', 3); S.segnala('conta', 2); await attesa();
    expect(note).toBe(0);
    ctx.resume = vi.fn(async () => { ctx.state = 'running'; });
    document.body.click(); await attesa();
    expect(ctx.state).toBe('running');
    expect(note).toBe(0);
  });
  it('di suo non ferma la musica; suonare in silenzioso è una scelta che resta', () => {
    S.sbloccaAudio();
    expect(navigator.audioSession.type).toBe('ambient');
    S.impostaAncheInSilenzioso(true);
    expect(navigator.audioSession.type).toBe('playback');
    expect(JSON.parse(localStorage.getItem('sc_suona_in_silenzioso'))).toBe(true);
  });
  it('la scelta si vede solo dove serve, e dice cosa costa', () => {
    const { getByText } = render(<SuonoTimer />);
    fireEvent.click(getByText('Suona anche in silenzioso'));
    getByText('Ferma la musica delle altre app');
    cleanup(); delete navigator.audioSession;
    expect(render(<SuonoTimer />).queryByText('Suona anche in silenzioso')).toBeNull();
  });
});
