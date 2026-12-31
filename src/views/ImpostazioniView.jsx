// ─── IMPOSTAZIONI ─────────────────────────────────────────────────────────────
// Le scelte che si fanno poche volte: colore, dati personali, attrezzi, suoni, copie.
// Volume e recupero restano anche nel Timer: è lì che servono mentre ci si allena.
import { useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { PaginaInterna, RigaPagina, card, testo, titolo } from "../components/NutriBase.jsx";
import { DatiPersonali } from "../components/DatiPersonali.jsx";
import { SuonoTimer } from "../components/SuonoTimer.jsx";
import { CartellaCopie } from "../components/CartellaCopie.jsx";
import { InterruttoreRecupero } from "../components/Recupero.jsx";
import { attrezzi, cambiaAttrezzi, BARRE, TUTTI_I_DISCHI } from "../lib/attrezzi.js";
import { serieNuove, scegliSerieNuove, linguaNomi, scegliLinguaNomi, promemoria, scegliPromemoria, testo as testoScelto, scegliTesto } from "../lib/preferenze.js";
import { TEMI, temaAttivo, scegliTema, ricaricaSu } from "../lib/tema.js";
import { spazioUsato, spazioPerTipo } from "../lib/storage.js";
import { ui, TAP_MIN } from "../lib/tokens.js";

// "v136" serve agli aggiornamenti; a chi legge si mostra "1.36"
export const versioneLeggibile = v => { const n = Number(String(v || "").replace("v", "")); return n > 0 ? `${Math.floor(n / 100)}.${String(n % 100).padStart(2, "0")}` : ""; };
const it = n => String(n).replace(".", ",");

const tasto = sel => ({ minHeight: 48, padding: "0 6px", borderRadius: 12, border: `1.5px solid ${sel ? ui.accent : "transparent"}`, background: ui.card2, color: sel ? ui.t1 : ui.t2, fontSize: 17, fontWeight: sel ? 600 : 450, cursor: "pointer", fontFamily: "inherit", fontVariantNumeric: "tabular-nums" });
function Scelta({ nome, sotto, voci, valore, onScegli, sopra = 28 }) {
  return (
    <div role="radiogroup" aria-label={nome} style={{ marginTop: sopra }}>
      <h2 style={{ ...titolo, margin: "0 0 4px" }}>{nome}</h2>
      <p style={{ ...testo, margin: "0 0 12px" }}>{sotto}</p>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${voci.length > 4 ? 4 : voci.length}, minmax(0, 1fr))`, gap: 8 }}>
        {voci.map(([v, t], i) => (
          <button key={v} role="radio" aria-checked={v === valore} onClick={() => v !== valore && onScegli(v)}
            style={{ ...tasto(v === valore), ...(voci.length > 4 && i === 0 ? { gridColumn: "1 / -1" } : null) }}>{t}</button>
        ))}
      </div>
    </div>
  );
}

function Aspetto() {
  return (
    <>
      <Scelta nome="Grandezza del testo" sotto="Grande ingrandisce tutta l'app." sopra={0} valore={testoScelto()} voci={[["normale", "Normale"], ["grande", "Grande"]]}
        onScegli={v => { scegliTesto(v); ricaricaSu("aspetto"); }} />
      <h2 style={{ ...titolo, margin: "28px 0 4px" }}>Grafica dell'app</h2>
      <div role="radiogroup" aria-label="Grafica dell'app">
        {TEMI.map(t => {
          const sel = t.id === temaAttivo.id;
          return (
            <button key={t.id} role="radio" aria-checked={sel} onClick={() => scegliTema(t.id)}
              style={{ display: "flex", alignItems: "center", gap: 16, width: "100%", minHeight: 64, padding: 0, background: "transparent", border: "none", borderBottom: `1px solid ${ui.hairline}`, cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
              <span aria-hidden="true" style={{ width: 34, height: 34, borderRadius: "50%", background: t.neutri ? `linear-gradient(135deg, ${t.accento} 50%, ${t.neutri[t.chiaro ? 0 : 3][1]} 50%)` : t.accento, boxShadow: `inset 0 0 0 1px ${ui.hairline}`, flexShrink: 0 }} />
              <span style={{ flex: 1, fontSize: 17, fontWeight: sel ? 600 : 450, color: ui.t1 }}>{t.nome}{t.nota && <span style={{ display: "block", fontSize: 13, fontWeight: 450, color: ui.t2, marginTop: 1 }}>{t.nota}</span>}</span>
              {sel && <span style={{ fontSize: 15, color: ui.accent, fontWeight: 600 }}>In uso</span>}
            </button>
          );
        })}
      </div>
      <p style={{ ...testo, marginTop: 14 }}>Vale solo su questo telefono. Il verde di "fatto" e i colori dei muscoli restano quelli, e l'icona dell'app resta lime.</p>
    </>
  );
}

function Allenamento() {
  const [a, setA] = useState(attrezzi), [quante, setQuante] = useState(serieNuove);
  const disco = d => setA(cambiaAttrezzi({ dischi: a.dischi.includes(d) ? a.dischi.filter(x => x !== d) : [...a.dischi, d] }));
  return (
    <>
      <Scelta nome="Quando aggiungi un esercizio" sotto="Quante serie trovi già pronte." sopra={0} valore={quante}
        voci={[["ultima", "Come l'ultima volta"], [1, "1"], [3, "3"], [4, "4"], [5, "5"]]} onScegli={v => { scegliSerieNuove(v); setQuante(v); }} />
      <Scelta nome="Nomi degli esercizi" sotto="Cambia solo come li leggi: lo storico resta lo stesso." valore={linguaNomi} voci={[["en", "Inglese"], ["it", "Italiano"]]}
        onScegli={v => { scegliLinguaNomi(v); ricaricaSu("allenamento"); }} />
      <Scelta nome="Peso del bilanciere" sotto={'Serve a "Riscaldamento e dischi".'} valore={a.barra} voci={BARRE.map(b => [b, `${b} kg`])} onScegli={b => setA(cambiaAttrezzi({ barra: b }))} />
      <h2 style={{ ...titolo, margin: "28px 0 4px" }}>Dischi che hai in palestra</h2>
      <p style={{ ...testo, margin: "0 0 12px" }}>Spegni quelli che non ci sono.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8 }}>
        {TUTTI_I_DISCHI.map(d => <button key={d} aria-pressed={a.dischi.includes(d)} aria-label={`Dischi da ${it(d)} kg`} onClick={() => disco(d)} style={tasto(a.dischi.includes(d))}>{it(d)}</button>)}
      </div>
    </>
  );
}

function Copie({ onTutti }) {
  const [ogni, setOgni] = useState(promemoria);
  return (
    <>
      <div style={{ borderBottom: `1px solid ${ui.hairline}` }}><RigaPagina label="Backup e ripristino" onClick={onTutti} ultima /></div>
      <Scelta nome="Promemoria" sotto="Ogni quanto ricordarti di mandare una copia fuori dal telefono." valore={ogni} voci={[[7, "7 giorni"], [14, "14 giorni"]]} onScegli={v => { scegliPromemoria(v); setOgni(v); }} />
      <CartellaCopie />
      <p style={{ ...testo, marginTop: 14 }}>La cartella ti salva se cancelli i dati di Chrome, non se perdi il telefono. Per quello serve la copia fuori: Drive, email o WhatsApp.</p>
    </>
  );
}

const CREDITI = [
  ["Open Food Facts", "I dati dei prodotti quando leggi un codice a barre. Li inseriscono i volontari e sono aperti a tutti, con licenza ODbL.", "https://world.openfoodfacts.org", "openfoodfacts.org"],
  ["OpenPowerlifting", "I risultati di gara da cui calcoliamo i livelli di forza. Sono di pubblico dominio.", "https://www.openpowerlifting.org", "openpowerlifting.org"],
  ["Oswald", "Il carattere dei numeri grandi. Licenza SIL Open Font.", "https://github.com/googlefonts/OswaldFont", "Il progetto"],
  ["Feather e Lucide", "Lo stile e parte dei disegni delle icone. Licenze MIT e ISC.", "https://lucide.dev", "lucide.dev"],
  ["React", "Quello che fa funzionare le schermate. Licenza MIT.", "https://react.dev", "react.dev"],
];
function Crediti() {
  const link = { display: "inline-flex", alignItems: "center", minHeight: TAP_MIN, fontSize: 15, fontWeight: 600, color: ui.accent, textDecoration: "none" };
  return (
    <>
      <p style={{ ...testo, margin: "0 0 8px" }}>S&C usa il lavoro di altre persone, messo a disposizione gratis.</p>
      {CREDITI.map(([nome, cosa, url, dove]) => (
        <div key={nome} style={{ padding: "14px 0 4px", borderTop: `1px solid ${ui.hairline}` }}>
          <h2 style={{ ...titolo, margin: "0 0 4px" }}>{nome}</h2>
          <p style={{ ...testo, margin: 0 }}>{cosa}</p>
          <a href={url} target="_blank" rel="noreferrer" style={link}>{dove} ›</a>
        </div>
      ))}
      <div style={{ paddingTop: 8, borderTop: `1px solid ${ui.hairline}` }}>
        <a href="./licenze.txt" target="_blank" rel="noreferrer" style={link}>Testo completo delle licenze ›</a>
        <p style={{ ...testo, margin: "4px 0 0" }}>I nomi di allenamenti e marchi citati nell'app sono dei rispettivi proprietari. S&C non è collegata a nessuno di loro.</p>
      </div>
    </>
  );
}

const PAGINE = { aspetto: "Aspetto", dati: "I tuoi dati", allenamento: "Allenamento", timer: "Timer e suoni", copie: "Backup", crediti: "Crediti e licenze" };

export function ImpostazioniView() {
  const { imposta, apriImpostazioni, chiudiImpostazioni, profile, setShowBackup, setBackupMsg, setRestoreConfirm } = useAppContext();
  const { pagina, torna } = imposta;
  if (PAGINE[pagina]) return (
    <PaginaInterna indietro={torna === "nutrizione" ? "Nutrizione" : torna === "dashboard" ? "Progressi" : "Impostazioni"} nome={PAGINE[pagina]} onIndietro={chiudiImpostazioni}>
      {pagina === "aspetto" && <Aspetto />}
      {pagina === "crediti" && <Crediti />}
      {pagina === "dati" && <DatiPersonali />}
      {pagina === "allenamento" && <Allenamento />}
      {pagina === "copie" && <Copie onTutti={() => { setShowBackup(true); setBackupMsg(null); setRestoreConfirm(null); }} />}
      {pagina === "timer" && <><SuonoTimer /><InterruttoreRecupero /></>}
    </PaginaInterna>
  );
  const usato = spazioUsato();
  const dati = [profile?.age > 0 && `${profile.age} anni`, profile?.weight > 0 && `${it(profile.weight)} kg`].filter(Boolean).join(", ");
  return (
    <>
      <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1, margin: "12px 0 14px" }}>Impostazioni</h1>
      <RigaPagina label={PAGINE.aspetto} valore="colore, testo" onClick={() => apriImpostazioni("aspetto")} />
      <RigaPagina label={PAGINE.dati} valore={dati || "da completare"} onClick={() => apriImpostazioni("dati")} />
      <RigaPagina label={PAGINE.allenamento} valore="serie, nomi, dischi" onClick={() => apriImpostazioni("allenamento")} />
      <RigaPagina label={PAGINE.timer} onClick={() => apriImpostazioni("timer")} />
      <RigaPagina label={PAGINE.copie} valore={`ogni ${promemoria()} giorni`} onClick={() => apriImpostazioni("copie")} />
      <RigaPagina label={PAGINE.crediti} onClick={() => apriImpostazioni("crediti")} ultima />

      <div style={{ ...card, padding: 16, marginTop: 24, minHeight: TAP_MIN }}>
        <div style={{ display: "flex", alignItems: "baseline", fontSize: 15, color: ui.t1 }}><span style={{ flex: 1 }}>Spazio usato</span><b>{usato < 1 ? "meno dell'1" : usato}%</b></div>
        <div aria-hidden="true" style={{ height: 6, borderRadius: 3, background: "rgba(255,255,255,0.08)", marginTop: 10, overflow: "hidden" }}><div style={{ width: `${Math.max(1, usato)}%`, height: "100%", borderRadius: 3, background: usato >= 80 ? "#F0883E" : ui.accent }} /></div>
        <div style={{ marginTop: 10 }}>{spazioPerTipo().map(x => (
          <div key={x.nome} style={{ display: "flex", fontSize: 15, lineHeight: 1.7, color: ui.t2, fontVariantNumeric: "tabular-nums" }}><span style={{ flex: 1 }}>{x.nome}</span>{it(x.pct)}%</div>
        ))}</div>
        <p style={{ ...testo, margin: "10px 0 0" }}>{usato >= 80 ? "Sta finendo: salva una copia fuori dal telefono dal Backup." : "È la memoria che il browser dà all'app."}</p>
      </div>
      <p style={{ fontSize: 13, color: ui.t3, textAlign: "center", marginTop: 20 }}>S&C {versioneLeggibile(window.__scVersione)}</p>
    </>
  );
}
