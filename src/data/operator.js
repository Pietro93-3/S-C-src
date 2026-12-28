// Dati del protocollo Operator (base + varianti)
// Schema: N serie × reps @ % del Training Max, 3 giorni/settimana

// ── Base ────────────────────────────────────────────────────────────────────

// ── Manipolazione delle serie (facoltativa, solo Standard) ──────────────────

// ── AV Step 1: riduzione ripetizioni ────────────────────────────────────────
// Le serie rimangono invariate; le reps scendono nelle settimane ad alta %

// ── AV Step 2: riduzione serie + ripetizioni ─────────────────────────────────
// serieMax: massimo di serie per quella settimana (null = usa numSerie utente)
// rangeLabel: etichetta del range da mostrare nel DayLog

// ── ULF: Upper / Lower / Full ───────────────────────────────────────────────
// Tre giorni con esercizi diversi. isMain → progressione principale; !isMain → supp.

// ── PRO: primario 2-3RM + secondari dinamici ─────────────────────────────────
// Approccio intuitivo in stile RPE con allenamento dinamico. Ogni sessione:
// un sollevamento primario (ramping fino a 2-3RM) + due secondari leggeri
// per potenza esplosiva, tonnellaggio e schemi motori.

// ── IV: Intensità Variabile ──────────────────────────────────────────────────
// G1 e G5 restano pesanti; G3 (metà settimana) diventa giornata leggera
// con 1–3 serie a intensità ridotta. Per intermedi/avanzati.

// ── Esercizi (atomi riutilizzabili) ─────────────────────────────────────────

// Metadati per i campi 1RM nel wizard
export const LIFT_META = {
  bench:     { label: "Panca piana",        wbw: false },
  squat:     { label: "Squat",              wbw: false },
  dead:      { label: "Stacco da terra",    wbw: false },
  pullupZav: { label: "Trazioni zavorrate", wbw: true  },
  rackpull:  { label: "Rack pull",          wbw: false },
  clean:     { label: "Power clean",        wbw: false },
  military:  { label: "Military press",     wbw: false },
  benchInc:  { label: "Panca inclinata",    wbw: false },
  frontSq:   { label: "Front squat",        wbw: false },
  trapDead:  { label: "Stacco con trapbar", wbw: false },
  sumoSq:    { label: "Squat sumo",         wbw: false },
  dipZav:    { label: "Dip zavorrati",      wbw: true  },
  chinupZav: { label: "Chin up zavorrati",  wbw: true  },
  rematore:  { label: "Rematore",           wbw: false },
  lmPress:     { label: "Landmine Press",         wbw: false },
  lmPushPress: { label: "Landmine Push Press",    wbw: false },
  lmThruster:  { label: "Landmine Thruster",      wbw: false },
  lmSquat:     { label: "Landmine Squat",         wbw: false },
  lmFrontSq:   { label: "Landmine Front Squat",   wbw: false },
  lmRow:       { label: "Landmine Rematore",      wbw: false },
  lmMeadows:   { label: "Landmine Meadows Row",   wbw: false },
  lmRdl:       { label: "Landmine Stacco rumeno", wbw: false },
};

