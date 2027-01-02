// ─── OGGI ─────────────────────────────────────────────────────────────────────
// Una domanda sola: quanto posso ancora mangiare? L'anello risponde, sotto un
// riquadro per pasto. Gli alimenti si aprono toccando il pasto.
import { pesoValido, vitaValida } from "../lib/misureCorpo.js";
import { useMemo, useState } from "react";
import { CampoNumero } from "./CampoNumero.jsx";
import { CalendarioScelta } from "./CalendarioScelta.jsx";
import { FoglioDieta } from "./Condivisione.jsx";
import { FoglioSpesa } from "./FoglioSpesa.jsx";
import { Previsto, Annulla } from "./Previsto.jsx";
import { settimanaCibo, settimanaDaChiudere, MIN_STIMA } from "../lib/settimanaCibo.js";
import { SwipeGiorni } from "./SwipeGiorni.jsx";
import { RiepilogoMicro } from "./NutriMicro.jsx";
import { AddFoodModal, EditQtaModal, RiepilogoVeloce } from "./NutriModali.jsx";
import { MACRO, card, field, lbl, primario, testo, virgola } from "./NutriBase.jsx";
import { PASTI_DEFAULT, pastiSoliti, eDigiuno, totaliVoci, qtaScalabile, qtaLeggibile, shiftKey, r0 } from "../lib/nutrizione.js";
import { totaliMicro } from "../lib/micronutrienti.js";
import { kcalPerPastoVuoto, pastoDellOra } from "../lib/verdettoPeso.js";
import { pastiglia } from "../lib/stiliSetup.js";
import { ui, TAP_MIN } from "../lib/tokens.js";

const VISTA = "sc_settimana_vista";   // il lunedì dell'ultima settimana già guardata

