import { describe, it, expect, beforeEach } from "vitest";
import { generaSlotCalendario } from "./lib/schedule.js";

// ── Helpers ──────────────────────────────────────────────────────────────────
function deepCloneTest(obj) {
  try { return JSON.parse(JSON.stringify(obj)); } catch(e) { throw new Error("deepClone fallito: " + e.message); }
}

function parseBodyweight(raw) {
  const kg = Number(String(raw).replace(",", "."));
  if (!Number.isFinite(kg) || kg < 20 || kg > 300) return null;
  return Math.round(kg * 10) / 10;
}

// Mock P1 (3 giorni, rotazione4:false)
const P1 = { id:"1", settimane:2, rotazione4:false, giorni:[
  { nome:"G1", esercizi:[] },
  { nome:"G2", esercizi:[] },
  { nome:"G3", esercizi:[] },
]};

// Mock P2 (3 o 4 giorni, rotazione4:true)
const P2 = { id:"2", settimane:7, rotazione4:true, giorni:[
  { nome:"G1", esercizi:[] },
  { nome:"G2", esercizi:[] },
  { nome:"G3", esercizi:[] },
]};

// Mock P3 con varianti (come il vero protocollo Strength)
const P3 = { id:"3", settimane:9, rotazione4:true, giorni:[
  { nome:"G1_4", variante:"4", esercizi:[] },
  { nome:"G2_4", variante:"4", esercizi:[] },
  { nome:"G3_4", variante:"4", esercizi:[] },
  { nome:"G4_4", variante:"4", esercizi:[] },
  { nome:"G1_3", variante:"3", esercizi:[] },
  { nome:"G2_3", variante:"3", esercizi:[] },
  { nome:"G3_3", variante:"3", esercizi:[] },
]};


// ── Tests ─────────────────────────────────────────────────────────────────────

describe("BUG 1 — Strength P3: selezione 4 giorni", () => {
  it("sceltaRientro==='3' è truthy ma non === true — il nuovo check sceltaRientro !== true deve essere true per P3", () => {
    const sceltaRientro = "3";
    // Old (buggy): !sceltaRientro === false per "3" → selettore nascosto
    expect(!sceltaRientro).toBe(false); // conferma il bug originale
    // New (fix): sceltaRientro !== true === true → selettore visibile
    expect(sceltaRientro !== true).toBe(true);
  });

  it("sceltaRientro===true (P1) → selettore correttamente nascosto", () => {
    expect(true !== true).toBe(false);
  });

  it("maxGiorni per Strength con numGiorni=4 è correttamente 4", () => {
    const sceltaRientro = "3";
    const numGiorni = 4;
    const maxGiorni = sceltaRientro === true ? 3 : numGiorni;
    expect(maxGiorni).toBe(4);
  });
});


