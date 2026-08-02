import { describe, it, expect } from 'vitest';
import {
  serieSettimanaliPerGruppo, statoGruppo, distribuzioneRipetizioni, confrontoBlocchi, SOGLIE_SERIE,
  statoFrequenza, verdettoIpertrofia,
} from './lib/statsIpertrofia.js';
import {
  caricoAcutoCronico, FASCE_CARICO, minutiCardioPerGiorno, volumePerGiorno,
} from './lib/caricoAcutoCronico.js';
import {
  riepilogoCardio, statoLineeGuida, distribuzioneIntensita, minutiPerSettimana, LINEE_GUIDA,
} from './lib/statsCardio.js';
import { progressioneForza, equilibrioAlzate } from './lib/statsForza.js';
import { riepilogoSettimana } from './lib/settimana.js';
import { giorniPrima, chiaveData, giorniTra } from './lib/dateKeys.js';

const OGGI = '2026-07-29';
// Stesso calcolo delle chiavi del diario: componenti locali, non UTC.
const giorniFa = n => giorniPrima(OGGI, n);
const sess = (date, sessione) => ({ date, sessione });
const serie = (n, kg, reps) => Array.from({ length: n }, () => ({ kg: String(kg), reps: String(reps) }));

describe('Chiavi data — niente scivolamenti di fuso', () => {
  it('formatta dai componenti locali, non da UTC', () => {
    // Mezzanotte locale del 29/07: con toISOString() in Italia diventerebbe il 28.
    expect(chiaveData(new Date('2026-07-29T00:00:00'))).toBe('2026-07-29');
    expect(chiaveData(new Date('2026-01-15T00:30:00'))).toBe('2026-01-15');
  });

  it('indietro di N giorni resta esatto anche attraverso il cambio ora legale', () => {
    expect(giorniPrima('2026-07-29', 28)).toBe('2026-07-01');
    expect(giorniPrima('2026-04-05', 14)).toBe('2026-03-22');  // scavalca l'ora legale
    expect(giorniPrima('2026-01-01', 1)).toBe('2025-12-31');
  });

  it('la distanza fra due chiavi è simmetrica al giorno', () => {
    expect(giorniTra('2026-07-01', '2026-07-29')).toBe(28);
    expect(giorniTra('2026-03-22', '2026-04-05')).toBe(14);
  });
});

describe('Ipertrofia — serie settimanali per gruppo', () => {
  it('divide le serie per il numero di settimane della finestra', () => {
    // 16 serie di panca (Chest) distribuite in 4 settimane → 4 serie/settimana
    const arr = [0, 7, 14, 21].map(g => sess(giorniFa(g), [{ nome: 'Panca Piana', serie: serie(4, 80, 8) }]));
    const out = serieSettimanaliPerGruppo(arr, { settimane: 4, todayKey: OGGI });
    expect(out.Chest.serie).toBe(16);
    expect(out.Chest.serieSettimana).toBe(4);
    expect(out.Chest.volume).toBe(16 * 80 * 8);
    expect(out.Chest.esercizi).toEqual(['Panca Piana']);
  });

  it('esclude quello che sta fuori dalla finestra e nel futuro', () => {
    const arr = [
      sess(giorniFa(60), [{ nome: 'Panca Piana', serie: serie(5, 80, 8) }]),  // troppo vecchio
      sess(giorniFa(3),  [{ nome: 'Panca Piana', serie: serie(3, 80, 8) }]),
      sess(giorniFa(-5), [{ nome: 'Panca Piana', serie: serie(9, 80, 8) }]),  // programmato, non ancora fatto
    ];
    expect(serieSettimanaliPerGruppo(arr, { settimane: 4, todayKey: OGGI }).Chest.serie).toBe(3);
  });

  it('conta le serie a corpo libero, che hanno reps ma non kg', () => {
    const arr = [sess(giorniFa(2), [{ nome: 'Trazioni', serie: [{ kg: '', reps: '10' }, { kg: '0', reps: '8' }] }])];
    const out = serieSettimanaliPerGruppo(arr, { settimane: 4, todayKey: OGGI });
    expect(out.Back.serie).toBe(2);
    expect(out.Back.volume).toBe(0);   // nessun tonnellaggio, ma le serie contano
  });

  it('ignora le serie senza ripetizioni (righe vuote nel diario)', () => {
    const arr = [sess(giorniFa(1), [{ nome: 'Panca Piana', serie: [{ kg: '80', reps: '' }, { kg: '80', reps: '5' }] }])];
    expect(serieSettimanaliPerGruppo(arr, { settimane: 4, todayKey: OGGI }).Chest.serie).toBe(1);
  });

  it('restituisce tutti i gruppi, anche quelli mai allenati', () => {
    const out = serieSettimanaliPerGruppo([], { settimane: 4, todayKey: OGGI });
    expect(Object.keys(out).sort()).toEqual(['Arms', 'Back', 'Chest', 'Core', 'Legs', 'Shoulders']);
    expect(out.Legs.serie).toBe(0);
  });
});

