// Il test dei massimali previsto per quel giorno: si vede in cima al diario, e da qui parte.
import { useMemo, useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { CalendarioScelta } from "./CalendarioScelta.jsx";
import { virgola } from "./NutriBase.jsx";
import { attuale, scalaTest, senzaCorpo } from "../lib/testMassimale.js";
import { eZavorrato } from "../lib/carichiRiferimento.js";
import { doppioni, spostaTest, togliTest } from "../lib/testProgrammati.js";
import { giorniTra } from "../lib/dateKeys.js";
import { serieSvolta } from "../lib/serieSvolta.js";
import { latestBodyweight } from "../lib/weightedLifts.js";
import { loadLS, saveLS } from "../lib/storage.js";
import { nomeEn } from "../lib/nomiEsercizi.js";
import { pastiglia } from "../lib/stiliSetup.js";
import { ui, tabularNums } from "../lib/tokens.js";

// I pesi che si faranno, dal primo all'ultimo: gli stessi gradini del test
function Scaletta({ kg, corpo }) {
  const da = kg[0], tratto = Math.max(kg.at(-1) - da, 1);
  return (
    <div role="img" aria-label={`Pesi previsti: ${kg.map(k => (corpo && !k ? "solo il corpo" : `${virgola(k)} kg`)).join(", ")}`} style={{ display: "flex", alignItems: "flex-end", gap: 6, marginTop: 12 }}>
      {kg.map((k, i) => (
        <div key={k} style={{ flex: 1, minWidth: 0, maxWidth: 64, textAlign: "center" }}>
          <div style={{ height: Math.round(12 + 40 * ((k - da) / tratto)), borderRadius: 7, background: ui.accent, opacity: 0.25 + 0.75 * (i / Math.max(kg.length - 1, 1)) }} />
          <div style={{ fontSize: 13, marginTop: 5, color: ui.t2, letterSpacing: "-0.02em", whiteSpace: "nowrap", ...tabularNums }}>{corpo ? (k ? `${kg.length < 7 ? "+" : ""}${virgola(k)}` : "corpo") : virgola(k)}</div>
        </div>
      ))}
    </div>
  );
}

const haSerie = t => Object.values(t?.serie || {}).some(s => s?.length);

export function TestInProgramma({ dkey }) {
  const { testProgrammati, setTestProgrammati, sessions, profile, bwLog, todayKeyNow, setView, setSelectedDay, conAnnulla, removeDayExercise } = useAppContext();
  const nomi = testProgrammati?.[dkey], oggi = todayKeyNow();
  const [sposta, setSposta] = useState(false), [menu, setMenu] = useState(false);
  const righe = useMemo(() => (nomi || []).map(nome => {
    const corpo = eZavorrato(nome) ? latestBodyweight(bwLog, profile) || 0 : 0, a = attuale(nome, { sessions, profile, bwLog, todayKey: oggi });
    return {
      nome, corpo, max: a && `${corpo ? "+" : ""}${virgola(corpo ? senzaCorpo(a.valore, corpo) : a.valore)} kg`,
      kg: a ? scalaTest([], { riferimento: a.valore, corpo }).map(g => g.kg) : [],
    };
  }), [nomi, sessions, profile, bwLog, oggi]);
  if (!nomi?.length) return null;

  const diOggi = dkey === oggi, passato = dkey < oggi, inCorso = loadLS("pb_test_max", null), riprendi = diOggi && haSerie(inCorso);
  const due = passato ? [] : doppioni(nomi, sessions[dkey], serieSvolta);
  // Toccando un esercizio si comincia da quello; gli altri vengono dopo
  const inizia = nome => {
    if (!riprendi) saveLS("pb_test_max", { passo: "prova", scelti: nome ? [nome, ...nomi.filter(n => n !== nome)] : nomi, i: 0, serie: {}, dkey: oggi });
    else if (inCorso.scelti?.includes(nome)) saveLS("pb_test_max", { ...inCorso, passo: "prova", i: inCorso.scelti.indexOf(nome) });
    setView("testmax");
  };
  const d = new Date(`${dkey}T12:00`), fra = giorniTra(oggi, dkey);
  const quando = fra === 1 ? "domani" : fra < 7 ? d.toLocaleDateString("it-IT", { weekday: "long" }) : `il ${d.toLocaleDateString("it-IT", { day: "numeric", month: "long" })}`;
  const vaiA = k => { setSposta(false); setTestProgrammati(t => spostaTest(t, dkey, k)); setSelectedDay(k); };
  return (
    <section aria-label="Test dei massimali in programma" style={{ background: ui.card, border: `1px solid ${ui.hairline}`, borderRadius: 14, padding: "14px 12px 12px", marginBottom: 16 }}>
      <div style={{ display: "flex", alignItems: "center", minHeight: 24 }}>
        <span style={{ flex: 1, fontSize: 13, color: passato ? ui.orange : ui.t2 }}>Test dei massimali{passato ? ", non fatto" : ""}</span>
        <button className="tocco" onClick={() => setMenu(x => !x)} aria-label="Sposta o togli il test" aria-expanded={menu}
          style={{ width: 32, height: 24, marginRight: -11, padding: 0, border: "none", background: "transparent", color: ui.t2, fontSize: 17, fontWeight: 700, lineHeight: "24px", cursor: "pointer", fontFamily: "inherit" }}>⋮</button>
      </div>
      {righe.map((x, i) => (
        <div key={x.nome} {...(diOggi ? { role: "button", tabIndex: 0, "aria-label": `Inizia il test: ${nomeEn(x.nome)}`, onClick: () => inizia(x.nome), onKeyDown: e => e.key === "Enter" && inizia(x.nome) } : {})} style={{ marginTop: i ? 20 : 4, cursor: diOggi ? "pointer" : undefined }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
            <span style={{ flex: 1, minWidth: 0, fontSize: 17, fontWeight: 700, letterSpacing: "-0.02em", color: ui.t1 }}>{nomeEn(x.nome)}</span>
            {x.max && <span style={{ fontSize: 13, color: ui.t2, whiteSpace: "nowrap" }}>max <b style={{ fontSize: 17, color: ui.accent, ...tabularNums }}>{x.max}</b></span>}
          </div>
          {x.kg.length > 1 ? <Scaletta kg={x.kg} corpo={x.corpo} /> : <div style={{ fontSize: 13, color: ui.t2, marginTop: 4 }}>Ancora senza massimale: parti leggero</div>}
        </div>
      ))}
      <div style={{ fontSize: 13, color: ui.t2, marginTop: 10 }}>3 ripetizioni per peso, finché salgono{!diOggi && !passato && <><br />I pesi li segni da qui, {quando}</>}</div>
      {due.map(({ ex, ei }) => (
        <div key={ei} style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 12, paddingTop: 10, borderTop: `1px solid ${ui.hairline}` }}>
          <span style={{ flex: 1, minWidth: 0, fontSize: 13, color: ui.t2, lineHeight: 1.4 }}>{nomeEn(ex.nome)} c'è anche nell'allenamento qui sotto.</span>
          <button className="tocco" onClick={() => conAnnulla(`${nomeEn(ex.nome)} tolto dall'allenamento`, dkey, () => removeDayExercise(dkey, ei))} style={pastiglia}>Togli quello</button>
        </div>
      ))}
      {(diOggi || passato || menu) && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
          {diOggi && <button className="tocco" onClick={() => inizia()} style={{ ...pastiglia, background: ui.accent, color: "#1A1A00" }}>▶ {riprendi ? "Riprendi il test" : "Inizia il test"}</button>}
          {passato && <button className="tocco" onClick={() => vaiA(oggi)} style={{ ...pastiglia, color: ui.accent }}>Fallo oggi</button>}
          {menu && <button className="tocco" onClick={() => { setMenu(false); setSposta(true); }} style={pastiglia}>Sposta</button>}
          {menu && <button className="tocco" onClick={() => conAnnulla("Test tolto", dkey, () => setTestProgrammati(t => togliTest(t, dkey)))} style={{ ...pastiglia, color: ui.red }}>Togli</button>}
        </div>
      )}
      {sposta && <CalendarioScelta dkey={dkey < oggi ? oggi : dkey} oggiKey={oggi} minKey={oggi} registrati={giorniPieni(sessions)} onScegli={vaiA} onChiudi={() => setSposta(false)} />}
    </section>
  );
}
// I giorni con qualcosa dentro, per i puntini del calendario
export const giorniPieni = sessions => Object.fromEntries(Object.entries(sessions).map(([k, s]) => [k, s?.sessione || []]));
