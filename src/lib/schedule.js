// ─── PIANIFICAZIONE PROTOCOLLO & CALENDARIO ───────────────────────────────────
// Nessun React. Dipendenze: data/exercises.jsx (groupOf), lib/storage.js (newSerieId).

import { groupOf } from "../data/exercises.jsx";
import { newSerieId } from "./storage.js";
import { CARDIO_TYPES } from "../data/cardio.js";
import { bpmValido } from "./misureCorpo.js";
import { isWeightedLift, zavorraFromTotal, isBodyweightOnly } from "./weightedLifts.js";
import { carichi605, variante605, stima6RM } from "./metodo605.js";
import { voceInDiario } from "./voceInDiario.js";
import { giorniPrima } from "./dateKeys.js";
import { serie531 } from "./metodo531.js";
import { carichiEvat, EVAT_REPS, recuperoEvat, incrementoEvat } from "./metodoEvat.js";
import { serieRussianBear } from "./metodoRussianBear.js";
import { serieTSBO } from "./metodoTSBO.js";
import { seriePyr7, serieWave6, oneRepMaxPerLift, recuperoPyr7, recuperoWave6 } from "./metodoPyrWave.js";

// Mappa giorno-nome → DOW JavaScript (Dom=0, Lun=1, …, Sab=6).
const WEEKDAY_TO_JS = { Lun:1, Mar:2, Mer:3, Gio:4, Ven:5, Sab:6, Dom:0 };

// Che seduta tocca, allenamento per allenamento, finché le settimane non tornano uguali:
// due sedute in tre giorni fanno ABA e BAB → [0,1,0, 1,0,1]. L'utente può cambiarlo (`ordine`).
export function ordineSolito(sedute, giorni) {
  const mcd = (a, b) => (b ? mcd(b, a % b) : a);
  return Array.from({ length: (sedute / mcd(sedute, giorni)) * giorni }, (_, i) => i % sedute);
}

// L'ordine scelto a mano in `p.calendario`, o null se girano da sole. Vale finché i giorni e il
// numero di sedute sono quelli: con una seduta nuova si torna all'alternanza, o non uscirebbe mai.
export function ordineScelto(p, giorni) {
  const { giorni: suoi, ordine, n: allora } = p?.calendario || {}, n = (p?.sedute || []).filter(s => s.esercizi?.length).length;
  return ordine?.length && suoi?.length === giorni && ordine.length % giorni === 0 && (allora == null || allora === n) && ordine.every(i => i < n) ? ordine : null;
}

// Produce la lista di slot {date, giornoTipoIdx, settimana, giornoNellaSettimana}
// a partire dalla data di inizio, dai giorni scelti e dal punto di ripresa.
export function generaSlotCalendario({ protocollo, giorni, dataDal, settimanaStart = 0, giornoStart = 0, ordine = null }) {
  const dowValues = giorni.map(g => WEEKDAY_TO_JS[g]).filter(n => n != null);
  const normalizeDow = d => d === 0 ? 7 : d;
  const targetDows = [...dowValues].sort((a, b) => normalizeDow(a) - normalizeDow(b));
  if (!targetDows.length || !protocollo) return [];

  const nGiorni = protocollo.giorni.length;
  if (!nGiorni) return [];
  const nSettimane = protocollo.settimane;
  const giro = ordine?.length ? ordine : ordineSolito(nGiorni, giorni.length);

  let cur = new Date(dataDal + "T00:00:00");
  const startDow = cur.getDay();
  const daysToMon = startDow === 0 ? -6 : 1 - startDow;
  const weekMonday = new Date(cur);
  weekMonday.setDate(weekMonday.getDate() + daysToMon);

  let sedutaAssoluta = settimanaStart * giorni.length + giornoStart;
  let settimanaCorrente = settimanaStart;
  let giornoNellaSettimana = giornoStart;
  let guard = 0;
  const GUARD_MAX = 1000;
  const slots = [];

  let currentWeekMonday = new Date(weekMonday);
  for (let s = 0; s < settimanaStart; s++) currentWeekMonday.setDate(currentWeekMonday.getDate() + 7);

  while (settimanaCorrente < nSettimane && guard < GUARD_MAX) {
    guard++;
    const dow = cur.getDay();

    if (giornoNellaSettimana > 0) {
      const nextMon = new Date(currentWeekMonday);
      nextMon.setDate(nextMon.getDate() + 7);
      if (cur >= nextMon) {
        while (cur >= nextMon) {
          currentWeekMonday = new Date(nextMon);
          nextMon.setDate(nextMon.getDate() + 7);
        }
      }
    }

    if (targetDows.includes(dow)) {
      const giornoTipoIdx = giro[sedutaAssoluta % giro.length] % nGiorni;
      const dateKey = dayKey(cur.getFullYear(), cur.getMonth(), cur.getDate());
      slots.push({ date: dateKey, giornoTipoIdx, settimana: settimanaCorrente, giornoNellaSettimana });
      giornoNellaSettimana++;
      sedutaAssoluta++;
      if (giornoNellaSettimana >= giorni.length) {
        giornoNellaSettimana = 0;
        settimanaCorrente++;
        const nextMon = new Date(currentWeekMonday);
        nextMon.setDate(nextMon.getDate() + 7);
        while (nextMon <= cur) nextMon.setDate(nextMon.getDate() + 7);
        currentWeekMonday = new Date(nextMon);
      }
    }
    cur.setDate(cur.getDate() + 1);
  }
  if (guard >= GUARD_MAX) {
    console.warn(`[generaSlotCalendario] guard limit raggiunto — calendario incompleto. settimane=${nSettimane}, giorni=${giorni.length}`);
  }
  return slots;
}

