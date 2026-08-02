# S&C — Strength & Conditioning App
### PWA React — Stato progetto per handoff a Claude Code

---

## Overview

App fitness personale (PWA installabile su Android/iOS) per gestire protocolli di allenamento di powerbuilding e conditioning. 100% locale, nessuna chiamata API, dati su localStorage.

**Stack:** Vite + React 18 + Vitest (jsdom) — nessuna dipendenza UI esterna.  
**Deploy:** GitHub Pages (Pietro93-3 / repo "S-C"). Netlify per preview durante sviluppo.  
**Build output:** `dist/` con nomi file fissi: `assets/index.js` e `assets/index.css` (configurati in vite_config.js).

---

## Comandi essenziali

```bash
cd /home/claude/buildtest          # dir di lavoro Claude
npm run build                      # build produzione
npx vitest run --environment jsdom # 345 test, devono essere tutti verdi
cd dist && zip -qr /mnt/user-data/outputs/SC_github.zip .  # zip per deploy
```

**Stato attuale:** 345/345 test verdi, build pulito senza warning.

---

## Struttura file chiave

```
src/
  App.jsx                     ← root, routing tra viste, AppContext
  store/AppContext.jsx         ← stato globale (sessions, selectedDay, calOpen, ecc.)
  styles.css                  ← stili globali (overscroll, drawer, pulse, ecc.)
  lib/tokens.js               ← design system (space, color, font, radius, tabularNums)

  views/
    CalendarView.jsx  ⚠️       ← vista principale (780 righe) — BUG SCROLL QUI
    Dashboard.jsx              ← progressi e statistiche
    BottomNav.jsx              ← drawer laterale hamburger (GymKeeper style)
    HybridProtocolView.jsx     ← setup protocollo ibrido

  components/
    DayLog.jsx                 ← scheda giorno con esercizi
    InlineSetCard.jsx          ← card serie singola (kg/rep/sforzo)
    SetPopup.jsx               ← modal di modifica serie
    GiornoDelTest.jsx          ← giorno test retest
    HybridDayLog.jsx           ← log sessioni ibride
    icons.jsx                  ← set SVG stroke 2px, 24×24 viewBox

  data/
    protocols.js               ← P1 Adattamento, P2 Ipertrofia, P2 Forza, P3
    exercises.jsx              ← libreria esercizi + GROUP_COLORS
    blocco1.js                 ← Protocollo Ibrido Blocco 1
    wods.js                    ← WOD condizionamento
    cardio.js                  ← attività cardio

  lib/
    schedule.js                ← generatore sessioni + commento A.P.R.E.E.
    scheduleHybrid.js          ← logica Fighter/Operator protocol
    spring.js                  ← solver spring fisica (stepSpring, springAtRest)
    progressStats.js           ← calcolo statistiche e trend
    tokens.js                  ← design tokens (space, color, font, tabularNums)

  hooks/
    useBottomSheet.js          ← sheet con spring fisica (usato da CalendarView)
```

---

## ⚠️ BUG CRITICO DA RISOLVERE — Scroll scheda esercizi bloccato

### Sintomo
Nella schermata principale (vista calendario + scheda giorno), lo scroll verticale della lista esercizi **non funziona**. L'utente non può vedere gli esercizi oltre il primo schermo.

**Dettaglio:** Funziona SOLO nell'area sopra la scheda (zona header), non dentro la scheda stessa.  
Funziona in tutte le altre viste (Progressi, Nuovo Protocollo, ecc.).  
A calendario **aperto** lo scroll funziona. A calendario **chiuso** è bloccato.

### Architettura attuale (problematica)

`CalendarView.jsx` usa un **track traslato**: calendario + scheda vivono in un unico `div` (`trackRef`) che si sposta verticalmente via `translate3d(0, -Hcal, 0)` per nascondere il calendario. La scheda (`listRef`, `overflow-y: auto`) è figlia del track.

```
.pb-cal-screen (flex column, height 100dvh)
  ├─ Barra azioni (flex: 0 0 auto) — calendario/Oggi/Sposta/cestino
  └─ sheetBox (flex: 1, overflow: hidden, position: relative)
       └─ track (position: absolute, height: calc(100% + Hcal), translate3d(0,-Hcal,0))
            ├─ calendario (collassabile max-height) ← Hcal px
            └─ listRef (flex: 1, overflow-y: auto) ← QUESTO NON SCROLLA
                 └─ striscia 3 pannelli (dayStripRef, swipe orizzontale)
                      └─ DayLog × 3 (prev/current/next)
```

### Tentativi falliti (NON riprovare)
1. `paddingTop` sul track → rompe altezze flex
2. `paddingTop` sul sheetBox → stesso problema
3. `boxSizing: border-box` + compensazione → non risolve
4. `will-change: transform` temporaneo → migliora ma non risolve
5. `position: absolute` sul track → non risolve
6. `alignItems: flex-start` sulla striscia → non risolve
7. Rilascio esplicito gesto verticale in onPointerMove → non è la causa

