// Il test dei massimali previsto per quel giorno: si vede in cima al diario, e da qui parte.
import { useMemo, useState } from "react";
import { useAppContext } from "../store/AppContext.jsx";
import { CalendarioScelta } from "./CalendarioScelta.jsx";
import { virgola } from "./NutriBase.jsx";
import { attuale, prossimoCarico, senzaCorpo } from "../lib/testMassimale.js";
import { eZavorrato } from "../lib/carichiRiferimento.js";
import { doppioni, spostaTest, togliTest } from "../lib/testProgrammati.js";
import { serieSvolta } from "../lib/serieSvolta.js";
import { latestBodyweight } from "../lib/weightedLifts.js";
import { loadLS, saveLS } from "../lib/storage.js";
import { nomeEn } from "../lib/nomiEsercizi.js";
import { pastiglia } from "../lib/stiliSetup.js";
import { ui, tabularNums } from "../lib/tokens.js";

const haSerie = t => Object.values(t?.serie || {}).some(s => s?.length);

export function TestInProgramma({ dkey }) {
  const { testProgrammati, setTestProgrammati, sessions, profile, bwLog, todayKeyNow, setView, setSelectedDay, conAnnulla, removeDayExercise } = useAppContext();
  const nomi = testProgrammati?.[dkey], oggi = todayKeyNow();
  const [sposta, setSposta] = useState(false);
  const righe = useMemo(() => (nomi || []).map(nome => {
    const corpo = eZavorrato(nome) ? latestBodyweight(bwLog, profile) || 0 : 0, a = attuale(nome, { sessions, profile, bwLog, todayKey: oggi });
    const kg = v => `${corpo ? "+" : ""}${virgola(v)} kg`;
    const primo = a && prossimoCarico([], { riferimento: a.valore, corpo });
    return { nome, sotto: a ? `Adesso ${kg(corpo ? senzaCorpo(a.valore, corpo) : a.valore)}${primo != null ? `, parti da ${kg(primo)}` : ""}` : "Ancora senza massimale" };
  }), [nomi, sessions, profile, bwLog, oggi]);
  if (!nomi?.length) return null;

  const diOggi = dkey === oggi, passato = dkey < oggi, inCorso = loadLS("pb_test_max", null), riprendi = diOggi && haSerie(inCorso);
  const due = passato ? [] : doppioni(nomi, sessions[dkey], serieSvolta);
  const inizia = () => {
    if (!riprendi) saveLS("pb_test_max", { passo: "prova", scelti: nomi, i: 0, serie: {}, dkey: oggi });
    setView("testmax");
  };
  const vaiA = k => { setSposta(false); setTestProgrammati(t => spostaTest(t, dkey, k)); setSelectedDay(k); };
  return (
    <section aria-label="Test dei massimali in programma" style={{ background: ui.card, border: `1px solid ${ui.hairline}`, borderRadius: 14, padding: "14px 12px 12px", marginBottom: 16 }}>
      <div style={{ fontSize: 17, fontWeight: 700, color: ui.t1, letterSpacing: "-0.02em" }}>Test dei massimali</div>
      {passato && <div style={{ fontSize: 13, color: ui.orange, marginTop: 2 }}>Non l'hai fatto</div>}
      {righe.map(r => (
        <div key={r.nome} style={{ marginTop: 10 }}>
          <div style={{ fontSize: 15, fontWeight: 600, color: ui.t1 }}>{nomeEn(r.nome)}</div>
          <div style={{ fontSize: 13, color: ui.t2, marginTop: 1, ...tabularNums }}>{r.sotto}</div>
        </div>
      ))}
      {due.map(({ ex, ei }) => (
        <div key={ei} style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 12, paddingTop: 10, borderTop: `1px solid ${ui.hairline}` }}>
          <span style={{ flex: 1, minWidth: 0, fontSize: 13, color: ui.t2, lineHeight: 1.4 }}>{nomeEn(ex.nome)} c'è anche nell'allenamento qui sotto.</span>
          <button className="tocco" onClick={() => conAnnulla(`${nomeEn(ex.nome)} tolto dall'allenamento`, dkey, () => removeDayExercise(dkey, ei))} style={pastiglia}>Togli quello</button>
        </div>
      ))}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
        {diOggi && <button className="tocco" onClick={inizia} style={{ ...pastiglia, background: ui.accent, color: "#1A1A00" }}>▶ {riprendi ? "Riprendi il test" : "Inizia il test"}</button>}
        {passato && <button className="tocco" onClick={() => vaiA(oggi)} style={{ ...pastiglia, color: ui.accent }}>Fallo oggi</button>}
        <button className="tocco" onClick={() => setSposta(true)} style={pastiglia}>Sposta</button>
        <button className="tocco" onClick={() => conAnnulla("Test tolto", dkey, () => setTestProgrammati(t => togliTest(t, dkey)))} style={{ ...pastiglia, color: ui.red }}>Togli</button>
      </div>
      {sposta && <CalendarioScelta dkey={dkey < oggi ? oggi : dkey} oggiKey={oggi} minKey={oggi} registrati={giorniPieni(sessions)} onScegli={vaiA} onChiudi={() => setSposta(false)} />}
    </section>
  );
}
// I giorni con qualcosa dentro, per i puntini del calendario
export const giorniPieni = sessions => Object.fromEntries(Object.entries(sessions).map(([k, s]) => [k, s?.sessione || []]));