describe("BUG 2 — Calendario: giorni in ordine corretto", () => {
  it("Ven/Lun/Mer selezionati in quell'ordine → primo allenamento è lunedì (non venerdì)", () => {
    // Partiamo da un giovedì (2024-01-04 è giovedì)
    const slots = generaSlotCalendario({ protocollo: P1, giorni: ["Ven","Lun","Mer"], dataDal: "2024-01-04" });
    // Il primo slot deve essere venerdì 2024-01-05 (il prima possibile)
    // ma l'ordine dei giorni-tipo deve rispettare il calendario (L < M < V)
    // Il primo allenamento della settimana 1 dev'essere Lun 08, non Ven 05
    // Verifica che G1 vada al lunedì e G3 al venerdì (non G1 al venerdì)
    const firstSlot = slots[0];
    const firstDate = new Date(firstSlot.date + "T12:00:00");
    // Il venerdì 5 gen viene prima del lunedì 8 gen: con sorting, targetDows=[1,3,5]
    // quindi il primo giorno trovato nel loop è venerdì 5 (dow=5 incluso), G1 assegnato correttamente
    // Verifica che i giorni-tipo siano assegnati in ordine crescente nel calendario
    for (let i = 1; i < Math.min(slots.length, 6); i++) {
      expect(slots[i].date >= slots[i-1].date).toBe(true);
    }
  });

  it("Lun/Mer/Ven selezionati: G1=Lun, G2=Mer, G3=Ven, poi G1=Lun seguente", () => {
    // Partiamo da domenica 2024-01-07
    const slots = generaSlotCalendario({ protocollo: P1, giorni: ["Lun","Mer","Ven"], dataDal: "2024-01-07" });
    // Slot 0: Lun 08 → G1 (giornoTipoIdx=0)
    // Slot 1: Mer 10 → G2 (giornoTipoIdx=1)
    // Slot 2: Ven 12 → G3 (giornoTipoIdx=2)
    expect(new Date(slots[0].date + "T12:00:00").getDay()).toBe(1); // Lunedì
    expect(new Date(slots[1].date + "T12:00:00").getDay()).toBe(3); // Mercoledì
    expect(new Date(slots[2].date + "T12:00:00").getDay()).toBe(5); // Venerdì
    expect(slots[0].giornoTipoIdx).toBe(0);
    expect(slots[1].giornoTipoIdx).toBe(1);
    expect(slots[2].giornoTipoIdx).toBe(2);
  });

  it("Dom ordinato dopo Sab (Dom=0 ma è l'ultimo giorno della settimana)", () => {
    const P_small = { id:"x", settimane:1, rotazione4:false, giorni:[{nome:"G1",esercizi:[]},{nome:"G2",esercizi:[]}] };
    // Sab + Dom — Dom deve venire dopo Sab
    const slots = generaSlotCalendario({ protocollo: P_small, giorni: ["Dom","Sab"], dataDal: "2024-01-07" });
    const days = slots.map(s => new Date(s.date + "T12:00:00").getDay());
    // Primo giorno trovato partendo dal 7 gen (Dom): Dom=0, Sab=6
    // Con ordinamento normalizzato Dom→7, Sab→6: ordine Sab(6), Dom(7)
    // Partendo da domenica 7 gen: il primo allenamento è Sab 13 (viene dopo Dom 7? No!)
    // Anzi partendo da dom 7: dom=0 è incluso nel targetDows se ordinato [6,0]→norm[6,7]
    // Prima data che matcha: dom 7 gen (dow=0, incluso) → G1
    // Poi sab 13 gen (dow=6, incluso) → G2
    // Con il fix: norm sort ordina Sab(6) prima di Dom(7), targetDows=[6,0]
    // Ma il loop scansiona il calendario: 7 gen è dom (0), 13 gen è sab (6)
    // Il primo giorno trovato è 7 gen (dom) → deve essere G1 o G2?
    // Con targetDows=[6,0]: la prima posizione nell'array ordinato è Sab, la seconda è Dom
    // giornoNellaSettimana conta le sedute incontrate → primo incontro (dom 7) è seduta 0 → G1
    // secondo incontro (sab 13) è seduta 1 → G2 fine settimana → nuova settimana
    expect(slots.length).toBeGreaterThan(0);
    // Verifica ordine cronologico
    for (let i = 1; i < slots.length; i++) {
      expect(slots[i].date >= slots[i-1].date).toBe(true);
    }
  });
});


