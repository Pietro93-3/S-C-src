// ─── ANALISI ──────────────────────────────────────────────────────────────────
// Andamenti su una finestra di giorni: calorie contro obiettivo, peso, macro
// medi, aderenza e il confronto fra giorni di allenamento e giorni di riposo —
// l'incrocio che è possibile solo perché la stessa app conosce entrambi i dati.
import { useState, useMemo } from "react";
import { analisiPeriodo, mediaMobilePeso, shiftKey, livelloVita, vitaAltezza, incrocioPesoVita, SOGLIE_VITA, r0, r1 } from "../lib/nutrizione.js";

const LIME = "#CFEF32", C_CARB = "#58A6FF", C_PROT = "#B47FE0", C_GRAS = "#F0883E", ACQUA = "#2DD4BF", VERDE = "#3FB950";
const COL_LIV = { basso: VERDE, medio: C_GRAS, alto: "#F85149" };
const card = { background: "#141416", border: "1px solid #2A2A2E", borderRadius: 14 };
const lbl = { fontSize: 12, color: "#71717A", marginBottom: 4 };
const titolo = { ...lbl, textTransform: "uppercase", letterSpacing: 0.6, fontWeight: 700, marginBottom: 10 };

// Barre delle calorie giorno per giorno, con la linea dell'obiettivo
function GraficoKcal({ serie, obiettivo }) {
  const valori = serie.filter(g => g.kcal != null).map(g => g.kcal);
  if (!valori.length) return null;
  const max = Math.max(...valori, obiettivo || 0) * 1.1;
  const H = 90;
  const yObiettivo = obiettivo > 0 ? H - (obiettivo / max) * H : null;

  return (
    <div style={{ position: "relative", marginTop: 6 }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: H }}>
        {serie.map(g => {
          if (g.kcal == null) return <div key={g.k} style={{ flex: 1, height: 3, background: "#1a1a1d", borderRadius: 1 }} />;
          const h = Math.max(2, (g.kcal / max) * H);
          const sopra = obiettivo > 0 && g.kcal > obiettivo;
          return (
            <div key={g.k} title={`${g.k}: ${r0(g.kcal)} kcal`}
              style={{ flex: 1, height: h, background: sopra ? C_GRAS : LIME, opacity: g.allenamento ? 1 : 0.55, borderRadius: "2px 2px 0 0" }} />
          );
        })}
      </div>
      {yObiettivo != null && (
        <div style={{ position: "absolute", left: 0, right: 0, top: yObiettivo, borderTop: "1px dashed #58A6FF88", pointerEvents: "none" }}>
          <span style={{ position: "absolute", right: 0, top: -13, fontSize: 11.5, color: "#58A6FF" }}>{obiettivo}</span>
        </div>
      )}
      <div style={{ display: "flex", gap: 12, fontSize: 11.5, color: "#5f5e5a", marginTop: 6, flexWrap: "wrap" }}>
        <span><span style={{ color: LIME }}>■</span> giorno di allenamento</span>
        <span><span style={{ color: LIME, opacity: 0.55 }}>■</span> riposo</span>
        <span><span style={{ color: C_GRAS }}>■</span> sopra obiettivo</span>
      </div>
    </div>
  );
}

