// ─── NUTRIZIONE ───────────────────────────────────────────────────────────────
// Tre schede, una domanda ciascuna: quanto posso ancora mangiare (Oggi), sta
// funzionando (Andamento), dove voglio arrivare (Piano). Qui stanno i calcoli
// che le tre condividono, così mostrano sempre lo stesso numero.
// Nessun database di alimenti precaricato, tutto offline in localStorage.
import { useState, useMemo, useCallback } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { NutriOggi } from "../components/NutriOggi.jsx";
import { NutriAndamento } from "../components/NutriAndamento.jsx";
import { NutriPiano } from "../components/NutriPiano.jsx";
import { suggerimentoCalorie, stimaAdattiva } from "../lib/tdeeAdattivo.js";
import { metabolismoBasale, fabbisogno, macroConsigliati } from "../lib/nutrizione.js";
import { calcolaFase, faseAttiva, ritmoDiFase, DIREZIONE_FASE } from "../lib/fasiNutrizionali.js";
import { ritmoConsigliato, grassoDaVita } from "../lib/ritmoGrasso.js";
import { direzionePeso } from "../lib/verdettoPeso.js";
import { obiettivoGiorno, recuperoDigiuni } from "../lib/digiuno.js";
import { ui } from "../lib/tokens.js";

const SCHEDE = [["oggi", "Oggi"], ["andamento", "Andamento"], ["piano", "Piano"]];
// Le schede delle versioni precedenti, salvate in localStorage
const MIGRA = { diario: "oggi", quanto: "piano", strategia: "piano", obiettivi: "piano", comeva: "andamento", peso: "andamento",
  progresso: "andamento", perche: "andamento", dispendio: "andamento", bilancio: "andamento", analisi: "andamento" };
const schedaDa = t => (SCHEDE.some(([id]) => id === t) ? t : MIGRA[t] || "oggi");

