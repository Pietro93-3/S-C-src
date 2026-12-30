// ─── PROTOCOLLO A SETTIMANE ───────────────────────────────────────────────────
// Settimane copiate dal diario o composte a mano, ognuna per conto suo: esercizi,
// circuiti e cardio, tutto modificabile (lib/settimane.js).
//
//   CreaSettimane     → quali settimane del diario copiare
//   ModificaSettimane → una settimana alla volta, giorno per giorno (si salva a ogni tocco)
//   AvvioSettimane    → da che lunedì, quante volte, con che pesi
import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useAppContext } from "../store/AppContext.jsx";
import { CampoNumero } from "../components/CampoNumero.jsx";
import { CalendarioScelta } from "../components/CalendarioScelta.jsx";
import { CondSwapModal } from "../components/CondSwapModal.jsx";
import { CondividiProtocollo } from "../components/CondividiProtocollo.jsx";
import { Foglio } from "../components/Foglio.jsx";
import { cardioIconMap, IconPlus, IconTrash } from "../components/icons.jsx";
import { GIORNI, LIFT_NOME, it, uid, secondario, icona, Conferma, Indietro, Passo, Massimali, GiorniOccupati, giorniOccupati } from "../components/ProtocolloPezzi.jsx";
import { ExercisesView } from "./ExercisesView.jsx";
import { ui, radiusUi, TAP_MIN } from "../lib/tokens.js";
import { card, btnPrimary, btnGhost, inputStyle, sectionLabel, titoloPasso, sottotitoloPasso } from "../lib/stiliSetup.js";
import { metodiPer, metodoDi, compilaEsercizio } from "../lib/metodi.js";
import {
  SETTIMANE_MAX, settimaneNelDiario, settimanaDalDiario, settimanaVuota, contaAllenamenti, voceEsercizio, cambiaMetodo, nomeVoce, riassuntoVoce,
  workoutDi, duplicaSettimana, riportaDopo, copiaGiornoDopo, slotSettimane, scartiUltimaVolta, kgPrevisti,
} from "../lib/settimane.js";
import { circuitoInDiario } from "../lib/circuitoInDiario.js";
import { versioni } from "../lib/versioni.js";
import { timerDelCircuito, GIRI_CIRCUITO_MAX } from "../lib/fasiCatalogo.js";
import { pianoAfterburner } from "../lib/afterburner.js";
import { leggiRecupero } from "../lib/recupero.js";
import { isTimedExercise } from "../data/exercises.jsx";
import { CARDIO_TYPES, CARDIO_INTENSITIES, MEZZI_CIRCUITO, bozzaDi } from "../data/cardio.js";
import { getProtocollo } from "../data/protocols.js";
import { nomeEn, testoEn } from "../lib/nomiEsercizi.js";
import { giorniPrima, lunediDi, oggiChiave } from "../lib/dateKeys.js";

const GIORNI_INTERI = ["Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato", "Domenica"];
const breve = k => new Date(k + "T00:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "short" });
const intervallo = l => `${breve(l)} – ${breve(giorniPrima(l, -6))}`;
const quante = (n, uno, molti) => `${n} ${n === 1 ? uno : molti}`;
const chip = on => ({ minHeight: TAP_MIN, padding: "0 14px", borderRadius: radiusUi.pill, border: "none", background: on ? ui.accent : ui.card2, color: on ? "#1a1a00" : ui.t1, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" });
const riga = { display: "flex", alignItems: "center", minHeight: 52, fontSize: 15, color: ui.t2, gap: 8 };
const spento = { background: ui.card2, color: ui.t2, cursor: "default" };
const nomeMostrato = v => (v.t === "es" ? nomeEn(nomeVoce(v)) : testoEn(nomeVoce(v)));

// ── Crea ─────────────────────────────────────────────────────────────────────

export function CreaSettimane({ vai, indietro }) {
  const { sessions, cardioLog, mieiProtocolli, salvaProtocollo } = useAppContext();
  const questa = lunediDi(oggiChiave());
  const lista = useMemo(() => settimaneNelDiario(sessions, cardioLog).filter(s => s.lunedi <= questa), [sessions, cardioLog, questa]);
  const [scelte, setScelte] = useState([]);
  const [mostra, setMostra] = useState(10);
  const [nome, setNome] = useState(`Protocollo ${mieiProtocolli.length + 1}`);

  const crea = settimane => {
    const p = { id: uid(), nome, piano: settimane };
    salvaProtocollo(p);
    vai({ id: "modifica", pid: p.id });
  };
  const tocca = l => setScelte(x => (x.includes(l) ? x.filter(y => y !== l) : x.length < SETTIMANE_MAX ? [...x, l] : x));

  return (
    <>
      <Indietro onClick={indietro} />
      <div style={{ ...titoloPasso, marginTop: 6 }}>Dalle settimane fatte</div>
      <div style={sottotitoloPasso}>Scegline una o più: esercizi, pesi, circuiti e cardio vengono copiati ognuno nel suo giorno. Poi cambi quello che vuoi.</div>
      <label style={{ display: "block", marginBottom: 18 }}>
        <span style={{ ...sectionLabel, display: "block" }}>Nome</span>
        <input value={nome} maxLength={40} onChange={e => setNome(e.target.value)} style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }} />
      </label>
      {lista.length > 0 && <>
        <div style={sectionLabel}>Settimane nel diario</div>
        <div style={{ ...card, padding: "4px 18px" }}>
          {lista.slice(0, mostra).map((s, i) => (
            <label key={s.lunedi} style={{ display: "flex", alignItems: "center", gap: 14, minHeight: 60, borderTop: i ? `1px solid ${ui.hairline}` : "none", cursor: "pointer" }}>
              <input type="checkbox" checked={scelte.includes(s.lunedi)} onChange={() => tocca(s.lunedi)} style={{ width: 22, height: 22, accentColor: ui.accent, flexShrink: 0, margin: 0 }} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 15, fontWeight: 600, color: ui.t1 }}>{intervallo(s.lunedi)}</span>
                <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 1 }}>{quante(s.allenamenti, "allenamento", "allenamenti")}{s.lunedi === questa ? " · questa settimana" : ""}</span>
              </span>
            </label>
          ))}
          {lista.length > mostra && <button onClick={() => setMostra(m => m + 20)} style={{ ...btnGhost, minHeight: TAP_MIN, width: "100%", borderTop: `1px solid ${ui.hairline}` }}>Mostra le più vecchie</button>}
        </div>
        {scelte.length === SETTIMANE_MAX && <div style={{ fontSize: 13, color: ui.t2, marginBottom: 10 }}>Sono {SETTIMANE_MAX}, il massimo per un protocollo.</div>}
        <button disabled={!scelte.length} onClick={() => crea([...scelte].sort().map(l => settimanaDalDiario(sessions, cardioLog, l)))} style={{ ...btnPrimary, ...(scelte.length ? {} : spento) }}>
          {scelte.length ? `Crea con ${quante(scelte.length, "settimana", "settimane")}` : "Scegli almeno una settimana"}
        </button>
      </>}
      <button onClick={() => crea([settimanaVuota()])} style={{ ...secondario, width: "100%", marginTop: 10 }}>Parti da una settimana vuota</button>
    </>
  );
}