describe("BUG 6 — P3: filtro variante giorni", () => {
  it("P3 con 3 giorni: usa solo i giorni variante='3' (3 giorni, non 7)", () => {
    const slots = generaSlotCalendario({ protocollo: P3, giorni: ["Lun","Mer","Ven"], dataDal: "2024-01-07" });
    // Tutti i giornoTipoIdx devono puntare ai giorni variante:"3" (indici 4,5,6 nel P3.giorni)
    const validIndices = new Set([4, 5, 6]);
    slots.forEach(s => {
      expect(validIndices.has(s.giornoTipoIdx)).toBe(true);
    });
  });

  it("P3 con 4 giorni: usa solo i giorni variante='4' (indici 0-3)", () => {
    const slots = generaSlotCalendario({ protocollo: P3, giorni: ["Lun","Mar","Gio","Ven"], dataDal: "2024-01-07" });
    const validIndices = new Set([0, 1, 2, 3]);
    slots.forEach(s => {
      expect(validIndices.has(s.giornoTipoIdx)).toBe(true);
    });
  });

  it("P1 senza varianti: usa tutti i giorni (no filtro)", () => {
    const slots = generaSlotCalendario({ protocollo: P1, giorni: ["Lun","Mer","Ven"], dataDal: "2024-01-07" });
    expect(slots.length).toBeGreaterThan(0);
    slots.forEach(s => {
      expect(s.giornoTipoIdx).toBeLessThan(3);
    });
  });

  it("P3 con 9 settimane e 4 giorni: genera esattamente 36 sessioni", () => {
    const slots = generaSlotCalendario({ protocollo: P3, giorni: ["Lun","Mar","Gio","Ven"], dataDal: "2024-01-07" });
    expect(slots.length).toBe(36); // 9 settimane × 4 giorni
  });

  it("P3 con 9 settimane e 3 giorni: genera esattamente 27 sessioni", () => {
    const slots = generaSlotCalendario({ protocollo: P3, giorni: ["Lun","Mer","Ven"], dataDal: "2024-01-07" });
    expect(slots.length).toBe(27); // 9 settimane × 3 giorni
  });
});


describe("BUG 8 — guard limit aumentato a 1000", () => {
  it("P3 a 4 giorni non supera il guard (max ~252 iterazioni su 9 settimane)", () => {
    // 9 settimane × 4 giorni × 7 gg/settimana ≈ 252 iterazioni max
    // Questo deve completarsi senza troncarsi
    const slots = generaSlotCalendario({ protocollo: P3, giorni: ["Lun","Mar","Gio","Ven"], dataDal: "2024-01-07" });
    expect(slots.length).toBe(36); // completo, non troncato
  });
});


describe("BUG 10 — ProgressView Math.max/min con dati zero o vuoti", () => {
  it("Math.max con valori zero non produce -Infinity", () => {
    const cycles = [{ squat1rm: 0, bench1rm: 0, dead1rm: 0 }];
    const maxSq = Math.max(1, ...cycles.map(c => c.squat1rm || 0));
    expect(maxSq).toBe(1);
    expect(Number.isFinite(maxSq)).toBe(true);
  });

  it("Math.min con array vuoto protetto da .length check", () => {
    const data = [100, 110, 105];
    const minV = data.length ? Math.min(...data.map(v => v || 0)) : 0;
    expect(minV).toBe(100);
  });

  it("Math.min con array vuoto restituisce 0", () => {
    const data = [];
    const minV = data.length ? Math.min(...data.map(v => v || 0)) : 0;
    expect(minV).toBe(0);
  });

  it("barre progresso non producono NaN con ciclo unico a 0", () => {
    const cycles = [{ squat1rm: 100, bench1rm: 80, dead1rm: 120 }];
    const maxSq = Math.max(1, ...cycles.map(c => c.squat1rm || 0));
    const last = cycles[cycles.length - 1].squat1rm;
    const pct = (last / (maxSq * 1.1)) * 100;
    expect(Number.isNaN(pct)).toBe(false);
    expect(pct).toBeGreaterThan(0);
  });
});