const giornoLungo = k => { const t = new Date(k + "T00:00:00").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" }); return t[0].toUpperCase() + t.slice(1); };

const giornoCorto = k => new Date(k + "T00:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "long" });

function TestataGiorno({ dkey, oggiKey, maxKey, registrati, onScegli }) {
  const [calendario, setCalendario] = useState(false);
  const freccia = (dir, attiva) => (
    <button onClick={() => onScegli(shiftKey(dkey, dir))} disabled={!attiva} aria-label={dir < 0 ? "Giorno prima" : "Giorno dopo"}
      style={{ width: TAP_MIN, height: TAP_MIN, border: "none", background: "transparent", color: attiva ? ui.t2 : ui.t4, fontSize: 26, cursor: attiva ? "pointer" : "default", fontFamily: "inherit" }}>{dir < 0 ? "‹" : "›"}</button>
  );
  return (
    <div style={{ marginBottom: 6 }}>
      {calendario && (
        <CalendarioScelta dkey={dkey} oggiKey={oggiKey} maxKey={maxKey} registrati={registrati}
          onScegli={k => { onScegli(k); setCalendario(false); }} onChiudi={() => setCalendario(false)} />
      )}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        {freccia(-1, true)}
        <button onClick={() => setCalendario(true)} aria-label={`${giornoLungo(dkey)}, scegli il giorno`}
          style={{ minHeight: TAP_MIN, border: "none", background: "transparent", color: ui.t1, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>{giornoLungo(dkey)}</button>
        {freccia(1, dkey < maxKey)}
      </div>
      {dkey !== oggiKey && (
        <button onClick={() => onScegli(oggiKey)}
          style={{ display: "block", margin: "0 auto", minHeight: 36, border: "none", background: "transparent", color: ui.accent, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Torna a oggi</button>
      )}
    </div>
  );
}

function Quanto({ tot, kcalTarget, target }) {
  const restano = r0(kcalTarget) - r0(tot.kcal);
  const oltre = kcalTarget > 0 && restano < 0;
  const quota = kcalTarget > 0 ? Math.min(1, tot.kcal / kcalTarget) : 0;
  const giro = 2 * Math.PI * 69;
  const colore = oltre ? "#E98B5B" : ui.accent;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16, margin: "4px 0 22px" }}>
      {/* Sotto i 390 px l'anello cede spazio: "Carboidrati 120/268" usciva dal bordo */}
      <div style={{ position: "relative", width: "min(150px, 38vw)", aspectRatio: "1", flexShrink: 0 }}>
        <svg width="100%" height="100%" viewBox="0 0 156 156" aria-hidden="true">
          <circle cx="78" cy="78" r="69" fill="none" stroke="#1F2126" strokeWidth="13" />
          {quota > 0 && <circle cx="78" cy="78" r="69" fill="none" stroke={colore} strokeWidth="13" strokeLinecap="round"
            strokeDasharray={`${quota * giro} ${giro}`} transform="rotate(-90 78 78)" style={{ transition: "stroke-dasharray .35s ease-out" }} />}
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4 }}>
          <span style={{ fontSize: 34, lineHeight: 1, fontWeight: 700, letterSpacing: "-0.03em", color: oltre ? colore : ui.t1, fontVariantNumeric: "tabular-nums" }}>
            {kcalTarget > 0 ? Math.abs(restano) : r0(tot.kcal)}
          </span>
          <span style={{ fontSize: 13, color: ui.t2 }}>{!(kcalTarget > 0) ? "kcal mangiate" : oltre ? "kcal di troppo" : "kcal restano"}</span>
        </div>
      </div>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 14 }}>
        {MACRO.map(([k, nome, col]) => (
          <div key={k}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 6, fontSize: 15 }}>
              <span style={{ color: ui.t2, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{nome}</span>
              <span style={{ flexShrink: 0, fontWeight: 600, color: ui.t1, fontVariantNumeric: "tabular-nums" }}>{r0(tot[k])}{target[k] > 0 ? `/${r0(target[k])}` : " g"}</span>
            </div>
            <div style={{ marginTop: 7, height: 6, borderRadius: 3, background: "#1F2126", overflow: "hidden" }}>
              <div style={{ width: `${target[k] > 0 ? Math.min(100, tot[k] / target[k] * 100) : 0}%`, height: 6, borderRadius: 3, background: col }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Pasto({ nome, voci, stimate, onAggiungi, onQta, onTogli }) {
  const [aperto, setAperto] = useState(false);
  if (!voci.length) {
    return (
      <button onClick={onAggiungi} aria-label={`Aggiungi a ${nome}`}
        style={{ width: "100%", display: "flex", alignItems: "center", minHeight: 64, border: "1px dashed #4A4F57", borderRadius: 16, background: "transparent", padding: "0 18px", textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
        <span style={{ flex: 1, fontSize: 17, fontWeight: 500, color: ui.t1 }}>{nome}</span>
        <span style={{ fontSize: 15, color: ui.t2 }}>{stimate > 0 ? `circa ${stimate} kcal` : "vuoto"}</span>
      </button>
    );
  }
  return (
    <div style={card}>
      <button onClick={() => setAperto(a => !a)} aria-expanded={aperto}
        style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, minHeight: 64, border: "none", background: "transparent", padding: "8px 18px", textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 17, fontWeight: 600, color: ui.t1 }}>{nome}</span>
          {!aperto && <span style={{ display: "block", marginTop: 2, fontSize: 15, color: ui.t2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{voci.map(v => v.nome).join(", ")}</span>}
        </span>
        <span style={{ fontSize: 17, fontWeight: 600, color: ui.t1, fontVariantNumeric: "tabular-nums" }}>{r0(totaliVoci(voci).kcal)}</span>
      </button>
      {aperto && (
        <div style={{ padding: "0 6px 8px 18px" }}>
          {voci.map(v => {
            const scala = qtaScalabile(v.qta);
            return (
              <div key={v.id} style={{ display: "flex", alignItems: "center", borderTop: `1px solid ${ui.hairline}` }}>
                <button onClick={() => onQta(v)} disabled={!scala} aria-label={scala ? `Cambia quantità di ${v.nome}` : v.nome}
                  style={{ flex: 1, minWidth: 0, minHeight: 56, display: "flex", alignItems: "center", gap: 10, border: "none", background: "transparent", padding: "6px 0", textAlign: "left", cursor: scala ? "pointer" : "default", fontFamily: "inherit" }}>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block", fontSize: 15, color: ui.t1 }}>{v.nome}</span>
                    {v.qta && <span style={{ fontSize: 15, color: scala ? ui.accent : ui.t2 }}>{qtaLeggibile(v.qta)}</span>}
                  </span>
                  <span style={{ fontSize: 15, color: ui.t2, fontVariantNumeric: "tabular-nums" }}>{r0(v.kcal)}</span>
                </button>
                <button onClick={() => onTogli(v)} aria-label={`Togli ${v.nome}`}
                  style={{ width: TAP_MIN, height: TAP_MIN, border: "none", background: "transparent", color: ui.t2, fontSize: 20, cursor: "pointer", fontFamily: "inherit" }}>×</button>
              </div>
            );
          })}
          <button onClick={onAggiungi}
            style={{ minHeight: TAP_MIN, border: "none", background: "transparent", padding: 0, color: ui.accent, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Aggiungi a {nome.toLowerCase()}</button>
        </div>
      )}
    </div>
  );
}

// Peso e girovita: una riga, che si apre per scrivere
function Misure({ dkey, oggiKey, bwLog, waistLog, logBw, logVita }) {
  const peso = bwLog?.[dkey]?.kg, vita = waistLog?.[dkey]?.cm;
  const [bozza, setBozza] = useState(null);
  const [provato, setProvato] = useState(false);       // l'avviso esce al tocco, non mentre si scrive
  const errore = !bozza ? null : Number(bozza.kg) && !pesoValido(bozza.kg) ? "Il peso va da 30 a 300 kg." : Number(bozza.cm) && !vitaValida(bozza.cm) ? "Il girovita va da 40 a 200 cm." : null;
  const quando = dkey === oggiKey ? "di stamattina" : "del giorno";
  const riga = { width: "100%", minHeight: 52, display: "flex", alignItems: "center", gap: 10, border: "none", background: "transparent", padding: "0 18px", textAlign: "left", cursor: "pointer", fontFamily: "inherit", fontSize: 15 };
  if (!bozza) {
    return (
      <button onClick={() => { setProvato(false); setBozza({ kg: peso ?? "", cm: vita ?? "" }); }} style={riga}>
        <span style={{ flex: 1, color: ui.t2 }}>Peso {quando}</span>
        {peso ? <span style={{ color: ui.t1, fontWeight: 600 }}>{virgola(peso)} kg{vita ? ` · vita ${virgola(vita)} cm` : ""}</span>
          : <span style={{ color: ui.accent, fontWeight: 600 }}>Segna</span>}
      </button>
    );
  }
  const salva = () => {
    if (errore) { setProvato(true); return; }
    if (Number(bozza.kg) > 0 || peso) logBw(dkey, bozza.kg);
    if (Number(bozza.cm) > 0 || vita) logVita(dkey, bozza.cm);
    setBozza(null);
  };
  return (
    <div style={{ ...card, padding: 16 }}>
      <div style={{ display: "flex", gap: 12 }}>
        <label style={{ flex: 1 }}><span style={lbl}>Peso (kg)</span>
          <CampoNumero autoFocus value={bozza.kg} placeholder="80,5" onChange={e => setBozza(b => ({ ...b, kg: e.target.value }))} onKeyDown={e => e.key === "Enter" && salva()} style={field} /></label>
        <label style={{ flex: 1 }}><span style={lbl}>Girovita (cm)</span>
          <CampoNumero value={bozza.cm} placeholder="facoltativo" onChange={e => setBozza(b => ({ ...b, cm: e.target.value }))} onKeyDown={e => e.key === "Enter" && salva()} style={field} /></label>
      </div>
      {provato && errore && <p role="alert" style={{ ...testo, color: ui.orange, margin: "12px 0 0" }}>{errore}</p>}
      <button onClick={salva} style={{ ...primario, minHeight: 48, marginTop: 14 }}>Salva misure</button>
      {(peso || vita) && (
        <button onClick={() => { logBw(dkey, null); logVita(dkey, null); setBozza(null); }}
          style={{ width: "100%", minHeight: 44, marginTop: 4, background: "transparent", border: "none", color: ui.red, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Cancella le misure</button>
      )}
    </div>
  );
}

export function NutriOggi({ dkey, oggiKey, onGiorno, kcalTarget, target, kcalDi, inPiu = 0, digiuni = [], consiglio, onConsiglio, ctx }) {
  const { foodLog, myFoods, recipes, profile, bwLog, waistLog, logBw, logVita, addFood, removeFood, removeMyFood, saveRecipe, removeRecipe, updateFoodQta, copiaGiornoCibo, setRiepilogoGiorno, pianoPasti, setPianoPasti, programmaPasti, togliPrevisti, mangiatiPrevisti, rimettiFood, updateMyFood, rinominaCibo } = ctx;
  const [tolto, setTolto] = useState(null);
  const [aggiungi, setAggiungi] = useState(null);       // pasto a cui aggiungere
  const [editQta, setEditQta] = useState(null);
  const [copiaDa, setCopiaDa] = useState(false);
  const [invia, setInvia] = useState(false);
  const [spesa, setSpesa] = useState(false);
  // Oggi è a metà: si guarda fino a ieri, a meno che non ci sia altro
  const ultimi = useMemo(() => (dkey >= oggiKey && settimanaCibo({ foodLog, fino: shiftKey(oggiKey, -1), kcalDi })) || settimanaCibo({ foodLog, fino: dkey, kcalDi }), [foodLog, dkey, oggiKey, kcalDi]);
  const [vista, setVista] = useState(() => { try { return localStorage.getItem(VISTA); } catch { return null; } });
  const chiusa = useMemo(() => {
    const q = settimanaDaChiudere(oggiKey), s = q && settimanaCibo({ foodLog, fino: q.fino, quanti: q.quanti, kcalDi });
    return s?.segnati >= MIN_STIMA ? { ...s, lunedi: q.lunedi } : null;
  }, [foodLog, oggiKey, kcalDi]);
  const nascondi = () => { setVista(chiusa.lunedi); try { localStorage.setItem(VISTA, chiusa.lunedi); } catch { /* ricompare domani */ } };
  const domani = shiftKey(oggiKey, 1);                  // la giornata si può preparare la sera prima
  const ultimo = Object.keys(pianoPasti).reduce((m, k) => (k > m ? k : m), domani);   // o vedere fin dove c'è un programma
  const voci = foodLog[dkey] || [];
  const tot = totaliVoci(voci);
  const veri = voci.filter(v => !v.riepilogo);
  const riepilogo = voci.find(v => v.riepilogo);
  // Un digiuno sta nel riepilogo: segnando un pasto vero sparisce da solo
  const digiuno = eDigiuno(voci), soliti = pastiSoliti(profile);
  const previsti = digiuno ? [] : pianoPasti[dkey] || [], totPrevisto = r0(totaliVoci(previsti).kcal), pastiPrevisti = [...new Set(previsti.map(v => v.pasto))];
  const togli = v => { const posto = voci.findIndex(x => x.id === v.id); removeFood(dkey, v.id); setTolto({ testo: v.digiuno ? "Tolto il digiuno" : `Tolto: ${v.nome}`, rimetti: () => rimettiFood(dkey, v, posto) }); };
  const togliPiano = (pasto, testo) => { const prima = pianoPasti[dkey]; togliPrevisti(dkey, pasto); setTolto({ testo, rimetti: () => setPianoPasti(p => ({ ...p, [dkey]: prima })) }); };
  const daConfermare = dkey === oggiKey && pianoPasti[shiftKey(oggiKey, -1)]?.length > 0;
  const stimate = kcalPerPastoVuoto(soliti.filter(p => !veri.some(v => v.pasto === p) && !previsti.some(v => v.pasto === p)), kcalTarget - tot.kcal - totPrevisto);
  // Pasti con altri nomi, da backup vecchi: si mostrano comunque
  // I pasti che non si fanno si vedono solo se quel giorno c'è dentro qualcosa
  const pasti = digiuno ? [] : [...PASTI_DEFAULT.filter(p => soliti.includes(p) || veri.some(v => v.pasto === p) || pastiPrevisti.includes(p)), ...new Set([...veri, ...previsti].map(v => v.pasto).filter(p => !PASTI_DEFAULT.includes(p)))];
  const ieri = shiftKey(dkey, -1);
  const nIeri = (foodLog[ieri] || []).filter(v => !v.riepilogo).length;

  return (
    <>
      {copiaDa && (
        <CalendarioScelta dkey={dkey} oggiKey={oggiKey} maxKey={domani} registrati={foodLog}
          onScegli={k => { if (k !== dkey) copiaGiornoCibo(k, dkey); setCopiaDa(false); }} onChiudi={() => setCopiaDa(false)} />
      )}
      <TestataGiorno dkey={dkey} oggiKey={oggiKey} maxKey={ultimo} registrati={foodLog} onScegli={onGiorno} />
      <SwipeGiorni dkey={dkey} puoAvanzare={dkey < ultimo}
        onCambia={dir => { const k = shiftKey(dkey, dir); if (k <= ultimo) onGiorno(k); }}
        anteprima={dir => {
          const k = shiftKey(dkey, dir);
          return (
            <div style={{ textAlign: "center", paddingTop: 40 }}>
              <div style={{ fontSize: 15, color: ui.t2 }}>{k === oggiKey ? "Oggi" : giornoLungo(k)}</div>
              <div style={{ fontSize: 34, fontWeight: 700, color: ui.t2, marginTop: 8 }}>{r0(totaliVoci(foodLog[k] || []).kcal)} kcal</div>
            </div>
          );
        }}>
        <Quanto tot={tot} kcalTarget={digiuno ? 0 : kcalTarget} target={digiuno ? {} : target} />
        {inPiu > 0 && <p style={{ ...testo, margin: "-8px 0 16px" }}>{inPiu} kcal in più {digiuni.length > 1 ? `per ${digiuni.length} digiuni` : `per il digiuno di ${new Date(digiuni[0] + "T00:00:00").toLocaleDateString("it-IT", { weekday: "long" })}`}.</p>}

        {daConfermare && (
          <button onClick={() => onGiorno(shiftKey(oggiKey, -1))} style={{ ...card, width: "100%", minHeight: 50, display: "flex", alignItems: "center", gap: 10, marginBottom: 12, padding: "8px 18px", border: "none", color: ui.t1, fontSize: 15, textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
            <span style={{ flex: 1 }}>Ieri hai dei pasti da confermare</span><span style={{ color: ui.accent, fontWeight: 600 }}>Vedi</span>
          </button>
        )}
        {previsti.length > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "0 0 12px" }}>
            <span style={{ flex: 1, fontSize: 15, lineHeight: 1.4, color: ui.t2 }}>{dkey > oggiKey ? `Previste ${totPrevisto} kcal` : `Col resto del programma arrivi a ${r0(tot.kcal) + totPrevisto} kcal`}</span>
            {dkey <= oggiKey && pastiPrevisti.length > 1
              ? <button onClick={() => mangiatiPrevisti(dkey)} style={{ minHeight: TAP_MIN, border: "none", background: "transparent", color: ui.accent, fontSize: 15, fontWeight: 600, padding: 0, cursor: "pointer", fontFamily: "inherit" }}>Mangiato tutto</button>
              : <button onClick={() => togliPiano(null, "Tolto il programma del giorno")} style={{ minHeight: TAP_MIN, border: "none", background: "transparent", color: ui.t2, fontSize: 15, fontWeight: 600, padding: 0, cursor: "pointer", fontFamily: "inherit" }}>Togli tutto</button>}
          </div>
        )}

        {consiglio && dkey === oggiKey && (
          <button onClick={onConsiglio}
            style={{ width: "100%", minHeight: 50, display: "flex", alignItems: "center", gap: 10, marginBottom: 12, padding: "8px 16px", border: "none", borderRadius: 14, background: "rgba(207,239,50,0.12)", color: ui.t1, fontSize: 15, textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
            <span style={{ flex: 1 }}>Ti conviene passare a <b>{consiglio.target} kcal</b></span>
            <span style={{ color: ui.accent, fontWeight: 600 }}>Vedi</span>
          </button>
        )}

        {chiusa && dkey === oggiKey && vista !== chiusa.lunedi && (
          <button onClick={() => setSpesa("settimana")} style={{ ...card, width: "100%", minHeight: 64, display: "flex", alignItems: "center", gap: 10, marginBottom: 12, padding: "10px 18px", border: "none", textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
            <span style={{ flex: 1 }}>
              <span style={{ display: "block", fontSize: 17, fontWeight: 600, color: ui.t1 }}>La tua settimana</span>
              <span style={{ display: "block", marginTop: 2, fontSize: 15, color: ui.t2 }}>{chiusa.segnati < 7 ? "Circa " : ""}{virgola(chiusa.kcal)} kcal al giorno{chiusa.cibi ? ", e la spesa è pronta" : ""}</span>
            </span>
            <span style={{ color: ui.accent, fontSize: 15, fontWeight: 600 }}>Vedi</span>
          </button>
        )}

        {!voci.length && (
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8, marginBottom: 12 }}>
            {nIeri > 0 && !previsti.length && <button className="tocco" onClick={() => copiaGiornoCibo(ieri, dkey)} style={pastiglia}>Ripeti il giorno prima</button>}
            {!previsti.length && <button className="tocco" onClick={() => setCopiaDa(true)} style={pastiglia}>Copia un altro giorno</button>}
            <button onClick={() => setRiepilogoGiorno(dkey, { kcal: 0, digiuno: true })} className="tocco" style={pastiglia}>{dkey === oggiKey ? "Oggi digiuno" : "Giorno di digiuno"}</button>
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {riepilogo && (
            <div style={{ ...card, minHeight: 64, display: "flex", alignItems: "center", padding: "0 18px" }}>
              <span style={{ flex: 1, padding: "10px 0" }}>
                <span style={{ display: "block", fontSize: 17, fontWeight: 600, color: ui.t1 }}>{digiuno ? "Digiuno" : "Totale della giornata"}</span>
                {digiuno && <span style={{ display: "block", marginTop: 2, fontSize: 13, color: ui.t2 }}>{profile?.digiunoDaSolo === true ? "Conta come zero." : "Le sue calorie vanno nei prossimi sei giorni."} Se poi mangi, segnalo e si toglie da solo.</span>}
              </span>
              {digiuno
                ? <button onClick={() => togli(riepilogo)} style={{ minWidth: TAP_MIN, minHeight: TAP_MIN, border: "none", background: "transparent", color: ui.accent, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Togli</button>
                : <span style={{ fontSize: 17, fontWeight: 600, color: ui.t1 }}>{r0(riepilogo.kcal)}</span>}
            </div>
          )}
          {pasti.flatMap(p => [
            pastiPrevisti.includes(p) && <Previsto key={`${dkey}${p}p`} nome={p} voci={previsti.filter(v => v.pasto === p)} futuro={dkey > oggiKey}
              onMangiato={() => mangiatiPrevisti(dkey, p)} onTogli={() => togliPiano(p, `Tolto dal programma: ${p.toLowerCase()}`)}
              onAltro={() => { togliPiano(p, `Tolto dal programma: ${p.toLowerCase()}`); setAggiungi(p); }} />,
            (!pastiPrevisti.includes(p) || veri.some(v => v.pasto === p)) && <Pasto key={`${dkey}${p}`} nome={p} voci={veri.filter(v => v.pasto === p)} stimate={dkey >= oggiKey ? stimate[p] : 0}
              onAggiungi={() => setAggiungi(p)} onQta={setEditQta} onTogli={togli} />,
          ])}
        </div>

        {/* Mandarla e riceverla: chi usa l'app dalla Home dell'iPhone deve incollare */}
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8, marginTop: 14 }}>
          {voci.length > 0 && <button className="tocco" aria-label="Condividi la dieta" onClick={() => setInvia(true)} style={pastiglia}>Condividi</button>}
          <button className="tocco" aria-label="Incolla una dieta ricevuta" onClick={() => ctx.setRicevuto("incolla")} style={pastiglia}>Ricevi</button>
          {ultimi?.cibi > 0 && <button className="tocco" onClick={() => setSpesa("ultimi")} style={pastiglia}>Lista della spesa</button>}
        </div>
        <div style={{ marginTop: 8 }}>
          <Misure key={dkey} dkey={dkey} oggiKey={oggiKey} bwLog={bwLog} waistLog={waistLog} logBw={logBw} logVita={logVita} />
        </div>
        {!veri.length && !digiuno && dkey < oggiKey && (
          <div style={{ marginTop: 12 }}>
            <RiepilogoVeloce dkey={dkey} valore={riepilogo?.kcal ?? ""} onSalva={kcal => setRiepilogoGiorno(dkey, { kcal })} />
          </div>
        )}
        <div style={{ marginTop: 8 }}><RiepilogoMicro totali={totaliMicro(voci)} sesso={profile?.sex === "F" ? "F" : "M"} /></div>
        {!(kcalTarget > 0) && <p style={{ ...testo, textAlign: "center" }}>Per sapere quanto ti resta, completa la scheda Piano.</p>}
        <div style={{ height: 16 }} />
      </SwipeGiorni>

      {/* Il margine sotto lascia posto al tasto Timer, che sporge dalla barra */}
      <button onClick={() => setAggiungi(dkey === oggiKey ? pastoDellOra(new Date().getHours(), soliti) : soliti.find(p => !veri.some(v => v.pasto === p)) || "Spuntino")}
        style={{ ...primario, flexShrink: 0, margin: "10px 0 30px" }}>Aggiungi cibo</button>

      {spesa === "ultimi" && ultimi && <FoglioSpesa giorni={ultimi.giorni} settimana={ultimi} onRipeti={programmaPasti} ricette={recipes} sotto={ultimi.giorni.at(-1).data < dkey || dkey < oggiKey ? "Dai pasti degli ultimi 7 giorni" : "Dai pasti di oggi"} onClose={() => setSpesa(false)} />}
      {spesa === "settimana" && chiusa && <FoglioSpesa titolo="La tua settimana" giorni={chiusa.giorni} settimana={chiusa} onRipeti={programmaPasti} ricette={recipes} onClose={() => { setSpesa(false); nascondi(); }}
        sotto={`Dal ${giornoCorto(chiusa.lunedi)} al ${giornoCorto(shiftKey(chiusa.lunedi, 6))}`} />}
      <Annulla tolto={tolto} onFine={() => setTolto(null)} />
      {invia && <FoglioDieta foodLog={foodLog} dkey={dkey} onClose={() => setInvia(false)} />}
      {editQta && (
        <EditQtaModal voce={editQta} onClose={() => setEditQta(null)}
          onSalva={q => { updateFoodQta(dkey, editQta.id, q); setEditQta(null); }} />
      )}
      {aggiungi && (
        <AddFoodModal pastoIniziale={aggiungi} myFoods={myFoods} recipes={recipes} onClose={() => setAggiungi(null)}
          onAdd={(voce, salva) => addFood(dkey, voce, salva)} onRemoveMyFood={removeMyFood}
          onModificaCibo={(prima, c, ovunque) => { updateMyFood(prima.id, c); if (ovunque) rinominaCibo(prima.nome, c.nome); }}
          volteSegnato={nome => Object.values(foodLog).flat().filter(v => !v.riepilogo && v.nome?.trim().toLowerCase() === nome.trim().toLowerCase()).length} onSalvaRicetta={saveRecipe} onEliminaRicetta={removeRecipe}
          targetKcal={kcalTarget} targetMacro={target} />
      )}
    </>
  );
}