describe('Ipertrofia — serie allenanti e vicine al cedimento', () => {
  it('il riscaldamento non conta come serie allenante', () => {
    const arr = [sess(giorniFa(1), [{ nome: 'Panca Piana', serie: [
      { kg: '40', reps: '10', sforzo: 'warmup' },
      { kg: '60', reps: '5',  sforzo: 'warmup' },
      { kg: '80', reps: '8',  sforzo: 'normal' },
      { kg: '80', reps: '7',  sforzo: 'hard' },
    ] }])];
    const out = serieSettimanaliPerGruppo(arr, { settimane: 4, todayKey: OGGI });
    expect(out.Chest.serie).toBe(2);              // non 4
    expect(out.Chest.volume).toBe(80 * 8 + 80 * 7); // niente tonnellaggio dai riscaldamenti
  });

  it('conta come dura una serie con RIR ≤ 2 oppure sforzo "Difficile"', () => {
    const arr = [sess(giorniFa(1), [{ nome: 'Panca Piana', serie: [
      { kg: '80', reps: '8', rir: '1' },                    // dura per RIR
      { kg: '80', reps: '8', rir: '4' },                    // lontana dal cedimento
      { kg: '80', reps: '8', sforzo: 'hard' },              // dura per sforzo
      { kg: '80', reps: '8', sforzo: 'easy' },              // no
      { kg: '80', reps: '8', rir: '3', sforzo: 'hard' },    // il RIR esplicito vince
    ] }])];
    const out = serieSettimanaliPerGruppo(arr, { settimane: 4, todayKey: OGGI });
    expect(out.Chest.serie).toBe(5);
    expect(out.Chest.serieDure).toBe(2);
  });

  it('RIR 0 (cedimento pieno) conta come dura', () => {
    const arr = [sess(giorniFa(1), [{ nome: 'Panca Piana', serie: [{ kg: '80', reps: '5', rir: '0' }] }])];
    expect(serieSettimanaliPerGruppo(arr, { settimane: 4, todayKey: OGGI }).Chest.serieDure).toBe(1);
  });
});

describe('Ipertrofia — frequenza per gruppo', () => {
  it('conta i giorni distinti in cui il gruppo è stato allenato', () => {
    const arr = [
      sess(giorniFa(1),  [{ nome: 'Panca Piana', serie: serie(3, 80, 8) }, { nome: 'Croci ai cavi', serie: serie(3, 15, 12) }]),
      sess(giorniFa(4),  [{ nome: 'Panca Piana', serie: serie(3, 80, 8) }]),
      sess(giorniFa(8),  [{ nome: 'Panca Piana', serie: serie(3, 80, 8) }]),
      sess(giorniFa(11), [{ nome: 'Panca Piana', serie: serie(3, 80, 8) }]),
    ];
    const out = serieSettimanaliPerGruppo(arr, { settimane: 4, todayKey: OGGI });
    // 4 giornate distinte su 4 settimane, anche se in una c'erano due esercizi
    expect(out.Chest.frequenza).toBe(1);
    expect(statoFrequenza(out.Chest.frequenza).id).toBe('singola');
  });

  it('due sedute a settimana per lo stesso gruppo danno frequenza 2', () => {
    const arr = [];
    for (let s = 0; s < 4; s++) {
      arr.push(sess(giorniFa(s * 7 + 1), [{ nome: 'Squat', serie: serie(3, 100, 5) }]));
      arr.push(sess(giorniFa(s * 7 + 4), [{ nome: 'Squat', serie: serie(3, 100, 5) }]));
    }
    const out = serieSettimanaliPerGruppo(arr, { settimane: 4, todayKey: OGGI });
    expect(out.Legs.frequenza).toBe(2);
    expect(statoFrequenza(out.Legs.frequenza).id).toBe('doppia');
  });

  it('il carico medio è la media dei kg sul bilanciere, non il volume per serie', () => {
    const arr = [sess(giorniFa(1), [{ nome: 'Squat', serie: [
      ...serie(2, 100, 5),
      ...serie(2, 120, 3),
    ] }])];
    const g = serieSettimanaliPerGruppo(arr, { settimane: 4, todayKey: OGGI }).Legs;
    expect(g.caricoMedio).toBe(110);         // (100+100+120+120) / 4
    expect(g.volume).toBe(100 * 5 * 2 + 120 * 3 * 2);
  });

  it('le serie a corpo libero non abbassano il carico medio', () => {
    const arr = [sess(giorniFa(1), [{ nome: 'Panca Piana', serie: [
      { kg: '80', reps: '5' },
      { kg: '', reps: '10' },                // corpo libero: nessun carico da mediare
    ] }])];
    expect(serieSettimanaliPerGruppo(arr, { settimane: 4, todayKey: OGGI }).Chest.caricoMedio).toBe(80);
  });
});