// Costruisce una sessione-scheletro da un giorno-tipo del protocollo.
// Le serie sono vuote (kg non compilato): l'utente le logga durante l'allenamento.
// rms: { squat, bench, dead, pullupZav, dipZav, military } — usato per calcolare kg suggeriti
//      per esercizi con percentuale. Opzionale: se assente o lift non noto, kg rimane vuoto.
export function buildSessioneProtocollo(protocollo, giornoTipoIdx, settimana, rms = {}, bodyweightKg = 0) {
  const giorno = protocollo.giorni[giornoTipoIdx];
  if (!giorno) return null;
  const settimanaProtocollo = Math.min(settimana, protocollo.settimane - 1);

  // ── helper: compatta array gruppi → stringa "2x6-8;1x8-10" ─────────────────
  const conMax = g => (g.serieMax ? `${g.serie}-${g.serieMax}` : g.serie);
  function formatGruppi(gruppi) {
    if (!Array.isArray(gruppi)) return '';
    return gruppi.map(g => `${conMax(g)}x${g.reps}${g.tempo ? ' sec' : ''}`).join(';');
  }

  // ── helper: kg suggerito da RM e percentuale ─────────────────────────────
  // Per i lift zavorrati (pullupZav/dipZav) il RM memorizzato è il TOTALE
  // (corpo + zavorra): il valore mostrato è la zavorra da appendere, clampata a 0.
  function calcolaKgSuggerito(lift, pct) {
    if (!pct || !lift) return '';
    const rm = Number(rms[lift]) || 0;
    if (!rm) return '';
    const totale = rm * pct / 100;
    if (isWeightedLift(lift)) {
      if (bodyweightKg > 0 && isBodyweightOnly(totale, bodyweightKg)) return '0';
      return String(zavorraFromTotal(totale, bodyweightKg));
    }
    return String(Math.round(totale * 2) / 2);   // arrotonda a 0.5 kg
  }

  // ── helper: espande un esercizio (gestisce superset) ─────────────────────
  // Ritorna array di 1..N oggetti esercizio, già pronti per la sessione.
  function buildEsercizi(ex) {
    if (ex.voce) return voceInDiario(ex.voce, settimana, settimanaProtocollo);
    // Un metodo più corto del protocollo ricomincia dalla sua prima settimana.
    const settimanaIdx = ex.ciclo ? settimanaProtocollo % ex.ciclo : settimanaProtocollo;
    const settimaneEx = ex.settimane[settimanaIdx];
    const settimana0 = (Array.isArray(settimaneEx) ? settimaneEx[0] : settimaneEx) || {}; // serie facoltative e recupero scritto

    // ── Determina nomi: superset split ──────────────────────────────────────
    // Riconosce "Superset: A + B + C" o nomi contenenti " + "
    const rawNome = ex.nome || '';
    const isSupersetDef = /^Superset:/i.test(rawNome) || rawNome.includes(' + ');
    let nomi;
    if (isSupersetDef) {
      const stripped = rawNome.replace(/^Superset:\s*/i, '');
      nomi = stripped.split(/\s*\+\s*/).map(n => n.trim()).filter(Boolean);
    } else {
      nomi = [rawNome];
    }
    const supersetId = isSupersetDef && nomi.length > 1
      ? `ss_${Math.random().toString(36).slice(2, 7)}`
      : null;

    // ── Costruisce serie iniziali e commento in base al tipo ─────────────────
    let serieIniziali = [];
    let commento = '';
    // Recupero calcolato dai metodi che lo tabellano per allenamento (Pyr7/Wave6):
    // vince sul valore fisso del protocollo, che non conosce la progressione.
    let recuperoPW = null;

    if (ex.tipo === 'percentuale' && settimaneEx && settimaneEx.serie) {
      // A.P.R.E.E. — serie con pct/ref/tipo
      serieIniziali = (settimaneEx.serie || []).map(s => {
        // Le serie con ref B/C/D dipendono dall'autoregolazione (B = A + X):
        // il carico non è noto alla generazione, quindi niente prefill fuorviante.
        // A è il 6RM (o il 3RM) dell'alzata, non il massimale: il 100% di A si
        // deve chiudere per 6 ripetizioni. Si ricava dal 1RM con Epley.
        const nRM = parseInt(settimaneEx.blocco, 10) || 1;
        const kgCalc = (s.ref && s.ref !== 'A') ? '' : calcolaKgSuggerito(ex.lift, nRM > 1 ? s.pct / (1 + nRM / 30) : s.pct);
        const repsLabel = s.reps === 'Max' ? '' : String(s.reps);
        return {
          _id: newSerieId(),
          reps: repsLabel,
          kg: kgCalc,
          pct: s.pct,
          ref: s.ref,
          tipo: s.tipo,
          note: s.reps === 'Max'
            ? `Max @ ${s.pct}% ${s.ref}`
            : `${s.reps} @ ${s.pct}% ${s.ref}`,
        };
      });
      // Commento: raccoglie pct unici delle serie non-warmup
      const pctNonWarmup = [...new Set(
        (settimaneEx.serie || [])
          .filter(s => s.tipo !== 'warmup')
          .map(s => s.pct)
          .filter(Boolean)
      )];
      const blocco = settimaneEx.blocco || '';
      const righe = [];
      const isApree = blocco === '6RM' || blocco === '3RM';
      if (!isApree) {
        righe.push(`Metodo: ${blocco}`);
        if (pctNonWarmup.length) righe.push(`Percentuali: ${pctNonWarmup.join(', ')}%`);
      }
      const rm = ex.lift ? (Number(rms[ex.lift]) || 0) : 0;
      if (rm) righe.push(`RM: ${rm} kg`);
      if (ex.recupero) righe.push(`Recupero: ${ex.recupero}`);
      if (isApree) {
        righe.push(
          '─────────────────────',
          '1ª serie → Riscaldamento (carico leggero)',
          '2ª serie → Carico medio, esecuzione controllata',
          '3ª serie → Aumenta il carico e spingi al massimo numero di ripetizioni possibile',
          '4ª e seguenti → Regola il carico in base al risultato della 3ª serie:',
          '  • 0-1 reps: scala il peso',
          '  • 2-3 reps: mantieni il peso',
          '  • 4-5 reps: aumenta il peso',
          '  • 6+ reps: aumenta significativamente'
        );
      }
      commento = righe.join('\n');

    } else if (ex.tipo === 'percentuale_p3' && settimaneEx) {
      // RIRR e percentuale a scelta — schema fisso (serie × reps @pct)
      const pct = settimaneEx.pct;
      const kgCalc = calcolaKgSuggerito(ex.lift, pct);
      for (let i = 0; i < settimaneEx.serie; i++) {
        serieIniziali.push({
          _id: newSerieId(),
          reps: String(settimaneEx.reps),
          kg: kgCalc,
          pct,
          tipo: 'p3',
          note: `${settimaneEx.reps} @ ${pct}%`,
        });
      }
      const repsLabel = `${conMax(settimaneEx)}x${settimaneEx.reps}`;
      const righe = [`Metodo: ${repsLabel} @${pct}%`, `Percentuale: ${pct}%`];
      const rm = ex.lift ? (Number(rms[ex.lift]) || 0) : 0;
      if (rm) righe.push(`RM: ${rm} kg`);
      commento = righe.join('\n');

    } else if (ex.tipo === 'pyr7' || ex.tipo === 'wave6') {
      // Pyr7 (7 serie) / Wave6 (6 serie) tabellate sul 1RM reale. Front squat derivato (75% squat).
      // settimanaIdx 0-based = indice allenamento. Lift 'frontSquat' → oneRepMaxPerLift.
      const rmPW = oneRepMaxPerLift(ex.lift, rms);
      const gen = ex.tipo === 'pyr7' ? seriePyr7 : serieWave6;
      const nomeMetodo = ex.tipo === 'pyr7' ? 'Pyr7 (piramide 7 serie)' : 'Wave6 (wave loading, 2 onde da 3)';
      if (rmPW > 0) {
        const serie = gen(rmPW, settimanaIdx);
        serie.forEach((s) => {
          serieIniziali.push({
            _id: newSerieId(),
            reps: String(s.reps),
            kg: String(s.kg),
            pct: s.pct,
            tipo: ex.tipo,
            note: `${s.reps} @ ${s.pct}% 1RM`,
          });
        });
        // Il recupero è tabellato per allenamento e cresce con le
        // percentuali: senza, la scheda mostrava sette serie fino al 96% del
        // massimale e nessuna indicazione su quanto fermarsi in mezzo.
        recuperoPW = ex.tipo === 'pyr7' ? recuperoPyr7(settimanaIdx) : recuperoWave6(settimanaIdx);
        const righe = [`Metodo: ${nomeMetodo}`, `Allenamento ${settimanaIdx + 1}`, `Recupero: ${recuperoPW}`];
        if (ex.lift === 'frontSquat') righe.push(`1RM front squat ≈ 75% dello squat (${rmPW} kg)`);
        commento = righe.join('\n');
      } else {
        for (let i = 0; i < 7; i++) {
          serieIniziali.push({ _id: newSerieId(), reps: '', kg: '', note: 'Manca il 1RM' });
        }
        const manca = ex.lift === 'frontSquat' ? 'lo squat (per derivare il front squat)' : ex.nome;
        commento = `Metodo: ${nomeMetodo}\nManca il 1RM di ${manca}.`;
      }

    } else if (ex.tipo === 'russianBear') {
      // Russian Bear — money set + back-off 90% + N back-off 80% (dinamiche).
      // 1RM reale da rms['<lift>']; settimanaIdx 0-based = indice allenamento.
      const rmRB = ex.lift ? (Number(rms[ex.lift]) || 0) : 0;
      if (rmRB > 0) {
        const serie = serieRussianBear(rmRB, settimanaIdx);
        serie.forEach((s) => {
          serieIniziali.push({
            _id: newSerieId(),
            reps: String(s.reps),
            kg: String(s.kg),
            tipo: 'russianBear',
            ruolo: s.ruolo,
            note: s.note,
          });
        });
        commento = [
          `Metodo: Russian Bear`,
          `Money set a RIR 2-3 · allenamento ${settimanaIdx + 1}`,
          `Dopo il back-off −20%, continua con serie da 5 allo stesso carico finché senti che nella successiva faresti 4 reps (o scoppi a 4). Aggiungi le serie con "+".`,
        ].join('\n');
      } else {
        serieIniziali.push({ _id: newSerieId(), reps: '5', kg: '', note: 'Manca il 1RM' });
        commento = `Metodo: Russian Bear\nManca il 1RM di ${ex.nome}.`;
      }

    } else if (ex.tipo === 'tsbo') {
      // TS-BO — top set + 4×5 back-off. Percentuali direttamente sul 1RM di panca piana.
      const rmBench = Number(rms['bench']) || 0;
      if (rmBench > 0) {
        const serie = serieTSBO(rmBench, settimanaIdx);
        serie.forEach((s) => {
          serieIniziali.push({
            _id: newSerieId(),
            reps: String(s.reps),
            kg: String(s.kg),
            tipo: 'tsbo',
            ruolo: s.ruolo,
            note: s.note,
          });
        });
        commento = [
          `Metodo: TS-BO (Top Set – Back Off)`,
          `Percentuali sul 1RM di bench press · allenamento ${settimanaIdx + 1}`,
        ].join('\n');
      } else {
        serieIniziali.push({ _id: newSerieId(), reps: '5', kg: '', note: 'Manca il 1RM panca' });
        commento = `Metodo: TS-BO\nManca il 1RM della bench press.`;
      }

    } else if (ex.tipo === 'evat') {
      // EVAt — 6×6, base 70% del 1RM, incremento cumulativo per serie/settimana.
      // 1RM letto da rms['<lift>']; settimanaIdx 0-based → settimana 1-based.
      const rmEvat = ex.lift ? (Number(rms[ex.lift]) || 0) : 0;
      const wkEvat = settimanaIdx + 1;
      if (rmEvat > 0) {
        const carichiE = carichiEvat(rmEvat, wkEvat);
        carichiE.forEach((kg) => {
          serieIniziali.push({
            _id: newSerieId(),
            reps: String(EVAT_REPS),
            kg: String(kg),
            tipo: 'evat',
            note: `${EVAT_REPS} @ ${kg} kg`,
          });
        });
        const baseE = carichiE[carichiE.length - 1]; // la 6ª serie è sempre al base
        commento = [
          `Metodo: EVAt (6×6)`,
          `Base 70% 1RM: ${baseE} kg · settimana ${wkEvat}`,
          `Recupero ${recuperoEvat(rmEvat)} · incremento +${incrementoEvat(rmEvat)} kg per serie`,
          `Se non chiudi le 6×6, scala manualmente al 67%.`,
        ].join('\n');
      } else {
        for (let i = 0; i < 6; i++) {
          serieIniziali.push({ _id: newSerieId(), reps: String(EVAT_REPS), kg: '', note: 'Manca il 1RM' });
        }
        commento = `Metodo: EVAt\nManca il 1RM di ${ex.nome} per calcolare la base al 70%.`;
      }

    } else if (ex.tipo === '605') {
      // Metodo 605: piramide discendente. settimana (0-based) = indice allenamento.
      // Il 6RM arriva in rms come chiave dedicata "<lift>_6rm". NON si ripiega sul
      // 1RM: sono carichi diversi (il 6RM sta intorno all'85% del massimale) e
      // spacciarlo per 6RM proporrebbe carichi molto più alti del dovuto.
      // Senza 6RM si stima dal 1RM, ma dichiarandolo come stima.
      const sixRM = Number(rms[`${ex.lift}_6rm`]) || 0;
      const rm1 = Number(rms[ex.lift]) || 0;
      const sixStimato = sixRM > 0 ? 0 : stima6RM(rm1);
      const sixUsato = sixRM || sixStimato;
      const numSerie = ex.numSerie || 4;
      if (sixUsato > 0) {
        const carichi = carichi605(sixUsato, settimanaIdx, numSerie);
        serieIniziali = carichi.map(kg => ({
          _id: newSerieId(),
          reps: '',            // a cedimento tecnico: l'utente logga le reps reali
          kg: String(kg),
          tipo: '605',
          note: `${kg} kg (a cedimento)`,
        }));
        const cfg605 = variante605(sixUsato);
        const righe = [
          `Metodo: ${cfg605.nome} (piramide discendente)`,
          `Allenamento ${settimanaIdx + 1}: ${carichi.join(' / ')} kg`,
          sixRM > 0
            ? `6RM di partenza: ${sixRM} kg`
            : `6RM stimato: ${sixStimato} kg (85% del 1RM ${rm1} kg) — inserisci il 6RM reale`,
          `−${cfg605.decPerSerie} kg a serie · +${cfg605.incPerSessione} kg alla seduta successiva`,
          `Recupero: ${cfg605.recupero}`,
          `Tutte le serie a cedimento tecnico: è normale che le ripetizioni calino settimana dopo settimana, perché il carico sale.`,
        ];
        commento = righe.join('\n');
      } else {
        // 6RM non ancora inserito: serie vuote come promemoria
        for (let i = 0; i < numSerie; i++) serieIniziali.push({ _id: newSerieId(), reps: '', kg: '', tipo: '605' });
        commento = `Metodo: 605\nInserisci il tuo 6RM per calcolare i carichi.`;
      }

    } else if (ex.tipo === 'percentuale_531') {
      // Metodo 5/3/1: percentuali sul Training Max (TM), passato in rms come "<lift>_tm".
      const tm = Number(rms[`${ex.lift}_tm`]) || 0;
      const wk = settimanaIdx + 1; // schema 531 è 1-based (settimane 1..4)
      const serie = serie531(tm, wk);
      if (tm > 0) {
        serieIniziali = serie.map(s => ({
          _id: newSerieId(),
          reps: s.amrap ? '' : String(s.reps), // AMRAP: reps a runtime
          // Sugli zavorrati il Training Max è il totale: si scrive la zavorra
          kg: String(isWeightedLift(ex.lift) ? zavorraFromTotal(s.kg, bodyweightKg) : s.kg),
          pct: s.pct,
          amrap: s.amrap,
          tipo: '531',
          note: s.note,
        }));
        const righe = [
          `Metodo: 5/3/1 (TM = ${tm} kg)`,
          `Settimana ${wk}: ${serie.map(s => `${s.reps}${s.amrap ? '+' : ''}@${s.pct}%`).join(' · ')}`,
        ];
        const amrapSerie = serie.find(s => s.amrap);
        if (amrapSerie) righe.push(`Serie "+": AMRAP (max ripetizioni)`);
        righe.push(`Recupero: ${ex.recupero || "4'"}`);
        commento = righe.join('\n');
      } else {
        serieIniziali = serie.map(s => ({ _id: newSerieId(), reps: s.amrap ? '' : String(s.reps), kg: '', pct: s.pct, amrap: s.amrap, tipo: '531', note: s.note }));
        commento = `Metodo: 5/3/1\nInserisci il tuo 1RM per calcolare il Training Max.`;
      }
    } else if (Array.isArray(settimaneEx)) {
      // Serie × ripetizioni, senza percentuali
      // Crea una serie-segnaposto per ogni "slot" (utente inserisce il valore reale)
      settimaneEx.forEach(gruppo => {
        for (let i = 0; i < (gruppo.serie || 1); i++) {
          serieIniziali.push({
            // Segnaposto: l'info è nel commento. Nei protocolli personali invece
            // le ripetizioni si vedono già (8, o 8-10 da completare), così resta da scrivere solo il kg.
            ...(protocollo.mio ? { _id: newSerieId() } : {}),
            ...(gruppo.tempo ? { sec: String(parseInt(gruppo.reps, 10) || '') } : {}),
            reps: gruppo.tempo ? '' : protocollo.mio && /^\d+(-\d+)?$/.test(String(gruppo.reps)) ? String(gruppo.reps) : '-',
            kg: '',
            nota: gruppo.nota || '',
          });
        }
      });
      const serieStr = formatGruppi(settimaneEx);
      const righe = [];
      if (serieStr) righe.push(`Serie: ${serieStr}`);
      if (ex.recupero && !settimana0.recScritto) righe.push(`Recupero: ${ex.recupero}`);
      commento = righe.join('\n');

    } else {
      // Fallback: nessuna settimana definita
      serieIniziali = [];
      commento = ex.recupero ? `Recupero: ${ex.recupero}` : '';
    }

    // ── Costruisce gli oggetti esercizio (1 per nome, N per superset) ────────
    const bloccoAttuale = settimaneEx?.blocco || null;
    return nomi.map((nome, idx) => ({
      nome,
      lift: nomi.length === 1 ? (ex.lift || null) : null,
      tipo: ex.tipo || 'standard',
      recupero: recuperoPW || ex.recupero || "1'30''",
      fromProtocol: true,
      settimana,
      ...(ex.ciclo ? { ciclo: ex.ciclo } : {}),
      giornoTipoIdx,
      settimaneData: settimaneEx || [],
      ...(settimana0.serieMax ? { serieMax: settimana0.serieMax } : {}),
      ...(settimana0.recScritto ? { rec: settimana0.recScritto } : {}),
      serie: serieIniziali,
      ...(bloccoAttuale ? { blocco: bloccoAttuale } : {}),
      ...(commento ? { commento } : {}),
      ...(supersetId ? { superset: idx < nomi.length - 1, supersetId } : {}),
    }));
  }

  // ── Espande tutti gli esercizi del giorno (gestendo superset → N esercizi) ─
  // `ss`: in superset con quello dopo, come nei protocolli a settimane
  const sessione = giorno.esercizi.flatMap((ex, i) => {
    const l = buildEsercizi(ex);
    return ex.ss && l.length && i < giorno.esercizi.length - 1 ? [...l.slice(0, -1), { ...l.at(-1), superset: true }] : l;
  });

  return {
    sessione,
    fromProtocol: true,
    protocolloId: protocollo.id,
    giornoNome: giorno.nome,
    settimana,
    giornoTipoIdx,
    groups: [...new Set(sessione.map(ex => groupOf(ex.nome)).filter(Boolean))],
    exs: sessione.length,
    sets: 0,
    kg: 0,
  };
}


