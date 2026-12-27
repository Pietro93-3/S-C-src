// ─── PESO TENDENZIALE ─────────────────────────────────────────────────────────
// La pagina di dettaglio del peso. Mostra insieme le pesate grezze e la linea
// di tendenza: è il confronto fra le due che spiega perché il numero della
// bilancia non è il numero che conta.
import { useMemo, useState } from "react";
import { ui, radiusUi, spaceUi, typeUi } from "../lib/tokens.js";
import { r0, r1 } from "../lib/nutrizione.js";
import { proiezionePeso, densitaEnergetica } from "../lib/tdeeAdattivo.js";
import { Periodo } from "./NutriDispendio.jsx";

const TREND = "#8B71EE", GREZZO = "#FFFFFF", BLU = "#5B8DFF", ARANCIO = "#D9713C", VERDE = "#3FB950";
const T1 = ui.t1, T2 = ui.t2, T3 = ui.t3;

const dataIt = k => new Date(k + "T00:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "short" });
const giornoIt = k => new Date(k + "T00:00:00").toLocaleDateString("it-IT", { weekday: "short" });

// ─── Grafico ──────────────────────────────────────────────────────────────────
export function GraficoPeso({ serie, colore = TREND }) {
  if (serie.length < 2) return null;
  const W = 320, H = 168, padT = 10, padB = 22, padR = 42;

  const grezzi = serie.filter(p => p.pesoGrezzo != null && !p.rifiutata);
  const valori = [...grezzi.map(p => p.pesoGrezzo), ...serie.map(p => p.pesoTrend)];
  const min = Math.min(...valori), max = Math.max(...valori);
  const pad = Math.max(0.4, (max - min) * 0.22);
  const lo = min - pad, hi = max + pad;
  const span = Math.max(0.1, hi - lo);

  const x = i => (i / Math.max(1, serie.length - 1)) * (W - padR);
  const y = v => padT + (1 - (v - lo) / span) * (H - padT - padB);
  const d = serie.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.pesoTrend).toFixed(1)}`).join(" ");
  const tick = [hi, (hi + lo) / 2, lo];
  const passo = Math.max(1, Math.floor(serie.length / 7));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ display: "block", overflow: "visible" }}
      role="img" aria-label={`Peso da ${r1(serie[0].pesoTrend)} a ${r1(serie[serie.length - 1].pesoTrend)} chili`}>
      {tick.map((v, i) => (
        <g key={i}>
          <line x1="0" y1={y(v)} x2={W - padR} y2={y(v)} stroke="#232327" strokeWidth="1"
            strokeDasharray={i === 1 ? "3 3" : undefined} />
          <text x={W - padR + 7} y={y(v) + 3.5} fontSize="12" fill={T2} style={{ fontVariantNumeric: "tabular-nums" }}>
            {String(r1(v)).replace(".", ",")}
          </text>
        </g>
      ))}

      {/* pesate grezze: non si nascondono mai, sono la prova che la linea è una
          lettura e non un'invenzione */}
      {grezzi.map(p => {
        const i = serie.indexOf(p);
        return <circle key={p.key} cx={x(i)} cy={y(p.pesoGrezzo)} r="2" fill={GREZZO} opacity="0.28" />;
      })}

      <path d={d} fill="none" stroke={colore} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

      {serie.filter((_, i) => i % passo === 0 || i === serie.length - 1).map(p => {
        const i = serie.indexOf(p);
        return <circle key={p.key} cx={x(i)} cy={y(p.pesoTrend)} r="3.2" fill={ui.card} stroke={colore} strokeWidth="2" />;
      })}

      {serie.filter((_, i) => i % (serie.length > 10 ? passo * 2 : passo) === 0).slice(0, 7).map(p => {
        const i = serie.indexOf(p);
        return <text key={p.key} x={x(i)} y={H - 4} fontSize="12" fill={T2} textAnchor={i === 0 ? "start" : "middle"}>{serie.length > 10 ? `${Number(p.key.slice(8))}/${Number(p.key.slice(5, 7))}` : giornoIt(p.key)}</text>;
      })}
    </svg>
  );
}

// ─── Card di un dato ──────────────────────────────────────────────────────────
function CardDato({ valore, unita, titolo, testo, colore = T1 }) {
  return (
    <div style={{ display: "flex", gap: 16, background: ui.card, borderRadius: radiusUi.card, padding: 18, marginBottom: 10 }}>
      <div style={{ width: 86, flexShrink: 0 }}>
        <div style={{ fontSize: 22, fontWeight: 650, color: colore, letterSpacing: "-0.025em", lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>
          {valore}
        </div>
        <div style={{ ...typeUi.meta, color: T3, marginTop: 3 }}>{unita}</div>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ ...typeUi.section, color: T1, fontSize: 14.5 }}>{titolo}</div>
        <div style={{ ...typeUi.meta, color: T3, marginTop: 6, lineHeight: 1.55 }}>{testo}</div>
      </div>
    </div>
  );
}

// ─── Vista ────────────────────────────────────────────────────────────────────

export function PesoTab({ stima, obiettivoKcal, onVai }) {
  const [periodo, setPeriodo] = useState(30);

  const serie = useMemo(() => {
    if (!stima?.pronto) return [];
    return periodo === 0 ? stima.serie : stima.serie.slice(-periodo);
  }, [stima, periodo]);

  if (!stima?.pronto) {
    return (
      <div style={{ background: ui.card, borderRadius: radiusUi.card, padding: spaceUi.card }}>
        <div style={{ ...typeUi.section, color: T1, marginBottom: 10 }}>Peso tendenziale</div>
        <div style={{ ...typeUi.meta, color: T2, lineHeight: 1.6 }}>
          {stima?.motivo ? stima.motivo[0].toUpperCase() + stima.motivo.slice(1) + "." : "Dati insufficienti."}
        </div>
      </div>
    );
  }

  const PERIODI = [[7, "1S"], [30, "1M"], [90, "3M"], [180, "6M"], [365, "1A"], [0, "Tutto"]];
  const periodiUtili = PERIODI.filter(([v]) => v === 0 || v <= stima.giorni + 30);

  const media = serie.reduce((s, p) => s + p.pesoTrend, 0) / serie.length;
  const differenza = serie.length > 1 ? serie[serie.length - 1].pesoTrend - serie[0].pesoTrend : 0;

  // Variazioni su più orizzonti, con lo stesso criterio del dispendio: se la
  // storia non copre l'orizzonte, "in attesa" invece di un numero inventato.
  const variazioni = [3, 7, 14, 30, 90].map(n => {
    if (stima.serie.length <= n) return { n, pronto: false };
    const a = stima.serie[stima.serie.length - 1 - n].pesoTrend;
    const b = stima.serie[stima.serie.length - 1].pesoTrend;
    return { n, pronto: true, delta: Math.round((b - a) * 100) / 100 };
  });

  // Il bilancio energetico ricavato dalla velocità del peso: è il conto inverso
  // di quello che fa il filtro, e serve a rendere leggibile la pendenza.
  const rho = densitaEnergetica(stima.massaGrassa, 0);
  const bilancioGiorno = Math.round((stima.pendenzaKgSett * rho) / 7);
  const proiezione = proiezionePeso({ stima, kcalTarget: obiettivoKcal || stima.tdee, giorni: 30 });

  const colDelta = v => (Math.abs(v) < 0.05 ? T3 : v < 0 ? BLU : ARANCIO);
  const etichettaDelta = v => (Math.abs(v) < 0.05 ? "stabile" : v < 0 ? "in calo" : "in salita");

  return (
    <>
      {/* ── Media, differenza, intervallo ─────────────────────────────────── */}
      <div style={{ display: "flex", gap: 28, marginBottom: 6 }}>
        <div>
          <div style={{ ...typeUi.meta, color: T3 }}>Media</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 5, marginTop: 3 }}>
            <span style={{ fontSize: 30, fontWeight: 650, color: T1, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums" }}>{r1(media)}</span>
            <span style={{ ...typeUi.meta, color: T3 }}>kg</span>
          </div>
        </div>
        <div>
          <div style={{ ...typeUi.meta, color: T3 }}>Differenza</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 5, marginTop: 3 }}>
            <span style={{ fontSize: 30, fontWeight: 650, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums", color: colDelta(differenza) }}>
              {differenza > 0 ? "+" : ""}{r1(differenza)}
            </span>
            <span style={{ ...typeUi.meta, color: T3 }}>kg</span>
          </div>
        </div>
      </div>
      <div style={{ ...typeUi.meta, color: T3, marginBottom: 18 }}>
        {dataIt(serie[0].key)} – {dataIt(serie[serie.length - 1].key)}
      </div>

      <GraficoPeso serie={serie} />

      <div style={{ display: "flex", justifyContent: "center", marginTop: 18, marginBottom: 14 }}>
        <Periodo valore={periodo} onChange={setPeriodo} opzioni={periodiUtili} />
      </div>

      <div style={{ display: "flex", justifyContent: "center", gap: 20, flexWrap: "wrap",
        background: ui.card, borderRadius: radiusUi.tight, padding: "12px 14px", marginBottom: spaceUi.block }}>
        <span style={{ ...typeUi.meta, color: T2, display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 7, height: 7, borderRadius: 999, background: GREZZO, opacity: 0.35 }} /> Pesate
        </span>
        <span style={{ ...typeUi.meta, color: T2, display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 12, height: 2, background: TREND }} /> Tendenza
        </span>
      </div>

      {/* ── Dati e analisi ────────────────────────────────────────────────── */}
      <div style={{ fontSize: 19, fontWeight: 650, color: T1, letterSpacing: "-0.02em", marginBottom: 14 }}>
        Dati e analisi
      </div>

      <div style={{ background: ui.card, borderRadius: radiusUi.card, padding: spaceUi.card, marginBottom: spaceUi.gap }}>
        <div style={{ ...typeUi.section, color: T1, marginBottom: 14 }}>Variazioni del peso</div>
        {variazioni.map((v, i) => (
          <div key={v.n} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 0",
            borderTop: i > 0 ? `1px solid ${ui.hairline}` : "none" }}>
            <span style={{ ...typeUi.meta, color: T3, width: 54, flexShrink: 0 }}>{v.n} giorni</span>
            <span style={{ flex: 1, height: 2, background: v.pronto ? TREND : "rgba(255,255,255,.10)", borderRadius: 999 }} />
            <span style={{ fontSize: 13.5, fontWeight: 550, color: v.pronto ? T1 : T3,
              fontVariantNumeric: "tabular-nums", width: 62, textAlign: "right" }}>
              {v.pronto ? `${v.delta > 0 ? "+" : ""}${r1(v.delta)} kg` : "—"}
            </span>
            <span style={{ ...typeUi.meta, color: v.pronto ? colDelta(v.delta) : T3, width: 66, textAlign: "right", flexShrink: 0 }}>
              {v.pronto ? etichettaDelta(v.delta) : "in attesa"}
            </span>
          </div>
        ))}
      </div>

      <CardDato valore={r1(stima.pesoTrend)} unita="kg" titolo="Peso attuale"
        testo="La stima del tuo peso vero, depurata dalle oscillazioni di acqua e glicogeno che fanno ballare la bilancia da un giorno all'altro." />

      <CardDato valore={`${stima.pendenzaKgSett > 0 ? "+" : ""}${r1(stima.pendenzaKgSett)}`} unita="kg a settimana"
        colore={colDelta(stima.pendenzaKgSett)} titolo="Variazione settimanale"
        testo="La velocità con cui il peso si sta muovendo, misurata sulle ultime due settimane di tendenza." />

      <CardDato valore={`${bilancioGiorno > 0 ? "+" : ""}${r0(bilancioGiorno)}`} unita="kcal al giorno"
        colore={colDelta(bilancioGiorno)} titolo="Bilancio energetico"
        testo="Quanto stai mangiando sopra o sotto il tuo dispendio, ricavato dalla velocità del peso invece che dal diario." />

      {proiezione && (
        <CardDato valore={r1(proiezione.peso)} unita="kg" titolo="Fra 30 giorni"
          testo={`Dove arriveresti mangiando ${r0(obiettivoKcal || stima.tdee)} kcal al giorno. Fra ${r1(proiezione.min)} e ${r1(proiezione.max)}: il calo rallenta col tempo, perché scendendo di peso cala anche il dispendio.`} />
      )}

      {/* ── Sorgenti ──────────────────────────────────────────────────────── */}
      <div style={{ fontSize: 19, fontWeight: 650, color: T1, letterSpacing: "-0.02em", margin: `${spaceUi.block}px 0 14px` }}>
        Da dove vengono i dati
      </div>
      <button onClick={() => onVai("diario")}
        style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", background: ui.card,
          borderRadius: radiusUi.card, border: "none", padding: "16px 18px", cursor: "pointer",
          fontFamily: "inherit", textAlign: "left", marginBottom: spaceUi.gap }}>
        <span style={{ flex: 1 }}>
          <span style={{ display: "block", fontSize: 14.5, fontWeight: 550, color: T1 }}>Pesate</span>
          <span style={{ display: "block", ...typeUi.meta, color: T3, marginTop: 3 }}>
            {stima.pesate} registrate su {stima.giorni} giorni · registrale in Oggi
          </span>
        </span>
        <span style={{ color: T3, fontSize: 15 }}>›</span>
      </button>

      {/* ── Storico ───────────────────────────────────────────────────────── */}
      <div style={{ fontSize: 19, fontWeight: 650, color: T1, letterSpacing: "-0.02em", marginBottom: 14 }}>
        Giorno per giorno
      </div>
      <div style={{ background: ui.card, borderRadius: radiusUi.card, overflow: "hidden", marginBottom: spaceUi.gap }}>
        {[...serie].reverse().slice(0, 10).map((p, i, arr) => {
          const prec = arr[i + 1];
          const d = prec ? p.pesoTrend - prec.pesoTrend : 0;
          return (
            <div key={p.key} style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 18px",
              borderTop: i > 0 ? `1px solid ${ui.hairline}` : "none" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 550, color: T1, fontVariantNumeric: "tabular-nums" }}>
                  {r1(p.pesoTrend)} <span style={{ ...typeUi.meta, color: T3, fontWeight: 400 }}>kg</span>
                </div>
                <div style={{ ...typeUi.meta, color: T3, marginTop: 2 }}>{dataIt(p.key)}</div>
              </div>
              <span style={{ ...typeUi.meta, color: p.rifiutata ? "#F0625A" : colDelta(d), fontVariantNumeric: "tabular-nums" }}>
                {p.rifiutata ? "pesata scartata" : Math.abs(d) < 0.02 ? "stabile" : `${d > 0 ? "+" : ""}${r1(d)} kg`}
              </span>
            </div>
          );
        })}
      </div>
    </>
  );
}
