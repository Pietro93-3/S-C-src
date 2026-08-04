// ─── DISPENDIO ────────────────────────────────────────────────────────────────
// Il dispendio energetico reale, stimato da peso e calorie registrate.
//
// SCELTE GRAFICHE, e perché. La prima versione di questa scheda era un cruscotto
// tecnico: etichette da 10 px maiuscole, lime su ogni numero, bordi netti,
// quattro dati per riga. Leggibile, ma sembrava uno strumento di diagnostica.
//
//  1. Un solo numero protagonista. Il dispendio sta a 52 px e in bianco; tutto
//     il resto scende di un gradino. Se tre numeri gridano insieme, nessuno
//     viene letto.
//  2. L'accento è raro. Il lime resta la firma dell'app, ma qui marca solo la
//     linea di tendenza e il target proposto — cioè le due cose su cui si
//     decide. Un accento ovunque non è un accento, è un colore di sfondo.
//  3. Profondità al posto dei bordi. Le card hanno un gradiente verticale
//     appena percettibile, una luce di un pixel sul bordo superiore e un'ombra
//     morbida: sembrano materia. Il bordo netto le fa sembrare ritagliate.
//  4. Il grafico è il protagonista, non una miniatura. 180 px, riempimento
//     sfumato sotto la linea, punto finale in evidenza.
//  5. Le etichette sono in tondo, non maiuscolo. Il maiuscoletto spaziato dice
//     "pannello di controllo"; il tondo dice "prodotto".
import { useMemo, useState } from "react";
import { stimaAdattiva, suggerimentoCalorie, proiezionePeso } from "../lib/tdeeAdattivo.js";
import { fabbisognoReale, r0, r1 } from "../lib/nutrizione.js";

const LIME = "#CFEF32", BLU = "#58A6FF", VERDE = "#3FB950", ARANCIO = "#F0883E", ROSSO = "#F85149";
const T1 = "#FFFFFF", T2 = "#A1A1AA", T3 = "#71717A";

// Superficie: gradiente appena percettibile + luce sul bordo alto + ombra
// morbida. È la differenza fra una card che sembra materia e una ritagliata.
const superficie = {
  background: "linear-gradient(180deg, #17171A 0%, #141416 100%)",
  border: "1px solid rgba(255,255,255,0.055)",
  borderRadius: 18,
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.045), 0 8px 24px rgba(0,0,0,0.35)",
  padding: 20,
  marginBottom: 12,
};

const etichetta = { fontSize: 13, color: T2, fontWeight: 500, letterSpacing: 0 };
const num = { fontFamily: "var(--font-display)", fontVariantNumeric: "tabular-nums" };

const COL_REGIME = { definizione: BLU, massa: ARANCIO, mantenimento: VERDE };
const NOME_REGIME = { definizione: "Definizione", massa: "Massa", mantenimento: "Mantenimento" };

// ─── Pastiglia di variazione ──────────────────────────────────────────────────
// Il colore da solo non basta: la freccia porta il significato anche per chi non
// distingue blu e arancio.
function Pastiglia({ valore, unita }) {
  const su = valore > 0;
  const neutro = Math.abs(valore) < 0.05;
  // Freddo quando scende, caldo quando sale. Nessun giudizio di merito: un calo
  // non e' "buono" in assoluto, dipende dalla fase — che e' scritta accanto.
  const col = neutro ? T2 : (su ? ARANCIO : BLU);
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      background: `${col}1A`, color: col, borderRadius: 999,
      padding: "4px 10px", fontSize: 12.5, fontWeight: 700,
      fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap",
    }}>
      {!neutro && <span style={{ fontSize: 9 }}>{su ? "▲" : "▼"}</span>}
      {su ? "+" : ""}{r1(valore)} {unita}
    </span>
  );
}

// ─── Barra di confidenza ──────────────────────────────────────────────────────
function Confidenza({ valore }) {
  const col = valore >= 65 ? VERDE : valore >= 40 ? ARANCIO : ROSSO;
  const testo = valore >= 65 ? "buona" : valore >= 40 ? "discreta" : "bassa";
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 7 }}>
        <span style={{ fontSize: 12.5, color: T3 }}>Confidenza della stima</span>
        <span style={{ fontSize: 12.5, color: col, fontWeight: 600 }}>{valore}% · {testo}</span>
      </div>
      {/* traccia incassata: l'ombra interna la fa sembrare scavata, non disegnata */}
      <div style={{ height: 6, background: "#0E0E10", borderRadius: 999, overflow: "hidden", boxShadow: "inset 0 1px 2px rgba(0,0,0,0.6)" }}>
        <div style={{
          width: `${valore}%`, height: "100%", borderRadius: 999,
          background: `linear-gradient(90deg, ${col}99, ${col})`,
          transition: "width .5s cubic-bezier(.2,0,0,1)",
        }} />
      </div>
    </div>
  );
}