// Andamento del peso: punti giornalieri, media mobile a 7 giorni e tendenza.
// La media mobile è la linea che conta: il peso singolo oscilla di 1-2 kg per
// acqua e glicogeno, e da solo nasconde la direzione reale.
function GraficoPeso({ serie, trendKgSett, mediaMobile = [] }) {
  const punti = serie.map((g, i) => ({ i, k: g.k, kg: g.kg })).filter(p => p.kg != null);
  if (punti.length < 2) return null;

  // Allinea la media mobile agli stessi indici della serie mostrata
  const mediaPerData = new Map(mediaMobile.map(m => [m.date, m.media]));
  const puntiMedia = punti.map(p => ({ i: p.i, m: mediaPerData.get(p.k) })).filter(p => p.m != null);

  const valori = [...punti.map(p => p.kg), ...puntiMedia.map(p => p.m)];
  const min = Math.min(...valori), max = Math.max(...valori);
  const range = Math.max(0.6, max - min);
  const W = 100, H = 60;
  const x = i => (i / (serie.length - 1)) * W;
  const y = kg => H - ((kg - min) / range) * H;
  const d = punti.map((p, idx) => `${idx ? "L" : "M"}${x(p.i).toFixed(1)},${y(p.kg).toFixed(1)}`).join(" ");
  const dMedia = puntiMedia.map((p, idx) => `${idx ? "L" : "M"}${x(p.i).toFixed(1)},${y(p.m).toFixed(1)}`).join(" ");

  // Retta di tendenza fra il primo e l'ultimo punto secondo la pendenza calcolata
  const giorniSpan = punti[punti.length - 1].i - punti[0].i;
  const kgGiorno = (trendKgSett || 0) / 7;
  const kgs = punti.map(p => p.kg);
  const mediaKg = kgs.reduce((s, v) => s + v, 0) / kgs.length;
  const centroI = (punti[0].i + punti[punti.length - 1].i) / 2;
  const yTrend = i => y(mediaKg + (i - centroI) * kgGiorno);

  return (
    <>
      <svg width="100%" height="72" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ display: "block", marginTop: 8, overflow: "visible" }}>
        <path d={d} fill="none" stroke="#2A2A2E" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
        {punti.map(p => <circle key={p.i} cx={x(p.i)} cy={y(p.kg)} r="0.8" fill="#4a4a50" vectorEffect="non-scaling-stroke" />)}
        {giorniSpan > 0 && (
          <line x1={x(punti[0].i)} y1={yTrend(punti[0].i)} x2={x(punti[punti.length - 1].i)} y2={yTrend(punti[punti.length - 1].i)}
            stroke={ACQUA} strokeWidth="1" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
        )}
        {dMedia && <path d={dMedia} fill="none" stroke={LIME} strokeWidth="1.8" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />}
      </svg>
      <div style={{ display: "flex", gap: 12, fontSize: 11.5, color: "#5f5e5a", marginTop: 5, flexWrap: "wrap" }}>
        <span><span style={{ color: LIME }}>—</span> media 7 giorni</span>
        <span><span style={{ color: ACQUA }}>‑ ‑</span> tendenza</span>
        <span style={{ marginLeft: "auto" }}>{r1(min)} – {r1(max)} kg</span>
      </div>
    </>
  );
}