// ── Modifica ─────────────────────────────────────────────────────────────────

export function ModificaSettimane({ p, dove, vai, indietro, apriLibreria }) {
  const { salvaProtocollo, eliminaProtocollo, aggiornaSettimane, protocolState, sessions } = useAppContext();
  const [quale, setQuale] = useState(dove?.[0] || 0);
  const [aperta, setAperta] = useState(dove?.[1] || null);     // "giorno-posto" della voce aperta
  const [aggiungi, setAggiungi] = useState(null); // giorno che aspetta qualcosa
  const [circuito, setCircuito] = useState(null); // { g, i? }: i = si sta cambiando quello
  const [cardio, setCardio] = useState(null);
  const [avviso, setAvviso] = useState("");
  const w = Math.min(quale, p.piano.length - 1), sett = p.piano[w];
  const attivo = protocolState?.protocolloId === p.id, inCorso = attivo && !protocolState.sospeso;
  const pronto = p.piano.some(contaAllenamenti), dopo = p.piano.length - 1 - w;

  const setPiano = piano => { salvaProtocollo({ ...p, piano }); setAvviso(""); };
  const setGiorno = (g, voci) => setPiano(p.piano.map((s, k) => (k === w ? s.map((x, j) => (j === g ? voci : x)) : s)));
  const setVoce = (g, i, v) => setGiorno(g, sett[g].map((x, k) => (k === i ? v : x)));
  const metti = (g, voci) => { setGiorno(g, [...sett[g], ...voci]); setAperta(`${g}-${sett[g].length}`); };
  const cambia = n => { setQuale(n); setAperta(null); };
  const sposta = (g, i, d) => {
    const l = [...sett[g]]; [l[i], l[i + d]] = [l[i + d], l[i]];
    setGiorno(g, l); setAperta(`${g}-${i + d}`);
  };
  const inGiorno = (da, i, a) => {
    if (a === da) return;
    const v = sett[da][i];
    setPiano(p.piano.map((s, k) => (k === w ? s.map((x, j) => (j === da ? x.filter((_, y) => y !== i) : j === a ? [...x, v] : x)) : s)));
    setAperta(`${a}-${sett[a].length}`);
  };

  return (
    <>
      <Indietro onClick={indietro} />
      <input value={p.nome} maxLength={40} onChange={e => salvaProtocollo({ ...p, nome: e.target.value })} aria-label="Nome del protocollo"
        style={{ ...inputStyle, width: "100%", boxSizing: "border-box", fontSize: 20, fontWeight: 700, margin: "6px 0 12px" }} />
      {attivo && (
        <div style={{ ...card, padding: "14px 18px" }}>
          <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5 }}>{inCorso ? "È in corso. Quando hai finito di cambiare, aggiorna il calendario: gli allenamenti già fatti restano com'erano." : "È in pausa: le modifiche valgono da quando lo riprendi."}</div>
          {inCorso && <button onClick={() => { aggiornaSettimane(p); setAvviso("Calendario aggiornato"); }} style={{ ...secondario, width: "100%", marginTop: 10, color: ui.accent }}>{avviso || "Aggiorna il calendario"}</button>}
        </div>
      )}

      <div role="tablist" aria-label="Settimane" style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 10 }}>
        {p.piano.map((_, k) => <button key={k} role="tab" aria-selected={k === w} aria-label={`Settimana ${k + 1}`} onClick={() => cambia(k)} style={{ ...chip(k === w), minWidth: TAP_MIN, padding: "0 10px", fontSize: 15 }}>{k + 1}</button>)}
        {p.piano.length < SETTIMANE_MAX && <button aria-label="Aggiungi una settimana vuota" onClick={() => { setPiano([...p.piano, settimanaVuota()]); cambia(p.piano.length); }} style={{ ...chip(false), minWidth: TAP_MIN, padding: 0, color: ui.accent, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><IconPlus size={18} /></button>}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 8 }}>
        <span style={{ flex: 1, fontSize: 20, fontWeight: 700, color: ui.t1, letterSpacing: "-0.02em" }}>Settimana {w + 1}</span>
        {p.piano.length < SETTIMANE_MAX && <button onClick={() => { setPiano(duplicaSettimana(p.piano, w)); cambia(w + 1); }} style={{ ...secondario, background: "transparent", color: ui.accent, padding: "0 10px" }}>Duplica</button>}
        {p.piano.length > 1 && <Conferma key={w} conferma="Tolgo?" onConferma={() => { setPiano(p.piano.filter((_, k) => k !== w)); cambia(Math.max(0, w - 1)); }} stile={{ background: "transparent", padding: "0 8px", minWidth: TAP_MIN }}><span aria-label={`Togli settimana ${w + 1}`}><IconTrash size={18} color={ui.t2} /></span></Conferma>}
      </div>

      {sett.map((voci, g) => (
        <div key={g} style={{ ...card, padding: voci.length ? "8px 18px 12px" : "4px 8px 4px 18px", marginBottom: 8 }}>
          <div style={{ display: "flex", alignItems: "center", minHeight: TAP_MIN }}>
            <span style={{ flex: 1, fontSize: voci.length ? 17 : 15, fontWeight: voci.length ? 650 : 500, color: voci.length ? ui.t1 : ui.t2 }}>{GIORNI_INTERI[g]}{!voci.length && <span style={{ fontSize: 13, fontWeight: 400 }}> · riposo</span>}</span>
            <button aria-label={`Aggiungi a ${GIORNI_INTERI[g]}`} onClick={() => setAggiungi(g)} style={{ ...icona, color: ui.accent, marginRight: voci.length ? -10 : 0 }}><IconPlus size={20} /></button>
          </div>
          {voci.map((v, i) => {
            const id = `${g}-${i}`, on = aperta === id;
            return (
              <div key={i} style={{ borderTop: `1px solid ${ui.hairline}` }}>
                <button onClick={() => setAperta(on ? null : id)} aria-expanded={on}
                  style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 56, padding: "7px 0", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block", fontSize: 15, color: ui.t1 }}>{nomeMostrato(v)}</span>
                    <span style={{ display: "block", fontSize: 13, color: ui.t2, marginTop: 1, lineHeight: 1.4 }}>{riassuntoVoce(v)}{v.ss && i < voci.length - 1 ? " · superset col prossimo" : ""}</span>
                  </span>
                  <span style={{ color: ui.t2, fontSize: 17, transform: on ? "rotate(90deg)" : "none" }}>›</span>
                </button>
                {on && (
                  <div style={{ paddingBottom: 14 }}>
                    <Dettagli v={v} sessions={sessions} set={n => setVoce(g, i, n)} onCircuito={() => setCircuito({ g, i })} onEsercizio={() => apriLibreria({ sostituisci: true, onConferma: ([nome]) => setVoce(g, i, sostituito(v, nome)) })}
                      vediMetodo={m => vai({ id: "metodo", metodo: m, da: { id: "modifica", pid: p.id, dove: [w, id] } })} />
                    {i < voci.length - 1 && (
                      <label style={{ ...riga, cursor: "pointer", color: ui.t2 }}><span style={{ flex: 1 }}>In superset col prossimo</span>
                        <input type="checkbox" checked={!!v.ss} onChange={e => setVoce(g, i, { ...v, ss: e.target.checked || undefined })} style={{ width: 22, height: 22, accentColor: ui.accent }} /></label>
                    )}
                    <div style={{ fontSize: 13, color: ui.t2, margin: "10px 0 6px" }}>Giorno</div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
                      {GIORNI.map((n, a) => <button key={n} aria-label={`Sposta a ${GIORNI_INTERI[a]}`} aria-pressed={a === g} onClick={() => inGiorno(g, i, a)} style={{ ...chip(a === g), padding: 0, borderRadius: 12 }}>{n}</button>)}
                    </div>
                    {dopo > 0 && <Riporta key={id} v={v} quante={dopo} onRiporta={piu => setPiano(riportaDopo(p.piano, w, g, i, piu))} />}
                    <div style={{ display: "flex", alignItems: "center", marginTop: 8 }}>
                      <button aria-label="Sposta su" disabled={i === 0} onClick={() => sposta(g, i, -1)} style={{ ...icona, opacity: i ? 1 : 0.3 }}>↑</button>
                      <button aria-label="Sposta giù" disabled={i === voci.length - 1} onClick={() => sposta(g, i, 1)} style={{ ...icona, opacity: i < voci.length - 1 ? 1 : 0.3 }}>↓</button>
                      <button onClick={() => { setAperta(null); setGiorno(g, voci.filter((_, k) => k !== i)); }} style={{ ...secondario, marginLeft: "auto", background: "transparent", color: ui.red, padding: "0 0 0 14px" }}>Togli</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}

      {!attivo && (
        <button disabled={!pronto} onClick={() => vai({ id: "avvio", pid: p.id, da: { id: "modifica", pid: p.id } })} style={{ ...btnPrimary, ...(pronto ? {} : spento) }}>
          {pronto ? "Metti in calendario" : "Aggiungi almeno una cosa"}
        </button>
      )}
      {pronto && <CondividiProtocollo p={p} />}
      <Conferma conferma={attivo ? "Elimino anche le sedute future?" : "Elimino il protocollo?"} stile={{ width: "100%", marginTop: 12, background: "transparent" }}
        onConferma={() => { vai({ id: "elenco" }); eliminaProtocollo(p.id); }}>Elimina protocollo</Conferma>

      {aggiungi != null && (
        <Foglio titolo={`Aggiungi a ${GIORNI_INTERI[aggiungi].toLowerCase()}`} sotto={`Settimana ${w + 1}`} onClose={() => setAggiungi(null)}>
          <div style={{ display: "grid", gap: 8, marginTop: 16 }}>
            {[["Esercizi", () => apriLibreria({ onConferma: nomi => metti(aggiungi, nomi.map(n => voceEsercizio(n, sessions))) })], ["Circuito", () => setCircuito({ g: aggiungi })], ["Cardio", () => setCardio(aggiungi)]].map(([n, fai]) => (
              <button key={n} onClick={() => { fai(); setAggiungi(null); }} style={{ ...secondario, minHeight: 52, background: ui.inset, textAlign: "left", padding: "0 18px" }}>{n}</button>
            ))}
            {sett[aggiungi].length > 0 && dopo > 0 && (
              <Conferma conferma="Sostituisco quel giorno nelle altre?" onConferma={() => { setPiano(copiaGiornoDopo(p.piano, w, aggiungi)); setAggiungi(null); }}
                stile={{ minHeight: 52, background: "transparent", color: ui.accent }}>{`Copia ${GIORNI_INTERI[aggiungi].toLowerCase()} nelle settimane dopo`}</Conferma>
            )}
          </div>
        </Foglio>
      )}
      {cardio != null && (
        <ScegliCardio onScelto={v => { metti(cardio, [v]); setCardio(null); }} onClose={() => setCardio(null)} />
      )}
      {circuito && (
        <CondSwapModal titolo="Scegli il circuito" currentId={circuito.i != null ? sett[circuito.g][circuito.i].id || sett[circuito.g][circuito.i].mio?.id : null} onClose={() => setCircuito(null)}
          onPick={x => {
            const nuovo = voceCircuito(x);
            if (circuito.i != null) setVoce(circuito.g, circuito.i, { ...nuovo, ...(sett[circuito.g][circuito.i].ss ? { ss: true } : {}) }); else metti(circuito.g, [nuovo]);
            setCircuito(null);
          }} />
      )}
    </>
  );
}

export const voceCircuito = x => (x.mio ? { t: "circ", mio: x } : { t: "circ", id: x.id, v: "classica" });

export function ScegliCardio({ onScelto, onClose }) {
  return (
    <Foglio titolo="Che cardio?" onClose={onClose}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 16 }}>
        {CARDIO_TYPES.map(t => {
          const Ic = cardioIconMap[t.icon];
          return <button key={t.id} onClick={() => onScelto({ t: "cardio", tipo: t.id, durataMin: t.montagna ? 120 : 30, intensita: bozzaDi(t.id).intensita })}
            style={{ ...secondario, minHeight: 52, background: ui.inset, display: "flex", alignItems: "center", gap: 10 }}>{Ic && <Ic size={18} color={ui.t2} />}{t.label}</button>;
        })}
      </div>
    </Foglio>
  );
}

// Quanti minuti in più ogni settimana: solo dove la stessa seduta torna (`settimane`)
function AumentoMinuti({ v, da, settimane, onCambia }) {
  if (!(settimane > 1) || !(Number(da) > 0)) return null;
  const n = v.piuMin || 0, max = v.t === "cardio" ? 1440 : 300;
  return (
    <>
      <div style={riga}><span style={{ flex: 1 }}>Aumento a settimana</span><Passo v={n} min={0} max={60} onCambia={onCambia} testo={`+${n} min`} nome="aumento minuti" /></div>
      {n > 0 && <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5 }}>{Array.from({ length: settimane }, (_, w) => Math.min(max, Number(da) + n * w)).join(" → ")} min</div>}
    </>
  );
}

// Cambiando esercizio restano serie e ripetizioni; i kg no, erano di un altro
function sostituito(v, nome) {
  const n = { ...v, nome, ...(v.righe ? { righe: v.righe.map(r => ({ ...r, kg: "" })) } : {}) };
  if (n.metodo === "kg") return n;
  return metodiPer(nome).some(m => m.id === n.metodo) ? n : cambiaMetodo(n, "kg");
}

function Riporta({ v, quante: n, onRiporta }) {
  const [piu, setPiu] = useState(0);
  const [fatto, setFatto] = useState(false);
  const unita = v.t !== "es" ? null : v.metodo === "kg" ? " kg" : v.metodo === "pct" ? "%" : null;
  return (
    <div style={{ background: ui.inset, borderRadius: 14, padding: "8px 12px 12px", marginTop: 14 }}>
      {unita && <div style={riga}><span style={{ flex: 1 }}>Ogni volta</span><Passo v={piu} min={-20} max={20} passo={0.5} onCambia={x => { setPiu(x); setFatto(false); }} testo={`${piu > 0 ? "+" : ""}${it(piu)}${unita}`} nome="aumento" /></div>}
      <button onClick={() => { onRiporta(piu); setFatto(true); }} style={{ ...secondario, width: "100%", marginTop: unita ? 0 : 4 }}>{fatto ? "✓ Riportato" : n === 1 ? "Riporta nella prossima" : `Riporta nelle ${n} dopo`}</button>
    </div>
  );
}

function Dettagli({ v, set, sessions, onCircuito, onEsercizio, vediMetodo }) {
  if (v.t === "cardio") return <DettagliCardio v={v} set={set} />;
  if (v.t === "circ") return <DettagliCircuito v={v} set={set} sessions={sessions} onCircuito={onCircuito} />;
  if (v.t === "altro") return <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5 }}>Si riporta com'era nel diario: qui puoi solo spostarlo o toglierlo.</div>;
  return <DettagliEsercizio v={v} set={set} onEsercizio={onEsercizio} vediMetodo={vediMetodo} />;
}

