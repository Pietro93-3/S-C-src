import { it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import App from './App.jsx';
import { vaiA } from './testUtils/naviga.js';

beforeEach(() => { cleanup(); localStorage.clear(); });
afterEach(() => vi.restoreAllMocks());
it('ogni sezione si apre dall\'inizio, anche se in quella prima si era scesi', () => {
  const su = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  const { container } = render(<App />);
  for (const v of ['Progressi', 'Timer', 'Nutrizione']) { su.mockClear(); vaiA(container, v); expect(su, v).toHaveBeenCalledWith(0, 0); }
});