// ─── Selettore di periodo ─────────────────────────────────────────────────────
function Periodo({ valore, onChange, opzioni }) {
  return (
    <div style={{ display: "flex", gap: 2, background: "#0E0E10", borderRadius: 999, padding: 3 }}>
      {opzioni.map(([v, label]) => {
        const sel = valore === v;
        return (
          <button key={v} onClick={() => onChange(v)}
            style={{
              border: "none", cursor: "pointer", fontFamily: "inherit",
              background: sel ? "#26262B" : "transparent",
              color: sel ? T1 : T3, fontWeight: sel ? 700 : 500,
              fontSize: 11.5, padding: "5px 11px", borderRadius: 999,
              boxShadow: sel ? "0 1px 2px rgba(0,0,0,0.4)" : "none",
              transition: "background 160ms ease-out, color 160ms ease-out",
            }}>
            {label}
          </button>
        );
      })}
    </div>
  );
}

// ─── Grafico ──────────────────────────────────────────────────────────────────
// Punti grezzi tenui, linea di tendenza piena, riempimento sfumato sotto.
// I punti non si nascondono mai: mostrarli è ciò che rende credibile la linea.
function Grafico({ serie }) {
  if (serie.length < 3) return null;

  const W = 320, H = 180, padT = 14, padB = 22, padR = 34;
  const grezzi = serie.filter(p => p.pesoGrezzo != null);

  // Le pesate rifiutate non entrano nella scala: un errore da +9 kg dilaterebbe
  // l'asse e schiaccerebbe i dati veri in una riga. Restano disegnate al bordo.
  const valori = [
    ...grezzi.filter(p => !p.rifiutata).map(p => p.pesoGrezzo),
    ...serie.map(p => p.pesoTrend),
  ];
  const min = Math.min(...valori), max = Math.max(...valori);
  const span = Math.max(0.8, max - min);
  const lo = min - span * 0.18, hi = max + span * 0.18;

  const x = i => (i / Math.max(1, serie.length - 1)) * (W - padR);
  const yRaw = kg => padT + (1 - (kg - lo) / (hi - lo)) * (H - padT - padB);
  const y = kg => Math.max(padT, Math.min(H - padB, yRaw(kg)));

  const dTrend = serie.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${yRaw(p.pesoTrend).toFixed(1)}`).join(" ");
  const dArea = `${dTrend} L${x(serie.length - 1).toFixed(1)},${H - padB} L0,${H - padB} Z`;

  const ultimo = serie[serie.length - 1];
  const primo = serie[0];
  const tickKg = [hi - span * 0.18, (lo + hi) / 2, lo + span * 0.18];

  return (
    <div style={{ marginTop: 14 }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ display: "block", overflow: "visible" }}
        role="img" aria-label={`Peso da ${r1(primo.pesoTrend)} a ${r1(ultimo.pesoTrend)} chili in ${serie.length} giorni`}>
        <defs>
          <linearGradient id="areaPeso" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={LIME} stopOpacity="0.22" />
            <stop offset="100%" stopColor={LIME} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* griglia continua e quasi invisibile: una tacca sopra il fondo */}
        {tickKg.map((kg, i) => (
          <g key={i}>
            <line x1="0" y1={yRaw(kg)} x2={W - padR} y2={yRaw(kg)} stroke="#232327" strokeWidth="1" />
            <text x={W - padR + 6} y={yRaw(kg) + 3.5} fontSize="10" fill={T3} style={{ fontVariantNumeric: "tabular-nums" }}>
              {r1(kg)}
            </text>
          </g>
        ))}

        <path d={dArea} fill="url(#areaPeso)" />

        {grezzi.map(p => {
          const i = serie.indexOf(p);
          return <circle key={p.key} cx={x(i)} cy={y(p.pesoGrezzo)} r={p.rifiutata ? 2.6 : 1.9}
            fill={p.rifiutata ? ROSSO : "#FFFFFF"} opacity={p.rifiutata ? 0.85 : 0.2} />;
        })}

        <path d={dTrend} fill="none" stroke={LIME} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />

        {/* punto finale: alone tenue + anello del colore della card, così stacca */}
        <circle cx={x(serie.length - 1)} cy={yRaw(ultimo.pesoTrend)} r="9" fill={LIME} opacity="0.16" />
        <circle cx={x(serie.length - 1)} cy={yRaw(ultimo.pesoTrend)} r="4.2" fill={LIME} stroke="#151517" strokeWidth="2.5" />
      </svg>

      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10.5, color: T3, marginTop: 8, paddingRight: 34 }}>
        <span>{serie.length} giorni fa</span>
        <span>oggi</span>
      </div>
    </div>
  );
}

// ─── Dato secondario ──────────────────────────────────────────────────────────
function Dato({ label, valore, unita, colore = T1, nota }) {
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 12, color: T3, marginBottom: 5 }}>{label}</div>
      <div style={{ ...num, fontSize: 22, color: colore, lineHeight: 1.1 }}>
        {valore}
        {unita && <span style={{ fontSize: 11.5, color: T3, marginLeft: 3, fontFamily: "inherit" }}>{unita}</span>}
      </div>
      {nota && <div style={{ fontSize: 11, color: T3, marginTop: 4, lineHeight: 1.4 }}>{nota}</div>}
    </div>
  );
}

// ─── Vista ────────────────────────────────────────────────────────────────────

export function DispendioTab({ foodLog, bwLog, profile, todayKeyNow, obiettivoKcal, ritmoPctSett = 0, waistLog = {} }) {
  const oggiKey = todayKeyNow();
  const [periodo, setPeriodo] = useState(90);

  // La percentuale di grasso dà solo un punto di partenza a ρ: se non c'è la
  // circonferenza vita si parte da una stima per sesso, e il filtro la corregge
  // giorno per giorno.
  const percentualeGrasso = useMemo(() => {
    const chiavi = Object.keys(waistLog).filter(k => Number(waistLog[k]?.cm) > 0).sort();
    if (!chiavi.length || !profile?.heightCm) return null;
    const vita = Number(waistLog[chiavi[chiavi.length - 1]].cm);
    const costante = profile?.sex === "F" ? 76 : 64;
    const pct = costante - 20 * (Number(profile.heightCm) / vita);
    return pct > 3 && pct < 60 ? pct : null;
  }, [waistLog, profile]);

  const stima = useMemo(
    () => stimaAdattiva({ foodLog, bwLog, profile, oggiKey, percentualeGrasso }),
    [foodLog, bwLog, profile, oggiKey, percentualeGrasso]
  );

  const finestra = useMemo(
    () => fabbisognoReale({ foodLog, bwLog, oggiKey, finestra: 21 }),
    [foodLog, bwLog, oggiKey]
  );

  const suggerimento = useMemo(
    () => suggerimentoCalorie({ stima, targetAttuale: obiettivoKcal || 0, ritmoPctSett, profile }),
    [stima, obiettivoKcal, ritmoPctSett, profile]
  );

  const proiezione = useMemo(
    () => proiezionePeso({ stima, kcalTarget: obiettivoKcal || stima.tdee, giorni: 30 }),
    [stima, obiettivoKcal]
  );

  // Il periodo taglia solo la vista: la stima usa sempre tutta la storia.
  const serieVista = useMemo(() => {
    if (!stima.pronto) return [];
    return periodo === 0 ? stima.serie : stima.serie.slice(-periodo);
  }, [stima, periodo]);

  // ── Non pronto ──────────────────────────────────────────────────────────────
  if (!stima.pronto) {
    return (
      <div style={superficie}>
        <div style={{ ...etichetta, marginBottom: 10 }}>Dispendio reale</div>
        <div style={{ fontSize: 15, color: T1, lineHeight: 1.5, marginBottom: 12, fontWeight: 500 }}>
          {stima.motivo ? stima.motivo[0].toUpperCase() + stima.motivo.slice(1) + "." : "Dati insufficienti."}
        </div>
        <div style={{ fontSize: 13, color: T2, lineHeight: 1.6 }}>
          Servono il peso e i pasti registrati per qualche settimana. Fino ad
          allora vale la stima da formula
          {stima.prior ? <> — <b style={{ color: T1 }}>{stima.prior} kcal</b>, con un margine ampio</> : null}.
        </div>
        {(stima.giorni > 0 || stima.pesate > 0) && (
          <div style={{ display: "flex", gap: 16, marginTop: 18, paddingTop: 16, borderTop: "1px solid rgba(255,255,255,0.06)" }}>
            <Dato label="Storia" valore={stima.giorni} unita="gg" />
            <Dato label="Pesate" valore={stima.pesate} />
            <Dato label="Col diario" valore={stima.giorniKcal} unita="gg" />
          </div>
        )}
      </div>
    );
  }

  const scarto = finestra.pronto ? stima.tdee - finestra.kcalStimate : null;
  const opzioniPeriodo = [[30, "30g"], [90, "90g"], [0, "Tutto"]].filter(
    ([v]) => v === 0 || v <= stima.giorni + 15
  );

  return (
    <>
      {/* ── Il numero ─────────────────────────────────────────────────────── */}
      <div style={superficie}>
        <div style={etichetta}>Dispendio reale</div>

        <div style={{ display: "flex", alignItems: "flex-end", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
          <div style={{ ...num, fontSize: 52, color: T1, lineHeight: 0.92, letterSpacing: "-0.01em" }}>
            {r0(stima.tdee)}
          </div>
          <div style={{ paddingBottom: 5 }}>
            <div style={{ fontSize: 13.5, color: T2, fontWeight: 500 }}>kcal al giorno</div>
            <div style={{ fontSize: 11.5, color: T3, fontVariantNumeric: "tabular-nums" }}>margine ± {stima.sd}</div>
          </div>
        </div>

        <div style={{ marginTop: 20 }}>
          <Confidenza valore={stima.confidenza} />
        </div>

        {Math.abs(stima.fluidiKg) >= 0.3 && (
          <div style={{ marginTop: 18, padding: "12px 14px", background: "rgba(88,166,255,0.07)", border: "1px solid rgba(88,166,255,0.18)", borderRadius: 12, fontSize: 12.5, color: "#B8D4F5", lineHeight: 1.55 }}>
            Circa <b style={{ color: BLU }}>{stima.fluidiKg > 0 ? "+" : ""}{r1(stima.fluidiKg)} kg</b> di
            quello che segna la bilancia oggi è acqua e glicogeno. Non entra nel
            calcolo del dispendio.
          </div>
        )}
      </div>

      {/* ── Peso ──────────────────────────────────────────────────────────── */}
      <div style={superficie}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div style={etichetta}>Peso</div>
          {opzioniPeriodo.length > 1 && (
            <Periodo valore={periodo} onChange={setPeriodo} opzioni={opzioniPeriodo} />
          )}
        </div>

        <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
          <div style={{ ...num, fontSize: 34, color: T1, lineHeight: 1, letterSpacing: "-0.01em" }}>
            {r1(stima.pesoTrend)}
            <span style={{ fontSize: 15, color: T3, marginLeft: 4, fontFamily: "inherit" }}>kg</span>
          </div>
          <Pastiglia valore={stima.pendenzaKgSett} unita="kg/sett" />
        </div>
        <div style={{ fontSize: 11.5, color: T3, marginTop: 6 }}>
          tendenza depurata da acqua e oscillazioni
        </div>

        <Grafico serie={serieVista} />

        <div style={{ display: "flex", gap: 14, fontSize: 10.5, color: T3, marginTop: 4, flexWrap: "wrap" }}>
          <span><span style={{ color: "#FFF", opacity: 0.35 }}>●</span> pesate</span>
          <span><span style={{ color: LIME }}>—</span> tendenza</span>
          {stima.anomalie.length > 0 && <span><span style={{ color: ROSSO }}>●</span> scartate</span>}
        </div>
      </div>

      {/* ── Fase e proiezione, appaiate ───────────────────────────────────── */}
      <div style={{ display: "flex", gap: 12, marginBottom: 12 }}>
        <div style={{ ...superficie, flex: 1, marginBottom: 0, padding: 18 }}>
          <div style={{ fontSize: 12, color: T3, marginBottom: 6 }}>Fase attuale</div>
          <div style={{ ...num, fontSize: 20, color: COL_REGIME[stima.regime] || VERDE, lineHeight: 1.15 }}>
            {NOME_REGIME[stima.regime]}
          </div>
        </div>
        {proiezione && obiettivoKcal > 0 && (
          <div style={{ ...superficie, flex: 1, marginBottom: 0, padding: 18 }}>
            <div style={{ fontSize: 12, color: T3, marginBottom: 6 }}>Fra 30 giorni</div>
            <div style={{ ...num, fontSize: 20, color: T1, lineHeight: 1.15 }}>
              {r1(proiezione.peso)}<span style={{ fontSize: 12, color: T3, marginLeft: 3, fontFamily: "inherit" }}>kg</span>
            </div>
            <div style={{ fontSize: 10.5, color: T3, marginTop: 5, fontVariantNumeric: "tabular-nums" }}>
              fra {r1(proiezione.min)} e {r1(proiezione.max)}
            </div>
          </div>
        )}
      </div>

      {/* ── Obiettivo ─────────────────────────────────────────────────────── */}
      {obiettivoKcal > 0 && (
        <div style={superficie}>
          <div style={{ ...etichetta, marginBottom: 14 }}>Obiettivo calorico</div>
          {suggerimento.cambia ? (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <span style={{ ...num, fontSize: 20, color: T3, textDecoration: "line-through", textDecorationColor: "#4a4a4e" }}>
                  {r0(obiettivoKcal)}
                </span>
                <span style={{ color: T3, fontSize: 15 }}>→</span>
                <span style={{ ...num, fontSize: 34, color: LIME, lineHeight: 1, letterSpacing: "-0.01em" }}>
                  {r0(suggerimento.target)}
                </span>
                <Pastiglia valore={suggerimento.delta} unita="kcal" />
              </div>
              <div style={{ fontSize: 13, color: T2, lineHeight: 1.6, marginTop: 14 }}>
                {suggerimento.motivo}
              </div>
              <div style={{ fontSize: 11.5, color: T3, lineHeight: 1.5, marginTop: 10, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                Il consiglio non si applica da solo: lo imposti tu in Obiettivi.
              </div>
            </>
          ) : (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <span style={{ width: 8, height: 8, borderRadius: 999, background: VERDE, boxShadow: `0 0 10px ${VERDE}80`, flexShrink: 0 }} />
                <span style={{ fontSize: 15, color: T1, fontWeight: 600 }}>Il piano sta funzionando</span>
              </div>
              <div style={{ fontSize: 12.5, color: T2, lineHeight: 1.6, marginTop: 10 }}>
                {suggerimento.motivo[0].toUpperCase() + suggerimento.motivo.slice(1)}.
              </div>
              <div style={{ display: "flex", gap: 20, marginTop: 16, paddingTop: 14, borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                <Dato label="Obiettivo" valore={r0(obiettivoKcal)} unita="kcal" />
                <Dato label="Dispendio" valore={r0(stima.tdee)} unita="kcal" />
              </div>
            </>
          )}
        </div>
      )}

      {/* ── Controprova ───────────────────────────────────────────────────── */}
      <div style={superficie}>
        <div style={{ ...etichetta, marginBottom: 14 }}>Controprova</div>
        {finestra.pronto ? (
          <>
            <div style={{ display: "flex", gap: 20 }}>
              <Dato label="Metodo a finestra" valore={r0(finestra.kcalStimate)} unita="kcal" />
              <Dato label="Scarto" valore={(scarto > 0 ? "+" : "") + r0(scarto)} unita="kcal"
                colore={Math.abs(scarto) < 150 ? VERDE : ARANCIO} />
            </div>
            <div style={{ fontSize: 12.5, color: T2, lineHeight: 1.6, marginTop: 14 }}>
              {Math.abs(scarto) < 150
                ? "Due metodi diversi arrivano vicini: è un buon segno."
                : "I due metodi divergono. Di solito significa che il peso si è mosso per acqua, oppure che qualcosa è cambiato di recente e la media su 21 giorni deve ancora accorgersene."}
            </div>
          </>
        ) : (
          <div style={{ fontSize: 12.5, color: T2, lineHeight: 1.6 }}>
            {finestra.motivo || "Non ancora disponibile"}.
          </div>
        )}
      </div>

      {/* ── Segnalazioni ──────────────────────────────────────────────────── */}
      {(stima.anomalie.length > 0 || stima.ultimoCambio) && (
        <div style={superficie}>
          <div style={{ ...etichetta, marginBottom: 14 }}>Segnalazioni</div>
          {stima.ultimoCambio && (
            <div style={{ fontSize: 12.5, color: T2, lineHeight: 1.6, marginBottom: stima.anomalie.length ? 14 : 0 }}>
              Il <b style={{ color: T1 }}>{stima.ultimoCambio}</b> qualcosa è cambiato
              nell'andamento: la stima si è riallineata più in fretta del solito.
            </div>
          )}
          {stima.anomalie.length > 0 && (
            <div style={{ fontSize: 12.5, color: T2, lineHeight: 1.6 }}>
              {stima.anomalie.length === 1 ? "Una pesata" : `${stima.anomalie.length} pesate`} fuori scala
              {stima.anomalie.length <= 3 && <> ({stima.anomalie.join(", ")})</>}: non
              {stima.anomalie.length === 1 ? " è stata usata" : " sono state usate"} nel
              calcolo. Se il valore era giusto, correggilo in Storico.
            </div>
          )}
        </div>
      )}

      <div style={{ fontSize: 11, color: "#55555a", lineHeight: 1.65, padding: "4px 4px 12px" }}>
        La stima si basa su quanto registri. Se il diario è incompleto il numero
        è più basso del dispendio reale — ma resta utile per impostare
        l'obiettivo, perché anche l'obiettivo è nella stessa scala.
      </div>
    </>
  );
}