function DettagliEsercizio({ v, set, onEsercizio, vediMetodo }) {
  const m = metodoDi(v.metodo), tempo = isTimedExercise(v.nome) || v.righe?.some(r => r.sec);
  const setRiga = (i, patch) => set({ ...v, righe: v.righe.map((r, k) => (k === i ? { ...r, ...patch } : r)) });
  const campo = { ...inputStyle, width: "100%", boxSizing: "border-box", textAlign: "center", padding: "10px 4px" };
  const solo = t => t.replace(/[^\d-]/g, "");
  const rec = leggiRecupero(v.rec);
  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 12 }}>
        {[{ id: "kg", nome: "Kg" }, ...metodiPer(v.nome).filter(x => x.id !== "libero")].map(x => <button key={x.id} aria-pressed={x.id === v.metodo} onClick={() => set(cambiaMetodo(v, x.id))} style={chip(x.id === v.metodo)}>{x.id === "pct" ? "Percentuale" : x.nome}</button>)}
      </div>
      {v.metodo === "kg" && <>
        <div style={{ display: "grid", gridTemplateColumns: `22px repeat(${tempo ? 3 : 2}, 1fr) ${TAP_MIN}px`, gap: 6, alignItems: "center", fontSize: 13, color: ui.t2, textAlign: "center" }}>
          <span /><span>kg</span><span>ripetizioni</span>{tempo && <span>secondi</span>}<span />
          {v.righe.map((r, i) => [
            <span key={`n${i}`} style={{ textAlign: "left" }}>{i + 1}</span>,
            <CampoNumero key={`k${i}`} aria-label={`Kg serie ${i + 1}`} value={r.kg} placeholder="—" onChange={e => setRiga(i, { kg: e.target.value })} style={campo} />,
            <input key={`r${i}`} aria-label={`Ripetizioni serie ${i + 1}`} value={r.reps} maxLength={7} inputMode="text" placeholder="—" onChange={e => setRiga(i, { reps: solo(e.target.value) })} style={campo} />,
            tempo && <CampoNumero key={`s${i}`} intero aria-label={`Secondi serie ${i + 1}`} value={r.sec ?? ""} placeholder="—" onChange={e => setRiga(i, { sec: e.target.value })} style={campo} />,
            <button key={`x${i}`} aria-label={`Togli serie ${i + 1}`} disabled={v.righe.length < 2} onClick={() => set({ ...v, righe: v.righe.filter((_, k) => k !== i) })} style={{ ...icona, opacity: v.righe.length < 2 ? 0.3 : 1, fontSize: 15 }}>✕</button>,
          ])}
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <button disabled={v.righe.length >= 20} onClick={() => set({ ...v, righe: [...v.righe, { ...v.righe.at(-1) }] })} style={{ ...secondario, flex: 1 }}>+ Serie</button>
          {v.righe.length > 1 && <button onClick={() => set({ ...v, righe: v.righe.map(() => ({ ...v.righe[0] })) })} style={{ ...secondario, flex: 1 }}>Copia la 1ª</button>}
        </div>
      </>}
      {(v.metodo === "pct" || v.metodo === "libero") && <>
        <div style={riga}><span style={{ flex: 1 }}>Serie</span><Passo v={v.serie} min={1} max={20} onCambia={serie => set({ ...v, serie })} testo={v.serie} nome="serie" /></div>
        <div style={riga}><span style={{ flex: 1 }}>Ripetizioni</span><input value={v.reps} maxLength={7} onChange={e => set({ ...v, reps: solo(e.target.value) })} placeholder="8 o 8-10" aria-label="Ripetizioni" style={{ ...inputStyle, width: 110, boxSizing: "border-box", textAlign: "center" }} /></div>
        {v.metodo === "pct" && <div style={riga}><span style={{ flex: 1 }}>Del massimale</span><Passo v={v.pct} min={30} max={100} passo={2.5} onCambia={pct => set({ ...v, pct })} testo={`${it(v.pct)}%`} nome="percentuale" /></div>}
      </>}
      {m.righe && v.metodo === m.id && (
        <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5 }}>
          {m.breve}. {m.base}.
          {m.durata > 1 && <div style={riga}><span style={{ flex: 1 }}>Settimana del metodo</span><Passo v={v.sett || 1} min={1} max={m.durata} onCambia={sett => set({ ...v, sett })} testo={`${v.sett || 1} di ${m.durata}`} nome="settimana del metodo" /></div>}
          <button onClick={() => vediMetodo(m.id)} style={{ ...btnGhost, display: "block", color: ui.accent, padding: 0, minHeight: TAP_MIN }}>Vedi la tabella</button>
        </div>
      )}
      {!m.righe && <div style={riga}><span style={{ flex: 1 }}>Recupero</span><Passo v={rec || 0} min={0} max={600} passo={15} onCambia={s => set({ ...v, rec: s ? (s % 60 ? `${s} s` : `${s / 60} min`) : "" })} testo={v.rec ? testoEn(v.rec) : "libero"} nome="recupero" /></div>}
      <button onClick={onEsercizio} style={{ ...btnGhost, color: ui.accent, padding: 0, minHeight: TAP_MIN }}>Cambia esercizio</button>
    </>
  );
}

