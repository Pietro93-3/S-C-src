// ─── NUTRIZIONE ───────────────────────────────────────────────────────────────
// Diario dei pasti, obiettivi calorici, libreria di alimenti e ricette,
// storico e analisi. Nessun database di alimenti precaricato: i cibi li
// inserisci tu e diventano riutilizzabili. Tutto offline, in localStorage.
import { useState, useMemo } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { IconPlus, IconClose, IconChevron, IconBarcode } from "../components/icons.jsx";
import { BarcodeScanner, ProdottoTrovato } from "../components/BarcodeScanner.jsx";
import { RicettaModal } from "../components/NutriCibi.jsx";
import { PesoTab } from "../components/NutriPeso.jsx";
import { BilancioTab } from "../components/NutriBilancio.jsx";
import { ObiettivoProgressoTab } from "../components/NutriObiettivo.jsx";
import { StrategiaTab } from "../components/NutriStrategia.jsx";
import { suggerimentoCalorie } from "../lib/tdeeAdattivo.js";
import { stimaAdattiva } from "../lib/tdeeAdattivo.js";
import { AnalisiTab } from "../components/NutriAnalisi.jsx";
import { DispendioTab } from "../components/NutriDispendio.jsx";
import { FaseNutrizionale } from "../components/NutriFasi.jsx";
import { CampiMicro, RiepilogoMicro } from "../components/NutriMicro.jsx";
import { totaliMicro } from "../lib/micronutrienti.js";
import { SwipeGiorni } from "../components/SwipeGiorni.jsx";
import {
  LIVELLI_ATTIVITA, OBIETTIVI_PESO, PASTI_DEFAULT, KCAL_G,
  metabolismoBasale, fabbisogno, macroConsigliati, ripartizione, totaliVoci, r0, r1,
  fabbisognoReale, totaliRicetta, riscalaVoce, numeroQta, unitaQta, qtaScalabile,
  rimanentiPerPasto, shiftKey,
} from "../lib/nutrizione.js";
import { ui, radiusUi, spaceUi, typeUi } from "../lib/tokens.js";
import { RiepilogoGiorno } from "../components/NutriRiepilogo.jsx";
import { BarraGiorni } from "../components/NutriBarraGiorni.jsx";
import { CardOpzione, AzioneFissa, ImpattoObiettivi } from "../components/NutriPrimitive.jsx";
import { useSwipeOrizzontale, scorriScheda } from "../components/useSwipeOrizzontale.js";
import { CalendarioScelta } from "../components/CalendarioScelta.jsx";
import { NutriGrassoCorporeo } from "../components/NutriGrassoCorporeo.jsx";
import { ritmoConsigliato } from "../lib/ritmoGrasso.js";
import { NutriObiettivoPeso } from "../components/NutriObiettivoPeso.jsx";

// Macro: le tinte sono quelle verificate per il daltonismo (blu/teal/arancio),
// non piu' blu/viola/arancio — blu e viola collassano sotto deuteranopia.
const C_CARB = "#10A183", C_PROT = "#5B8DFF", C_GRAS = "#D9713C", LIME = "#CFEF32";
// Card senza bordo: la separazione la fa il salto di superficie.
const card = { background: ui.card, borderRadius: radiusUi.card };
const field = { background: ui.inset, border: `1px solid ${ui.hairline}`, borderRadius: radiusUi.chip, color: ui.t1, fontSize: 16, padding: "11px 12px", fontFamily: "inherit", boxSizing: "border-box", width: "100%" };
const lbl = { ...typeUi.meta, color: ui.t3, marginBottom: 6 };

// Riga di un macro: nome a sinistra, valore a destra, traccia sottile sotto.
// Prima erano tre colonne strette con numeri colorati da 17 px: i tre valori
// competevano fra loro e col totale delle calorie. In riga si leggono in
// sequenza, e il colore resta solo sulla traccia — dove serve a distinguere,
// non a gridare.
function MacroBar({ label, val, target, colore }) {
  const pct = target > 0 ? Math.min(100, (val / target) * 100) : 0;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={{ fontSize: 14, color: ui.t2, fontWeight: 450 }}>{label}</span>
        <span style={{ fontSize: 14.5, color: ui.t1, fontWeight: 550, fontVariantNumeric: "tabular-nums" }}>
          {r0(val)}
          {/* Senza obiettivo il "/0" sarebbe fuorviante: si mostra solo il valore */}
          {target > 0 && <span style={{ color: ui.t4, fontWeight: 400, fontSize: 12.5 }}> / {r0(target)} g</span>}
        </span>
      </div>
      <div style={{ height: 2, background: "rgba(255,255,255,.07)", borderRadius: 999, overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: colore, borderRadius: 999, transition: "width .4s cubic-bezier(.2,0,0,1)" }} />
      </div>
    </div>
  );
}

// Anello della ripartizione dei macro
function Anello({ carb, prot, gras, size = 150 }) {
  const rip = ripartizione({ carb, prot, gras });
  const R = 42, C = 2 * Math.PI * R;
  const seg = p => (p / 100) * C;
  const dCarb = seg(rip.carb), dProt = seg(rip.prot), dGras = seg(rip.gras);
  return (
    <>
      <svg width={size} height={size} viewBox="0 0 120 120" style={{ display: "block", margin: "8px auto 0" }}>
        <circle cx="60" cy="60" r={R} fill="none" stroke="#1f1f22" strokeWidth="15" />
        <circle cx="60" cy="60" r={R} fill="none" stroke={C_CARB} strokeWidth="15" strokeDasharray={`${dCarb} ${C - dCarb}`} transform="rotate(-90 60 60)" />
        <circle cx="60" cy="60" r={R} fill="none" stroke={C_PROT} strokeWidth="15" strokeDasharray={`${dProt} ${C - dProt}`} strokeDashoffset={-dCarb} transform="rotate(-90 60 60)" />
        <circle cx="60" cy="60" r={R} fill="none" stroke={C_GRAS} strokeWidth="15" strokeDasharray={`${dGras} ${C - dGras}`} strokeDashoffset={-(dCarb + dProt)} transform="rotate(-90 60 60)" />
      </svg>
      <div style={{ display: "flex", justifyContent: "center", gap: 12, fontSize: 12, color: "#71717A", marginTop: 4 }}>
        <span><span style={{ color: C_CARB }}>●</span> {rip.carb}%</span>
        <span><span style={{ color: C_PROT }}>●</span> {rip.prot}%</span>
        <span><span style={{ color: C_GRAS }}>●</span> {rip.gras}%</span>
      </div>
    </>
  );
}

