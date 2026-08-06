// ─── STRATEGIA ────────────────────────────────────────────────────────────────
// Il piano: quante calorie, con che ritmo, verso quale peso, e quando ci arrivi.
// È la pagina che risponde alle due domande che uno si fa davvero:
// "sto mangiando giusto?" e "fra quanto ci arrivo?".
import { ui, radiusUi, spaceUi, typeUi } from "../lib/tokens.js";
import { r0, r1 } from "../lib/nutrizione.js";
import { giorniPrima, giorniTra } from "../lib/dateKeys.js";

const C_KCAL = "#5B8DFF", C_PROT = "#5B8DFF", C_GRAS = "#E5A93B", C_CARB = "#10A183";
const T1 = ui.t1, T2 = ui.t2, T3 = ui.t3;
const INIZIALI = ["L", "M", "M", "G", "V", "S", "D"];

const dataIt = k => new Date(k + "T00:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" });

// ─── Anello del ricalcolo ─────────────────────────────────────────────────────
// Il piano si rivede una volta a settimana, non ogni giorno: il peso ha bisogno
// di più giorni per dire qualcosa, e ritoccare le calorie ogni mattina significa
// inseguire il rumore. L'anello dice quanto manca al prossimo controllo.
function AnelloRicalcolo({ giorniMancanti, totale = 7 }) {
  const R = 74, sp = 6, c = 2 * Math.PI * R;
  const fatto = (totale - giorniMancanti) / totale;
  return (
    <div style={{ position: "relative", width: 168, height: 168, margin: "0 auto" }}>
      <svg width="168" height="168" viewBox="0 0 168 168" aria-hidden="true">
        <circle cx="84" cy="84" r={R} fill="none" stroke="rgba(255,255,255,.07)" strokeWidth={sp} />
        <circle cx="84" cy="84" r={R} fill="none" stroke={ui.accent} strokeWidth={sp} strokeLinecap="round"
          strokeDasharray={`${(c * fatto).toFixed(1)} ${c.toFixed(1)}`} transform="rotate(-90 84 84)"
          style={{ transition: "stroke-dasharray .5s cubic-bezier(.2,0,0,1)" }} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
        <div style={{ fontSize: 26, fontWeight: 700, color: T1, letterSpacing: "-0.02em", textTransform: "uppercase" }}>
          {giorniMancanti === 0 ? "Oggi" : `${giorniMancanti} ${giorniMancanti === 1 ? "giorno" : "giorni"}`}
        </div>
        <div style={{ ...typeUi.meta, color: T3, marginTop: 3 }}>al ricalcolo</div>
      </div>
    </div>
  );
}

// ─── Colonna di un giorno del piano ───────────────────────────────────────────
function ColonnaGiorno({ iniziale, kcal, prot, gras, carb, oggi, allenamento }) {
  return (
    <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
      <div style={{ background: C_KCAL, borderRadius: 999, padding: "3px 0", textAlign: "center",
        fontSize: 9.5, fontWeight: 700, color: "#0B0C0D", fontVariantNumeric: "tabular-nums" }}>
        {r0(kcal)}
      </div>
      {[[prot, C_PROT, "P"], [gras, C_GRAS, "G"], [carb, C_CARB, "C"]].map(([v, col, sig]) => (
        <div key={sig} style={{ background: col, borderRadius: 4, padding: "5px 0", textAlign: "center",
          fontSize: 9.5, fontWeight: 650, color: "#0B0C0D", fontVariantNumeric: "tabular-nums" }}>
          {r0(v)}{sig}
        </div>
      ))}
      <div style={{ textAlign: "center", fontSize: 10.5, marginTop: 3,
        color: oggi ? T1 : T3, fontWeight: oggi ? 700 : 400 }}>
        {iniziale}{allenamento ? "•" : ""}
      </div>
    </div>
  );
}

// ─── Vista ────────────────────────────────────────────────────────────────────