describe('Ipertrofia — verdetto', () => {
  it('nomina i gruppi sotto soglia e quelli allenati una volta sola', () => {
    const arr = [sess(giorniFa(1), [{ nome: 'Panca Piana', serie: serie(3, 80, 8) }])];
    const v = verdettoIpertrofia(serieSettimanaliPerGruppo(arr, { settimane: 4, todayKey: OGGI }));
    expect(v.principale).toMatch(/Nessun gruppo raggiunge/);
    // Spalle e Braccia compaiono accanto al Petto: la panca porta mezza serie
    // anche a loro, quindi risultano allenati una volta a settimana pure loro.
    expect(v.secondaria).toMatch(/Petto, Spalle e Braccia solo una volta a settimana/);
    expect(v.secondaria).toMatch(/Gambe, Schiena e Addome mai allenati/);
  });

  it('senza allenamenti non inventa un verdetto', () => {
    expect(verdettoIpertrofia(serieSettimanaliPerGruppo([], { settimane: 4, todayKey: OGGI }))).toBeNull();
  });
});

describe('Carico acuto su cronico', () => {
  it('rapporto 1 quando la settimana è come le precedenti', () => {
    const perGiorno = {};
    for (let g = 0; g < 28; g++) perGiorno[giorniFa(g)] = 10;   // 70 min/settimana costanti
    const c = caricoAcutoCronico(perGiorno, { todayKey: OGGI });
    expect(c.acuto).toBe(70);
    expect(c.cronico).toBe(70);
    expect(c.rapporto).toBe(1);
    expect(c.stato.id).toBe('ottimale');
  });

  it('segnala la settimana molto più pesante della media', () => {
    const perGiorno = {};
    for (let g = 7; g < 28; g++) perGiorno[giorniFa(g)] = 10;   // 3 settimane a 70
    for (let g = 0; g < 7; g++) perGiorno[giorniFa(g)] = 30;    // ultima settimana a 210
    const c = caricoAcutoCronico(perGiorno, { todayKey: OGGI });
    expect(c.rapporto).toBeGreaterThan(FASCE_CARICO.attenzione);
    expect(c.stato.id).toBe('rischio');
  });

  it('settimana di scarico riconosciuta come tale', () => {
    const perGiorno = {};
    for (let g = 7; g < 28; g++) perGiorno[giorniFa(g)] = 20;
    for (let g = 0; g < 7; g++) perGiorno[giorniFa(g)] = 5;
    expect(caricoAcutoCronico(perGiorno, { todayKey: OGGI }).stato.id).toBe('scarico');
  });

  it('senza storico non produce un rapporto inventato', () => {
    const c = caricoAcutoCronico({}, { todayKey: OGGI });
    expect(c.rapporto).toBeNull();
    expect(c.stato.id).toBe('insufficiente');
  });

  it('il tonnellaggio per giorno esclude i riscaldamenti', () => {
    const arr = [sess(giorniFa(1), [{ nome: 'Squat', serie: [
      { kg: '60', reps: '5', sforzo: 'warmup' },
      { kg: '100', reps: '5' },
    ] }])];
    expect(volumePerGiorno(arr)[giorniFa(1)]).toBe(500);
  });

  it('i minuti cardio per giorno sommano più attività nello stesso giorno', () => {
    const log = { [giorniFa(1)]: [{ durataMin: 30, durataSec: 0 }, { durataMin: 20, durataSec: 30 }] };
    expect(minutiCardioPerGiorno(log)[giorniFa(1)]).toBeCloseTo(50.5, 1);
  });
});

