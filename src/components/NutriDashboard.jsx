// ─── DASHBOARD DI NUTRIZIONE ──────────────────────────────────────────────────
// La pagina principale: non il diario, ma il cruscotto. Sezioni impilate, ognuna
// con un titolo e due card affiancate.
//
// Perché il diario è finito in una scheda a parte: sono due gesti diversi.
// Il cruscotto si CONSULTA (dieci volte al giorno, per due secondi, per sapere
// come sto messo); il diario si USA (tre volte al giorno, per un minuto, per
// registrare). Tenerli sulla stessa pagina significa scorrere sotto il diario
// ogni volta che vuoi solo un numero.
import { ui, radiusUi, spaceUi, typeUi } from "../lib/tokens.js";
import { r0, r1 } from "../lib/nutrizione.js";
import { giorniPrima } from "../lib/dateKeys.js";
import { Segmenti } from "./NutriRiepilogo.jsx";

const C_KCAL = "#CFEF32", C_PROT = "#5B8DFF", C_GRAS = "#D9713C", C_CARB = "#10A183";
const INIZIALI = ["L", "M", "M", "G", "V", "S", "D"];

// ─── Intestazione di sezione ──────────────────────────────────────────────────
function Sezione({ titolo, azione, onAzione, children }) {
  return (
    <div style={{ marginBottom: spaceUi.block }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 14 }}>
        <span style={{ fontSize: 19, fontWeight: 650, color: ui.t1, letterSpacing: "-0.02em", flex: 1 }}>
          {titolo}
        </span>
        {azione && (
          <button onClick={onAzione}
            style={{ background: "transparent", border: "none", padding: 0, cursor: "pointer",
              fontFamily: "inherit", fontSize: 13, color: ui.t1, textDecoration: "underline", textUnderlineOffset: 3 }}>
            {azione}
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

const griglia2 = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 };

// ─── Card generica del cruscotto ──────────────────────────────────────────────
function Card({ titolo, periodo, valore, unita, onClick, children }) {
  return (
    <button onClick={onClick} disabled={!onClick}
      style={{
        background: ui.card, borderRadius: radiusUi.card, border: "none",
        padding: 16, textAlign: "left", fontFamily: "inherit", width: "100%",
        cursor: onClick ? "pointer" : "default",
        display: "flex", flexDirection: "column", minWidth: 0,
      }}>
      <span style={{ fontSize: 14.5, fontWeight: 600, color: ui.t1, letterSpacing: "-0.01em" }}>{titolo}</span>
      <span style={{ ...typeUi.meta, color: ui.t3, marginTop: 2 }}>{periodo}</span>

      <span style={{ display: "block", minHeight: 34, margin: "10px 0 8px" }}>{children}</span>

      <span style={{ height: 1, background: "rgba(255,255,255,.06)", display: "block" }} />
      <span style={{ display: "flex", alignItems: "baseline", gap: 4, marginTop: 10 }}>
        <span style={{ fontSize: 17, fontWeight: 600, color: ui.t1, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>
          {valore}
        </span>
        {unita && <span style={{ ...typeUi.meta, color: ui.t3 }}>{unita}</span>}
        {onClick && <span style={{ marginLeft: "auto", color: ui.t4, fontSize: 15, lineHeight: 1 }}>›</span>}
      </span>
    </button>
  );
}

// ─── Sparkline ────────────────────────────────────────────────────────────────
function Spark({ valori, colore }) {
  const p = valori.filter(Number.isFinite);
  if (p.length < 2) return null;
  const min = Math.min(...p), max = Math.max(...p);
  const span = Math.max(0.001, max - min);
  const d = p.map((v, i) =>
    `${i ? "L" : "M"}${((i / (p.length - 1)) * 100).toFixed(1)},${(30 - ((v - min) / span) * 26).toFixed(1)}`
  ).join(" ");
  return (
    <svg viewBox="0 0 100 34" width="100%" height="34" preserveAspectRatio="none" aria-hidden="true" style={{ display: "block" }}>
      <path d={d} fill="none" stroke={colore} strokeWidth="2" vectorEffect="non-scaling-stroke"
        strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="100" cy={(30 - ((p[p.length - 1] - min) / span) * 26).toFixed(1)} r="2.4" fill={colore}
        vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

// ─── Barra sottile ────────────────────────────────────────────────────────────
function BarraSottile({ quota, colore }) {
  return (
    <span style={{ display: "block", height: 3, background: "rgba(255,255,255,.08)", borderRadius: 999, overflow: "hidden", marginTop: 14 }}>
      <span style={{ display: "block", width: `${Math.min(100, quota * 100)}%`, height: "100%", background: colore, borderRadius: 999 }} />
    </span>
  );
}

// ─── Griglia dell'abitudine ───────────────────────────────────────────────────
// Trenta giorni come puntini: la costanza si legge come una texture, senza
// numeri. Un giorno pieno è registrato, uno spento no.
function GrigliaAbitudine({ giorni, colore }) {
  return (
    <span style={{ display: "grid", gridTemplateColumns: "repeat(10, 1fr)", gap: 3 }}>
      {giorni.map((fatto, i) => (
        <span key={i} style={{
          aspectRatio: "1", borderRadius: 2,
          background: fatto ? colore : "rgba(255,255,255,.07)",
        }} />
      ))}
    </span>
  );
}

// ─── Griglia della settimana ──────────────────────────────────────────────────
// Quattro righe (kcal e i tre macro) per sette colonne. Il giorno scelto è
// incorniciato su tutta l'altezza, così si legge come una colonna sola.
function GrigliaSettimana({ lunedi, dkey, oggiKey, totaliPerGiorno, target, targetMacro, vista, onVista }) {
  const giorni = Array.from({ length: 7 }, (_, i) => giorniPrima(lunedi, -i));
  const rimanente = vista === "rimanente";
  const righe = [
    { sigla: "kcal", chiave: "kcal", target, colore: C_KCAL },
    { sigla: "P", chiave: "prot", target: targetMacro.prot, colore: C_PROT },
    { sigla: "G", chiave: "gras", target: targetMacro.gras, colore: C_GRAS },
    { sigla: "C", chiave: "carb", target: targetMacro.carb, colore: C_CARB },
  ];
  const iSel = giorni.indexOf(dkey);

  return (
    <div style={{ background: ui.card, borderRadius: radiusUi.card, padding: spaceUi.card }}>
      <div style={{ display: "flex", gap: 12 }}>
        {/* colonne dei giorni */}
        <div style={{ flex: 1, minWidth: 0, position: "relative" }}>
          {/* cornice del giorno scelto, dietro alle celle */}
          {iSel >= 0 && (
            <div style={{
              position: "absolute", top: -5, bottom: 18,
              left: `calc(${(iSel / 7) * 100}% - 2px)`, width: `calc(${100 / 7}% + 4px)`,
              border: `1.5px solid rgba(255,255,255,.22)`, borderRadius: 10, pointerEvents: "none",
            }} />
          )}

          {righe.map(riga => (
            <div key={riga.sigla} style={{ display: "flex", gap: 4, height: 26, marginBottom: 5, alignItems: "flex-end" }}>
              {giorni.map(k => {
                const val = totaliPerGiorno[k]?.[riga.chiave] || 0;
                const quota = riga.target > 0 ? Math.min(1.1, val / riga.target) : 0;
                const futuro = k > oggiKey;
                return (
                  <div key={k} style={{ flex: 1, height: "100%", display: "flex", alignItems: "flex-end", minWidth: 0 }}>
                    <div style={{
                      width: "100%", borderRadius: 3,
                      height: `${Math.max(futuro ? 14 : 16, quota * 100)}%`,
                      background: futuro ? "rgba(255,255,255,.05)"
                        : quota > 1.02 ? ui.orange
                        : quota > 0 ? riga.colore : "rgba(255,255,255,.07)",
                      transition: "height .4s cubic-bezier(.2,0,0,1)",
                    }} />
                  </div>
                );
              })}
            </div>
          ))}

          {/* iniziali dei giorni */}
          <div style={{ display: "flex", gap: 4, marginTop: 8 }}>
            {giorni.map((k, i) => (
              <span key={k} style={{
                flex: 1, textAlign: "center", fontSize: 11,
                color: k === dkey ? ui.t1 : ui.t4, fontWeight: k === dkey ? 650 : 400,
              }}>
                {INIZIALI[i]}
              </span>
            ))}
          </div>
        </div>

        {/* valori del giorno scelto */}
        <div style={{ width: 78, flexShrink: 0 }}>
          {righe.map(riga => {
            const val = totaliPerGiorno[dkey]?.[riga.chiave] || 0;
            const mostrato = rimanente ? Math.max(0, riga.target - val) : val;
            return (
              <div key={riga.sigla} style={{ height: 31, display: "flex", flexDirection: "column", justifyContent: "center" }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                  <span style={{ fontSize: 15, fontWeight: 600, color: ui.t1, fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>
                    {r0(mostrato)}
                  </span>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: riga.colore }}>
                    {riga.sigla === "kcal" ? "" : riga.sigla}
                  </span>
                </div>
                <span style={{ fontSize: 10.5, color: ui.t4, fontVariantNumeric: "tabular-nums", marginTop: 1 }}>
                  di {r0(riga.target)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "center", marginTop: 18 }}>
        <Segmenti valore={vista} onChange={onVista}
          opzioni={[["consumato", "Consumato"], ["rimanente", "Rimanente"]]} />
      </div>
    </div>
  );
}

// ─── Il cruscotto ─────────────────────────────────────────────────────────────

export function DashboardNutrizione({
  lunedi, dkey, oggiKey, totaliPerGiorno, target, targetMacro,
  vista, onVista,
  dispendio, bwLog, waistLog, foodLog, sessions,
  onVai,
}) {
  const totOggi = totaliPerGiorno[dkey] || { kcal: 0, prot: 0, carb: 0, gras: 0 };

  // Abitudini: trenta giorni di puntini, e quanti nella settimana in corso.
  const ultimi30 = Array.from({ length: 30 }, (_, i) => giorniPrima(oggiKey, 29 - i));
  const settimana = Array.from({ length: 7 }, (_, i) => giorniPrima(lunedi, -i)).filter(k => k <= oggiKey);
  const pesateSett = settimana.filter(k => Number(bwLog?.[k]?.kg) > 0).length;
  const diarioSett = settimana.filter(k => (foodLog?.[k] || []).length > 0).length;

  const chiaviPeso = Object.keys(bwLog || {}).filter(k => Number(bwLog[k]?.kg) > 0).sort();
  const ultimoPeso = chiaviPeso.length ? Number(bwLog[chiaviPeso[chiaviPeso.length - 1]].kg) : null;
  const seriePeso = chiaviPeso.slice(-10).map(k => Number(bwLog[k].kg));

  const chiaviVita = Object.keys(waistLog || {}).filter(k => Number(waistLog[k]?.cm) > 0).sort();
  const ultimaVita = chiaviVita.length ? Number(waistLog[chiaviVita[chiaviVita.length - 1]].cm) : null;

  const serieKcal = Array.from({ length: 7 }, (_, i) => giorniPrima(oggiKey, 6 - i))
    .map(k => totaliPerGiorno[k]?.kcal ?? 0);

  // Allenamenti degli ultimi 7 giorni: al posto dei passi, che l'app non misura.
  const seduteSett = Array.from({ length: 7 }, (_, i) => giorniPrima(oggiKey, i))
    .filter(k => (sessions?.[k]?.sessione || []).length > 0).length;

  return (
    <>
      <Sezione titolo="La settimana">
        <GrigliaSettimana
          lunedi={lunedi} dkey={dkey} oggiKey={oggiKey}
          totaliPerGiorno={totaliPerGiorno} target={target} targetMacro={targetMacro}
          vista={vista} onVista={onVista}
        />
      </Sezione>

      <Sezione titolo="Approfondimenti" azione="Vedi tutto" onAzione={() => onVai("approfondimenti")}>
        <div style={griglia2}>
          <Card titolo="Dispendio" periodo="Stimato oggi"
            valore={dispendio?.pronto ? r0(dispendio.kcalStimate) : "—"}
            unita={dispendio?.pronto ? "kcal" : ""}
            onClick={() => onVai("dispendio")}>
            <Spark valori={serieKcal} colore={C_KCAL} />
          </Card>
          <Card titolo="Peso" periodo="Ultime pesate"
            valore={ultimoPeso != null ? r1(ultimoPeso) : "—"} unita="kg"
            onClick={() => onVai("analisi")}>
            <Spark valori={seriePeso} colore={C_PROT} />
          </Card>
        </div>
      </Sezione>

      <Sezione titolo="Costanza">
        <div style={griglia2}>
          <Card titolo="Pesate" periodo="Ultimi 30 giorni"
            valore={`${pesateSett}/${settimana.length}`} unita="questa settimana">
            <GrigliaAbitudine giorni={ultimi30.map(k => Number(bwLog?.[k]?.kg) > 0)} colore={C_PROT} />
          </Card>
          <Card titolo="Diario" periodo="Ultimi 30 giorni"
            valore={`${diarioSett}/${settimana.length}`} unita="questa settimana">
            <GrigliaAbitudine giorni={ultimi30.map(k => (foodLog?.[k] || []).length > 0)} colore={C_KCAL} />
          </Card>
        </div>
      </Sezione>

      <Sezione titolo="Misure" azione="Vedi tutto" onAzione={() => onVai("analisi")}>
        <div style={griglia2}>
          <Card titolo="Peso" periodo="Ultima registrata"
            valore={ultimoPeso != null ? r1(ultimoPeso) : "—"} unita="kg"
            onClick={() => onVai("analisi")}>
            <Spark valori={seriePeso} colore={C_PROT} />
          </Card>
          <Card titolo="Girovita" periodo="Ultima registrata"
            valore={ultimaVita != null ? r1(ultimaVita) : "—"} unita="cm"
            onClick={() => onVai("analisi")}>
            <Spark valori={chiaviVita.slice(-10).map(k => Number(waistLog[k].cm))} colore={C_GRAS} />
          </Card>
        </div>
      </Sezione>

      <Sezione titolo="Oggi">
        <div style={{ ...griglia2, gridTemplateRows: "auto auto" }}>
          <Card titolo="Calorie" periodo="Oggi" valore={r0(totOggi.kcal)} unita={`di ${r0(target)}`}>
            <BarraSottile quota={target > 0 ? totOggi.kcal / target : 0} colore={C_KCAL} />
          </Card>
          <Card titolo="Proteine" periodo="Oggi" valore={r0(totOggi.prot)} unita={`di ${r0(targetMacro.prot)} g`}>
            <BarraSottile quota={targetMacro.prot > 0 ? totOggi.prot / targetMacro.prot : 0} colore={C_PROT} />
          </Card>
          <Card titolo="Grassi" periodo="Oggi" valore={r0(totOggi.gras)} unita={`di ${r0(targetMacro.gras)} g`}>
            <BarraSottile quota={targetMacro.gras > 0 ? totOggi.gras / targetMacro.gras : 0} colore={C_GRAS} />
          </Card>
          <Card titolo="Carboidrati" periodo="Oggi" valore={r0(totOggi.carb)} unita={`di ${r0(targetMacro.carb)} g`}>
            <BarraSottile quota={targetMacro.carb > 0 ? totOggi.carb / targetMacro.carb : 0} colore={C_CARB} />
          </Card>
        </div>
      </Sezione>

      {/* Al posto dei passi, che l'app non misura: gli allenamenti, che invece
          conosce. Una card che mostra "— passi" per sempre non è una card. */}
      <Sezione titolo="Allenamento">
        <Card titolo="Sedute" periodo="Ultimi 7 giorni" valore={String(seduteSett)}
          unita={seduteSett === 1 ? "allenamento" : "allenamenti"} />
      </Sezione>

      <Sezione titolo="Altro">
        <div style={{ background: ui.card, borderRadius: radiusUi.card, overflow: "hidden" }}>
          {[
            ["obiettivi", "Obiettivi e calcolo"],
            ["diario", "Correggi giorni passati"],
            ["analisi", "Analisi del periodo"],
          ].map(([id, testo], i) => (
            <button key={id} onClick={() => onVai(id)}
              style={{
                display: "flex", alignItems: "center", gap: 12, width: "100%",
                background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit",
                padding: "16px 18px", textAlign: "left",
                borderTop: i > 0 ? `1px solid ${ui.hairline}` : "none",
              }}>
              <span style={{ flex: 1, fontSize: 14.5, color: ui.t1, fontWeight: 500 }}>{testo}</span>
              <span style={{ color: ui.t4, fontSize: 15 }}>›</span>
            </button>
          ))}
        </div>
      </Sezione>
    </>
  );
}