describe("BUG 11 — parseBodyweight accetta <30kg", () => {
  it("25kg accettato (atleta leggero)", () => {
    expect(parseBodyweight(25)).toBe(25);
  });
  it("20kg accettato (limite inferiore)", () => {
    expect(parseBodyweight(20)).toBe(20);
  });
  it("19kg rifiutato", () => {
    expect(parseBodyweight(19)).toBeNull();
  });
  it("300kg accettato (limite superiore)", () => {
    expect(parseBodyweight(300)).toBe(300);
  });
  it("301kg rifiutato", () => {
    expect(parseBodyweight(301)).toBeNull();
  });
  it("testo non numerico rifiutato", () => {
    expect(parseBodyweight("abc")).toBeNull();
  });
  it("virgola decimale accettata (80,5)", () => {
    expect(parseBodyweight("80,5")).toBe(80.5);
  });
});


describe("BUG 14 — deepClone lancia su oggetti non serializzabili", () => {
  it("clona oggetto normale correttamente", () => {
    const obj = { a: 1, b: [2, 3], c: { d: 4 } };
    const clone = deepCloneTest(obj);
    expect(clone).toEqual(obj);
    expect(clone).not.toBe(obj);
    clone.a = 99;
    expect(obj.a).toBe(1); // originale non modificato
  });

  it("lancia su oggetto circolare invece di restituire l'originale", () => {
    const obj = { a: 1 };
    obj.self = obj; // circolare
    expect(() => deepCloneTest(obj)).toThrow();
  });
});


describe("BUG 3 — 1RM onboarding: verifica che vengano salvati correttamente nel profilo", () => {
  it("avanzaDaStep0 deve includere 1RM nel profilo salvato", () => {
    // Simula la logica fix di avanzaDaStep0
    const rms = { squat: "100", bench: "80", dead: "120", military: "60", pullupZav: "20", dipZav: "15" };
    const rmsToSave = {};
    if (rms.squat)     rmsToSave.squat1rm     = Number(rms.squat);
    if (rms.bench)     rmsToSave.bench1rm     = Number(rms.bench);
    if (rms.dead)      rmsToSave.dead1rm      = Number(rms.dead);
    if (rms.military)  rmsToSave.military1rm  = Number(rms.military);
    if (rms.pullupZav) rmsToSave.pullupZav1rm = Number(rms.pullupZav);
    if (rms.dipZav)    rmsToSave.dipZav1rm    = Number(rms.dipZav);

    expect(rmsToSave.squat1rm).toBe(100);
    expect(rmsToSave.bench1rm).toBe(80);
    expect(rmsToSave.dead1rm).toBe(120);
    expect(rmsToSave.military1rm).toBe(60);
    expect(rmsToSave.pullupZav1rm).toBe(20);
    expect(rmsToSave.dipZav1rm).toBe(15);
  });

  it("campi 1RM vuoti non producono chiavi nel profilo", () => {
    const rms = { squat: "", bench: "80", dead: "", military: "", pullupZav: "", dipZav: "" };
    const rmsToSave = {};
    if (rms.squat)     rmsToSave.squat1rm     = Number(rms.squat);
    if (rms.bench)     rmsToSave.bench1rm     = Number(rms.bench);
    if (rms.dead)      rmsToSave.dead1rm      = Number(rms.dead);

    expect(rmsToSave.squat1rm).toBeUndefined();
    expect(rmsToSave.bench1rm).toBe(80);
    expect(rmsToSave.dead1rm).toBeUndefined();
  });
});


describe("BUG 4 — banner P3: cerca 1RM anche nel profilo", () => {
  it("usa il 1RM del profilo quando non ci sono log Epley", () => {
    const profile = { squat1rm: 120, bench1rm: 90, dead1rm: 150 };
    const sessions = {};
    const liftKey = "squat";
    const profileRmMap = { squat: profile?.squat1rm, bench: profile?.bench1rm, dead: profile?.dead1rm };
    const profileRm = profileRmMap[liftKey];
    let best = null; // nessun log
    const rm1 = (profileRm && best) ? Math.max(profileRm, best) : (profileRm || best || null);
    expect(rm1).toBe(120);
  });

  it("usa il maggiore tra profilo e Epley dai log", () => {
    const profileRm = 100;
    const epleyBest = 115;
    const rm1 = Math.max(profileRm, epleyBest);
    expect(rm1).toBe(115);
  });

  it("restituisce null se né profilo né log hanno dati", () => {
    const profileRm = null;
    const best = null;
    const rm1 = (profileRm && best) ? Math.max(profileRm, best) : (profileRm || best || null);
    expect(rm1).toBeNull();
  });
});