describe('Ipertrofia — lettura delle soglie', () => {
  it('classifica secondo le fasce note della letteratura', () => {
    expect(statoGruppo(0).id).toBe('assente');
    expect(statoGruppo(4).id).toBe('scarso');                          // sotto il mantenimento
    expect(statoGruppo(SOGLIE_SERIE.mantenimento).id).toBe('mantenimento');
    expect(statoGruppo(9.9).id).toBe('mantenimento');
    expect(statoGruppo(SOGLIE_SERIE.minimo).id).toBe('ottimale');      // 10 = crescita
    expect(statoGruppo(SOGLIE_SERIE.massimo).id).toBe('ottimale');     // 20 = ancora dentro
    expect(statoGruppo(24).id).toBe('eccesso');
  });
});

describe('Ipertrofia — distribuzione per fascia di ripetizioni', () => {
  it('divide le serie in forza, ipertrofia e resistenza', () => {
    const arr = [sess(giorniFa(1), [{ nome: 'Squat', serie: [
      { kg: '100', reps: '3' }, { kg: '90', reps: '5' },     // forza
      { kg: '80', reps: '8' }, { kg: '80', reps: '12' },     // ipertrofia
      { kg: '50', reps: '20' },                              // resistenza
    ] }])];
    const d = distribuzioneRipetizioni(arr, { giorni: 28, todayKey: OGGI });
    expect(d).toEqual({ forza: 2, ipertrofia: 2, resistenza: 1, totale: 5 });
  });
});

describe('Ipertrofia — confronto fra blocchi di 4 settimane', () => {
  it('misura la variazione percentuale di volume e serie', () => {
    const arr = [
      sess(giorniFa(35), [{ nome: 'Squat', serie: serie(4, 100, 5) }]),  // blocco precedente
      sess(giorniFa(3),  [{ nome: 'Squat', serie: serie(8, 100, 5) }]),  // blocco recente: doppio
    ];
    const c = confrontoBlocchi(arr, { settimane: 4, todayKey: OGGI });
    expect(c.serie.prima).toBe(4);
    expect(c.serie.ora).toBe(8);
    expect(c.serie.variazione).toBe(100);
    expect(c.volume.variazione).toBe(100);
  });

  it('senza storico precedente non divide per zero', () => {
    const arr = [sess(giorniFa(3), [{ nome: 'Squat', serie: serie(5, 100, 5) }])];
    const c = confrontoBlocchi(arr, { settimane: 4, todayKey: OGGI });
    expect(c.serie.prima).toBe(0);
    expect(c.serie.variazione).toBe(100);
  });
});

describe('Cardio — riepilogo', () => {
  const log = {
    [giorniFa(2)]:  [{ tipo: 'corsa', durataMin: 30, durataSec: 0, intensita: 'moderata', distanzaKm: 5 }],
    [giorniFa(9)]:  [{ tipo: 'corsa', durataMin: 45, durataSec: 30, intensita: 'facile', distanzaKm: 7 }],
    [giorniFa(16)]: [{ tipo: 'bici',  durataMin: 20, durataSec: 0, intensita: 'intensa', distanzaKm: 12 }],
    [giorniFa(90)]: [{ tipo: 'corsa', durataMin: 60, durataSec: 0, intensita: 'facile', distanzaKm: 10 }], // fuori finestra
  };

  it('somma minuti, sessioni e km della sola finestra richiesta', () => {
    const r = riepilogoCardio(log, { giorni: 28, todayKey: OGGI });
    expect(r.sessioni).toBe(3);
    expect(r.minuti).toBe(96);          // 30 + 45.5 + 20, arrotondato
    expect(r.km).toBe(24);
    expect(r.perIntensita).toEqual({ facile: 46, moderata: 30, intensa: 20 });
  });

  it('conta doppio il tempo intenso, come nelle linee guida, ed esclude il facile', () => {
    const r = riepilogoCardio(log, { giorni: 28, todayKey: OGGI });
    // (30 moderati + 20×2 intensi) / 4 settimane = 17.5 → 18
    expect(r.equivalentiSettimana).toBe(18);
  });

  it('raggruppa per tipo di attività', () => {
    const r = riepilogoCardio(log, { giorni: 28, todayKey: OGGI });
    expect(r.perTipo.corsa.sessioni).toBe(2);
    expect(r.perTipo.corsa.km).toBe(12);
    expect(r.perTipo.bici.label).toBe('Bici');
  });

  it('log vuoto: zero ovunque, nessun crash', () => {
    const r = riepilogoCardio({}, { giorni: 28, todayKey: OGGI });
    expect(r.sessioni).toBe(0);
    expect(r.equivalentiSettimana).toBe(0);
  });
});