// Andamento della circonferenza vita: in massa il peso sale comunque, il
// girovita dice se sta salendo per i motivi giusti.
function CardVita({ waistLog, oggiKey, giorni, sesso = "M", altezzaCm, trendPesoKgSett }) {
  const dati = useMemo(() => {
    const da = shiftKey(oggiKey, -(giorni - 1));
    const punti = Object.keys(waistLog)
      .filter(k => k >= da && k <= oggiKey && Number(waistLog[k]?.cm) > 0)
      .sort()
      .map(k => ({ k, cm: Number(waistLog[k].cm) }));
    if (punti.length < 2) return { punti, pronto: false };
    const primo = punti[0], ultimo = punti[punti.length - 1];
    return {
      punti, pronto: true,
      iniziale: primo.cm, attuale: ultimo.cm,
      delta: Math.round((ultimo.cm - primo.cm) * 10) / 10,
    };
  }, [waistLog, oggiKey, giorni]);

  if (!dati.punti.length) return null;

  const soglie = SOGLIE_VITA[sesso] || SOGLIE_VITA.M;
  const liv = dati.pronto ? livelloVita(dati.attuale, sesso) : null;
  const vh = dati.pronto ? vitaAltezza(dati.attuale, altezzaCm) : null;
  const incrocio = dati.pronto
    ? incrocioPesoVita({ trendPesoKgSett, deltaVitaCm: dati.delta, settimane: Math.max(1, Math.round(giorni / 7)) })
    : null;

  return (
    <div style={{ ...card, padding: 14, marginBottom: 12 }}>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 6 }}>
        <span style={{ ...titolo, marginBottom: 0, flex: 1 }}>Circonferenza vita</span>
        <span style={{ fontSize: 12, color: "#71717A" }}>{dati.punti.length} misure</span>
      </div>
      {dati.pronto ? (
        <>
          <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
            <span style={{ fontFamily: "var(--font-display)", fontSize: 30, fontWeight: 600, color: dati.delta > 0 ? C_GRAS : dati.delta < 0 ? VERDE : "#e8e8e8", lineHeight: 1 }}>
              {dati.delta > 0 ? "+" : ""}{dati.delta}
            </span>
            <span style={{ fontSize: 11.5, color: "#71717A" }}>cm nel periodo</span>
            <span style={{ marginLeft: "auto", fontSize: 11.5, color: "#A1A1AA" }}>oggi {dati.attuale} cm</span>
          </div>

          {/* Dove ti colloca la misura, con le soglie di riferimento */}
          {liv && (
            <div style={{ marginTop: 9 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 5 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: COL_LIV[liv.id] }}>{liv.label}</span>
                {vh && <span style={{ fontSize: 12, color: "#5f5e5a" }}>· vita/altezza {vh}{vh < 0.5 ? " (sotto 0,50: buono)" : " (sopra 0,50)"}</span>}
              </div>
              {/* Barra con le due soglie OMS per il sesso */}
              <div style={{ position: "relative", height: 4, background: "#1f1f22", borderRadius: 2 }}>
                <div style={{ width: `${Math.min(100, dati.attuale / (soglie.alto * 1.25) * 100)}%`, height: "100%", background: COL_LIV[liv.id], borderRadius: 2 }} />
                {[soglie.ok, soglie.alto].map(s => (
                  <span key={s} style={{ position: "absolute", left: `${s / (soglie.alto * 1.25) * 100}%`, top: -2, width: 1, height: 8, background: "#5f5e5a" }} />
                ))}
              </div>
              <div style={{ fontSize: 11.5, color: "#5f5e5a", marginTop: 3 }}>
                soglie {soglie.ok} e {soglie.alto} cm ({sesso === "F" ? "donna" : "uomo"})
              </div>
            </div>
          )}

          {/* La lettura che conta: peso e girovita insieme */}
          {incrocio && (
            <div style={{ marginTop: 10, padding: "9px 11px", borderRadius: 9,
              background: incrocio.esito === "buono" ? "rgba(63,185,80,0.07)" : incrocio.esito === "attenzione" ? "rgba(240,136,62,0.07)" : "#0A0A0B",
              border: `1px solid ${incrocio.esito === "buono" ? "#3FB95044" : incrocio.esito === "attenzione" ? "#F0883E44" : "#1f1f22"}` }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: incrocio.esito === "buono" ? VERDE : incrocio.esito === "attenzione" ? C_GRAS : "#A1A1AA", marginBottom: 3 }}>
                {incrocio.titolo}
              </div>
              <div style={{ fontSize: 11.5, color: "#A1A1AA", lineHeight: 1.55 }}>{incrocio.testo}</div>
            </div>
          )}

          <div style={{ fontSize: 11.5, color: "#5f5e5a", marginTop: 9, lineHeight: 1.55, borderTop: "1px solid #1f1f22", paddingTop: 7 }}>
            Misura all'altezza dell'ombelico, a digiuno e senza trattenere il respiro, una volta a settimana.
            Le soglie sono riferimenti di popolazione: su un fisico molto muscoloso il girovita può essere alto senza essere grasso viscerale.
          </div>
        </>
      ) : (
        <div style={{ fontSize: 12, color: "#71717A", lineHeight: 1.6 }}>
          Una sola misura: serve una seconda misurazione per vedere l'andamento.
          Misura all'altezza dell'ombelico, a digiuno, una volta a settimana e sempre allo stesso modo.
        </div>
      )}
    </div>
  );
}