export function DettagliCircuito({ v, set, sessions, onCircuito, settimane }) {
  const w = workoutDi(v);
  const cambia = <button onClick={onCircuito} style={{ ...btnGhost, color: ui.accent, padding: 0, minHeight: TAP_MIN }}>Cambia circuito</button>;
  if (!w) return <><div style={{ fontSize: 13, color: ui.t2 }}>Questo circuito non c'è più.</div>{cambia}</>;
  const vers = v.mio ? [] : versioni(w), ex = circuitoInDiario(w, vers.find(x => x.id === v.v) || vers[0] || { id: "classica", label: null, testo: null });
  const aft = v.id === "cbi-4" ? pianoAfterburner({ ...ex, aft: v.aft }, sessions) : null;
  const giri = aft ? 0 : timerDelCircuito({ ...ex, giriCircuito: v.giri })?.giri;
  const setAft = patch => { const { tipo, min, n, sec, riposo } = { ...aft, ...patch }; set({ ...v, aft: { tipo, min, n, sec, riposo } }); };
  return (
    <>
      {vers.length > 1 && !aft && <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 10 }}>
        {vers.map(x => <button key={x.id} aria-pressed={x.id === v.v} onClick={() => set({ ...v, v: x.id, giri: undefined })} style={chip(x.id === v.v)}>{x.label}</button>)}
      </div>}
      {aft ? <>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 6 }}>{MEZZI_CIRCUITO.map(t => <button key={t.id} aria-pressed={aft.tipo === t.id} onClick={() => setAft({ tipo: t.id })} style={chip(aft.tipo === t.id)}>{t.label}</button>)}</div>
        <div style={riga}><span style={{ flex: 1 }}>Zona 2</span><Passo v={aft.min} min={1} max={300} passo={5} onCambia={min => setAft({ min })} testo={`${aft.min} min`} nome="zona 2" /></div>
        <AumentoMinuti v={v} da={aft.min} settimane={settimane} onCambia={piuMin => { const { tipo, min, n, sec, riposo, secs, pause } = aft; set({ ...v, piuMin, aft: v.aft || { tipo, min, n, sec, riposo, ...(secs ? { secs } : {}), ...(pause ? { pause } : {}) } }); }} />
        <div style={riga}><span style={{ flex: 1 }}>Sprint</span><Passo v={aft.n} min={1} max={20} onCambia={n => setAft({ n })} testo={aft.n} nome="sprint" /></div>
        <div style={riga}><span style={{ flex: 1 }}>Durata sprint</span><Passo v={aft.sec} min={5} max={300} passo={5} onCambia={sec => setAft({ sec })} testo={`${aft.sec} s`} nome="durata sprint" /></div>
        <div style={riga}><span style={{ flex: 1 }}>Pausa</span><Passo v={aft.riposo || 0} min={0} max={900} passo={15} onCambia={riposo => setAft({ riposo })} testo={`${aft.riposo || 0} s`} nome="pausa" /></div>
      </> : <>
        {(w.schema || []).map((r, i) => <div key={i} style={{ fontSize: 13, color: i ? ui.t2 : ui.t1, lineHeight: 1.7 }}>{testoEn(r)}</div>)}
        {ex.condData.versioneTesto && <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5, marginTop: 6 }}>{testoEn(ex.condData.versioneTesto)}</div>}
        {giri > 0 && !v.mio && <div style={riga}><span style={{ flex: 1 }}>Giri</span><Passo v={giri} min={1} max={GIRI_CIRCUITO_MAX} onCambia={n => set({ ...v, giri: n })} testo={giri} nome="giri" /></div>}
      </>}
      {cambia}
    </>
  );
}