describe('Doppia sessione — pesi e corsa nello stesso giorno', () => {
  it('scheda al mattino e corsa alla sera sono due sedute, non una', () => {
    const oggiSess = [{ date: giorniFa(1), sessione: [{ nome: 'Squat', serie: [
      { kg: '100', reps: '5', rir: '1' }, { kg: '100', reps: '5', rir: '1' },
    ] }] }];
    const cardioLog = { [giorniFa(1)]: [{ tipo: 'corsa', durataMin: 30, intensita: 'facile', distanzaKm: 5 }] };
    const r = riepilogoSettimana({ sessArr: oggiSess, cardioLog, todayKey: OGGI });
    expect(r.questa.sedutePesi).toBe(1);
    expect(r.questa.seduteCardio).toBe(1);
    expect(r.questa.sedute).toBe(2);
    // Ma per il recupero resta un giorno solo di lavoro
    expect(r.questa.giorniAttivi).toBe(1);
    expect(r.questa.giorniRiposo).toBe(6);
  });

  it('una settimana di sola aerobica conta comunque sedute', () => {
    const cardioLog = {
      [giorniFa(1)]: [{ tipo: 'corsa', durataMin: 40, intensita: 'facile' }],
      [giorniFa(4)]: [{ tipo: 'bici', durataMin: 50, intensita: 'moderata' }],
    };
    const r = riepilogoSettimana({ cardioLog, todayKey: OGGI });
    expect(r.questa.sedute).toBe(2);
    expect(r.questa.sedutePesi).toBe(0);
  });
});

describe('Cardio — tutte le fonti di attività aerobica', () => {
  it('conta le corse registrate dentro un esercizio del diario', () => {
    const sessions = {
      [giorniFa(3)]: { sessione: [
        { nome: 'Cardio LSS', runData: { km: 8, sec: 2700 } },   // 45 minuti
        { nome: 'Squat', serie: [{ kg: '100', reps: '5' }] },
      ] },
    };
    const r = riepilogoCardio({}, { giorni: 28, todayKey: OGGI, sessions });
    expect(r.sessioni).toBe(1);
    expect(r.minuti).toBe(45);
    expect(r.km).toBe(8);
    expect(r.perTipo.corsa.sessioni).toBe(1);
  });

  it('conta le sedute di endurance dei protocolli ibridi', () => {
    const sessions = {
      [giorniFa(5)]: { fromHybrid: true, tipoHybrid: 'e', logE: { minuti: 50, km: 9, tipo: 'corsa' }, sessione: [] },
    };
    const r = riepilogoCardio({}, { giorni: 28, todayKey: OGGI, sessions });
    expect(r.minuti).toBe(50);
    expect(r.km).toBe(9);
  });

  it('somma le tre fonti senza contarle due volte', () => {
    const log = { [giorniFa(1)]: [{ tipo: 'bici', durataMin: 30, intensita: 'moderata', distanzaKm: 15 }] };
    const sessions = {
      [giorniFa(2)]: { sessione: [{ nome: 'Trail Run', runData: { km: 6, sec: 2400 } }] },   // 40 min
      [giorniFa(6)]: { fromHybrid: true, tipoHybrid: 'e', logE: { minuti: 20, km: 4 }, sessione: [] },
    };
    const r = riepilogoCardio(log, { giorni: 28, todayKey: OGGI, sessions });
    expect(r.sessioni).toBe(3);
    expect(r.minuti).toBe(90);
    // Solo i 30 minuti moderati del modulo Aerobica hanno un'intensità dichiarata
    expect(r.minutiSenzaIntensita).toBe(60);
    expect(r.equivalentiSettimana).toBe(8);   // 30 / 4 settimane
  });
});