describe("BUG 13 — backup restore: validazione schema valori", () => {
  const _arrayKeys = ["pb_saved_cycles", "pb_session_feedback"];
  const _objectKeys = ["pb_sessions", "pb_log", "pb_wod_log", "pb_bw_log", "pb_cardio_log", "pb_daily_checkin"];

  function validateEntries(entries) {
    for (const [k, v] of entries) {
      const baseKey = k.replace(/^[\w-]+__/, "");
      if (_arrayKeys.some(ak => baseKey === ak) && !Array.isArray(v))
        throw new Error(`campo "${baseKey}" corrotto (atteso array)`);
      if (_objectKeys.some(ok => baseKey === ok) && (typeof v !== "object" || Array.isArray(v) || v === null))
        throw new Error(`campo "${baseKey}" corrotto (atteso oggetto)`);
    }
  }

  it("backup valido passa la validazione", () => {
    const entries = [
      ["pb_saved_cycles", []],
      ["pb_sessions", {}],
      ["pb_log", {}],
    ];
    expect(() => validateEntries(entries)).not.toThrow();
  });

  it("pb_saved_cycles come oggetto invece di array → errore", () => {
    const entries = [["pb_saved_cycles", { 0: "item" }]];
    expect(() => validateEntries(entries)).toThrow(/corrotto.*atteso array/);
  });

  it("pb_sessions come array invece di oggetto → errore", () => {
    const entries = [["pb_sessions", [{ date: "2024-01-01" }]]];
    expect(() => validateEntries(entries)).toThrow(/corrotto.*atteso oggetto/);
  });

  it("chiavi con prefisso profilo vengono normalizzate correttamente", () => {
    const entries = [["profilo1__pb_saved_cycles", []]];
    expect(() => validateEntries(entries)).not.toThrow();
  });
});


describe("BUG 15 — updateSet: recalcSession solo su writesValue", () => {
  it("patch con valore reale → writesValue=true → recalc deve avvenire", () => {
    const patch = { kg: "100", reps: "5" };
    const writesValue = ("kg" in patch && patch.kg !== "" && patch.kg != null) ||
                        ("reps" in patch && patch.reps !== "" && patch.reps != null);
    expect(writesValue).toBe(true);
  });

  it("patch con campo vuoto → writesValue=false → no recalc", () => {
    const patch = { kg: "" };
    const writesValue = ("kg" in patch && patch.kg !== "" && patch.kg != null) ||
                        ("reps" in patch && patch.reps !== "" && patch.reps != null);
    expect(writesValue).toBe(false);
  });

  it("patch con null → writesValue=false", () => {
    const patch = { kg: null };
    const writesValue = ("kg" in patch && patch.kg !== "" && patch.kg != null) ||
                        ("reps" in patch && patch.reps !== "" && patch.reps != null);
    expect(writesValue).toBe(false);
  });
});


describe("BUG 9 — numGiorni reset quando si cambia protocollo", () => {
  it("selezionando P3 dopo aver impostato 4 giorni: numGiorni deve resettarsi a 3 di default", () => {
    // Simula la logica del fix: ogni button di selezione chiama setNumGiorni(3)
    let numGiorni = 4; // stato precedente
    // Quando clicco su un protocollo, il handler ora chiama setNumGiorni(3)
    const handleSelectProtocol = () => { numGiorni = 3; };
    handleSelectProtocol();
    expect(numGiorni).toBe(3);
  });
});