// Sposta o scambia una sessione nel calendario.
export function applySessionMove(sessions, from, to) {
  if (!from || !to || from === to || !sessions[from]) return sessions;
  const next = { ...sessions };
  const a = sessions[from], b = sessions[to];
  if (b) { next[from] = b; next[to] = a; }
  else { delete next[from]; next[to] = a; }
  return next;
}

// Chiave data "YYYY-MM-DD" da year/month(0-based)/day.
export function dayKey(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}



// Uno zero di troppo ("450" per "45" passa, "99999" no): più di un giorno intero non è un'attività.
export const CARDIO_MAX = { min: 1440, km: 1000, dislivello: 9000 };
// Normalizza e valida un record di attività aerobica.
export function normalizeCardio({ tipo, durataMin, durataSec, intensita, distanzaKm, nota, bpm, luogo, dislivello } = {}) {
  const dur = Math.round(Number(durataMin) || 0);
  const secs = Math.min(59, Math.max(0, Math.round(Number(durataSec) || 0)));
  if (!tipo || (!dur && !secs)) return null;
  const dist = distanzaKm === "" || distanzaKm == null
    ? null
    : Number(String(distanzaKm).replace(",", "."));
  if (dur < 0 || dur > CARDIO_MAX.min || dist > CARDIO_MAX.km || (Number(bpm) && !bpmValido(bpm))) return null;
  const conSalita = CARDIO_TYPES.some(t => t.id === tipo && t.salita), salita = conSalita ? Math.round(Number(dislivello) || 0) : 0, dove = conSalita ? String(luogo || "").trim().slice(0, 60) : "";
  if (salita < 0 || salita > CARDIO_MAX.dislivello) return null;
  return {
    tipo,
    durataMin: dur,
    durataSec: secs, // secondi 0-59 oltre ai minuti (per passo/velocità precisi)
    intensita: intensita || "facile",
    distanzaKm: dist != null && !isNaN(dist) && dist > 0 ? dist : null,
    nota: nota || null,
    ...(Number(bpm) ? { bpm: Math.round(Number(bpm)) } : {}), // battiti medi, facoltativi
    ...(dove ? { luogo: dove } : {}),
    ...(salita ? { dislivello: salita } : {}),   // metri in salita
  };
}