describe('Cardio — il messaggio non deve mentire', () => {
  it('"nessuna attività" solo quando davvero non c\'è nulla', () => {
    const vuoto = riepilogoCardio({}, { giorni: 28, todayKey: OGGI });
    expect(statoLineeGuida(vuoto.equivalentiSettimana, vuoto).id).toBe('assente');
  });

  it('con sole camminate facili dice che è lavoro leggero, non che manca l\'attività', () => {
    const log = {};
    for (let s = 0; s < 4; s++) log[giorniFa(s * 7 + 1)] = [{ tipo: 'camminata', durataMin: 60, intensita: 'facile', distanzaKm: 5 }];
    const r = riepilogoCardio(log, { giorni: 28, todayKey: OGGI });
    expect(r.equivalentiSettimana).toBe(0);         // il facile non conta per la soglia
    const stato = statoLineeGuida(r.equivalentiSettimana, r);
    expect(stato.id).toBe('solo_leggero');
    expect(stato.label).toMatch(/solo lavoro facile/);
  });

  it('con attività senza intensità segnata lo dice esplicitamente', () => {
    const sessions = { [giorniFa(2)]: { sessione: [{ nome: 'Cardio LSS', runData: { km: 8, sec: 2700 } }] } };
    const r = riepilogoCardio({}, { giorni: 28, todayKey: OGGI, sessions });
    const stato = statoLineeGuida(r.equivalentiSettimana, r);
    expect(stato.id).toBe('solo_leggero');
    expect(stato.label).toMatch(/senza intensità segnata/);
  });

  it('senza il riepilogo si comporta come prima (retrocompatibile)', () => {
    expect(statoLineeGuida(0).id).toBe('assente');
    expect(statoLineeGuida(200).id).toBe('in_linea');
  });
});

describe('Cardio — confronto con le linee guida', () => {
  it('usa la soglia dei 150 minuti equivalenti', () => {
    expect(statoLineeGuida(0).id).toBe('assente');
    expect(statoLineeGuida(80).id).toBe('sotto');
    expect(statoLineeGuida(LINEE_GUIDA.moderatiMin).id).toBe('in_linea');
    expect(statoLineeGuida(LINEE_GUIDA.moderatiMax).id).toBe('in_linea');
    expect(statoLineeGuida(400).id).toBe('oltre');
  });

  it('la percentuale non supera il 100 quando si è in linea', () => {
    expect(statoLineeGuida(75).pct).toBe(50);
    expect(statoLineeGuida(200).pct).toBe(100);
  });
});

describe('Cardio — distribuzione delle intensità', () => {
  it('calcola la quota di lavoro facile', () => {
    const d = distribuzioneIntensita({ facile: 160, moderata: 20, intensa: 20 });
    expect(d.quotaFacile).toBe(80);
    expect(d.quotaAlta).toBe(20);
    expect(d.commento).toMatch(/polarizzata/);
  });

  it('segnala quando manca il lavoro di base', () => {
    expect(distribuzioneIntensita({ facile: 10, moderata: 40, intensa: 50 }).commento).toMatch(/alta intensità/);
  });

  it('nessun dato: nessun commento inventato', () => {
    expect(distribuzioneIntensita({}).commento).toBeNull();
  });
});

describe('Cardio — minuti per settimana', () => {
  it('ritorna una riga per settimana, dalla più vecchia alla più recente', () => {
    const log = {
      [giorniFa(1)]:  [{ durataMin: 30, intensita: 'facile' }],
      [giorniFa(8)]:  [{ durataMin: 20, intensita: 'facile' }],
    };
    const serieStorica = minutiPerSettimana(log, { settimane: 4, todayKey: OGGI });
    expect(serieStorica).toHaveLength(4);
    expect(serieStorica[serieStorica.length - 1].minuti).toBe(30);  // settimana corrente
    expect(serieStorica[serieStorica.length - 2].minuti).toBe(20);
    expect(serieStorica[0].minuti).toBe(0);
  });
});

