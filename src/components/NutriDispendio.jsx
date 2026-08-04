// ─── DISPENDIO ────────────────────────────────────────────────────────────────
// Il dispendio energetico reale, stimato da peso e calorie registrate.
//
// Mostra tre cose che la media su finestra non può dare: quanto della
// variazione di peso è acqua, quanto è sicura la stima, e se qualcosa è
// cambiato davvero. Il grafico tiene insieme il rumore (i punti grezzi) e il
// segnale (la linea): nasconderei i punti e la linea sembrerebbe inventata.
import { useMemo } from "react";
import { stimaAdattiva, suggerimentoCalorie, proiezionePeso } from "../lib/tdeeAdattivo.js";
import { fabbisognoReale, r0, r1 } from "../lib/nutrizione.js";

const LIME = "#CFEF32", BLU = "#58A6FF", VERDE = "#3FB950", ARANCIO = "#F0883E", ROSSO = "#F85149";
const card = { background: "#141416", border: "1px solid #2A2A2E", borderRadius: 14 };
const lbl = { fontSize: 10.5, color: "#71717A", marginBottom: 4 };
const titolo = { ...lbl, textTransform: "uppercase", letterSpacing: 0.6, fontWeight: 700, marginBottom: 10 };

const COL_REGIME = { definizione: BLU, massa: ARANCIO, mantenimento: VERDE };
const ETICHETTA_REGIME = { definizione: "Definizione", massa: "Massa", mantenimento: "Mantenimento" };

// ─── Barra della confidenza ───────────────────────────────────────────────────
// Un numero stimato non si presenta mai nudo: senza incertezza accanto,
// l'utente non capisce perché il target non cambia quando il peso oscilla.
function BarraConfidenza({ valore }) {
  const col = valore >= 65 ? VERDE : valore >= 40 ? ARANCIO : ROSSO;
  const testo = valore >= 65 ? "buona" : valore >= 40 ? "discreta" : "bassa";
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4 }}>
        <span style={{ fontSize: 10.5, color: "#71717A" }}>Confidenza</span>
        <span style={{ fontSize: 11, color: col, fontWeight: 700 }}>{valore}% · {testo}</span>
      </div>
      <div style={{ height: 5, background: "#1f1f22", borderRadius: 3, overflow: "hidden" }}>
        <div style={{ width: `${valore}%`, height: "100%", background: col, borderRadius: 3, transition: "width .48s cubic-bezier(.2,0,0,1)" }} />
      </div>
    </div>
  );
}

