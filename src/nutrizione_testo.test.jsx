import { it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { vaiA } from './testUtils/naviga.js';

Element.prototype.scrollIntoView ||= () => {}; // jsdom non ce l'ha
beforeEach(() => { cleanup(); localStorage.clear(); });

it('in Nutrizione non compaiono a schermo i commenti del codice', () => {
  localStorage.setItem('pb_profile', JSON.stringify({ sex: 'M', age: 30, weight: 80, heightCm: 178 }));
  const { container } = render(<PowerbuildingAppRoot />);
  vaiA(container, 'Nutrizione');
  for (const nome of ['Progressi', 'Quanto mangio', 'Come va', 'Perché']) {
    fireEvent.click([...container.querySelectorAll('.pb-screen button')].find(b => b.textContent.trim() === nome));
    expect(document.body.textContent).not.toMatch(/\/\*|\*\//);
  }
});
