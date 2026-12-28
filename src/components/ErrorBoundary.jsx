// ─── ERROR BOUNDARY ───────────────────────────────────────────────────────────
// Classe componente (richiesta per React Error Boundary). Nessuna dipendenza esterna.
import { Component } from "react";

export class AppErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { try { console.error("App crash:", error, info); } catch {} }
  render() {
    if (this.state.error) {
      const msg = (this.state.error && (this.state.error.message || String(this.state.error))) || "Errore sconosciuto";
      return (
        <div style={{ minHeight: "100vh", background: "#0A0A0B", color: "#F2F3F5", padding: 24, fontFamily: "-apple-system, system-ui, sans-serif", maxWidth: 480, margin: "0 auto" }}>
          <div style={{ background: "#141416", border: "1px solid #F85149", borderRadius: 12, padding: 20 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#F85149", marginBottom: 8 }}>⚠️ Qualcosa è andato storto</div>
            <div style={{ fontSize: 13, color: "#F2F3F5", lineHeight: 1.5, marginBottom: 14 }}>
              L'app ha incontrato un errore in questa schermata. I tuoi dati sono al sicuro. Prova a tornare alla Home; se il problema persiste, esporta un backup e segnala questo messaggio:
            </div>
            <div style={{ background: "#242428", border: "1px solid #3A3A40", borderRadius: 8, padding: 12, fontSize: 13, color: "#F0883E", fontFamily: "monospace", wordBreak: "break-word", marginBottom: 16 }}>{msg}</div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => { this.setState({ error: null }); try { window.__pbGoHome && window.__pbGoHome(); } catch {} }}
                style={{ flex: 1, background: "#CFEF32", color: "#242428", border: "none", borderRadius: 10, padding: "12px", fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>Torna alla Home</button>
              <button onClick={() => { this.setState({ error: null }); try { window.__pbRemount && window.__pbRemount(); } catch {} }}
                style={{ flex: 1, background: "#222226", color: "#A3A9B1", border: "none", borderRadius: 10, padding: "12px", fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>Ricarica</button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