export function DettagliCardio({ v, set, settimane }) {
  const t = CARDIO_TYPES.find(x => x.id === v.tipo) || CARDIO_TYPES.at(-1);
  const campo = { ...inputStyle, width: 110, boxSizing: "border-box", textAlign: "center" };
  const cambiaTipo = x => set({ ...v, tipo: x.id, ...(x.hasDist ? {} : { distanzaKm: undefined }), ...(x.salita ? {} : { luogo: undefined, dislivello: undefined }) });
  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 10 }}>{CARDIO_TYPES.map(x => <button key={x.id} aria-pressed={x.id === v.tipo} onClick={() => cambiaTipo(x)} style={chip(x.id === v.tipo)}>{x.label}</button>)}</div>
      <div style={riga}><span style={{ flex: 1 }}>Minuti</span><CampoNumero intero aria-label="Minuti" value={v.durataMin ?? ""} placeholder="—" onChange={e => set({ ...v, durataMin: e.target.value, durataSec: undefined })} style={campo} /></div>
      <AumentoMinuti v={v} da={v.durataMin} settimane={settimane} onCambia={piuMin => set({ ...v, piuMin })} />
      {t.hasDist && <div style={riga}><span style={{ flex: 1 }}>Chilometri</span><CampoNumero aria-label="Chilometri" value={v.distanzaKm ?? ""} placeholder="—" onChange={e => set({ ...v, distanzaKm: e.target.value })} style={campo} /></div>}
      {t.salita && <>
        <div style={riga}><span style={{ flex: 1 }}>Dislivello (m)</span><CampoNumero intero aria-label="Dislivello" value={v.dislivello ?? ""} placeholder="—" onChange={e => set({ ...v, dislivello: e.target.value })} style={campo} /></div>
        <div style={riga}><span style={{ flex: "0 0 60px" }}>Dove</span><input aria-label="Dove" maxLength={60} value={v.luogo ?? ""} placeholder="—" onChange={e => set({ ...v, luogo: e.target.value })} style={{ ...inputStyle, flex: 1, minWidth: 0 }} /></div>
      </>}
      <div style={{ display: "flex", gap: 7, marginTop: 6 }}>{CARDIO_INTENSITIES.map(x => <button key={x.id} aria-pressed={x.id === v.intensita} onClick={() => set({ ...v, intensita: x.id })} style={{ ...chip(x.id === v.intensita), flex: 1, padding: 0 }}>{x.label}</button>)}</div>
    </>
  );
}