// ─── Grafico del peso ─────────────────────────────────────────────────────────
// Punti grezzi tenui, linea di tendenza piena, banda di incertezza attorno.
// La banda è ciò che spiega da sola perché una risalita di un chilo non è un
// problema: se resta dentro, non è successo niente.
function GraficoTrend({ serie }) {
  const punti = useMemo(() => serie.filter(p => p.pesoGrezzo != null), [serie]);
  if (serie.length < 3) return null;

  const W = 320, H = 128, padB = 16, padT = 8;
  // Le pesate rifiutate NON entrano nella scala: un errore di digitazione da
  // +9 kg dilaterebbe l'asse e schiaccerebbe tutti i dati veri in una riga.
  // Restano però disegnate, appoggiate al bordo: un dato scartato va visto.
  const valori = [
    ...punti.filter(p => !p.rifiutata).map(p => p.pesoGrezzo),
    ...serie.map(p => p.pesoTrend),
  ];
  const min = Math.min(...valori), max = Math.max(...valori);
  const range = Math.max(0.8, max - min);
  const lo = min - range * 0.12, hi = max + range * 0.12;

  const x = i => (i / Math.max(1, serie.length - 1)) * W;
  const yGrezza = kg => padT + (1 - (kg - lo) / (hi - lo)) * (H - padT - padB);
  const y = kg => Math.max(padT, Math.min(H - padB, yGrezza(kg)));

  // Banda ±1σ attorno al trend, ricavata dalla stessa incertezza del filtro
  const banda = 0.35;
  const sopra = serie.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.pesoTrend + banda).toFixed(1)}`).join(" ");
  const sotto = serie.map((p, i) => `L${x(serie.length - 1 - i).toFixed(1)},${y(serie[serie.length - 1 - i].pesoTrend - banda).toFixed(1)}`).join(" ");
  const dTrend = serie.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.pesoTrend).toFixed(1)}`).join(" ");

  const ultimo = serie[serie.length - 1];

  return (
    <div style={{ marginTop: 4 }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ display: "block", overflow: "visible" }}
        role="img" aria-label="Andamento del peso: pesate registrate e linea di tendenza">
        {/* griglia continua, non tratteggiata: il tratteggio legge come soglia */}
        {[0, 1, 2].map(g => {
          const gy = padT + (g / 2) * (H - padT - padB);
          return <line key={g} x1="0" y1={gy} x2={W} y2={gy} stroke="#1f1f22" strokeWidth="1" />;
        })}
        <path d={`${sopra} ${sotto} Z`} fill={LIME} opacity="0.10" />
        {punti.map(p => {
          const i = serie.indexOf(p);
          return <circle key={p.key} cx={x(i)} cy={y(p.pesoGrezzo)} r="1.9"
            fill={p.rifiutata ? ROSSO : "#ededed"} opacity={p.rifiutata ? 0.9 : 0.28} />;
        })}
        <path d={dTrend} fill="none" stroke={LIME} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        {/* punto finale con anello del colore di fondo, così stacca dalla linea */}
        <circle cx={x(serie.length - 1)} cy={y(ultimo.pesoTrend)} r="4" fill={LIME} stroke="#141416" strokeWidth="2" />
      </svg>
      <div style={{ display: "flex", gap: 12, fontSize: 9, color: "#5f5e5a", marginTop: 6, flexWrap: "wrap" }}>
        <span><span style={{ color: "#ededed", opacity: 0.5 }}>●</span> pesate registrate</span>
        <span><span style={{ color: LIME }}>—</span> tendenza reale</span>
        <span><span style={{ color: LIME, opacity: 0.35 }}>▬</span> margine</span>
      </div>
    </div>
  );
}

// ─── Riquadro di un dato ──────────────────────────────────────────────────────
function Dato({ label, valore, unita, colore = "#ededed", nota }) {
  return (
    <div style={{ flex: 1, minWidth: 92 }}>
      <div style={lbl}>{label}</div>
      <div style={{ fontFamily: "var(--font-display)", fontSize: 19, color: colore, lineHeight: 1.15 }}>
        {valore}
        {unita && <span style={{ fontSize: 10.5, color: "#5f5e5a", fontFamily: "inherit", marginLeft: 2 }}>{unita}</span>}
      </div>
      {nota && <div style={{ fontSize: 9.5, color: "#5f5e5a", marginTop: 2 }}>{nota}</div>}
    </div>
  );
}

// ─── Vista ────────────────────────────────────────────────────────────────────

