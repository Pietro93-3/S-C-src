// ─── PEZZI DELLE SCHERMATE DEI PROTOCOLLI ─────────────────────────────────────
// Li usano i protocolli a sedute (ProtocolliView) e quelli a settimane (ProtocolloSettimane)
import { useMemo, useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { CampoNumero } from "./CampoNumero.jsx";
import { ui, tabularNums, TAP_MIN } from "../lib/tokens.js";
import { card, btnGhost, inputStyle, sectionLabel } from "../lib/stiliSetup.js";
import { riferimentiTutti } from "../lib/carichiRiferimento.js";
import { intervalloRecupero, scriviRecupero } from "../lib/recupero.js";
import { sedutaToccata } from "../lib/progressoProtocollo.js";

export const GIORNI = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];
export const LIFT_NOME = { squat: "Squat", bench: "Bench press", dead: "Deadlift", military: "Military press", pullupZav: "Weighted pull-up", dipZav: "Weighted dip" };
export const CAMPO = { squat: "squat1rm", bench: "bench1rm", dead: "dead1rm", military: "military1rm" };
export const it = n => String(n).replace(".", ",");
export const dataIt = k => new Date(k + "T00:00:00").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });
export const uid = () => `mio_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export const generata = s => !!(s?.fromProtocol || s?.fromHybrid || s?.tipoHybrid);

export const secondario = { minHeight: TAP_MIN, background: ui.card2, color: ui.t1, border: "none", borderRadius: 12, padding: "0 14px", fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };
export const pastiglia = { minHeight: 36, background: ui.card2, color: ui.t1, border: "none", borderRadius: 999, padding: "0 14px", fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", cursor: "pointer", fontFamily: "inherit" };
export const icona = { width: TAP_MIN, height: TAP_MIN, display: "inline-flex", alignItems: "center", justifyContent: "center", background: "transparent", border: "none", color: ui.t2, cursor: "pointer", fontFamily: "inherit", fontSize: 17, flexShrink: 0 };

// Un'azione che non si annulla chiede un secondo tocco, nello stesso posto.
export function Conferma({ children, conferma, onConferma, stile }) {
  const [chiede, setChiede] = useState(false);
  return (
    <button onClick={() => { if (chiede) { setChiede(false); onConferma(); } else setChiede(true); }} onBlur={() => setChiede(false)}
      style={{ ...secondario, color: ui.red, ...(chiede ? { background: "rgba(240,98,90,0.14)" } : {}), ...stile }}>
      {chiede ? conferma : children}
    </button>
  );
}

export function Indietro({ onClick, children = "Protocolli" }) {
  return <button onClick={onClick} style={{ ...btnGhost, minHeight: TAP_MIN, padding: 0 }}>‹ {children}</button>;
}

export function Passo({ v, min, max, passo = 1, onCambia, testo, nome }) {
  const b = { width: 44, height: 44, borderRadius: 12, border: "none", background: ui.card2, color: ui.t1, fontSize: 20, cursor: "pointer", fontFamily: "inherit" };
  const va = d => onCambia(Math.min(max, Math.max(min, Math.round((Number(v) + d) * 10) / 10)));
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
      <button aria-label={`Meno ${nome}`} onClick={() => va(-passo)} style={b}>−</button>
      <span style={{ minWidth: 62, textAlign: "center", fontSize: 15, fontWeight: 650, color: ui.t1, ...tabularNums }}>{testo}</span>
      <button aria-label={`Più ${nome}`} onClick={() => va(passo)} style={b}>+</button>
    </span>
  );
}

// Due caselle, "da – a": la seconda può restare vuota. Quello che si sta scrivendo resta qui e
// parte solo quando ha senso: scrivendo 10 dopo l'8 si passa per 1.
// `decimali`: anche 1,5. `vuoto`: si può svuotare anche la prima.
export function Intervallo({ nome, da, a, max, onCambia, decimali = false, vuoto = false }) {
  const [x, setX] = useState([String(da ?? ""), String(a ?? "")]);
  const numeri = l => {
    const [d, f] = l.map(v => { const n = Math.min(max, Number(v) || 0); return decimali ? Math.round(n * 100) / 100 : Math.round(n); });
    return [d, f > d ? f : null];
  };
  const scrivi = (i, v) => {
    const n = x.map((y, k) => (k === i ? v : y)), [d, f] = numeri(n);
    setX(n);
    if (d > 0 || vuoto) onCambia(d, d > 0 ? f : null);
  };
  const esci = () => { const [d, f] = numeri(x); setX([String(d || (vuoto ? "" : da)), d && f ? String(f) : ""]); };
  const casella = { ...inputStyle, width: 62, boxSizing: "border-box", textAlign: "center", padding: "12px 4px" };
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <CampoNumero intero={!decimali} aria-label={nome} value={x[0]} placeholder="—" onChange={e => scrivi(0, e.target.value)} onBlur={esci} style={casella} />
      <span style={{ fontSize: 15, color: ui.t2 }}>a</span>
      <CampoNumero intero={!decimali} aria-label={`${nome}, fino a`} value={x[1]} placeholder="—" onChange={e => scrivi(1, e.target.value)} onBlur={esci} style={casella} />
    </span>
  );
}

// Serie e ripetizioni di un esercizio: 3×8, o da 3 a 5 serie per 8-10 ripetizioni
export function SerieRipetizioni({ e, set, breve = false, tempo = false }) {
  const riga = { display: "flex", alignItems: "center", minHeight: 56, fontSize: 15, color: ui.t2 };
  const [r1, r2] = String(e.reps ?? "").split("-");
  return (
    <>
      <div style={riga}><span style={{ flex: 1 }}>Serie</span><Intervallo nome="Serie" da={e.serie} a={e.serieMax} max={20} onCambia={(serie, serieMax) => set({ serie, serieMax: serieMax || undefined })} /></div>
      <div style={riga}><span style={{ flex: 1 }}>{tempo ? "Secondi" : "Ripetizioni"}</span><Intervallo nome={tempo ? "Secondi" : "Ripetizioni"} da={r1} a={r2} max={tempo ? 900 : 200} onCambia={(d, f) => set({ reps: f ? `${d}-${f}` : String(d) })} /></div>
      <CampoRecupero rec={e.rec} onCambia={rec => set({ rec })} />
      {!breve && <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5, paddingBottom: 6 }}>La seconda casella serve solo per un intervallo, per esempio da 8 a 10. Con un recupero da 2 a 4 il timer suona a 2.</div>}
    </>
  );
}

// Il recupero scritto in un protocollo, in minuti. Vuoto = la durata scelta in Opzioni del recupero.
export function CampoRecupero({ rec, onCambia }) {
  const [da, a] = intervalloRecupero(rec);
  return (
    <div style={{ display: "flex", alignItems: "center", minHeight: 56, fontSize: 15, color: ui.t2 }}>
      <span style={{ flex: 1 }}>Recupero <span style={{ fontSize: 13 }}>(min)</span></span>
      <Intervallo nome="Recupero in minuti" da={da} a={a} max={15} decimali vuoto onCambia={(d, f) => onCambia(scriviRecupero(d, f) || undefined)} />
    </div>
  );
}

// Le alzate su cui il protocollo calcola percentuali, col carico che userà: [[lift, nome]]
export function Massimali({ alzate, dopo = false }) {
  const { sessions, profile, bwLog, setProfile } = useAppContext();
  const rif = useMemo(() => riferimentiTutti(sessions, profile, { bwLog }), [sessions, profile, bwLog]);
  if (!alzate.length) return null;
  return (
      <>
    <div style={sectionLabel}>Massimali da cui partono i carichi</div>
    <div style={{ ...card, padding: "4px 18px" }}>
      {alzate.map(([lift, nome], i) => {
        const campo = CAMPO[lift], noto = rif[lift] > 0;
        return (
          <div key={lift} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 56, borderTop: i ? `1px solid ${ui.hairline}` : "none" }}>
            <span style={{ flex: 1, fontSize: 15, color: ui.t1 }}>{nome}{lift === "pullupZav" || lift === "dipZav" ? <span style={{ fontSize: 13, color: ui.t2 }}> · corpo + zavorra</span> : null}</span>
            {campo && (!noto || Number(profile?.[campo]) === rif[lift])
              ? <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: ui.t2, fontSize: 15 }}>
                  <CampoNumero min={0} value={profile?.[campo] || ""} placeholder="—" aria-label={`Massimale ${nome}`}
                    onChange={e => setProfile(x => ({ ...x, [campo]: e.target.value === "" ? "" : Number(e.target.value) }))}
                    style={{ ...inputStyle, width: 84, boxSizing: "border-box", textAlign: "center" }} />kg</span>
              : <span style={{ fontSize: 15, fontWeight: 600, color: noto ? ui.t1 : ui.t2, ...tabularNums }}>{noto ? `${it(rif[lift])} kg` : "da scoprire"}</span>}
          </div>
        );
      })}
    </div>
    <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5, margin: "0 0 20px" }}>Vengono dalle serie che hai svolto; se non ce ne sono, dal profilo. Dove manca il numero, i kg li scrivi tu nel diario.{dopo ? " Se prima di cominciare i massimali salgono, i kg si alzano da soli." : ""}</div>
  </>
  );
}

// Dei giorni dove andrebbero le sedute: quelli già presi, e fra questi quelli che si possono riscrivere
export function giorniOccupati(slot, sessions, id) {
  const occupati = slot.filter(s => sessions[s.date]?.sessione?.length && sessions[s.date].protocolloId !== id);
  const sostituibili = occupati.filter(s => generata(sessions[s.date]) && !sedutaToccata(sessions[s.date]) && !(sessions[s.date].fromProtocol && sessions[s.date].sessione.some(e => !e.fromProtocol)));
  return { occupati, sostituibili };
}
export function GiorniOccupati({ occupati, sostituibili, sostituisci, onCambia }) {
  if (!occupati) return null;
  const fissi = occupati - sostituibili;
  return (
    <div style={card}>
      <div style={{ fontSize: 15, fontWeight: 600, color: ui.t1, marginBottom: 4 }}>{occupati === 1 ? "Un giorno è già occupato" : `${occupati} giorni sono già occupati`}</div>
      {fissi > 0 && <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5 }}>{fissi === 1 ? "In uno c'è" : `In ${fissi} ci sono`} allenamenti svolti o scritti da te: restano, e quel giorno la seduta nuova salta.</div>}
      {sostituibili > 0 && (
        <label style={{ display: "flex", alignItems: "center", gap: 12, minHeight: TAP_MIN, marginTop: 6, fontSize: 15, color: ui.t1, lineHeight: 1.4, cursor: "pointer" }}>
          <input type="checkbox" checked={sostituisci} onChange={e => onCambia(e.target.checked)} style={{ width: 22, height: 22, accentColor: ui.accent, flexShrink: 0 }} />
          Sostituisci {sostituibili === 1 ? "la seduta di un altro protocollo mai svolta" : `le ${sostituibili} sedute di altri protocolli mai svolte`}
        </label>
      )}
    </div>
  );
}

// In cima a un protocollo che si sta modificando mentre è in corso
export function AvvisoInCorso({ p }) {
  const { protocolState, aggiornaProtocollo } = useAppContext();
  const [fatto, setFatto] = useState(null); // il protocollo com'era quando è stato aggiornato
  if (protocolState?.protocolloId !== p.id) return null;
  const inCorso = !protocolState.sospeso;
  return (
    <div style={{ ...card, padding: "14px 18px" }}>
      <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5 }}>{inCorso ? "È in corso. Quando hai finito di cambiare, aggiorna il calendario: gli allenamenti già fatti restano com'erano." : "È in pausa: le modifiche valgono da quando lo riprendi."}</div>
      {inCorso && <button onClick={() => { aggiornaProtocollo(p); setFatto(p); }} style={{ ...secondario, width: "100%", marginTop: 10, color: ui.accent }}>{fatto === p ? "✓ Calendario aggiornato" : "Aggiorna il calendario"}</button>}
    </div>
  );
}