// Modal di inserimento alimento
function AddFoodModal({ pasto, myFoods, recipes = [], onAdd, onClose, onRemoveMyFood, onSalvaRicetta, targetKcal = 0, targetMacro = {} }) {
  const [f, setF] = useState({ nome: "", qta: "", kcal: "", carb: "", prot: "", gras: "" });
  const [salva, setSalva] = useState(true);
  const [scanner, setScanner] = useState(false);
  const [trovato, setTrovato] = useState(null);
  const [cerca, setCerca] = useState("");
  const [ricetta, setRicetta] = useState(null);   // {} = nuova, oggetto = modifica
  // Con la libreria che cresce, scorrere l'elenco diventa più lento del cercare
  const myFiltrati = useMemo(() => {
    const q = cerca.trim().toLowerCase();
    return q ? myFoods.filter(f => f.nome.toLowerCase().includes(q)) : myFoods;
  }, [myFoods, cerca]);
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const valido = f.nome.trim() && Number(f.kcal) > 0;
  const usaSalvato = (mf) => { onAdd({ ...mf, pasto }, false); onClose(); };

  if (scanner) {
    return <BarcodeScanner onClose={() => setScanner(false)}
      onProdotto={(prod, daCache) => { setScanner(false); setTrovato({ prod, daCache }); }} />;
  }
  if (trovato) {
    return <ProdottoTrovato prodotto={trovato.prod} daCache={trovato.daCache}
      onAnnulla={() => setTrovato(null)}
      onConferma={(voce) => { onAdd({ ...voce, pasto }, true); onClose(); }} />;
  }
  if (ricetta) {
    return <RicettaModal iniziale={ricetta.id ? ricetta : null} myFoods={myFoods}
      onSalva={r => { onSalvaRicetta(r); setRicetta(null); }}
      onClose={() => setRicetta(null)} />;
  }

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.72)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 1000 }}>
      <div onClick={e => e.stopPropagation()} style={{
        background: ui.bg, borderRadius: `${radiusUi.card}px ${radiusUi.card}px 0 0`,
        width: "100%", maxWidth: 480, height: "92vh", boxSizing: "border-box",
        display: "flex", flexDirection: "column", overflow: "hidden",
      }}>
        {/* Intestazione ferma: la maniglia, il pasto e la chiusura restano
            raggiungibili mentre il contenuto scorre. */}
        <div style={{ padding: "10px 20px 14px", flexShrink: 0 }}>
          <div style={{ width: 36, height: 4, borderRadius: 999, background: "rgba(255,255,255,.14)", margin: "0 auto 16px" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button onClick={onClose} aria-label="Chiudi"
              style={{ width: 34, height: 34, borderRadius: 999, border: "none", background: ui.card2, color: ui.t2, cursor: "pointer", display: "grid", placeItems: "center", flexShrink: 0 }}>
              <IconClose size={17} />
            </button>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ ...typeUi.meta, color: ui.t3 }}>Aggiungi a</div>
              <div style={{ fontSize: 19, fontWeight: 650, color: ui.t1, letterSpacing: "-0.02em", lineHeight: 1.15 }}>{pasto}</div>
            </div>
            <button onClick={() => setScanner(true)} aria-label="Scansiona codice a barre"
              style={{ width: 38, height: 38, borderRadius: 999, border: "none", background: ui.card2, color: ui.t1, cursor: "pointer", display: "grid", placeItems: "center", flexShrink: 0 }}>
              <IconBarcode size={19} />
            </button>
          </div>
        </div>

        {/* Contenuto scorrevole */}
        <div style={{ flex: 1, overflowY: "auto", padding: "0 20px", WebkitOverflowScrolling: "touch" }}>

        {/* Le ricette si creano e si modificano da qui: stavano nella scheda
            Cibi, che non esiste più. Il posto giusto è dove le usi. */}
        <div style={{ marginBottom: spaceUi.block }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <span style={{ ...typeUi.section, color: ui.t1, flex: 1 }}>Le tue ricette</span>
            <button onClick={() => setRicetta({})}
              style={{ background: ui.card2, border: "none", borderRadius: radiusUi.pill, color: ui.t1, fontSize: 12.5, fontWeight: 550, padding: "7px 14px", cursor: "pointer", fontFamily: "inherit" }}>
              + Nuova
            </button>
          </div>
          {recipes.length === 0 && (
            <div style={{ ...typeUi.meta, color: ui.t3, marginBottom: 8 }}>
              Una ricetta è un insieme di ingredienti diviso in porzioni: la aggiungi al diario una porzione per volta.
            </div>
          )}
          {recipes.map(r => {
              const p = totaliRicetta(r).perPorzione;
              return (
                <div key={r.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "13px 15px", marginBottom: 7, background: ui.card, borderRadius: radiusUi.tight }}>
                  <button onClick={() => { onAdd({ nome: r.nome, qta: "1 porzione", ...p, pasto }, false); onClose(); }}
                    style={{ flex: 1, minWidth: 0, background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left", padding: 0 }}>
                    <div style={{ fontSize: 14, color: ui.t1, fontWeight: 500 }}>{r.nome}</div>
                    <div style={{ ...typeUi.meta, color: ui.t4, marginTop: 3, fontVariantNumeric: "tabular-nums" }}>
                      una porzione · P {r1(p.prot)} · C {r1(p.carb)} · G {r1(p.gras)}
                    </div>
                  </button>
                  <span style={{ fontSize: 16, fontWeight: 600, color: ui.t1, fontVariantNumeric: "tabular-nums" }}>{r0(p.kcal)}</span>
                  <button onClick={() => setRicetta(r)} aria-label={`Modifica ${r.nome}`}
                    style={{ background: "transparent", border: "none", color: ui.t3, fontSize: 15, cursor: "pointer", padding: "2px 4px", flexShrink: 0 }}>✎</button>
                </div>
              );
            })}
        </div>

        {myFoods.length > 0 && (
          <div style={{ marginBottom: spaceUi.block }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <span style={{ ...typeUi.section, color: ui.t1, flex: 1 }}>I tuoi alimenti</span>
              {myFoods.length > 5 && (
                <input value={cerca} onChange={e => setCerca(e.target.value)} placeholder="cerca…"
                  style={{ ...field, width: 130, fontSize: 13, padding: "8px 12px" }} />
              )}
            </div>
            {cerca && !myFiltrati.length && (
              <div style={{ ...typeUi.meta, color: ui.t3, padding: "8px 0" }}>Nessun alimento con questo nome.</div>
            )}
            {myFiltrati.map(mf => (
              <div key={mf.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "13px 15px", marginBottom: 7, background: ui.card, borderRadius: radiusUi.tight }}>
                <button onClick={() => usaSalvato(mf)} style={{ flex: 1, minWidth: 0, textAlign: "left", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", padding: 0 }}>
                  <div style={{ fontSize: 14, color: ui.t1, fontWeight: 500 }}>{mf.nome}</div>
                  <div style={{ ...typeUi.meta, color: ui.t4, marginTop: 3, fontVariantNumeric: "tabular-nums" }}>
                    {mf.qta ? `${mf.qta} · ` : ""}P {r1(mf.prot)} · C {r1(mf.carb)} · G {r1(mf.gras)}
                  </div>
                </button>
                <span style={{ fontSize: 16, fontWeight: 600, color: ui.t1, fontVariantNumeric: "tabular-nums" }}>{r0(mf.kcal)}</span>
                <button onClick={() => onRemoveMyFood(mf.id)} aria-label="Elimina"
                  style={{ background: "transparent", border: "none", color: ui.t4, fontSize: 17, cursor: "pointer", padding: "2px 4px", lineHeight: 1, flexShrink: 0 }}>×</button>
              </div>
            ))}
          </div>
        )}

        <div style={{ ...typeUi.section, color: ui.t1, marginBottom: 12 }}>Nuovo alimento</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
          <div style={{ flex: 2 }}><div style={lbl}>Nome</div>
            <input value={f.nome} onChange={e => set("nome", e.target.value)} placeholder="Petto di pollo" style={field} /></div>
          <div style={{ flex: 1 }}><div style={lbl}>Quantità</div>
            <input value={f.qta} onChange={e => set("qta", e.target.value)} placeholder="150 g" style={field} /></div>
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
          <div style={{ flex: 1 }}><div style={lbl}>Kcal</div>
            <input type="number" inputMode="decimal" value={f.kcal} onChange={e => set("kcal", e.target.value)} placeholder="165" style={field} /></div>
          <div style={{ flex: 1 }}><div style={{ ...lbl, color: C_CARB }}>Carb g</div>
            <input type="number" inputMode="decimal" value={f.carb} onChange={e => set("carb", e.target.value)} placeholder="0" style={field} /></div>
          <div style={{ flex: 1 }}><div style={{ ...lbl, color: C_PROT }}>Prot g</div>
            <input type="number" inputMode="decimal" value={f.prot} onChange={e => set("prot", e.target.value)} placeholder="31" style={field} /></div>
          <div style={{ flex: 1 }}><div style={{ ...lbl, color: C_GRAS }}>Gras g</div>
            <input type="number" inputMode="decimal" value={f.gras} onChange={e => set("gras", e.target.value)} placeholder="3.6" style={field} /></div>
        </div>

        <CampiMicro valori={f} onChange={(k, v) => set(k, v)} />

        {/* Quanto pesa questo alimento sulla giornata. Compare solo quando i
            numeri ci sono: un anello a zero non informa, occupa. */}
        {valido && (
          <div style={{ marginTop: spaceUi.block }}>
            <ImpattoObiettivi voce={f} targetKcal={targetKcal} targetMacro={targetMacro} />
          </div>
        )}

        <label style={{ display: "flex", alignItems: "center", gap: 10, margin: "4px 0 20px", cursor: "pointer" }}>
          <input type="checkbox" checked={salva} onChange={e => setSalva(e.target.checked)}
            style={{ width: 18, height: 18, accentColor: LIME, flexShrink: 0 }} />
          <span style={{ ...typeUi.label, color: ui.t2 }}>Salva tra i miei alimenti, così lo riusi</span>
        </label>

        </div>{/* fine contenuto scorrevole */}

        {/* Azione ancorata: resta nella zona del pollice anche con la tastiera
            aperta e l'elenco lungo. */}
        <div style={{ flexShrink: 0, padding: "14px 20px calc(16px + env(safe-area-inset-bottom, 0px))", background: ui.bg, borderTop: `1px solid ${ui.hairline}` }}>
          <button onClick={() => { if (valido) { onAdd({ ...f, pasto }, salva); onClose(); } }} disabled={!valido}
            style={{
              width: "100%", height: 52, borderRadius: radiusUi.tight, border: "none",
              background: valido ? LIME : ui.card2, color: valido ? "#0B0C0D" : ui.t4,
              fontWeight: 650, fontSize: 16, cursor: valido ? "pointer" : "default", fontFamily: "inherit",
              transition: "background 180ms ease-out",
            }}>
            {valido ? `Aggiungi · ${r0(f.kcal)} kcal` : "Aggiungi"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Storico ─────────────────────────────────────────────────────────────────
// Inserimento rapido dei dati passati: per i giorni già trascorsi non serve il
// dettaglio dei pasti, bastano il totale delle kcal e il peso. Si compila una
// riga e la data avanza da sola al giorno precedente, così si risale indietro
// senza toccare il selettore ogni volta.
const shift = (k, n) => { const d = new Date(k + "T00:00:00"); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const etichettaGiorno = k => { const d=new Date(k+"T00:00:00"); const oggi=new Date(); oggi.setHours(0,0,0,0); const diff=Math.round((oggi-d)/86400000); if(diff===1) return "Ieri"; return d.toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"}); };
// "MERCOLEDÌ, 5 AGOSTO" — l'intestazione la mostra in maiuscoletto spaziato.
const dataEstesa = k => {
  const d = new Date(k + "T00:00:00");
  const g = d.toLocaleDateString("it-IT", { weekday: "long" });
  const r = d.toLocaleDateString("it-IT", { day: "numeric", month: "long" });
  return `${g}, ${r}`;
};
const dataIt = k => { const d = new Date(k + "T00:00:00"); return d.toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" }); };

// ── MISURE DEL MATTINO ────────────────────────────────────────────────────────
// Peso e girovita si registrano una volta al giorno, appena svegli, e finora
// stavano in fondo a Progressi › Storico: tre livelli sotto, per il gesto più
// frequente dell'app. Qui stanno in cima al giorno, dove si arriva comunque per
// segnare i pasti. Una volta compilati si richiudono in una riga sola: hanno
// fatto il loro lavoro e non devono più occupare spazio.
function MisureGiorno({ dkey, oggi, bwLog, waistLog, logBw, logVita }) {
  const pesoSalvato = bwLog?.[dkey]?.kg ?? null;
  const vitaSalvata = waistLog?.[dkey]?.cm ?? null;
  const completo = pesoSalvato != null && vitaSalvata != null;

  const [aperto, setAperto] = useState(false);
  const [kg, setKg] = useState("");
  const [cm, setCm] = useState("");
  const [ultimoGiorno, setUltimoGiorno] = useState(dkey);

  // Cambiando giorno (anche con lo swipe) i campi mostrano quel giorno, non il
  // precedente rimasto in memoria.
  if (ultimoGiorno !== dkey) {
    setUltimoGiorno(dkey);
    setKg(pesoSalvato != null ? String(pesoSalvato) : "");
    setCm(vitaSalvata != null ? String(vitaSalvata) : "");
    setAperto(false);
  }

  const salva = () => {
    if (kg !== "" && Number(kg) > 0) logBw(dkey, kg);
    if (cm !== "" && Number(cm) > 0) logVita?.(dkey, cm);
    setAperto(false);
  };

  const etichetta = dkey === oggi ? "Stamattina" : "Misure del giorno";

  // Già registrate e nessuna modifica in corso: una riga discreta.
  if (completo && !aperto) {
    return (
      <button onClick={() => { setKg(String(pesoSalvato)); setCm(String(vitaSalvata)); setAperto(true); }}
        style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", background: "transparent",
          border: "none", borderRadius: radiusUi.chip, padding: "10px 2px", marginBottom: spaceUi.gap,
          cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
        <span style={{ ...typeUi.meta, color: ui.t3 }}>{etichetta}</span>
        <span style={{ fontSize: 14, color: ui.t1, fontVariantNumeric: "tabular-nums", fontWeight: 500 }}>{pesoSalvato} kg</span>
        <span style={{ fontSize: 14, color: ui.t1, fontVariantNumeric: "tabular-nums", fontWeight: 500 }}>{vitaSalvata} cm</span>
        <span style={{ marginLeft: "auto", fontSize: 12, color: ui.green }}>✓</span>
      </button>
    );
  }

  const manca = pesoSalvato == null && vitaSalvata == null ? "peso e girovita"
    : pesoSalvato == null ? "il peso" : "il girovita";

  return (
    // Primo blocco della schermata: se resta nel vecchio registro, Nutrizione
    // sembra non essere cambiata anche quando tutto il resto lo è.
    <div style={{ ...card, padding: spaceUi.card, marginBottom: spaceUi.gap }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: spaceUi.row }}>
        <span style={{ ...typeUi.section, color: ui.t1 }}>{etichetta}</span>
        {!aperto && <span style={{ ...typeUi.meta, color: ui.t3 }}>manca {manca}</span>}
      </div>
      <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
        <div style={{ flex: 1 }}>
          <div style={lbl}>Peso (kg)</div>
          <input type="number" inputMode="decimal" step="0.1" value={kg} placeholder={pesoSalvato != null ? String(pesoSalvato) : "73.4"}
            onChange={e => setKg(e.target.value)} onKeyDown={e => e.key === "Enter" && salva()} style={field} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={lbl}>Girovita (cm)</div>
          <input type="number" inputMode="decimal" step="0.5" value={cm} placeholder={vitaSalvata != null ? String(vitaSalvata) : "82"}
            onChange={e => setCm(e.target.value)} onKeyDown={e => e.key === "Enter" && salva()} style={field} />
        </div>
        <button onClick={salva} disabled={kg === "" && cm === ""}
          style={{ background: (kg === "" && cm === "") ? ui.card2 : LIME, color: (kg === "" && cm === "") ? ui.t4 : "#0B0C0D",
            border: "none", borderRadius: radiusUi.chip, padding: "0 18px", fontWeight: 650, fontSize: 13.5,
            cursor: (kg === "" && cm === "") ? "default" : "pointer", fontFamily: "inherit", height: 44 }}>
          Salva
        </button>
      </div>
    </div>
  );
}

 

// Modifica della quantità di una voce già registrata: i valori si riscalano in
// proporzione mentre scrivi, così vedi il risultato prima di confermare.
function EditQtaModal({ voce, onSalva, onClose }) {
  const [q, setQ] = useState(() => String(numeroQta(voce.qta) || ""));
  const unita = unitaQta(voce.qta);
  const nuovaQta = `${q}${unita ? " " + unita : ""}`;
  const anteprima = riscalaVoce(voce, nuovaQta);
  const valido = numeroQta(q) > 0;

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 1000 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#141416", borderRadius: "16px 16px 0 0", padding: 18, width: "100%", maxWidth: 480, border: "1px solid #3A3A40", boxSizing: "border-box" }}>
        <div style={{ display: "flex", alignItems: "center", marginBottom: 4 }}>
          <span style={{ color: "#fff", fontSize: 16, fontWeight: 800, flex: 1 }}>{voce.nome}</span>
          <button onClick={onClose} aria-label="Chiudi" style={{ background: "transparent", border: "none", color: "#71717A", cursor: "pointer", padding: 0, display: "flex" }}><IconClose size={20} /></button>
        </div>
        <div style={{ fontSize: 12.5, color: "#71717A", marginBottom: 14 }}>Registrato con {voce.qta}</div>

        <div style={lbl}>Quantità{unita ? ` (${unita})` : ""}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button onClick={() => setQ(String(Math.max(0, (numeroQta(q) || 0) - 10)))} aria-label="Diminuisci"
            style={{ background: "#0A0A0B", border: "1px solid #3A3A40", borderRadius: 8, color: "#A1A1AA", width: 40, height: 40, fontSize: 18, cursor: "pointer", fontFamily: "inherit" }}>−</button>
          <input type="number" inputMode="decimal" value={q} onChange={e => setQ(e.target.value)} autoFocus
            style={{ ...field, flex: 1, textAlign: "center", fontFamily: "var(--font-display)", fontSize: 22 }} />
          <button onClick={() => setQ(String((numeroQta(q) || 0) + 10))} aria-label="Aumenta"
            style={{ background: "#0A0A0B", border: "1px solid #3A3A40", borderRadius: 8, color: "#A1A1AA", width: 40, height: 40, fontSize: 18, cursor: "pointer", fontFamily: "inherit" }}>+</button>
        </div>

        <div style={{ background: "#0A0A0B", borderRadius: 12, padding: 12, marginTop: 14, display: "flex", alignItems: "center", gap: 10 }}>
          <div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 30, color: LIME, lineHeight: 1 }}>{r0(anteprima.kcal)}</div>
            <div style={{ fontSize: 11.5, color: "#71717A" }}>kcal</div>
          </div>
          <div style={{ display: "flex", gap: 12, marginLeft: "auto", textAlign: "right" }}>
            {[["C", anteprima.carb, C_CARB], ["P", anteprima.prot, C_PROT], ["G", anteprima.gras, C_GRAS]].map(([k, val, c]) => (
              <div key={k}>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 17, color: c }}>{r1(val)}</div>
                <div style={{ fontSize: 11.5, color: "#71717A" }}>{k}</div>
              </div>
            ))}
          </div>
        </div>

        <button onClick={() => valido && onSalva(nuovaQta)} disabled={!valido}
          style={{ width: "100%", marginTop: 14, background: valido ? LIME : "#222226", color: valido ? "#1a1a00" : "#555", border: "none", borderRadius: 10, padding: "13px", fontWeight: 800, fontSize: 14, cursor: valido ? "pointer" : "default", fontFamily: "inherit" }}>
          Salva
        </button>
      </div>
    </div>
  );
}

// Totale di un giorno passato senza dettagliare i pasti. Non sostituisce il
// diario: lo evita, quando ricostruire i pasti di mercoledì scorso costa più
// di quanto valga.
function RiepilogoVeloce({ dkey, valore, onSalva }) {
  const [kcal, setKcal] = useState(String(valore ?? ""));
  const [ultimo, setUltimo] = useState(dkey);
  if (ultimo !== dkey) { setUltimo(dkey); setKcal(String(valore ?? "")); }
  const cambiato = String(valore ?? "") !== kcal.trim();

  return (
    <div style={{ ...card, padding: spaceUi.card, marginBottom: spaceUi.gap }}>
      <div style={{ ...typeUi.section, color: ui.t1, marginBottom: 6 }}>Solo il totale</div>
      <div style={{ ...typeUi.meta, color: ui.t3, marginBottom: 14 }}>
        Se non vuoi ricostruire i pasti di questo giorno, scrivi le calorie e basta.
      </div>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <input type="number" inputMode="numeric" value={kcal} placeholder="2100"
          onChange={e => setKcal(e.target.value)}
          style={{ ...field, flex: 1 }} />
        <button onClick={() => { onSalva(Number(kcal) || 0); }} disabled={!cambiato}
          style={{
            height: 44, padding: "0 20px", borderRadius: radiusUi.chip, border: "none",
            background: cambiato ? ui.accent : ui.card2, color: cambiato ? "#0B0C0D" : ui.t4,
            fontWeight: 650, fontSize: 14, cursor: cambiato ? "pointer" : "default", fontFamily: "inherit",
          }}>
          Salva
        </button>
      </div>
    </div>
  );
}

// ─── Vista principale ────────────────────────────────────────────────────────
export function NutritionView() {
  const { setView, profile, setProfile, todayKeyNow, selectedDay, foodLog, myFoods, nutriGoals, setNutriGoals, addFood, removeFood, removeMyFood, sessions, bwLog, logBw, setRiepilogoGiorno, updateFoodQta,
    updateMyFood, addMyFood, recipes, saveRecipe, removeRecipe, waistLog, logVita, copiaGiornoCibo } = useAppContext();
  // "cibi" non esiste più: chi ce l'aveva salvata in localStorage finirebbe su
  // Obiettivi senza capire perché.
  const [tab, setTab] = useState(() => {
    // "cibi" e "oggi" non esistono più: chi le aveva salvate finirebbe su una
    // schermata che non c'è, cioè su Obiettivi, senza capire perché.
    try {
      const t = localStorage.getItem("pb_nutri_tab");
      if (!t || t === "cibi" || t === "oggi") return "diario";
      // Le otto vecchie confluiscono nelle tre nuove: chi si e' fermato su una
      // di quelle riparte da dove il suo contenuto e' finito.
      const MIGRA = { strategia: "quanto", obiettivi: "quanto", approfondimenti: "quanto",
                      peso: "comeva", progresso: "comeva",
                      dispendio: "perche", bilancio: "perche", analisi: "perche" };
      return MIGRA[t] || t;
    }
    catch { return "oggi"; }
  });
  const cambiaTab = t => { setTab(t); try { localStorage.setItem("pb_nutri_tab", t); } catch { /* no-op */ } };
  // Tornando su Progressi si riapre l'ultima sottosezione usata
  // Tre schede al posto di otto, raggruppate per DOMANDA e non per argomento:
  // "quanto mangio", "come va", "perché quel numero". Otto categorie di analisi
  // erano un archivio, non una risposta — e "Tutti", una scheda che elencava le
  // altre schede, era il sintomo che fossero troppe.
  //
  // Tre entrano affiancate in 375 px senza scorrere: sparisce tutta la classe
  // di problemi della barra che scorre e della voce attiva fuori dallo schermo.
  const sottoProgressi = ["quanto", "comeva", "perche"].includes(tab) ? tab : null;
  const [addPasto, setAddPasto] = useState(null);
  const [editQta, setEditQta] = useState(null);

  // Il diario alimentare ha una sua navigazione, indipendente dal giorno scelto
  // nel calendario degli allenamenti: si correggono i giorni passati senza
  // spostare anche la scheda.
  const [giornoDiario, setGiornoDiario] = useState(null);
  const dkey = giornoDiario || todayKeyNow();
  // Il diario arriva fino a domani: si prepara la giornata la sera prima.
  const domaniKey = shiftKey(todayKeyNow(), 1);
  // Da quale giorno copiare: il calendario mostra un pallino sotto i giorni che
  // hanno qualcosa dentro, così si vede da dove vale la pena copiare invece di
  // tirare a indovinare una data.
  const [copiaDa, setCopiaDa] = useState(false);

  // Scorrimento orizzontale fra le sotto-schede di Progressi. La riga scorre e
  // taglia le ultime voci: senza trascinamento, "Obiettivi" si raggiunge solo
  // scorrendo la barra a mano.
  const SOTTO_PROGRESSI = ["quanto", "comeva", "perche"];
  const swipeSotto = useSwipeOrizzontale(
    () => cambiaTab(scorriScheda(SOTTO_PROGRESSI, tab, -1)),
    () => cambiaTab(scorriScheda(SOTTO_PROGRESSI, tab, +1)),
  );

  const voci = foodLog[dkey] || [];
  const tot = useMemo(() => totaliVoci(voci), [voci]);

  // Fabbisogno calcolato dal profilo (l'utente può sovrascrivere gli obiettivi)
  const mb = metabolismoBasale({ pesoKg: profile?.weight, altezzaCm: profile?.heightCm, eta: profile?.age, sesso: profile?.sex });
  const tdee = fabbisogno({ mb, attivita: profile?.attivita || "moderato", obiettivo: profile?.obiettivoPeso || "mantenere" });
  const auto = macroConsigliati({ kcal: tdee, pesoKg: profile?.weight });
  const g = nutriGoals || { kcal: tdee, ...auto, bonusAllenamento: 0 };

  const allenamentoOggi = !!sessions?.[dkey]?.sessione?.length;

  // Fabbisogno reale, ricavato da kcal registrate + andamento del peso
  const finestra = Number(nutriGoals?.finestra) || 21;
  const reale = useMemo(
    () => fabbisognoReale({ foodLog, bwLog, oggiKey: todayKeyNow(), finestra }),
    [foodLog, bwLog, finestra, todayKeyNow]
  );

  // Ritmo settimanale desiderato, in percentuale del peso. L'obiettivo del
  // profilo dice la direzione ("perdere"/"aumentare"), non la velocità: qui si
  // traducono in tassi prudenti — mezzo punto percentuale a settimana in
  // definizione preserva la massa magra, un quarto in massa limita il grasso.
  // Il ritmo non è più una coppia di numeri fissi: esce dal tetto di
  // mobilizzazione, proporzionale ai kg di grasso (vedi lib/ritmoGrasso.js).
  // Chi è al 10% ottiene un cut lento e chi è al 35% uno aggressivo senza che
  // nessuno abbia scritto le soglie a mano.
  const ritmoPiano = useMemo(
    () => ritmoConsigliato({
      pesoKg: Number(profile?.weight) || 0,
      bfPct: Number(profile?.bodyFat) || null,
      sesso: profile?.sex === "F" ? "F" : "M",
      direzione: profile?.obiettivoPeso || "mantenere",
      andatura: nutriGoals?.andatura || "standard",
    }),
    [profile, nutriGoals]
  );
  const ritmoPctSett = ritmoPiano.pctSett;

  // Stima adattiva del dispendio: la calcola la vista, così Approfondimenti e
  // Dispendio mostrano lo stesso numero invece di ricalcolarlo ognuno per sé.
  const stimaDispendio = useMemo(
    () => stimaAdattiva({ foodLog, bwLog, profile, oggiKey: todayKeyNow(),
      percentualeGrasso: Number(profile?.bodyFat) || undefined }),
    [foodLog, bwLog, profile, todayKeyNow]
  );

  // Il verdetto sulle calorie: troppe, poche o giuste. Vive qui perché lo
  // mostra la Strategia, ma è lo stesso calcolo del controller settimanale.
  const suggerimentoPiano = useMemo(
    () => suggerimentoCalorie({
      stima: stimaDispendio,
      targetAttuale: Number(nutriGoals?.kcal) || tdee || 0,
      ritmoPctSett, profile,
    }),
    [stimaDispendio, nutriGoals, tdee, ritmoPctSett, profile]
  );


  // ── IL NUMERO DELLA GIORNATA ────────────────────────────────────────────
  // Uno solo, e viene dal motore adattivo appena ha abbastanza dati. Il piano
  // digitato resta la base di partenza e il ripiego finché la stima non è
  // pronta: e' cosi' che è nato — calcolato dall'app, poi accettato.
  //
  // Il consiglio NON si applica da solo. suggerimentoCalorie lo misura sempre
  // rispetto al piano salvato: scriverlo in automatico farebbe rincorrere alla
  // stima se stessa, e toglierebbe di mano la decisione. Si vede, si capisce
  // perché, e si applica con un tocco.
  const baseKcal = suggerimentoPiano?.cambia ? suggerimentoPiano.target : g.kcal;
  const kcalTarget = baseKcal + (allenamentoOggi ? (Number(g.bonusAllenamento) || 0) : 0);
  const scala = g.kcal > 0 ? kcalTarget / g.kcal : 1;
  const target = { carb: Math.round(g.carb * scala), prot: Math.round(g.prot * scala), gras: Math.round(g.gras * scala) };

  // Applicare il consiglio riscrive il piano: da quel momento il consiglio
  // torna a zero e il numero grande smette di essere "in attesa".
  const applicaConsiglio = () => {
    if (!suggerimentoPiano?.cambia) return;
    const k = Math.round(suggerimentoPiano.target);
    const r = g.kcal > 0 ? k / g.kcal : 1;
    setNutriGoals({ ...g, kcal: k,
      carb: Math.round(g.carb * r), prot: Math.round(g.prot * r), gras: Math.round(g.gras * r) });
  };

  const salvaObiettivi = (patch) => setNutriGoals({ ...g, ...patch });
  const usaConsigliati = () => setNutriGoals({ kcal: tdee, ...auto, bonusAllenamento: g.bonusAllenamento || 0 });

  const pasti = PASTI_DEFAULT;

  return (
    // Stessa struttura del diario: titolo e schede fermi in alto, contenuto che
    // scorre internamente. Prima scorreva tutta la pagina e l'intestazione se ne
    // andava via con i pasti.
    <div className="pb-screen" style={{ paddingTop: 16 }}>
      {copiaDa && (
        <CalendarioScelta dkey={dkey} oggiKey={todayKeyNow()} maxKey={domaniKey} registrati={foodLog}
          onScegli={k => { if (k !== dkey) copiaGiornoCibo(k, dkey); setCopiaDa(false); }}
          onChiudi={() => setCopiaDa(false)} />
      )}
      {/* Niente intestazione: "dove sei" lo dice la barra in basso, e il giorno
          lo dice la striscia dei giorni dentro il Diario. */}

      <div style={{ display: "flex", gap: 2, background: ui.inset, borderRadius: radiusUi.pill, padding: 3, marginBottom: spaceUi.row }}>
        {/* Tre tab: cinque non entravano in 375 px e l'ultimo restava tagliato.
            Storico e Obiettivi vivono dentro Progressi, dove si aprono di rado. */}
        {/* Niente scheda "Cibi": la libreria degli alimenti si raggiunge dal
            diario, nel momento in cui serve davvero — quando stai aggiungendo. */}
        {[{ id: "diario", label: "Diario" }, { id: "progressi", label: "Progressi" }].map(t => {
          const sel = tab === t.id || (t.id === "progressi" && ["quanto", "comeva", "perche"].includes(tab));
          return (
            <button key={t.id} onClick={() => cambiaTab(t.id === "progressi" ? (sottoProgressi || "quanto") : t.id)}
              style={{ flex: 1, padding: "9px 0", borderRadius: radiusUi.pill, border: "none", background: sel ? ui.card2 : "transparent", color: sel ? ui.t1 : ui.t3, fontWeight: sel ? 650 : 500, fontSize: 13, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap", boxShadow: sel ? "0 1px 3px rgba(0,0,0,0.45)" : "none", transition: "background 180ms ease-out, color 180ms ease-out" }}>
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Sottosezioni di Progressi */}
      {["quanto", "comeva", "perche"].includes(tab) && (
        // Sette voci non entrano in 375 px: la riga scorre invece di tagliare
        // l'ultima. La sbavatura a destra fa capire che continua.
        <div style={{ display: "flex", gap: 18, marginBottom: spaceUi.row, paddingLeft: 2 }}>
          {/* Sottosezioni come voci di testo, non come seconda fila di pulsanti:
              due file di pillole in cima erano il rumore piu' evidente. */}
          {[["quanto", "Quanto mangio"], ["comeva", "Come va"], ["perche", "Perché"]].map(([id, label]) => {
            const sel = tab === id;
            return (
              <button key={id} onClick={() => cambiaTab(id)}
                ref={el => { if (el && sel) el.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); }}
                style={{ padding: "4px 0", border: "none", background: "transparent", color: sel ? ui.t1 : ui.t3, fontWeight: sel ? 600 : 450, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap", flexShrink: 0, borderBottom: `1.5px solid ${sel ? ui.accent : "transparent"}`, transition: "color 180ms ease-out" }}>
                {label}
              </button>
            );
          })}
        </div>
      )}

      {/* Il contenuto scorre qui dentro; per la scheda del giorno lo scroll
          verticale vive invece dentro la pagina del carosello. */}
      <div className={tab === "diario" ? "pb-giorni-wrap" : "pb-screen-scroll"} {...(sottoProgressi ? swipeSotto : {})}>

      {tab === "diario" ? (
        <>
          {/* La settimana come sette pastiglie: il salto a un altro giorno è
              sempre un tocco solo, e i pallini dicono quali hai registrato. */}
          <BarraGiorni
            dkey={dkey}
            oggiKey={todayKeyNow()}
            onScegli={k => setGiornoDiario(k === todayKeyNow() ? null : k)}
            totali={tot}
            target={kcalTarget}
            targetMacro={target}
            giorniRegistrati={foodLog}
          />

          {/* Da dove viene il numero grande. Prima non lo diceva nessuno: il
              consiglio cambiava dentro una sotto-scheda e l'anello continuava a
              misurare contro un obiettivo deciso mesi prima. */}
          {suggerimentoPiano?.cambia && dkey >= todayKeyNow() && (
            <div style={{ background: ui.card, borderRadius: radiusUi.tight, padding: "14px 15px", marginBottom: spaceUi.gap, display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 3, alignSelf: "stretch", borderRadius: 2, background: ui.accent, flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14.5, fontWeight: 600, color: ui.t1, letterSpacing: "-0.015em" }}>
                  Da oggi {r0(suggerimentoPiano.target)} kcal
                  <span style={{ color: ui.t2, fontWeight: 450 }}>
                    {" "}({suggerimentoPiano.delta > 0 ? "+" : ""}{r0(suggerimentoPiano.delta)})
                  </span>
                </div>
                <div style={{ fontSize: 12.5, color: ui.t2, marginTop: 3, lineHeight: 1.45 }}>{suggerimentoPiano.motivo}</div>
              </div>
              <button onClick={applicaConsiglio}
                style={{ flexShrink: 0, background: "rgba(207,240,50,0.16)", color: ui.accent, border: "none", borderRadius: 12, padding: "10px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                Applica
              </button>
            </div>
          )}

          <SwipeGiorni
            dkey={dkey}
            puoAvanzare={dkey < domaniKey}
            onCambia={(dir) => {
              const nuovo = shiftKey(dkey, dir);
              // Oltre domani non si va: senza questo la traccia resterebbe parcheggiata
              // sulla pagina di destra, e il giorno dopo non tornerebbe piu' indietro.
              if (nuovo > domaniKey) { setGiornoDiario(g => g); return; }
              setGiornoDiario(nuovo === todayKeyNow() ? null : nuovo);
            }}
            anteprima={(dir) => {
              const k = shiftKey(dkey, dir);
              const t = totaliVoci(foodLog[k] || []);
              return (
                <div style={{ textAlign: "center", paddingTop: 26 }}>
                  <div style={{ ...typeUi.label, color: ui.t3 }}>
                    {k === todayKeyNow() ? "Oggi" : etichettaGiorno(k)}
                  </div>
                  <div style={{ ...typeUi.metric, color: ui.t4, marginTop: 8 }}>
                    {r0(t.kcal)}<span style={{ fontSize: 13, marginLeft: 4, fontWeight: 400, letterSpacing: 0 }}>kcal</span>
                  </div>
                </div>
              );
            }}
          >

          <MisureGiorno dkey={dkey} oggi={todayKeyNow()} bwLog={bwLog} waistLog={waistLog}
            logBw={logBw} logVita={logVita} />

          {/* Riepilogo del giorno */}
          <RiepilogoGiorno
            consumate={tot.kcal}
            target={kcalTarget}
            macro={{ prot: tot.prot, carb: tot.carb, gras: tot.gras }}
            targetMacro={target}
            bonusAllenamento={allenamentoOggi ? (Number(g.bonusAllenamento) || 0) : 0}
            onImpostaObiettivo={() => cambiaTab("obiettivi")}
          />

          {(() => {
            const rim = rimanentiPerPasto({ voci, obiettivoKcal: kcalTarget });
            if (!rim.prossimoPasto || rim.rimanenti <= 0) return null;
            return (
              <div style={{ ...typeUi.meta, color: ui.t3, marginBottom: spaceUi.gap, paddingLeft: 2 }}>
                <strong style={{ color: ui.t2, fontWeight: 550 }}>{rim.perPasto} kcal</strong> a pasto per {rim.pastiVuoti === 1 ? "il pasto" : `i ${rim.pastiVuoti} pasti`} che mancano · prossimo: {rim.prossimoPasto}
              </div>
            );
          })()}

          {/* Altri nutrienti del giorno, se ne hai tracciato qualcuno */}
          <RiepilogoMicro totali={totaliMicro(voci)} sesso={profile?.sex === "F" ? "F" : "M"} />

          {/* Ripetere un giorno già registrato invece di reinserire tutto. Il
              campo data nativo copre qualsiasi giorno; "Ripeti ieri" resta come
              scorciatoia perché è il caso che capita più spesso. */}
          {voci.length === 0 && (() => {
            const ieri = shiftKey(dkey, -1);
            const nIeri = (foodLog[ieri] || []).filter(v => !v.riepilogo).length;
            const stile = { flex: 1, background: ui.card, border: "none", borderRadius: 14, color: ui.t2, padding: "13px 10px", fontSize: 13, cursor: "pointer", fontFamily: "inherit", textAlign: "center" };
            return (
              <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                {nIeri > 0 && (
                  <button onClick={() => copiaGiornoCibo(ieri, dkey)} style={stile}>
                    Ripeti ieri · {nIeri} {nIeri === 1 ? "alimento" : "alimenti"}
                  </button>
                )}
                <button onClick={() => setCopiaDa(true)} style={stile}>
                  Copia da un altro giorno
                </button>
              </div>
            );
          })()}

          {/* Pasti */}
          {/* Riepilogo veloce: per i giorni passati che non hai voglia di
              dettagliare, il totale e basta. Stava nello Storico; ora vive qui,
              dove c'è già il giorno selezionato. Sparisce appena registri un
              alimento vero, perché a quel punto conterebbe due volte. */}
          {!voci.some(v => !v.riepilogo) && dkey < todayKeyNow() && (
            <RiepilogoVeloce
              dkey={dkey}
              valore={voci.find(v => v.riepilogo)?.kcal ?? ""}
              onSalva={kcal => setRiepilogoGiorno(dkey, { kcal })}
            />
          )}

          {/* Diario a linea del tempo: una riga verticale, una pastiglia per
              pasto col suo "+", e gli alimenti come card staccate a destra.
              È il pattern a fasce, ma ancorato ai PASTI e non alle ore: nel
              diario il timbro `ts` è l'ora in cui hai *registrato* il cibo, non
              quella in cui l'hai mangiato. Appendere la colazione alle 22:40
              perché l'hai inserita la sera sarebbe una bugia con una bella
              grafica. */}
          <div style={{ position: "relative", paddingLeft: 2 }}>
            {/* la linea passa dietro alle pastiglie */}
            <div style={{ position: "absolute", left: 41, top: 14, bottom: 14, width: 1, background: "rgba(255,255,255,.07)" }} />

            {pasti.map(pasto => {
              const vp = voci.filter(v => v.pasto === pasto);
              const tp = totaliVoci(vp);
              return (
                <div key={pasto} style={{ display: "flex", gap: 12, marginBottom: 6, position: "relative" }}>
                  {/* colonna sinistra: pastiglia del pasto + tasto aggiungi */}
                  <div style={{ width: 80, flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 8, paddingTop: 2 }}>
                    <span style={{
                      background: vp.length ? ui.card2 : ui.inset, color: vp.length ? ui.t1 : ui.t3,
                      borderRadius: radiusUi.pill, padding: "6px 12px", fontSize: 12.5,
                      fontWeight: 550, whiteSpace: "nowrap", zIndex: 1,
                    }}>
                      {pasto}
                    </span>
                    <button onClick={() => setAddPasto(pasto)} aria-label={`Aggiungi a ${pasto}`}
                      style={{
                        width: 30, height: 30, borderRadius: 999, border: "none",
                        background: ui.card2, color: ui.t2, cursor: "pointer",
                        display: "grid", placeItems: "center", fontFamily: "inherit", zIndex: 1,
                      }}>
                      <IconPlus size={14} />
                    </button>
                  </div>

                  {/* colonna destra: gli alimenti */}
                  <div style={{ flex: 1, minWidth: 0, paddingBottom: 14 }}>
                    {vp.length > 0 && (
                      <div style={{ ...typeUi.meta, color: ui.t3, marginBottom: 8, fontVariantNumeric: "tabular-nums" }}>
                        {r0(tp.kcal)} kcal · P {r0(tp.prot)} · C {r0(tp.carb)} · G {r0(tp.gras)}
                      </div>
                    )}
                    {vp.map(v => (
                      <div key={v.id} style={{
                        display: "flex", alignItems: "center", gap: 8,
                        background: ui.card, borderRadius: radiusUi.tight,
                        padding: "12px 14px", marginBottom: 6,
                      }}>
                        <button onClick={() => qtaScalabile(v.qta) && setEditQta(v)} disabled={!qtaScalabile(v.qta)}
                          style={{ flex: 1, minWidth: 0, textAlign: "left", background: "transparent", border: "none", padding: 0, cursor: qtaScalabile(v.qta) ? "pointer" : "default", fontFamily: "inherit" }}>
                          <div style={{ fontSize: 14, color: ui.t1, fontWeight: 500, lineHeight: 1.3 }}>{v.nome}</div>
                          <div style={{ ...typeUi.meta, color: ui.t4, marginTop: 3, fontVariantNumeric: "tabular-nums" }}>
                            {r0(v.kcal)} kcal · P {r1(v.prot)} · C {r1(v.carb)} · G {r1(v.gras)}
                            {v.qta ? <span style={{ color: qtaScalabile(v.qta) ? ui.teal : ui.t4 }}> · {v.qta}</span> : null}
                          </div>
                        </button>
                        <button onClick={() => removeFood(dkey, v.id)} aria-label="Rimuovi"
                          style={{ background: "transparent", border: "none", color: ui.t4, fontSize: 17, cursor: "pointer", padding: "2px 4px", lineHeight: 1, flexShrink: 0 }}>×</button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          </SwipeGiorni>
        </>
      ) : tab === "quanto" ? (
        <>
        <NutriGrassoCorporeo profile={profile}
          direzione={profile?.obiettivoPeso || "mantenere"}
          andatura={nutriGoals?.andatura || "standard"}
          onScegli={pct => setProfile(pr => ({ ...pr, bodyFat: pct }))} />

        <NutriObiettivoPeso profile={profile} nutriGoals={g}
          pesoTrend={stimaDispendio?.pesoTrend}
          kcalPiano={kcalTarget}
          onProfilo={setProfile}
          onGoals={patch => setNutriGoals({ ...g, ...patch })} />
        /* LA RISPOSTA: il numero di oggi e come cambiarlo. Le impostazioni del
           piano restano in fondo, dove si arriva dopo aver letto il verdetto. */
        <StrategiaTab
          stima={stimaDispendio} suggerimento={suggerimentoPiano}
          target={g.kcal} targetMacro={{ prot: g.prot, gras: g.gras, carb: g.carb }}
          bonusAllenamento={Number(g.bonusAllenamento) || 0}
          pesoObiettivo={Number(profile?.pesoObiettivo) || 0}
          dataInizio={profile?.pesoObiettivoDa || null}
          sessions={sessions} oggiKey={todayKeyNow()} onVai={cambiaTab} />
        </>
      ) : tab === "comeva" ? (
        /* L'ANDAMENTO: prima il peso di tendenza e la velocità reale, poi la
           proiezione verso l'obiettivo. In quest'ordine perché la seconda non
           significa niente senza la prima. */
        <>
          <PesoTab stima={stimaDispendio} obiettivoKcal={kcalTarget} onVai={cambiaTab} />
          <ObiettivoProgressoTab stima={stimaDispendio} bwLog={bwLog}
            pesoObiettivo={Number(profile?.pesoObiettivo) || 0}
            dataInizio={profile?.pesoObiettivoDa || null}
            oggiKey={todayKeyNow()} onVai={cambiaTab} />
        </>
      ) : tab === "perche" ? (
        /* IL MOTORE IN CHIARO: si apre quando il numero non convince. Prima il
           dispendio stimato con la sua confidenza — è la risposta — poi il
           bilancio che lo giustifica, e in fondo le analisi di dettaglio. */
        <>
          <DispendioTab foodLog={foodLog} bwLog={bwLog} profile={profile} todayKeyNow={todayKeyNow}
            obiettivoKcal={g.kcal} ritmoPctSett={ritmoPctSett} waistLog={waistLog} />
          <BilancioTab stima={stimaDispendio} foodLog={foodLog} target={kcalTarget} oggiKey={todayKeyNow()} />
          <AnalisiTab foodLog={foodLog} bwLog={bwLog} sessions={sessions} todayKeyNow={todayKeyNow}
            obiettivoKcal={g.kcal} obiettivoProt={g.prot} waistLog={waistLog} profile={profile} />
        </>
      ) : (
        <>
          {/* Dati per il calcolo */}
          <div style={{ ...card, padding: 14, marginBottom: 12 }}>
            <div style={{ ...lbl, textTransform: "uppercase", letterSpacing: 0.6, fontWeight: 700, marginBottom: 10 }}>Dati per il calcolo</div>
            <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
              <div style={{ flex: 1 }}><div style={lbl}>Altezza (cm)</div>
                <input type="number" inputMode="numeric" value={profile?.heightCm || ""} placeholder="175"
                  onChange={e => setProfile(p => ({ ...p, heightCm: Number(e.target.value) || 0 }))} style={field} /></div>
              <div style={{ flex: 1 }}><div style={lbl}>Peso (kg)</div>
                <input type="number" inputMode="decimal" value={profile?.weight || ""} placeholder="75"
                  onChange={e => setProfile(p => ({ ...p, weight: Number(e.target.value) || 0 }))} style={field} /></div>
              <div style={{ flex: 1 }}><div style={lbl}>Età</div>
                <input type="number" inputMode="numeric" value={profile?.age || ""} placeholder="30"
                  onChange={e => setProfile(p => ({ ...p, age: Number(e.target.value) || 0 }))} style={field} /></div>
            </div>
            {/* Card-opzione al posto delle tendine. Una <select> nasconde le
                alternative finché non la apri, e su queste due scelte le
                alternative SONO l'informazione: nessuno sa cosa voglia dire
                "moderato" senza leggere accanto quante sedute sono. */}
            <div style={{ ...typeUi.section, color: ui.t1, marginTop: spaceUi.block, marginBottom: 14 }}>
              Quanto ti muovi?
            </div>
            {LIVELLI_ATTIVITA.map(l => (
              <CardOpzione key={l.id}
                titolo={l.label} descrizione={l.desc}
                selezionata={(profile?.attivita || "moderato") === l.id}
                onClick={() => setProfile(p => ({ ...p, attivita: l.id }))}
              />
            ))}

            {/* Peso di arrivo: la direzione da sola dice dove andare, non
                quanto manca. Senza, la pagina Progresso non ha un numero. */}
            <div style={{ ...typeUi.section, color: ui.t1, marginTop: spaceUi.block, marginBottom: 6 }}>
              Peso obiettivo
            </div>
            <div style={{ ...typeUi.meta, color: ui.t3, marginBottom: 12 }}>
              Facoltativo. Serve a misurare quanto manca e a stimare quando ci arrivi.
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 4 }}>
              <input type="number" inputMode="decimal" step="0.1" value={profile?.pesoObiettivo || ""}
                placeholder={profile?.weight ? String(Math.round((profile.weight - 4) * 10) / 10) : "75"}
                onChange={e => setProfile(p => ({
                  ...p,
                  pesoObiettivo: Number(e.target.value) || 0,
                  // La data di partenza si fissa quando l'obiettivo compare per
                  // la prima volta: serve a contare i giorni e la distanza da
                  // cui sei partito.
                  pesoObiettivoDa: p.pesoObiettivoDa || todayKeyNow(),
                }))}
                style={{ ...field, width: 130 }} />
              <span style={{ ...typeUi.meta, color: ui.t3 }}>kg</span>
            </div>

            <div style={{ ...typeUi.section, color: ui.t1, marginTop: spaceUi.block, marginBottom: 14 }}>
              Qual è il tuo obiettivo?
            </div>
            {OBIETTIVI_PESO.map(o => (
              <CardOpzione key={o.id}
                titolo={o.label}
                descrizione={o.id === "perdere" ? "Circa lo 0,5% del peso a settimana"
                  : o.id === "aumentare" ? "Circa lo 0,25% del peso a settimana"
                  : "Peso stabile, composizione che migliora"}
                selezionata={(profile?.obiettivoPeso || "mantenere") === o.id}
                onClick={() => setProfile(p => ({ ...p, obiettivoPeso: o.id }))}
              />
            ))}

            {mb > 0 ? (
              <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                <div style={{ flex: 1, background: "#0A0A0B", borderRadius: 10, padding: "10px 8px", textAlign: "center" }}>
                  <div style={{ fontFamily: "var(--font-display)", fontSize: 22, color: "#e8e8e8" }}>{mb}</div>
                  <div style={{ fontSize: 11.5, color: "#71717A" }}>metabolismo basale</div>
                </div>
                <div style={{ flex: 1, background: "#0A0A0B", borderRadius: 10, padding: "10px 8px", textAlign: "center" }}>
                  <div style={{ fontFamily: "var(--font-display)", fontSize: 22, color: LIME }}>{tdee}</div>
                  <div style={{ fontSize: 11.5, color: "#71717A" }}>fabbisogno</div>
                </div>
              </div>
            ) : (
              <div style={{ fontSize: 11.5, color: "#F0883E", marginTop: 10 }}>Inserisci altezza, peso ed età per calcolare il fabbisogno.</div>
            )}
          </div>

          {/* Fase nutrizionale: massa, definizione, minicut, diet break… */}
          <FaseNutrizionale profile={profile} foodLog={foodLog} tdeeReale={reale.pronto ? reale.kcalStimate : 0} tdeeTeorico={tdee}
            trendRealeKgSett={reale.pronto ? reale.trendKgSett : null} nutriGoals={g}
            onApplica={(v) => {
              // Cambiando fase si registra il giorno di partenza: da lì si misura
              // l'andamento del peso, invece che su una finestra mobile scollegata.
              const nuovaFase = v.fase !== g.fase;
              const faseDal = nuovaFase ? todayKeyNow() : (g.faseDal || todayKeyNow());
              if (v.soloSelezione) setNutriGoals({ ...g, fase: v.fase, livello: v.livello, settimanaReverse: v.settimanaReverse, faseDal });
              else setNutriGoals({ ...g, kcal: v.kcal, carb: v.carb, prot: v.prot, gras: v.gras, fase: v.fase, livello: v.livello, settimanaReverse: v.settimanaReverse, faseDal });
            }}
            bwLog={bwLog} oggiKey={todayKeyNow()}
            onCambiaPartenza={(data) => setNutriGoals({ ...g, faseDal: data })} />

          {/* Fabbisogno reale — stimato dai dati, non da una formula */}
          <div style={{ ...card, padding: 14, marginBottom: 12, borderColor: reale.pronto ? "#2DD4BF44" : "#2A2A2E" }}>
            <div style={{ display: "flex", alignItems: "center", marginBottom: 8 }}>
              <span style={{ ...lbl, textTransform: "uppercase", letterSpacing: 0.6, fontWeight: 700, marginBottom: 0, flex: 1, color: "#2DD4BF" }}>Fabbisogno reale</span>
              <select value={finestra} onChange={e => salvaObiettivi({ finestra: Number(e.target.value) })}
                style={{ background: "#0A0A0B", border: "1px solid #3A3A40", borderRadius: 8, color: "#A1A1AA", fontSize: 12.5, padding: "3px 6px", fontFamily: "inherit", cursor: "pointer" }}>
                <option value={14}>14 giorni</option>
                <option value={21}>21 giorni</option>
                <option value={28}>28 giorni</option>
              </select>
            </div>

            {reale.pronto ? (
              <>
                <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                  <span style={{ fontFamily: "var(--font-display)", fontSize: 38, fontWeight: 600, color: "#2DD4BF", lineHeight: .9 }}>{reale.kcalStimate}</span>
                  <span style={{ fontSize: 12, color: "#71717A" }}>kcal / giorno</span>
                </div>
                {tdee > 0 && (
                  <div style={{ fontSize: 11.5, color: "#A1A1AA", marginTop: 6, lineHeight: 1.5 }}>
                    {reale.kcalStimate === tdee ? "In linea con la stima teorica." : (
                      <>{Math.abs(reale.kcalStimate - tdee)} kcal {reale.kcalStimate > tdee ? "in più" : "in meno"} rispetto alla stima teorica di {tdee}.</>
                    )}
                  </div>
                )}

                <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                  <div style={{ flex: 1, background: "#0A0A0B", borderRadius: 10, padding: "9px 6px", textAlign: "center" }}>
                    <div style={{ fontFamily: "var(--font-display)", fontSize: 19, color: "#e8e8e8" }}>{reale.kcalMedie}</div>
                    <div style={{ fontSize: 11.5, color: "#71717A" }}>kcal medie</div>
                  </div>
                  <div style={{ flex: 1, background: "#0A0A0B", borderRadius: 10, padding: "9px 6px", textAlign: "center" }}>
                    <div style={{ fontFamily: "var(--font-display)", fontSize: 19, color: reale.trendKgSett < 0 ? "#58A6FF" : reale.trendKgSett > 0 ? "#F0883E" : "#e8e8e8" }}>
                      {reale.trendKgSett > 0 ? "+" : ""}{reale.trendKgSett}
                    </div>
                    <div style={{ fontSize: 11.5, color: "#71717A" }}>kg / settimana</div>
                  </div>
                  <div style={{ flex: 1, background: "#0A0A0B", borderRadius: 10, padding: "9px 6px", textAlign: "center" }}>
                    <div style={{ fontFamily: "var(--font-display)", fontSize: 19, color: reale.affidabilita === "alta" ? "#3FB950" : reale.affidabilita === "media" ? "#F0883E" : "#F85149" }}>
                      {reale.giorniKcal}/{reale.pesate}
                    </div>
                    <div style={{ fontSize: 11.5, color: "#71717A" }}>giorni / pesate</div>
                  </div>
                </div>

                {reale.affidabilita !== "alta" && (
                  <div style={{ fontSize: 12, color: "#F0883E", marginTop: 8, lineHeight: 1.5 }}>
                    Affidabilità {reale.affidabilita}: registra pasti e peso più spesso per una stima più precisa.
                  </div>
                )}

                <button onClick={() => setNutriGoals({ ...g, kcal: reale.kcalStimate, ...macroConsigliati({ kcal: reale.kcalStimate, pesoKg: profile?.weight }) })}
                  style={{ width: "100%", marginTop: 12, background: "transparent", border: "1px solid #2DD4BF", borderRadius: 10, color: "#2DD4BF", padding: "10px", fontWeight: 700, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit" }}>
                  Usa come obiettivo
                </button>
              </>
            ) : (
              <div style={{ fontSize: 12, color: "#71717A", lineHeight: 1.6 }}>
                Calcolato dalle calorie registrate e dall'andamento del peso: {reale.motivo}.
                <div style={{ marginTop: 8, display: "flex", gap: 14, fontSize: 12.5 }}>
                  <span>Giorni con pasti: <strong style={{ color: "#ededed" }}>{reale.giorniKcal}</strong></span>
                  <span>Pesate: <strong style={{ color: "#ededed" }}>{reale.pesate}</strong></span>
                </div>
              </div>
            )}

            <div style={{ fontSize: 11.5, color: "#5f5e5a", marginTop: 10, lineHeight: 1.55, borderTop: "1px solid #1f1f22", paddingTop: 8 }}>
              Usa la tendenza del peso (non le singole pesate) per annullare le oscillazioni di acqua e glicogeno.
              Vale quanto è accurato il diario. Nelle prime due settimane di un cambio di dieta il peso si muove anche per motivi diversi dal grasso.
            </div>
          </div>

          {/* Obiettivi */}
          <div style={{ ...card, padding: 14, marginBottom: 12 }}>
            <div style={{ display: "flex", alignItems: "center", marginBottom: 6 }}>
              <span style={{ ...lbl, textTransform: "uppercase", letterSpacing: 0.6, fontWeight: 700, marginBottom: 0, flex: 1 }}>Obiettivo calorico</span>
              {tdee > 0 && (
                <button onClick={usaConsigliati} style={{ background: "transparent", border: `1px solid ${LIME}55`, borderRadius: 8, color: LIME, fontSize: 12.5, padding: "4px 9px", cursor: "pointer", fontFamily: "inherit" }}>
                  usa consigliati
                </button>
              )}
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 5 }}>
              <input type="number" inputMode="numeric" value={g.kcal || ""} onChange={e => salvaObiettivi({ kcal: Number(e.target.value) || 0 })}
                style={{ ...field, fontFamily: "var(--font-display)", fontSize: 34, color: LIME, width: 130, padding: "4px 8px" }} />
              <span style={{ fontSize: 13, color: "#71717A" }}>kcal</span>
            </div>

            <Anello carb={g.carb} prot={g.prot} gras={g.gras} />

            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              {[["Carb", "carb", C_CARB], ["Prot", "prot", C_PROT], ["Gras", "gras", C_GRAS]].map(([label, k, col]) => (
                <div key={k} style={{ flex: 1 }}>
                  <div style={{ ...lbl, color: col }}>{label} (g)</div>
                  <input type="number" inputMode="numeric" value={g[k] || ""} onChange={e => salvaObiettivi({ [k]: Number(e.target.value) || 0 })} style={field} />
                  <div style={{ fontSize: 11.5, color: "#5f5e5a", marginTop: 3, textAlign: "center" }}>{r0((g[k] || 0) * KCAL_G[k])} kcal</div>
                </div>
              ))}
            </div>
            {Math.abs(((g.carb || 0) * 4 + (g.prot || 0) * 4 + (g.gras || 0) * 9) - (g.kcal || 0)) > 30 && (
              <div style={{ fontSize: 12.5, color: "#F0883E", marginTop: 8, lineHeight: 1.5 }}>
                I macro sommano {r0((g.carb || 0) * 4 + (g.prot || 0) * 4 + (g.gras || 0) * 9)} kcal, diverse dall'obiettivo di {g.kcal}.
              </div>
            )}
          </div>

          {/* Bonus giorni di allenamento */}
          <div style={{ ...card, padding: 14 }}>
            <div style={{ ...lbl, textTransform: "uppercase", letterSpacing: 0.6, fontWeight: 700, marginBottom: 8 }}>Giorni di allenamento</div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <input type="number" inputMode="numeric" value={g.bonusAllenamento || ""} placeholder="0"
                onChange={e => salvaObiettivi({ bonusAllenamento: Number(e.target.value) || 0 })} style={{ ...field, width: 90 }} />
              <span style={{ fontSize: 11.5, color: "#A1A1AA", lineHeight: 1.5, flex: 1 }}>
                kcal in più nei giorni con un allenamento in scheda. Anche i macro salgono in proporzione.
              </span>
            </div>
          </div>

          {/* Azione ancorata in fondo, nella zona del pollice. Non salva: i
              campi sopra salvano già mentre li tocchi. Riporta i valori a
              quelli calcolati dal profilo, che è l'unica azione che qui non si
              può fare campo per campo. */}
          <AzioneFissa
            etichetta="Usa i valori consigliati"
            onClick={usaConsigliati}
            disabilitata={!(tdee > 0)}
            nota={tdee > 0
              ? `Dal tuo profilo: ${tdee} kcal, P ${auto.prot} · C ${auto.carb} · G ${auto.gras}`
              : "Compila peso, altezza ed età per avere un calcolo"}
          />
        </>
      )}

      {editQta && (
        <EditQtaModal voce={editQta} onClose={() => setEditQta(null)}
          onSalva={(nuovaQta) => { updateFoodQta(dkey, editQta.id, nuovaQta); setEditQta(null); }} />
      )}
      {addPasto && (
        <AddFoodModal pasto={addPasto} myFoods={myFoods} recipes={recipes} onClose={() => setAddPasto(null)}
          onAdd={(voce, salva) => addFood(dkey, voce, salva)} onRemoveMyFood={removeMyFood} onSalvaRicetta={saveRecipe}
          targetKcal={kcalTarget} targetMacro={target} />
      )}


      </div>
    </div>
  );
}