export function AnalisiTab({ foodLog, bwLog, sessions, todayKeyNow, obiettivoKcal, obiettivoProt, waistLog = {}, profile = {} }) {
  const [giorni, setGiorni] = useState(30);
  const a = useMemo(
    () => analisiPeriodo({ foodLog, bwLog, sessions, oggiKey: todayKeyNow(), giorni, obiettivo: obiettivoKcal }),
    [foodLog, bwLog, sessions, todayKeyNow, giorni, obiettivoKcal]
  );
  const mediaMobile = useMemo(() => mediaMobilePeso(bwLog, 7), [bwLog]);

  if (a.giorniLoggati === 0) {
    return (
      <div style={{ ...card, padding: 22, textAlign: "center", fontSize: 12.5, color: "#71717A", lineHeight: 1.6 }}>
        Nessun dato in questo periodo. Registra i pasti nel diario, oppure inserisci lo storico dalla scheda Storico.
      </div>
    );
  }

  const tile = (valore, etichetta, colore = "#e8e8e8", sotto = null) => (
    <div style={{ flex: 1, background: "#0A0A0B", borderRadius: 10, padding: "10px 6px", textAlign: "center", minWidth: 0 }}>
      <div style={{ fontFamily: "var(--font-display)", fontSize: 20, color: colore, lineHeight: 1.1 }}>{valore}</div>
      <div style={{ fontSize: 11.5, color: "#71717A" }}>{etichetta}</div>
      {sotto && <div style={{ fontSize: 11.5, color: "#5f5e5a", marginTop: 2 }}>{sotto}</div>}
    </div>
  );

  return (
    <>
      <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
        {[14, 30, 90].map(g => (
          <button key={g} onClick={() => setGiorni(g)}
            style={{ flex: 1, padding: "7px 0", borderRadius: 9, border: "none", background: giorni === g ? "#222226" : "transparent", color: giorni === g ? "#ededed" : "#71717A", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>
            {g} giorni
          </button>
        ))}
      </div>

      {/* Calorie */}
      <div style={{ ...card, padding: 14, marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "center", marginBottom: 4 }}>
          <span style={{ ...titolo, marginBottom: 0, flex: 1 }}>Calorie</span>
          <span style={{ fontSize: 12, color: "#71717A" }}>{a.giorniLoggati} giorni su {a.giorni}</span>
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
          <span style={{ fontFamily: "var(--font-display)", fontSize: 34, fontWeight: 600, color: LIME, lineHeight: 1 }}>{a.kcalMedia}</span>
          <span style={{ fontSize: 11.5, color: "#71717A" }}>kcal in media</span>
        </div>
        <GraficoKcal serie={a.serie} obiettivo={obiettivoKcal} />
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          {tile(a.kcalMin, "minimo")}
          {tile(a.kcalMax, "massimo")}
          {a.aderenza && tile(`${a.aderenza.pct}%`, "in linea", a.aderenza.pct >= 70 ? "#3FB950" : a.aderenza.pct >= 50 ? C_GRAS : "#F85149", `${a.aderenza.dentro}/${a.aderenza.totale} giorni`)}
        </div>
        {a.aderenza && (
          <div style={{ fontSize: 12, color: "#5f5e5a", marginTop: 8, lineHeight: 1.5 }}>
            Giorni entro il 10% dell'obiettivo. Scarto medio {a.aderenza.scartoMedio > 0 ? "+" : ""}{a.aderenza.scartoMedio} kcal al giorno.
          </div>
        )}
      </div>

      {/* Macro medi */}
      <div style={{ ...card, padding: 14, marginBottom: 12 }}>
        <div style={titolo}>Macronutrienti medi</div>
        <div style={{ display: "flex", gap: 8 }}>
          {tile(`${a.macroMedi.carb} g`, "carboidrati", C_CARB)}
          {tile(`${a.macroMedi.prot} g`, "proteine", C_PROT, a.protPerKg != null ? `${a.protPerKg} g/kg` : null)}
          {tile(`${a.macroMedi.gras} g`, "grassi", C_GRAS)}
        </div>
        {a.protPerKg != null && (
          <div style={{ fontSize: 12, color: a.protPerKg >= 1.6 ? "#3FB950" : C_GRAS, marginTop: 8, lineHeight: 1.5 }}>
            {a.protPerKg >= 1.6
              ? `Proteine adeguate per chi si allena con i pesi (${a.protPerKg} g per kg di peso).`
              : `Proteine sotto il riferimento di 1,6 g/kg usato per chi si allena con i pesi (sei a ${a.protPerKg}).`}
            {obiettivoProt > 0 && ` Obiettivo impostato: ${obiettivoProt} g.`}
          </div>
        )}
      </div>

      {/* Peso */}
      {a.pesate >= 2 && (
        <div style={{ ...card, padding: 14, marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", marginBottom: 4 }}>
            <span style={{ ...titolo, marginBottom: 0, flex: 1 }}>Peso</span>
            <span style={{ fontSize: 12, color: "#71717A" }}>{a.pesate} pesate</span>
          </div>
          {a.trendKgSett != null && (
            <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
              <span style={{ fontFamily: "var(--font-display)", fontSize: 30, fontWeight: 600, lineHeight: 1, color: a.trendKgSett < -0.05 ? C_CARB : a.trendKgSett > 0.05 ? C_GRAS : "#e8e8e8" }}>
                {a.trendKgSett > 0 ? "+" : ""}{a.trendKgSett}
              </span>
              <span style={{ fontSize: 11.5, color: "#71717A" }}>kg a settimana</span>
              <span style={{ marginLeft: "auto", fontSize: 11.5, color: "#A1A1AA" }}>oggi {a.pesoRif} kg</span>
            </div>
          )}
          <GraficoPeso serie={a.serie} trendKgSett={a.trendKgSett} mediaMobile={mediaMobile} />
        </div>
      )}

      <CardVita waistLog={waistLog} oggiKey={todayKeyNow()} giorni={giorni}
        sesso={profile?.sex === "F" ? "F" : "M"} altezzaCm={profile?.heightCm} trendPesoKgSett={a.trendKgSett} />

      {/* Allenamento contro riposo */}
      <div style={{ ...card, padding: 14 }}>
        <div style={titolo}>Allenamento e riposo</div>
        {a.confrontoAllenamento ? (
          <>
            <div style={{ display: "flex", gap: 8 }}>
              {tile(a.confrontoAllenamento.allenamento, "giorni allenamento", LIME, `${a.confrontoAllenamento.giorniAll} giorni`)}
              {tile(a.confrontoAllenamento.riposo, "giorni riposo", "#A1A1AA", `${a.confrontoAllenamento.giorniRip} giorni`)}
              {tile(`${a.confrontoAllenamento.differenza > 0 ? "+" : ""}${a.confrontoAllenamento.differenza}`, "differenza",
                Math.abs(a.confrontoAllenamento.differenza) < 50 ? "#71717A" : a.confrontoAllenamento.differenza > 0 ? "#3FB950" : C_GRAS)}
            </div>
            <div style={{ fontSize: 12, color: "#5f5e5a", marginTop: 8, lineHeight: 1.55 }}>
              {Math.abs(a.confrontoAllenamento.differenza) < 50
                ? "Mangi praticamente allo stesso modo nei giorni di allenamento e in quelli di riposo."
                : a.confrontoAllenamento.differenza > 0
                  ? `Nei giorni di allenamento mangi ${a.confrontoAllenamento.differenza} kcal in più.`
                  : `Nei giorni di allenamento mangi ${Math.abs(a.confrontoAllenamento.differenza)} kcal in meno che a riposo.`}
            </div>
          </>
        ) : (
          <div style={{ fontSize: 12, color: "#71717A", lineHeight: 1.6 }}>
            Servono almeno 3 giorni di allenamento e 3 di riposo con i pasti registrati per confrontarli.
          </div>
        )}
      </div>

      <div style={{ fontSize: 11.5, color: "#5f5e5a", marginTop: 12, lineHeight: 1.55 }}>
        I giorni senza pasti registrati sono esclusi dalle medie, non contati come zero.
      </div>
    </>
  );
}
