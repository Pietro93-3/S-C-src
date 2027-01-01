// ─── STILI CONDIVISI DELLE SCHERMATE DI SETUP ─────────────────────────────────
// Le nove *SetupView (Blocco Base, FR, Ipertrofia, Kratos, Titano 3, Schema,
// Super Programmi, Work Capacity, Titano 4) ripetevano le stesse cinque
// costanti di stile copiate riga per riga. Erano identiche in tutti i file:
// ogni ritocco alla grafica andava fatto nove volte, e bastava dimenticarne uno
// perché una schermata restasse indietro.
//
// Qui vivono una volta sola, nel linguaggio di Nutrizione: card senza bordo con
// raggio grande, campi su superficie incassata invece che a cornice, etichette
// in tondo invece che in maiuscoletto spaziato.
import { ui, radiusUi } from "./tokens.js";

// Card di sezione. Niente bordo: la separazione la fa il salto di superficie
// (#101114 sul fondo #08090A), che a 375 px costa zero pixel di larghezza.
export const card = {
  background: ui.card,
  borderRadius: radiusUi.tight,
  padding: 18,
  border: "none",
  marginBottom: 14,
};

// Azione principale della schermata: pieno, non a contorno. È l'unico punto in
// cui l'accento compare a piena area, ed è sempre l'ultima cosa della pagina.
export const btnPrimary = {
  width: "100%",
  background: ui.accent,
  color: "#1a1a00",
  border: "none",
  borderRadius: 14,
  padding: "14px",
  fontWeight: 700,
  fontSize: 15,
  letterSpacing: "-0.01em",
  cursor: "pointer",
  fontFamily: "inherit",
  marginTop: 6,
};

// Uscita senza agire ("← Indietro"): deve leggersi, non chiamare.
export const btnGhost = {
  background: "transparent",
  color: ui.t2,
  border: "none",
  padding: "13px 0",
  cursor: "pointer",
  fontSize: 15,
  fontWeight: 550,
  fontFamily: "inherit",
};

// Campi: superficie incassata al posto della cornice a un pixel. fontSize 16 è
// il minimo sotto cui iOS ingrandisce la pagina al focus.
export const inputStyle = {
  background: ui.inset,
  border: "none",
  borderRadius: 12,
  padding: "12px 13px",
  color: ui.t1,
  fontSize: 15,
  fontFamily: "inherit",
  outline: "none",
};

// Azione secondaria: un tasto piccolo. Va con la classe `tocco`, che porta l'area a 44.
export const pastiglia = { minHeight: 36, background: ui.card2, color: ui.t1, border: "none", borderRadius: 999, padding: "0 14px", fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", cursor: "pointer", fontFamily: "inherit" };

// Etichetta sopra un gruppo di controlli. In tondo: il maiuscoletto spaziato a
// 10 px era il dettaglio che più invecchiava queste schermate.
export const sectionLabel = {
  fontSize: 13,
  color: ui.t2,
  marginBottom: 10,
  fontWeight: 550,
  letterSpacing: "-0.01em",
};

// Titolo di un passo della procedura ("Cluster esercizi", "Pesi di
// riferimento"): grande abbastanza da fare da intestazione senza urlare.
export const titoloPasso = {
  fontSize: 20,
  fontWeight: 700,
  color: ui.t1,
  letterSpacing: "-0.022em",
  marginBottom: 5,
};

// Testo esplicativo sotto un titolo di passo.
export const sottotitoloPasso = {
  fontSize: 15,
  color: ui.t2,
  marginBottom: 20,
  lineHeight: 1.55,
};