describe('Forza — progressione nel periodo', () => {
  it('confronta il massimale stimato di oggi con quello di N giorni fa', () => {
    const arr = [
      sess(giorniFa(120), [{ nome: 'Squat', serie: [{ kg: '100', reps: '5' }] }]),
      sess(giorniFa(10),  [{ nome: 'Squat', serie: [{ kg: '110', reps: '5' }] }]),
    ];
    const p = progressioneForza(arr, { giorni: 90, todayKey: OGGI });
    // epley() arrotonda a 0,5 kg prima di tutto: 100×5 → 116,5 e 110×5 → 128,5
    expect(p.perAlzata.squat.prima).toBe(117);
    expect(p.perAlzata.squat.ora).toBe(129);
    expect(p.perAlzata.squat.delta).toBe(12);
    expect(p.perAlzata.squat.variazione).toBeCloseTo(10.3, 1);
  });

  it('senza dati precedenti la variazione è nulla, non infinita', () => {
    const arr = [sess(giorniFa(10), [{ nome: 'Squat', serie: [{ kg: '110', reps: '5' }] }])];
    const p = progressioneForza(arr, { giorni: 90, todayKey: OGGI });
    // Lo storico parte 10 giorni fa: il confronto si accorcia a quello, e il
    // riferimento coincide col primo allenamento (quindi nessuna variazione).
    expect(p.giorni).toBe(10);
    expect(p.perAlzata.squat.variazione).toBe(0);
    expect(p.totale.variazione).toBe(0);
  });

  it("un'alzata comparsa dopo l'inizio parte dal suo primo valore, non da zero", () => {
    const arr = [
      sess(giorniFa(80), [{ nome: 'Panca Piana', serie: [{ kg: '70', reps: '5' }] }]),
      sess(giorniFa(30), [{ nome: 'Squat', serie: [{ kg: '100', reps: '5' }] }]),   // squat entra dopo
      sess(giorniFa(2),  [{ nome: 'Squat', serie: [{ kg: '120', reps: '5' }] }]),
    ];
    const p = progressioneForza(arr, { giorni: 90, todayKey: OGGI });
    expect(p.perAlzata.squat.prima).toBe(117);          // primo squat del periodo, non 0
    expect(p.perAlzata.squat.variazione).toBeGreaterThan(0);
    expect(p.perAlzata.dead.confrontabile).toBe(false); // mai fatto: fuori dal confronto
    // Il totale somma solo le alzate confrontabili: niente +360% inventati
    expect(p.totale.alzate).toBe(2);
    expect(p.totale.prima).toBe(117 + 82);
    expect(p.totale.variazione).toBeLessThan(50);
  });

  it('storico più corto della finestra: confronta dal primo allenamento, non sparisce', () => {
    const arr = [
      sess(giorniFa(40), [{ nome: 'Squat', serie: [{ kg: '100', reps: '5' }] }]),
      sess(giorniFa(5),  [{ nome: 'Squat', serie: [{ kg: '115', reps: '5' }] }]),
    ];
    const p = progressioneForza(arr, { giorni: 90, todayKey: OGGI });
    expect(p.giorni).toBe(40);           // non 90: tanto quanto esiste davvero
    expect(p.dal).toBe(giorniFa(40));
    expect(p.perAlzata.squat.prima).toBe(117);
    expect(p.totale.variazione).toBeGreaterThan(0);
  });
});

describe('Forza — equilibrio fra le alzate', () => {
  it('riconosce i rapporti tipici come equilibrati', () => {
    const r = equilibrioAlzate({ squat: 100, bench: 75, dead: 120 });
    expect(r.map(x => x.stato.id)).toEqual(['equilibrato', 'equilibrato']);
  });

  it('segnala una panca in ritardo rispetto allo squat', () => {
    const r = equilibrioAlzate({ squat: 140, bench: 80, dead: 168 });
    const panca = r.find(x => x.id === 'panca_squat');
    expect(panca.stato.id).toBe('indietro');
    expect(panca.scostamento).toBeLessThan(-12);
  });

  it('senza squat non inventa rapporti', () => {
    expect(equilibrioAlzate({ squat: 0, bench: 80, dead: 120 })).toEqual([]);
  });
});