### Causa identificata (da verificare)
Il problema è probabilmente che `height: calc(100% + Hcal)` su un elemento `position: absolute` dentro un flex container non si risolve correttamente, oppure che il `listRef` con `flex: 1` dentro il track alto `100% + Hcal` non riceve un'altezza vincolata su Chrome Android.

### Soluzione raccomandata (da implementare)
**Abbandonare il track traslato.** Passare a:
- **Calendario**: pannello `max-height: 0 → Hcal` CSS animato (collapsible), controllato da `calOpen`
- **Scheda**: elemento indipendente `flex: 1, overflow-y: auto` senza antenati con transform

Questo è il pattern usato da Apple Calendar e tutte le app native.

Il codice ha già refs e stati per questo approccio (`calPanelRef` esiste). Il refactor è a metà — verificare `calPanelRef` in CalendarView.jsx riga ~384.

### Swipe orizzontale giorno (da preservare)
Il listRef ha uno swipe orizzontale per cambiare giorno (striscia 3 pannelli). Questo **deve continuare a funzionare** dopo il refactor. L'handler è in CalendarView.jsx nelle righe ~818-872.

---

## Architettura navigazione (COMPLETATA)

**Drawer laterale stile GymKeeper:**
- Hamburger (☰) fisso `top: 8px, left: 10px, zIndex: 320`
- Drawer: `BottomNav.jsx` — voci: Oggi, Progressi, Nuovo protocollo, Protocollo Ibrido, Circuiti, Backup
- Nessuna barra inferiore (rimossa)
- `App.jsx`: `padding-bottom: 16px` (non più 84px)

---

## Design system applicato (audit completato)

Modifiche già implementate dall'audit designer:
- **Tipografia**: titolo sessione 22px/800, nome esercizio 19px/800, metadati 12px #8A8A92
- **Accent verde** (#CFEF32): riservato ad azioni. SUPERSET→grigio, suggerimenti→blu #58A6FF
- **Legs** GROUP_COLOR: cambiato da #CFEF32 a #9BCB2E (era identico all'accent)
- **Card serie**: kg 21px tabular-nums, reps 13px, stato completato verde rgba(63,185,80,0.10)
- **Pulse animato**: `setSavedPulse` in styles.css, attivato al cambio valore serie
- **Aptico**: `navigator.vibrate(12)` su salvataggio serie
- **Spacing**: griglia 4px, tutti `borderRadius: 7→8`, padding normalizzati
- **Cifre tabulari**: `tabularNums` utility in tokens.js, applicata a 1RM/hero/cardio/popup
- **Bottoni popup**: Salva=verde pieno, Annulla=grigio tenue, Elimina=#C24840 attenuato
- **IconCheck**: aggiunto a icons.jsx, usato in GiornoDelTest
- **Collisione pallino/numero**: `paddingTop: 24` su InlineSetCard riserva fascia alta

---

## Calendario (COMPLETATO tranne scroll)

- Apre **solo col pulsante calendario** (non con swipe verticale)
- `canStart` in useBottomSheet: `false` da chiuso, `true` solo se già aperto (per chiuderlo)
- Swipe orizzontale mese: spring fisica (stepSpring/springAtRest da spring.js)
  - Velocità campionata sull'ultimo intervallo (`vInst`)
  - Scorciatoia flick ≥0.35 px/ms commit anche sotto soglia distanza (22%)
  - `useLayoutEffect([y,m])` riposiziona a `-W` prima del paint → nessun flash
- Tap su giorno → chiude calendario automaticamente
- Cambio giorno via swipe → `listRef.scrollTop = 0`
- Pull-to-refresh bloccato globalmente: `* { overscroll-behavior: contain }` + `html,body,#root { overscroll-behavior: none }`

---

## Metodo A.P.R.E.E. (COMPLETATO)

Commento appare su blocchi **6RM e 3RM** (P2 "Adattamento 2").  
Generato in `schedule.js` ~riga 178: `isApree = blocco === '6RM' || blocco === '3RM'`  
DayLog mostra `ex.commento` con `whiteSpace: pre-line`.

---

## Test (345/345 verdi)

35 file di test in `src/*.test.jsx`. Tutti usano Vitest + jsdom.  
La navigazione usa il drawer: i test aprono il menu via `container.querySelector('[aria-label="Apri menu"]')` prima di cliccare le voci.

---

## Deploy GitHub

**Repository:** Pietro93-3 / S-C  
**Aggiornamento:** sostituire solo `assets/index.js` e `assets/index.css` su GitHub (nomi fissi).  
**Post-deploy:** cancellare cache browser o reinstallare PWA (service worker serve file vecchi).

---

## Note finali per Claude Code

1. Il bug prioritario è lo scroll della scheda esercizi — tutto il resto funziona.
2. Non toccare i test senza motivo — sono 345 e devono restare tutti verdi.
3. Il design system è in `src/lib/tokens.js` — usarlo invece di valori hardcoded.
4. I file di log trascritti precedenti sono in `/mnt/transcripts/` ma sono molto lunghi.
5. Quando risolvi il bug, testa su un giorno con **molti esercizi** (non su un giorno vuoto — lì non c'è nulla da scrollare).
