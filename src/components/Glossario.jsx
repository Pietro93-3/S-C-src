// ─── GLOSSARIO / TOOLTIP CONTESTUALI ──────────────────────────────────────────
// Componente puro: mostra un termine tecnico con un "?" che, al tap, rivela una
// spiegazione breve. Nessuna dipendenza esterna, nessuno stato globale.
// Sostituisce la vecchia "Legenda" con spiegazioni inline dove servono davvero.
import { testoEn } from "../lib/nomiEsercizi.js";
import { useState } from "react";

// Definizioni dei termini tecnici usati nell'app.
const GLOSSARIO = {
  "1RM": "Il massimale: il peso più alto che riesci a sollevare per una singola ripetizione.",
  RIR: "Ripetizioni in Riserva. Quante reps potresti ancora fare a fine serie prima del cedimento. RIR 2 = ti fermi con 2 reps ancora in canna.",
  AMRAP: "As Many Reps As Possible. Esegui più ripetizioni possibili con il carico indicato, fermandoti vicino al cedimento.",
  Deload: "Settimana di scarico: volume e intensità ridotti per recuperare prima di ripartire più forte.",
  Epley: "Una formula che stima il tuo massimale (1RM) partendo dal peso e dalle ripetizioni di una serie.",
  WOD: "Workout of the Day. Un circuito a corpo libero o misto, spesso a tempo.",
  RX: "La versione \"come prescritta\" di un circuito, con i carichi e gli schemi standard.",
  Scaled: "Versione adattata di un circuito, con carichi o movimenti più accessibili.",
  "Serie allenanti": "Le serie che producono stimolo: si escludono i riscaldamenti. Intorno alle 10 a settimana per gruppo muscolare inizia la crescita, e i benefici continuano fino a circa 20; sotto le 6 si mantiene soltanto.",
  "Volume indiretto": "Una panca non allena solo il petto: i tricipiti e il deltoide anteriore lavorano eccome, e lo stesso vale per i bicipiti nelle trazioni. Qui la serie vale 1 per il gruppo bersaglio e 0,5 per quelli coinvolti di rimando — è il conteggio frazionario, quello che nei confronti fra i metodi spiega meglio la crescita misurata. Contare tutto sul solo bersaglio faceva risultare braccia e spalle sotto la soglia anche a chi spinge e tira tre volte a settimana. Volume e carico medio restano invece misure del solo lavoro diretto. L'addome nei fondamentali non si conta: squat e stacco lo impegnano, ma in isometria, e gonfiare quel numero porterebbe a smettere di allenarlo davvero.",
  "Serie dure": "Serie portate vicino al cedimento — RIR 2 o meno, oppure segnate come \"Difficile\". Sono quelle che guidano la crescita: le altre aggiungono lavoro senza altrettanto stimolo.",
  Frequenza: "Quante volte a settimana alleni un gruppo. La sintesi proteica torna al livello di partenza dopo 48-72 ore: a parità di serie, distribuirle su due sedute stimola più che concentrarle in una.",
  "Fasce di ripetizioni": "1-5 costruisce forza, 6-12 è la fascia più studiata per l'ipertrofia, 13 e oltre lavora sulla resistenza. Tutte e tre fanno crescere se portate vicino al cedimento.",
  "Minuti equivalenti": "Le linee guida OMS chiedono 150-300 minuti a settimana di attività moderata, oppure 75-150 di attività intensa. Qui un minuto intenso vale due moderati. Il cardio facile (Zona 2: riesci a parlare ma non a cantare) per l'OMS è già moderato e conta per intero; le camminate facili no.",
  "Carico acuto/cronico": "Il lavoro degli ultimi 7 giorni diviso la tua media settimanale delle ultime 4. Vicino a 1 stai facendo quanto il corpo è abituato a reggere; molto sopra il carico è salito in fretta. È un'indicazione grossolana, non una soglia clinica: il riferimento originale è stato criticato sul piano statistico.",
  "Equilibrio fra le alzate": "Nella pratica di forza la panca sta di solito intorno al 75% dello squat e lo stacco intorno al 120%. Leve diverse spostano questi rapporti: uno scostamento è un punto da guardare, non un errore.",
  "Composizione stimata": "Percentuale di grasso ricavata da altezza e girovita con la formula Relative Fat Mass, validata contro la DEXA su oltre diecimila persone. Non serve inserire nulla di nuovo: niente bilancia impedenziometrica, che misura soprattutto quanta acqua hai in corpo. Il margine sul singolo individuo è di alcuni punti percentuali, quindi conta la direzione nel tempo più del numero assoluto — misurando sempre allo stesso modo, la mattina, a digiuno, senza tirare in dentro.",
};

// Pillola informativa: termine + "?" che apre la spiegazione inline.
export function TermineTecnico({ termine, children }) {
  const [aperto, setAperto] = useState(false);
  const definizione = GLOSSARIO[termine];
  if (!definizione) return <>{children || termine}</>;
  return (
    <span style={{ position: "relative", display: "inline-flex", alignItems: "center", gap: 3 }}>
      <span>{children || termine}</span>
      <button
        type="button"
        className="tocco tocco-largo" onClick={() => setAperto(a => !a)}
        aria-label={`Cosa significa ${termine}`}
        aria-expanded={aperto}
        style={{
          width: 16, height: 16, borderRadius: "50%", border: "1px solid #555",
          background: aperto ? "#CFEF32" : "transparent", color: aperto ? "#242428" : "#A3A9B1",
          fontSize: 13, fontWeight: 700, lineHeight: 1, cursor: "pointer",
          display: "inline-flex", alignItems: "center", justifyContent: "center",
          padding: 0, fontFamily: "inherit", flexShrink: 0,
        }}
      >?</button>
      {aperto && (
        <span
          role="tooltip"
          style={{
            position: "absolute", top: "calc(100% + 6px)", left: 0, zIndex: 50,
            width: 240, maxWidth: "80vw", background: "#222226", border: "1px solid #3A3A40",
            borderRadius: 8, padding: "10px 12px", fontSize: 13, lineHeight: 1.5,
            color: "#F2F3F5", fontWeight: 400, boxShadow: "0 4px 16px rgba(0,0,0,0.5)",
            textTransform: "none", letterSpacing: 0,
          }}
        >{testoEn(definizione)}</span>
      )}
    </span>
  );
}
