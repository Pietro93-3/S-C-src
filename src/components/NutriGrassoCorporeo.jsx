// ─── SCELTA DELLA MASSA GRASSA ────────────────────────────────────────────────
// Nove fasce da guardare e toccare, invece di una percentuale da indovinare.
//
// A COSA SERVE DAVVERO, oltre a comparire: l'estimatore usa la massa grassa per
// due cose — la densità energetica ρ e la partizione di Forbes, cioè quanto di
// quello che perdi è grasso e quanto è massa magra. Finché nessuno gliela dà,
// ripiega su 20% per gli uomini e 28% per le donne. Chi è al 12% veniva
// modellato come se fosse al 20%.
//
// E poi decide il ritmo: il tetto di mobilizzazione (vedi lib/ritmoGrasso.js) è
// proporzionale ai kg di grasso, quindi da qui esce quanto in fretta si può
// scendere senza pagarla in massa magra.
//
// LA STIMA VISIVA SBAGLIA DI 5-8 PUNTI, anche fatta bene. Va benissimo per
// scegliere un ritmo, è troppo grezza per essere trattata come una misura: nel
// modello entra come punto di partenza, non come verità — i dati di peso e
// calorie la correggono strada facendo.
import { FASCE_BF, centroFascia, fasciaDi, ritmoConsigliato } from "../lib/ritmoGrasso.js";
import { ui, radiusUi, spaceUi } from "../lib/tokens.js";

export function NutriGrassoCorporeo({ profile, onScegli, direzione = "perdere", andatura = "standard" }) {
  const sesso = profile?.sex === "F" ? "F" : "M";
  const fasce = FASCE_BF[sesso];
  const attuale = fasciaDi(profile?.bodyFat, sesso);
  const peso = Number(profile?.weight) || 0;

  const ritmo = attuale
    ? ritmoConsigliato({ pesoKg: peso, bfPct: centroFascia(attuale), sesso, direzione, andatura })
    : null;

  return (
    <div style={{ marginBottom: spaceUi.block }}>
      <div style={{ fontSize: 20, fontWeight: 650, color: ui.t1, letterSpacing: "-0.02em", marginBottom: 4 }}>
        Quanta massa grassa hai?
      </div>
      <div style={{ fontSize: 13, color: ui.t2, lineHeight: 1.5, marginBottom: 16 }}>
        A occhio va benissimo. Serve a capire quanto in fretta puoi scendere senza perdere muscolo.
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
        {fasce.map(f => {
          const sel = attuale && attuale.min === f.min;
          return (
            <button key={f.min} onClick={() => onScegli(centroFascia(f))}
              aria-pressed={sel} title={f.desc} lang="it"
              style={{ minWidth: 0, hyphens: "auto", overflowWrap: "anywhere",
                background: sel ? "rgba(207,240,50,0.14)" : ui.card,
                border: sel ? `1.5px solid ${ui.accent}` : "1.5px solid transparent",
                borderRadius: radiusUi.tight, padding: "13px 8px", cursor: "pointer",
                fontFamily: "inherit", textAlign: "center", boxSizing: "border-box",
              }}>
              <div style={{ fontSize: 15, fontWeight: 650, color: sel ? ui.accent : ui.t1, letterSpacing: "-0.02em" }}>
                {f.label}
              </div>
              <div style={{ fontSize: 13, color: ui.t3, lineHeight: 1.35, marginTop: 5, minHeight: 31 }}>
                {f.desc.split(",")[0]}
              </div>
            </button>
          );
        })}
      </div>

      {attuale && (
        <div style={{ fontSize: 13, color: ui.t3, lineHeight: 1.5, marginTop: 12 }}>
          {attuale.desc}.
        </div>
      )}

      {ritmo && peso > 0 && direzione === "perdere" && (
        <div style={{ background: ui.card, borderRadius: radiusUi.tight, padding: "15px 16px", marginTop: 14, display: "flex", gap: 12 }}>
          <div style={{ width: 3, borderRadius: 2, background: ui.accent, flexShrink: 0 }} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 15, fontWeight: 650, color: ui.t1, letterSpacing: "-0.015em" }}>
              {Math.abs(ritmo.pctSett).toFixed(2)}% del peso a settimana
              <span style={{ color: ui.t2, fontWeight: 450 }}>
                {" "}· circa {(Math.abs(ritmo.pctSett) / 100 * peso).toFixed(2)} kg
              </span>
            </div>
            <div style={{ fontSize: 13, color: ui.t2, marginTop: 5, lineHeight: 1.5 }}>
              {ritmo.spiegazione}
            </div>
            {ritmo.avviso && (
              <div style={{ fontSize: 13, color: "#D9713C", marginTop: 7, lineHeight: 1.5 }}>
                {ritmo.avviso}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
