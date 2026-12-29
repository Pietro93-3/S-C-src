// ─── IMPOSTAZIONI ─────────────────────────────────────────────────────────────
// Le scelte che si fanno poche volte: colore, dati personali, attrezzi, suoni, copie.
// Volume e recupero restano anche nel Timer: è lì che servono mentre ci si allena.
import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { PaginaInterna, RigaPagina, card, testo, titolo } from "../components/NutriBase.jsx";
import { DatiPersonali } from "../components/DatiPersonali.jsx";
import { SuonoTimer } from "../components/SuonoTimer.jsx";
import { InterruttoreRecupero } from "../components/Recupero.jsx";
import { attrezzi, cambiaAttrezzi, BARRE, TUTTI_I_DISCHI } from "../lib/attrezzi.js";
import { TEMI, temaAttivo, scegliTema } from "../lib/tema.js";
import { spazioUsato } from "../lib/storage.js";
import { ui, TAP_MIN } from "../lib/tokens.js";

const it = n => String(n).replace(".", ",");

function Colore() {
  return (
    <>
      <div role="radiogroup" aria-label="Colore dell'app">
        {TEMI.map(t => {
          const sel = t.id === temaAttivo.id;
          return (
            <button key={t.id} role="radio" aria-checked={sel} onClick={() => scegliTema(t.id)}
              style={{ display: "flex", alignItems: "center", gap: 16, width: "100%", minHeight: 64, padding: 0, background: "transparent", border: "none", borderBottom: `1px solid ${ui.hairline}`, cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
              <span aria-hidden="true" style={{ width: 34, height: 34, borderRadius: 999, background: t.accento, flexShrink: 0 }} />
              <span style={{ flex: 1, fontSize: 17, fontWeight: sel ? 600 : 450, color: ui.t1 }}>{t.nome}</span>
              {sel && <span style={{ fontSize: 15, color: ui.accent, fontWeight: 600 }}>In uso</span>}
            </button>
          );
        })}
      </div>
      <p style={{ ...testo, marginTop: 14 }}>Vale solo su questo telefono. Il verde di "fatto" e i colori dei muscoli non cambiano, e l'icona dell'app resta lime.</p>
    </>
  );
}

function Attrezzi() {
  const [a, setA] = useState(attrezzi);
  const tasto = sel => ({ minHeight: 48, borderRadius: 12, border: `1.5px solid ${sel ? ui.accent : "transparent"}`, background: ui.card2, color: sel ? ui.t1 : ui.t2, fontSize: 17, fontWeight: sel ? 600 : 450, cursor: "pointer", fontFamily: "inherit", fontVariantNumeric: "tabular-nums" });
  const disco = d => setA(cambiaAttrezzi({ dischi: a.dischi.includes(d) ? a.dischi.filter(x => x !== d) : [...a.dischi, d] }));
  return (
    <>
      <h2 style={{ ...titolo, margin: "0 0 12px" }}>Peso del bilanciere</h2>
      <div role="radiogroup" aria-label="Peso del bilanciere" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
        {BARRE.map(b => <button key={b} role="radio" aria-checked={a.barra === b} onClick={() => setA(cambiaAttrezzi({ barra: b }))} style={tasto(a.barra === b)}>{b} kg</button>)}
      </div>
      <h2 style={{ ...titolo, margin: "28px 0 4px" }}>Dischi che hai in palestra</h2>
      <p style={{ ...testo, margin: "0 0 12px" }}>Spegni quelli che non ci sono.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8 }}>
        {TUTTI_I_DISCHI.map(d => <button key={d} aria-pressed={a.dischi.includes(d)} aria-label={`Dischi da ${it(d)} kg`} onClick={() => disco(d)} style={tasto(a.dischi.includes(d))}>{it(d)}</button>)}
      </div>
      <p style={{ ...testo, marginTop: 14 }}>L'app li usa in "Riscaldamento e dischi", sotto ogni esercizio col bilanciere.</p>
    </>
  );
}

const PAGINE = { colore: "Colore dell'app", dati: "I tuoi dati", attrezzi: "Bilanciere e dischi", timer: "Timer e suoni" };

export function ImpostazioniView() {
  const { imposta, apriImpostazioni, chiudiImpostazioni, profile, setShowBackup, setBackupMsg, setRestoreConfirm } = useAppContext();
  const { pagina, torna } = imposta;
  if (PAGINE[pagina]) return (
    <PaginaInterna indietro={torna === "nutrizione" ? "Nutrizione" : torna === "dashboard" ? "Progressi" : "Impostazioni"} nome={PAGINE[pagina]} onIndietro={chiudiImpostazioni}>
      {pagina === "colore" && <Colore />}
      {pagina === "dati" && <DatiPersonali />}
      {pagina === "attrezzi" && <Attrezzi />}
      {pagina === "timer" && <><SuonoTimer /><InterruttoreRecupero /></>}
    </PaginaInterna>
  );
  const a = attrezzi(), usato = spazioUsato();
  const dati = [profile?.age > 0 && `${profile.age} anni`, profile?.weight > 0 && `${it(profile.weight)} kg`].filter(Boolean).join(", ");
  return (
    <>
      <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1, margin: "12px 0 14px" }}>Impostazioni</h1>
      <RigaPagina label={PAGINE.colore} valore={temaAttivo.nome} onClick={() => apriImpostazioni("colore")} />
      <RigaPagina label={PAGINE.dati} valore={dati || "da completare"} onClick={() => apriImpostazioni("dati")} />
      <RigaPagina label={PAGINE.attrezzi} valore={`${a.barra} kg`} onClick={() => apriImpostazioni("attrezzi")} />
      <RigaPagina label={PAGINE.timer} onClick={() => apriImpostazioni("timer")} />
      <RigaPagina label="Backup" onClick={() => { setShowBackup(true); setBackupMsg(null); setRestoreConfirm(null); }} ultima />

      <div style={{ ...card, padding: 16, marginTop: 24, minHeight: TAP_MIN }}>
        <div style={{ display: "flex", alignItems: "baseline", fontSize: 15, color: ui.t1 }}><span style={{ flex: 1 }}>Spazio usato</span><b>{usato < 1 ? "meno dell'1" : usato}%</b></div>
        <div aria-hidden="true" style={{ height: 6, borderRadius: 3, background: "rgba(255,255,255,0.08)", marginTop: 10, overflow: "hidden" }}><div style={{ width: `${Math.max(1, usato)}%`, height: "100%", borderRadius: 3, background: usato >= 80 ? "#F0883E" : ui.accent }} /></div>
        <p style={{ ...testo, margin: "10px 0 0" }}>{usato >= 80 ? "Sta finendo: salva una copia fuori dal telefono dal Backup." : "È la memoria che il browser dà all'app, copie comprese."}</p>
      </div>
      <p style={{ fontSize: 13, color: ui.t3, textAlign: "center", marginTop: 20 }}>S&C {window.__scVersione || ""}</p>
    </>
  );
}