// ── Avvio ────────────────────────────────────────────────────────────────────

export function AvvioSettimane({ p, daCapo, indietro }) {
  const { sessions, pianificaSettimane, protocolState, cancellaProtocollo, setView, setSelectedDay } = useAppContext();
  const oggi = oggiChiave(), questa = lunediDi(oggi), prossima = giorniPrima(questa, -7);
  const [lunedi, setLunedi] = useState(p.piano[0].some((v, g) => v.length && giorniPrima(questa, -g) < oggi) ? prossima : questa);
  const [calendario, setCalendario] = useState(false);
  const [giri, setGiri] = useState(1);
  // Rifacendolo si parte dai pesi dell'altra volta, un gradino sopra. Se nel piano non ce n'è
  // nemmeno uno (te l'hanno mandato senza), da quelli dell'ultima seduta.
  const [ultimi, setUltimi] = useState(!p.piano.flat(2).some(v => v.metodo === "kg" && v.righe.some(r => Number(r.kg) > 0)));
  const [piu, setPiu] = useState(daCapo ? (daCapo.piu || 0) + (daCapo.perGiro || 0) * ((protocolState?.giri || 1) - 1) + 2.5 : 0);
  const [perGiro, setPerGiro] = useState(0);
  const [sostituisci, setSostituisci] = useState(true);
  const n = p.piano.length, giriMax = Math.max(1, Math.floor(52 / n));

  const tutti = useMemo(() => slotSettimane(p, { lunedi, giri }), [p, lunedi, giri]);
  const slot = tutti.filter(s => s.date >= oggi), persi = tutti.length - slot.length;
  const { occupati, sostituibili } = giorniOccupati(slot, sessions, p.id);
  const nuove = slot.length - (occupati.length - sostituibili.length) - (sostituisci ? 0 : sostituibili.length);

  const voci = useMemo(() => p.piano.flat(2).filter(v => v.t === "es"), [p]);
  const inKg = [...new Map(voci.filter(v => v.metodo === "kg" && v.righe.some(r => Number(r.kg) > 0)).reverse().map(v => [v.nome, v])).values()].reverse();
  const scarti = useMemo(() => (ultimi ? scartiUltimaVolta(p, sessions) : daCapo?.scarti || {}), [ultimi, p, sessions, daCapo]);
  const conKg = voci.some(v => v.metodo === "kg");
  const alzate = [...new Map(voci.filter(v => v.metodo !== "kg").map(v => ({ v, e: compilaEsercizio(v, 1) })).filter(({ e }) => e.tipo !== "standard" && e.lift)
    .map(({ v, e }) => (e.lift === "frontSquat" && v.metodo !== "pct" ? ["squat", "Squat"] : [e.lift, LIFT_NOME[e.lift] || nomeEn(v.nome)]))).entries()];
  const altro = protocolState?.protocolloId && protocolState.protocolloId !== p.id ? getProtocollo(protocolState.protocolloId) : null;

  const avvia = () => {
    if (altro && !protocolState.sospeso) cancellaProtocollo();
    pianificaSettimane(p, { lunedi, giri, pesi: { ultimi, scarti, piu, perGiro: giri > 1 ? perGiro : 0 }, sostituisci });
    if (slot[0]) setSelectedDay(slot[0].date);
    setView("calendar");
  };
  const kg = x => `${x > 0 ? "+" : ""}${it(x)} kg`;

  return (
    <>
      <Indietro onClick={indietro}>{p.nome || "Protocollo"}</Indietro>
      <div style={{ ...titoloPasso, marginTop: 6 }}>Metti in calendario</div>
      <div style={sottotitoloPasso}>{quante(n, "settimana", "settimane")}, ogni allenamento nel suo giorno.</div>

      <div style={sectionLabel}>Da che settimana</div>
      <div style={{ display: "flex", gap: 7, marginBottom: 8 }}>
        {[[questa, "Questa"], [prossima, "La prossima"]].map(([l, t]) => <button key={l} aria-pressed={lunedi === l} onClick={() => setLunedi(l)} style={{ ...chip(lunedi === l), flex: 1, padding: 0 }}>{t}</button>)}
        <button aria-pressed={lunedi > prossima} onClick={() => setCalendario(true)} style={{ ...chip(lunedi > prossima), flex: 1, padding: 0 }}>Un'altra</button>
      </div>
      <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5, marginBottom: 20 }}>Da lunedì {breve(lunedi)}{persi ? `. ${persi === 1 ? "Un giorno è già passato e salta" : `${persi} giorni sono già passati e saltano`}` : ""}.</div>
      {calendario && <CalendarioScelta dkey={lunedi} oggiKey={oggi} registrati={{}} onChiudi={() => setCalendario(false)} onScegli={k => { const l = lunediDi(k); setLunedi(l < questa ? questa : l); setCalendario(false); }} />}

      <div style={{ ...card, padding: "6px 18px" }}>
        <div style={riga}><span style={{ flex: 1, color: ui.t1 }}>Ripeti</span><Passo v={giri} min={1} max={giriMax} onCambia={setGiri} testo={giri === 1 ? "1 volta" : `${giri} volte`} nome="volte" /></div>
        {giri > 1 && <div style={{ fontSize: 13, color: ui.t2, paddingBottom: 10 }}>{n * giri} settimane in tutto.</div>}
      </div>

      {conKg && <>
        <div style={{ ...sectionLabel, marginTop: 20 }}>Pesi</div>
        <div style={{ display: "flex", gap: 7, marginBottom: 8 }}>
          {[[false, daCapo ? "Come l'altra volta" : "Quelli scritti"], [true, "Dall'ultima volta"]].map(([x, t]) => <button key={t} aria-pressed={ultimi === x} onClick={() => setUltimi(x)} style={{ ...chip(ultimi === x), flex: 1, padding: "0 6px" }}>{t}</button>)}
        </div>
        <div style={{ ...card, padding: "6px 18px 14px" }}>
          {ultimi && <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5, padding: "8px 0 2px" }}>Ogni esercizio riparte dal peso più alto dell'ultima seduta, poi sale come nel protocollo.</div>}
          <div style={riga}><span style={{ flex: 1 }}>Aggiungi a tutti</span><Passo v={piu} min={-50} max={50} passo={0.5} onCambia={setPiu} testo={kg(piu)} nome="kg" /></div>
          {giri > 1 && <div style={riga}><span style={{ flex: 1 }}>In più a ogni giro</span><Passo v={perGiro} min={0} max={20} passo={0.5} onCambia={setPerGiro} testo={kg(perGiro)} nome="kg a giro" /></div>}
          {inKg.length > 0 && <div style={{ borderTop: `1px solid ${ui.hairline}`, marginTop: 6, paddingTop: 10 }}>
            <div style={{ fontSize: 13, color: ui.t2, marginBottom: 4 }}>Così si parte</div>
            {inKg.slice(0, 4).map(v => <div key={v.nome} style={{ fontSize: 13, color: ui.t1, lineHeight: 1.7 }}>{nomeEn(v.nome)}: {riassuntoVoce({ ...v, righe: v.righe.map(r => ({ ...r, kg: kgPrevisti(v, r, { scarti, piu }) })) })}</div>)}
          </div>}
        </div>
      </>}
      <Massimali alzate={alzate} />
      <GiorniOccupati occupati={occupati.length} sostituibili={sostituibili.length} sostituisci={sostituisci} onCambia={setSostituisci} />
      {altro && !protocolState.sospeso && <div style={{ fontSize: 13, color: ui.orange, lineHeight: 1.5, marginBottom: 10 }}>«{altro.nome}» è in corso: avviando questo si chiude, e le sue sedute future escono dal calendario.</div>}
      <button disabled={nuove < 1} onClick={avvia} style={{ ...btnPrimary, ...(nuove < 1 ? spento : {}) }}>{nuove < 1 ? "Nessun giorno libero" : `Avvia: ${quante(nuove, "allenamento", "allenamenti")}`}</button>
    </>
  );
}

// La libreria degli esercizi a tutto schermo, sopra il protocollo
export function LibreriaEsercizi({ richiesta: { sostituisci, onConferma }, onChiudi }) {
  return createPortal(
    <div style={{ position: "fixed", inset: 0, zIndex: 1000, background: ui.bg, overflowY: "auto", WebkitOverflowScrolling: "touch" }}>
      <div style={{ maxWidth: 480, margin: "0 auto", padding: "0 16px" }}>
        <ExercisesView selezione={sostituisci ? "singola" : "multi"} soloPesi onChiudi={onChiudi} onConferma={nomi => { onConferma(nomi); onChiudi(); }} />
      </div>
    </div>, document.body);
}