// Riscrive in calendario un protocollo a sedute cambiato mentre è in corso. Ogni seduta resta
// nel suo giorno, anche se era stata spostata; quelle fatte o ritoccate non si toccano.
// Se il protocollo è più corto le ultime escono, se è più lungo se ne aggiungono in fondo.
export function aggiornaSedute(protocollo, sessions, { giorni, ordine = null, dal = "", oggi, libero, rms, bw }) {
  const n = protocollo.giorni.length, d = giorni?.length, out = { ...sessions };
  if (!n || !d) return sessions;
  const giro = ordine?.length ? ordine : ordineSolito(n, d);
  const metti = (k, tipo, w, g) => { out[k] = { ...buildSessioneProtocollo(protocollo, tipo, w, rms, bw), ...(typeof g === "number" ? { giornoNellaSettimana: g } : {}) }; };
  const sue = Object.keys(sessions).filter(k => k >= dal && sessions[k]?.protocolloId === protocollo.id).sort();
  for (const k of sue) {
    const { settimana: w = 0, giornoNellaSettimana: g, giornoTipoIdx = 0 } = sessions[k];
    if (k < oggi || !libero(sessions[k])) continue;
    if (w >= protocollo.settimane) delete out[k];
    else metti(k, (typeof g === "number" ? giro[(w * d + g) % giro.length] : giornoTipoIdx) % n, w, g);
  }
  if (sue.length) {
    const ultima = sue.at(-1), w = Math.max(...sue.map(k => Number(sessions[k].settimana) || 0)) + 1;
    const dopo = [ultima, oggi].sort().at(-1);
    if (w < protocollo.settimane) for (const x of generaSlotCalendario({ protocollo, giorni, dataDal: giorniPrima(dopo, -1), settimanaStart: w, ordine })) if (libero(out[x.date])) metti(x.date, x.giornoTipoIdx, x.settimana, x.giornoNellaSettimana);
  }
  return out;
}