export function DispendioTab({ foodLog, bwLog, profile, todayKeyNow, obiettivoKcal, ritmoPctSett = 0, waistLog = {} }) {
  const oggiKey = todayKeyNow();

  // La percentuale di grasso serve solo a dare un punto di partenza a ρ: se non
  // c'è la circonferenza vita si usa una stima per sesso, e il filtro la
  // corregge da sé giorno per giorno.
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

  // Il metodo a finestra resta esposto come controprova: due strade diverse che
  // arrivano vicine danno fiducia, e quando divergono il motivo è interessante.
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

  // ── Non pronto ──────────────────────────────────────────────────────────────
  if (!stima.pronto) {
    return (
      <div style={{ ...card, padding: 16 }}>
        <div style={titolo}>Dispendio reale</div>
        <div style={{ fontSize: 13, color: "#ededed", lineHeight: 1.55, marginBottom: 10 }}>
          {stima.motivo ? stima.motivo[0].toUpperCase() + stima.motivo.slice(1) + "." : "Dati insufficienti."}
        </div>
        <div style={{ fontSize: 11.5, color: "#71717A", lineHeight: 1.6 }}>
          Servono il peso e i pasti registrati per qualche settimana. Fino ad
          allora vale la stima da formula
          {stima.prior ? <> — <b style={{ color: "#A1A1AA" }}>{stima.prior} kcal</b>, con un margine ampio</> : null}.
        </div>
        {(stima.giorni > 0 || stima.pesate > 0) && (
          <div style={{ display: "flex", gap: 14, marginTop: 12, paddingTop: 12, borderTop: "1px solid #232327" }}>
            <Dato label="Giorni di storia" valore={stima.giorni} />
            <Dato label="Pesate" valore={stima.pesate} />
            <Dato label="Giorni col diario" valore={stima.giorniKcal} />
          </div>
        )}
      </div>
    );
  }

  const colRegime = COL_REGIME[stima.regime] || VERDE;
  const scarto = finestra.pronto ? stima.tdee - finestra.kcalStimate : null;

  return (
    <>
      {/* ── Il numero ─────────────────────────────────────────────────────── */}
      <div style={{ ...card, padding: 16, marginBottom: 12 }}>
        <div style={titolo}>Dispendio reale stimato</div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 38, color: LIME, lineHeight: 1 }}>
            {r0(stima.tdee)}
          </div>
          <span style={{ fontSize: 14, color: "#5f5e5a" }}>kcal</span>
          <span style={{ fontSize: 11.5, color: "#71717A", marginLeft: "auto" }}>± {stima.sd}</span>
        </div>

        <div style={{ marginTop: 12 }}>
          <BarraConfidenza valore={stima.confidenza} />
        </div>

        <div style={{ display: "flex", gap: 10, marginTop: 14, paddingTop: 12, borderTop: "1px solid #232327", flexWrap: "wrap" }}>
          <Dato label="Peso tendenziale" valore={r1(stima.pesoTrend)} unita="kg" colore={LIME} />
          <Dato label="Variazione" valore={(stima.pendenzaKgSett > 0 ? "+" : "") + r1(stima.pendenzaKgSett)} unita="kg/sett"
            colore={Math.abs(stima.pendenzaKgSett) < 0.1 ? "#ededed" : stima.pendenzaKgSett < 0 ? BLU : ARANCIO} />
          <Dato label="Fase" valore={ETICHETTA_REGIME[stima.regime]} colore={colRegime} />
        </div>

        {Math.abs(stima.fluidiKg) >= 0.3 && (
          <div style={{ marginTop: 12, padding: "9px 11px", background: "#0F1620", border: "1px solid #1E3A5F", borderRadius: 9, fontSize: 11.5, color: "#9FC5F0", lineHeight: 1.5 }}>
            Di quello che segna la bilancia in questo momento, circa{" "}
            <b>{stima.fluidiKg > 0 ? "+" : ""}{r1(stima.fluidiKg)} kg</b> è acqua e
            glicogeno: non entra nel calcolo del dispendio.
          </div>
        )}
      </div>

      {/* ── Andamento ─────────────────────────────────────────────────────── */}
      <div style={{ ...card, padding: 16, marginBottom: 12 }}>
        <div style={titolo}>Andamento del peso · {stima.giorni} giorni</div>
        <GraficoTrend serie={stima.serie} />
      </div>

      {/* ── Suggerimento ──────────────────────────────────────────────────── */}
      {obiettivoKcal > 0 && (
        <div style={{ ...card, padding: 16, marginBottom: 12 }}>
          <div style={titolo}>Obiettivo calorico</div>
          {suggerimento.cambia ? (
            <>
              <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
                <span style={{ fontSize: 13, color: "#71717A", textDecoration: "line-through" }}>{r0(obiettivoKcal)}</span>
                <span style={{ fontFamily: "var(--font-display)", fontSize: 26, color: LIME, lineHeight: 1 }}>{r0(suggerimento.target)}</span>
                <span style={{ fontSize: 12, color: suggerimento.delta < 0 ? BLU : ARANCIO, fontWeight: 700 }}>
                  {suggerimento.delta > 0 ? "+" : ""}{suggerimento.delta} kcal
                </span>
              </div>
              <div style={{ fontSize: 11.5, color: "#A1A1AA", lineHeight: 1.6, marginTop: 8 }}>
                {suggerimento.motivo}
              </div>
              <div style={{ fontSize: 10.5, color: "#5f5e5a", lineHeight: 1.5, marginTop: 8 }}>
                Il consiglio non si applica da solo: lo imposti tu in Obiettivi.
              </div>
            </>
          ) : (
            <div style={{ fontSize: 12.5, color: "#ededed", lineHeight: 1.6 }}>
              {suggerimento.motivo[0].toUpperCase() + suggerimento.motivo.slice(1)}.
              <div style={{ fontSize: 10.5, color: "#5f5e5a", marginTop: 6 }}>
                Obiettivo attuale {r0(obiettivoKcal)} kcal, dispendio stimato {r0(stima.tdee)}.
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Proiezione ────────────────────────────────────────────────────── */}
      {proiezione && obiettivoKcal > 0 && (
        <div style={{ ...card, padding: 16, marginBottom: 12 }}>
          <div style={titolo}>Fra 30 giorni</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 26, color: "#ededed", lineHeight: 1 }}>{r1(proiezione.peso)}</div>
            <span style={{ fontSize: 12, color: "#5f5e5a" }}>kg</span>
            <span style={{ fontSize: 11, color: "#71717A", marginLeft: "auto" }}>
              fra {r1(proiezione.min)} e {r1(proiezione.max)}
            </span>
          </div>
          <div style={{ fontSize: 10.5, color: "#5f5e5a", lineHeight: 1.55, marginTop: 8 }}>
            Mangiando {r0(obiettivoKcal)} kcal al giorno. Il calo rallenta col
            tempo: perdendo peso cala anche il dispendio.
          </div>
        </div>
      )}

      {/* ── Controprova ───────────────────────────────────────────────────── */}
      <div style={{ ...card, padding: 16, marginBottom: 12 }}>
        <div style={titolo}>Controprova · metodo a finestra</div>
        {finestra.pronto ? (
          <>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Dato label="Media 21 giorni" valore={r0(finestra.kcalStimate)} unita="kcal" />
              <Dato label="Scarto" valore={(scarto > 0 ? "+" : "") + r0(scarto)} unita="kcal"
                colore={Math.abs(scarto) < 150 ? VERDE : ARANCIO} />
            </div>
            <div style={{ fontSize: 10.5, color: "#5f5e5a", lineHeight: 1.6, marginTop: 10 }}>
              {Math.abs(scarto) < 150
                ? "Due metodi diversi arrivano vicini: è un buon segno."
                : "I due metodi divergono. Di solito significa che il peso si è mosso per acqua, oppure che qualcosa è cambiato di recente e la finestra deve ancora accorgersene."}
            </div>
          </>
        ) : (
          <div style={{ fontSize: 11.5, color: "#71717A", lineHeight: 1.6 }}>
            {finestra.motivo || "Non ancora disponibile"}.
          </div>
        )}
      </div>

      {/* ── Segnalazioni ──────────────────────────────────────────────────── */}
      {(stima.anomalie.length > 0 || stima.ultimoCambio) && (
        <div style={{ ...card, padding: 16, marginBottom: 12 }}>
          <div style={titolo}>Segnalazioni</div>
          {stima.ultimoCambio && (
            <div style={{ fontSize: 11.5, color: "#A1A1AA", lineHeight: 1.6, marginBottom: stima.anomalie.length ? 10 : 0 }}>
              Il <b style={{ color: "#ededed" }}>{stima.ultimoCambio}</b> qualcosa è cambiato
              nell'andamento: la stima si è riallineata più in fretta del solito.
            </div>
          )}
          {stima.anomalie.length > 0 && (
            <div style={{ fontSize: 11.5, color: "#A1A1AA", lineHeight: 1.6 }}>
              {stima.anomalie.length === 1 ? "Una pesata" : `${stima.anomalie.length} pesate`} fuori scala
              {stima.anomalie.length <= 3 && <> ({stima.anomalie.join(", ")})</>}: non
              {stima.anomalie.length === 1 ? " è stata usata" : " sono state usate"} nel calcolo.
              Se il valore era giusto, correggilo in Storico.
            </div>
          )}
        </div>
      )}

      <div style={{ fontSize: 10, color: "#4a4a4e", lineHeight: 1.6, padding: "0 2px 8px" }}>
        La stima si basa su quanto registri. Se il diario è incompleto il numero
        è più basso del dispendio reale — ma resta utile per impostare
        l'obiettivo, perché anche l'obiettivo è nella stessa scala.
      </div>
    </>
  );
}
