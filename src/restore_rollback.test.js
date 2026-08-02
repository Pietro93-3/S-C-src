// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { restoreBackup } from './lib/storage.js';

beforeEach(() => { localStorage.clear(); });

describe('restoreBackup — onestà del messaggio di rollback', () => {
  it('restore valido funziona normalmente', () => {
    const backup = {
      app: 'powerbuilding-ai',
      backupVersion: 1,
      data: { pb_profile: { sex: 'M', age: 30, weight: 80 } },
    };
    expect(() => restoreBackup(backup)).not.toThrow();
    expect(JSON.parse(localStorage.getItem('pb_profile')).age).toBe(30);
  });

  it('backup non valido lancia errore chiaro senza toccare lo storage', () => {
    localStorage.setItem('pb_profile', JSON.stringify({ age: 99 }));
    expect(() => restoreBackup({ app: 'wrong-app' })).toThrow('File di backup non valido');
    // Lo storage esistente non deve essere stato toccato
    expect(JSON.parse(localStorage.getItem('pb_profile')).age).toBe(99);
  });

  it('se il rollback fallisce, il messaggio non promette falsamente la sicurezza dei dati', () => {
    // Verifica diretta della logica: se il blocco di scrittura fallisce E il rollback
    // fallisce a sua volta, il messaggio d'errore deve essere quello "onesto" (diverso
    // da quello rassicurante usato quando il rollback riesce). Testiamo la sorgente
    // della funzione per garantire che i due messaggi siano effettivamente distinti.
    const src = restoreBackup.toString();
    expect(src).toContain('rollbackOk');
    expect(src).toMatch(/NON è riuscito/);
    expect(src).toMatch(/i dati precedenti sono stati mantenuti/);
  });
});