export function NutritionView() {
  const ctx = useAppContext();
  const { profile, todayKeyNow, foodLog, bwLog, waistLog, nutriGoals, setNutriGoals, sessions } = ctx;
  const oggiKey = todayKeyNow();
  const [scheda, setScheda] = useState(() => { try { return schedaDa(localStorage.getItem("pb_nutri_tab")); } catch { return "oggi"; } });
  const vai = t => { const s = schedaDa(t); setScheda(s); try { localStorage.setItem("pb_nutri_tab", s); } catch { /* no-op */ } };

  // Il giorno scelto qui è indipendente da quello del diario degli allenamenti
  const [giorno, setGiorno] = useState(null);
  const dkey = giorno || oggiKey;

  // Stima di quanto si consuma davvero, da calorie registrate e andamento del peso
  const stima = useMemo(
    () => stimaAdattiva({ foodLog, bwLog, profile, oggiKey, percentualeGrasso: Number(profile?.bodyFat) || grassoDaVita({ waistLog, profile }) }),
    [foodLog, bwLog, waistLog, profile, oggiKey]
  );
  const pesoOra = (stima?.pronto && stima.pesoTrend) || Number(profile?.weight) || 0;
  // Con una fase scelta (definizione, diet break…) è lei a dire dove si va
  const scritta = direzionePeso(profile, pesoOra);
  const fase = faseAttiva({ faseId: nutriGoals?.fase, direzioneScritta: Number(profile?.pesoObiettivo) > 0 ? scritta : null });
  const direzione = fase ? DIREZIONE_FASE[fase.tipo] : scritta;

  // Il piano: quello scelto, o quello calcolato dal profilo finché non si sceglie
  const mb = metabolismoBasale({ pesoKg: profile?.weight, altezzaCm: profile?.heightCm, eta: profile?.age, sesso: profile?.sex });
  const tdee = fabbisogno({ mb, attivita: profile?.attivita || "moderato", obiettivo: direzione });
  const mantenimento = stima?.pronto ? stima.tdee : fabbisogno({ mb, attivita: profile?.attivita || "moderato", obiettivo: "mantenere" });
  const auto = macroConsigliati({ kcal: tdee, pesoKg: profile?.weight });
  const g = nutriGoals || { kcal: tdee, ...auto, bonusAllenamento: 0 };
  const setG = patch => setNutriGoals({ ...g, ...patch });

  const ritmo = useMemo(() => {
    const sesso = profile?.sex === "F" ? "F" : "M";
    const r = ritmoConsigliato({ pesoKg: pesoOra, bfPct: Number(profile?.bodyFat) || null, sesso, direzione, andatura: nutriGoals?.andatura || "standard" });
    if (!fase) return r;
    const calcolo = calcolaFase({ faseId: fase.id, livello: nutriGoals?.livello || profile?.livelloEsperienza, tdee: mantenimento, pesoKg: pesoOra, sesso, massaGrassa: stima?.massaGrassa });
    return { ...r, pctSett: fase.tipo === "risalita" ? 0 : ritmoDiFase({ calcolo, pesoKg: pesoOra, massaGrassa: stima?.massaGrassa }) };
  }, [pesoOra, profile, direzione, nutriGoals, fase, mantenimento, stima]);
  const kgSettPiano = (ritmo.pctSett / 100) * pesoOra;

  // Il consiglio non si applica da solo: il numero di Oggi cambia quando lo si
  // accetta, non prima. Scriverlo in automatico farebbe rincorrere alla stima
  // se stessa.
  const s = useMemo(() => suggerimentoCalorie({ stima, targetAttuale: Number(g.kcal) || 0, ritmoPctSett: ritmo.pctSett, profile }),
    [stima, g.kcal, ritmo, profile]);
  // Nella reverse diet le calorie salgono a scaglioni: li decide la fase
  const consiglio = s?.cambia && g.kcal > 0 && fase?.tipo !== "risalita" ? s : null;
  const portaA = kcal => {
    // Le proteine restano: servono di più proprio quando si taglia. Cambiano grassi e carboidrati.
    const r = g.kcal > 0 ? kcal / g.kcal : 1, prot = Math.round(g.prot);
    const gras = Math.max(Math.round(pesoOra * 0.5), Math.round(g.gras * r)), carb = Math.round((kcal - prot * 4 - gras * 9) / 4);
    setG(carb >= 50 ? { kcal: Math.round(kcal), carb, prot, gras }
      : { kcal: Math.round(kcal), carb: Math.round(g.carb * r), prot: Math.round(g.prot * r), gras: Math.round(g.gras * r) });
  };
  // Finché la stima non è pronta il riferimento è la formula
  const daFormula = !stima?.pronto && nutriGoals && tdee > 0 && Math.abs(tdee - g.kcal) >= 50;

  const dividi = profile?.digiunoDaSolo !== true;
  const kcalDi = useCallback(k => obiettivoGiorno({ g: { kcal: g.kcal, bonusAllenamento: g.bonusAllenamento }, foodLog, sessions, dkey: k, dividi }), [g.kcal, g.bonusAllenamento, foodLog, sessions, dividi]);
  const kcalTarget = kcalDi(dkey);
  const dopoDigiuno = dividi ? recuperoDigiuni(foodLog, dkey) : { fattore: 1, giorni: [] };
  const scala = g.kcal > 0 ? kcalTarget / g.kcal : 1;
  const target = { carb: Math.round(g.carb * scala), prot: Math.round(g.prot * scala), gras: Math.round(g.gras * scala) };

  return (
    <div className="pb-screen" style={{ paddingTop: 10 }}>
      <div role="tablist" aria-label="Nutrizione" style={{ display: "flex", gap: 4, marginBottom: 8, flexShrink: 0 }}>
        {SCHEDE.map(([id, label]) => {
          const sel = scheda === id;
          return (
            <button key={id} role="tab" aria-selected={sel} onClick={() => vai(id)}
              style={{ flex: 1, height: 44, borderRadius: 12, border: "none", background: sel ? "#1F2126" : "transparent", color: sel ? ui.t1 : ui.t2, fontWeight: sel ? 600 : 500, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
              {label}
            </button>
          );
        })}
      </div>

      {scheda === "oggi" ? (
        <div className="pb-giorni-wrap">
          <NutriOggi dkey={dkey} oggiKey={oggiKey} onGiorno={k => setGiorno(k === oggiKey ? null : k)}
            kcalTarget={kcalTarget} target={target} kcalDi={kcalDi} inPiu={Math.round((Number(g.kcal) || 0) * (dopoDigiuno.fattore - 1))} digiuni={dopoDigiuno.giorni} consiglio={consiglio} onConsiglio={() => vai("andamento")} ctx={ctx} />
        </div>
      ) : (
        <div className="pb-screen-scroll" key={scheda}>
          {scheda === "andamento" ? (
            <NutriAndamento stima={stima} direzione={direzione} kgSettPiano={kgSettPiano} consiglio={consiglio} onApplica={() => portaA(consiglio.target)}
              kcalDi={kcalDi} g={g} oggiKey={oggiKey} onVai={vai} ctx={ctx} />
          ) : (
            <NutriPiano stima={stima} direzione={direzione} ritmo={ritmo} kgSettPiano={kgSettPiano} pesoOra={pesoOra} g={g} setG={setG}
              consigliate={consiglio?.target || (daFormula ? tdee : 0)} onUsaConsigliate={() => (consiglio ? portaA(consiglio.target) : setG({ kcal: tdee, ...auto }))}
              tdee={tdee} auto={auto} fase={fase} mantenimento={mantenimento} consiglio={consiglio} onApplica={() => portaA(consiglio.target)} oggiKey={oggiKey} ctx={ctx} />
          )}
          <div style={{ height: 28 }} />
        </div>
      )}
    </div>
  );
}