export function StrategiaTab({
  stima, suggerimento, target, targetMacro, bonusAllenamento,
  pesoObiettivo, dataInizio, sessions, oggiKey, onVai,
}) {
  // Prossimo lunedì: il giorno del ricalcolo. Fisso e non configurabile perché
  // una scelta in più qui non aggiunge niente — conta che sia sempre lo stesso.
  const giornoSett = (new Date(oggiKey + "T00:00:00").getDay() + 6) % 7;
  const mancanti = giornoSett === 0 ? 0 : 7 - giornoSett;
  const lunedi = giorniPrima(oggiKey, giornoSett);
  const settimana = Array.from({ length: 7 }, (_, i) => giorniPrima(lunedi, -i));

  const ritmoKgSett = stima?.pronto ? stima.pendenzaKgSett : 0;
  const ritmoPct = stima?.pronto && stima.pesoTrend > 0 ? (ritmoKgSett / stima.pesoTrend) * 100 : 0;

  // Arrivo stimato al ritmo attuale.
  const distanza = pesoObiettivo > 0 && stima?.pronto ? Math.abs(stima.pesoTrend - pesoObiettivo) : null;
  const versoGiusto = pesoObiettivo > 0 && stima?.pronto &&
    ((pesoObiettivo < stima.pesoTrend && ritmoKgSett < -0.02) || (pesoObiettivo > stima.pesoTrend && ritmoKgSett > 0.02));
  const settimaneMancanti = versoGiusto ? distanza / Math.abs(ritmoKgSett) : null;
  const arrivo = settimaneMancanti != null && settimaneMancanti < 260
    ? giorniPrima(oggiKey, -Math.round(settimaneMancanti * 7)) : null;

  return (
    <>
      <div style={{ fontSize: 26, fontWeight: 700, color: T1, letterSpacing: "-0.025em",
        textTransform: "uppercase", marginBottom: spaceUi.block }}>
        Strategia
      </div>

      <AnelloRicalcolo giorniMancanti={mancanti} />

      <div style={{ ...typeUi.meta, color: T3, textAlign: "center", marginTop: 12, marginBottom: spaceUi.block, lineHeight: 1.6 }}>
        Ogni lunedì il piano si rivede sui dati della settimana.<br />
        Il peso ha bisogno di giorni per dire qualcosa.
      </div>

      {/* ── Il verdetto: calorie giuste o da correggere ────────────────────── */}
      {suggerimento && (
        <div style={{ background: ui.card, borderRadius: radiusUi.card, padding: spaceUi.card, marginBottom: spaceUi.gap }}>
          {suggerimento.cambia ? (
            <>
              <div style={{ ...typeUi.section, color: T1, marginBottom: 14 }}>
                {suggerimento.delta < 0 ? "Stai mangiando troppo" : "Stai mangiando troppo poco"}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <span style={{ fontSize: 19, color: T3, textDecoration: "line-through", fontVariantNumeric: "tabular-nums" }}>
                  {r0(target)}
                </span>
                <span style={{ color: T3, fontSize: 15 }}>→</span>
                <span style={{ fontSize: 32, fontWeight: 650, color: ui.accent, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums" }}>
                  {r0(suggerimento.target)}
                </span>
                <span style={{ ...typeUi.meta, color: T3 }}>kcal</span>
              </div>
              <div style={{ ...typeUi.meta, color: T2, lineHeight: 1.6, marginTop: 14 }}>
                {suggerimento.motivo}
              </div>
              <button onClick={() => onVai("obiettivi")}
                style={{ marginTop: 16, width: "100%", height: 48, borderRadius: radiusUi.chip, border: "none",
                  background: ui.accent, color: "#0B0C0D", fontWeight: 650, fontSize: 15,
                  cursor: "pointer", fontFamily: "inherit" }}>
                Aggiorna l'obiettivo
              </button>
            </>
          ) : (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <span style={{ width: 8, height: 8, borderRadius: 999, background: ui.green,
                  boxShadow: `0 0 10px ${ui.green}80`, flexShrink: 0 }} />
                <span style={{ fontSize: 15.5, fontWeight: 600, color: T1 }}>Le calorie sono giuste</span>
              </div>
              <div style={{ ...typeUi.meta, color: T2, lineHeight: 1.6, marginTop: 10 }}>
                {suggerimento.motivo[0].toUpperCase() + suggerimento.motivo.slice(1)}.
              </div>
            </>
          )}
        </div>
      )}

      {/* ── Il piano della settimana ───────────────────────────────────────── */}
      <div style={{ fontSize: 19, fontWeight: 650, color: T1, letterSpacing: "-0.02em", marginBottom: 14 }}>
        Il piano
      </div>
      <div style={{ background: ui.card, borderRadius: radiusUi.card, padding: spaceUi.card, marginBottom: spaceUi.gap }}>
        <div style={{ display: "flex", gap: 4 }}>
          {settimana.map((k, i) => {
            const allena = (sessions?.[k]?.sessione || []).length > 0;
            const kcalG = target + (allena ? bonusAllenamento : 0);
            const scala = target > 0 ? kcalG / target : 1;
            return (
              <ColonnaGiorno key={k} iniziale={INIZIALI[i]} kcal={kcalG}
                prot={targetMacro.prot * scala} gras={targetMacro.gras * scala} carb={targetMacro.carb * scala}
                oggi={k === oggiKey} allenamento={allena} />
            );
          })}
        </div>
        {bonusAllenamento > 0 && (
          <div style={{ ...typeUi.meta, color: T3, marginTop: 14 }}>
            Il puntino segna i giorni con un allenamento in scheda: lì l'obiettivo sale di {bonusAllenamento} kcal.
          </div>
        )}
      </div>

      {/* ── L'obiettivo ───────────────────────────────────────────────────── */}
      <div style={{ fontSize: 19, fontWeight: 650, color: T1, letterSpacing: "-0.02em", marginBottom: 14 }}>
        L'obiettivo
      </div>
      <div style={{ background: ui.card, borderRadius: radiusUi.card, padding: spaceUi.card, marginBottom: spaceUi.gap }}>
        {pesoObiettivo > 0 ? (
          <>
            <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 26, fontWeight: 650, color: T1, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums" }}>
                  {r1(pesoObiettivo)}<span style={{ fontSize: 13, color: T3, marginLeft: 3, fontWeight: 400 }}>kg</span>
                </div>
                <div style={{ ...typeUi.meta, color: T3, marginTop: 3 }}>peso obiettivo</div>
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 26, fontWeight: 650, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums",
                  color: Math.abs(ritmoKgSett) < 0.05 ? T3 : ritmoKgSett < 0 ? ui.blue : ui.orange }}>
                  {ritmoKgSett > 0 ? "+" : ""}{r1(ritmoKgSett)}<span style={{ fontSize: 13, color: T3, marginLeft: 3, fontWeight: 400 }}>kg</span>
                </div>
                <div style={{ ...typeUi.meta, color: T3, marginTop: 3 }}>a settimana</div>
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 26, fontWeight: 650, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums",
                  color: Math.abs(ritmoPct) < 0.05 ? T3 : ritmoPct < 0 ? ui.blue : ui.orange }}>
                  {ritmoPct > 0 ? "+" : ""}{r1(ritmoPct)}<span style={{ fontSize: 13, color: T3, marginLeft: 3, fontWeight: 400 }}>%</span>
                </div>
                <div style={{ ...typeUi.meta, color: T3, marginTop: 3 }}>del peso</div>
              </div>
            </div>

            <div style={{ height: 1, background: ui.hairline, margin: "18px 0" }} />

            <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
              <span style={{ ...typeUi.label, color: T2 }}>Arrivo stimato</span>
              <span style={{ fontSize: 16, fontWeight: 600, color: arrivo ? T1 : T3, marginLeft: "auto" }}>
                {arrivo ? dataIt(arrivo) : "non stimabile"}
              </span>
            </div>
            <div style={{ ...typeUi.meta, color: T3, marginTop: 8, lineHeight: 1.6 }}>
              {arrivo
                ? `Mancano ${r1(distanza)} kg. Al ritmo attuale ci arrivi in circa ${Math.round(settimaneMancanti)} settimane. È una stima ottimistica: il ritmo cala man mano che il peso scende.`
                : Math.abs(ritmoKgSett) < 0.05
                  ? "Il peso è fermo: a questo ritmo non c'è una data di arrivo."
                  : "Il peso si sta muovendo nella direzione opposta all'obiettivo."}
            </div>
          </>
        ) : (
          <>
            <div style={{ ...typeUi.meta, color: T2, lineHeight: 1.6, marginBottom: 14 }}>
              Non hai ancora impostato un peso di arrivo. Senza, si può dire a che
              ritmo stai andando ma non quando arrivi.
            </div>
            <button onClick={() => onVai("obiettivi")}
              style={{ background: ui.accent, color: "#0B0C0D", border: "none", borderRadius: radiusUi.chip,
                padding: "12px 20px", fontWeight: 650, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
              Imposta il peso obiettivo
            </button>
          </>
        )}
      </div>

      <div style={{ display: "flex", gap: 10, marginBottom: spaceUi.gap }}>
        <button onClick={() => onVai("obiettivi")}
          style={{ flex: 1, height: 46, borderRadius: radiusUi.chip, border: "none", background: ui.card2,
            color: T1, fontWeight: 600, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
          Modifica il piano
        </button>
        <button onClick={() => onVai("progresso")}
          style={{ flex: 1, height: 46, borderRadius: radiusUi.chip, border: "none", background: ui.card2,
            color: T1, fontWeight: 600, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
          Vedi il progresso
        </button>
      </div>
    </>
  );
}
