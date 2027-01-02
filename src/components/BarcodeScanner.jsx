// ─── SCANNER CODICE A BARRE ───────────────────────────────────────────────────
// Usa BarcodeDetector, l'API nativa del browser: niente librerie esterne.
// Dove non è disponibile (Safari iOS, desktop senza fotocamera) si digita il
// codice a mano — stesso risultato, un passaggio in più.
import { useIndietro } from "./useIndietro.js";
import { CampoNumero } from "./CampoNumero.jsx";
import { useState, useRef, useEffect, useCallback } from "react";
import { IconClose } from "./icons.jsx";
import {
  cercaProdotto, porzione, grammiDaTesto, scannerDisponibile, verificaScanner,
  MOTIVI_SCANNER, barcodeValido, ATTRIBUZIONE,
} from "../lib/openFoodFacts.js";
import { MICRONUTRIENTI } from "../lib/micronutrienti.js";

const LIME = "#CFEF32", C_CARB = "#2BC4A3", C_PROT = "#5B8DFF", C_GRAS = "#E98B5B";
const field = { background: "#0A0A0B", border: "1px solid #3A3A40", borderRadius: 8, color: "#F2F3F5", fontSize: 15, padding: "9px 10px", fontFamily: "inherit", boxSizing: "border-box", width: "100%" };
const lbl = { fontSize: 13, color: "#8B9199", marginBottom: 4 };

const FORMATI = ["ean_13", "ean_8", "upc_a", "upc_e"];

export function BarcodeScanner({ onProdotto, onClose }) {
  const [fase, setFase] = useState(() => scannerDisponibile() ? "camera" : "manuale");
  const [codice, setCodice] = useState("");
  const [errore, setErrore] = useState("");
  const [caricando, setCaricando] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const loopRef = useRef(null);

  const stopCamera = useCallback(() => {
    if (loopRef.current) { clearInterval(loopRef.current); loopRef.current = null; }
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
  }, []);

  // Interroga Open Food Facts e passa il prodotto al chiamante
  const cerca = useCallback(async (code) => {
    setCaricando(true); setErrore("");
    const r = await cercaProdotto(code);
    setCaricando(false);
    if (r.ok) { stopCamera(); onProdotto(r.prodotto, r.daCache); }
    else if (!r.annullato) { setErrore(r.errore || "Non trovato."); setFase("manuale"); }
  }, [onProdotto, stopCamera]);

  // Avvia la fotocamera e cerca un codice a intervalli regolari.
  // Ogni motivo di fallimento ha un messaggio suo: sapere *perché* non funziona
  // è la differenza fra poterci fare qualcosa e no.
  useEffect(() => {
    if (fase !== "camera") return;
    let vivo = true;
    (async () => {
      // 1. Il sistema sa leggere i codici a barre?
      const check = await verificaScanner();
      if (!vivo) return;
      if (!check.ok) { setErrore(check.motivo); setFase("manuale"); return; }

      // 2. La fotocamera è accessibile?
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      } catch (e) {
        if (!vivo) return;
        const nome = e?.name || "";
        setErrore(
          nome === "NotAllowedError" || nome === "SecurityError" ? MOTIVI_SCANNER.permesso
          : nome === "NotFoundError" || nome === "OverconstrainedError" ? MOTIVI_SCANNER.nessunaCamera
          : `Fotocamera non accessibile (${nome || "errore sconosciuto"}). Digita il codice a mano.`
        );
        setFase("manuale");
        return;
      }
      if (!vivo) { stream.getTracks().forEach(t => t.stop()); return; }
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play().catch(() => {}); }

      // 3. Legge i fotogrammi, usando solo i formati che il sistema supporta
      let detector;
      try {
        detector = new window.BarcodeDetector({ formats: check.formati || FORMATI });
      } catch {
        if (vivo) { setErrore(MOTIVI_SCANNER.formatiAssenti); setFase("manuale"); }
        return;
      }
      loopRef.current = setInterval(async () => {
        if (!videoRef.current || videoRef.current.readyState < 2) return;
        try {
          const trovati = await detector.detect(videoRef.current);
          const code = trovati?.[0]?.rawValue;
          if (code && barcodeValido(code)) { clearInterval(loopRef.current); loopRef.current = null; cerca(code); }
        } catch { /* frame non leggibile: si riprova al giro dopo */ }
      }, 400);
    })();
    return () => { vivo = false; stopCamera(); };
  }, [fase, cerca, stopCamera]);

  useEffect(() => stopCamera, [stopCamera]);

  const chiudi = () => { stopCamera(); onClose(); };
  useIndietro(chiudi);

  return (
    <div onClick={chiudi} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1100, padding: 16 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#141416", borderRadius: 16, padding: 18, width: "100%", maxWidth: 420, border: "1px solid #3A3A40", boxSizing: "border-box" }}>
        <div style={{ display: "flex", alignItems: "center", marginBottom: 14 }}>
          <span style={{ color: "#F2F3F5", fontSize: 15, fontWeight: 700, flex: 1 }}>Scansiona un prodotto</span>
          <button onClick={chiudi} aria-label="Chiudi" style={{ background: "transparent", border: "none", color: "#8B9199", cursor: "pointer", padding: 0, display: "flex" }}><IconClose size={20} /></button>
        </div>

        {fase === "camera" && (
          <>
            <div style={{ position: "relative", background: "#000", borderRadius: 12, overflow: "hidden", aspectRatio: "4/3" }}>
              <video ref={videoRef} playsInline muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              <div style={{ position: "absolute", inset: "24% 12%", border: `2px solid ${LIME}`, borderRadius: 8, pointerEvents: "none" }} />
            </div>
            <div style={{ fontSize: 13, color: "#A3A9B1", textAlign: "center", marginTop: 10 }}>
              Inquadra il codice a barre della confezione
            </div>
            <button onClick={() => { stopCamera(); setFase("manuale"); }}
              style={{ width: "100%", marginTop: 12, background: "transparent", border: "1px solid #3A3A40", borderRadius: 10, color: "#A3A9B1", padding: "10px", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
              Digita il codice a mano
            </button>
          </>
        )}

        {fase === "manuale" && (
          <>
            <div style={lbl}>Codice a barre</div>
            <input value={codice} onChange={e => setCodice(e.target.value.replace(/\D/g, ""))} inputMode="numeric"
              placeholder="8001120000000" autoFocus
              onKeyDown={e => e.key === "Enter" && barcodeValido(codice) && cerca(codice)} style={field} />
            <div style={{ fontSize: 13, color: "#8B9199", marginTop: 5 }}>Le 8 o 13 cifre stampate sotto le barre.</div>

            <button onClick={() => cerca(codice)} disabled={!barcodeValido(codice) || caricando}
              style={{ width: "100%", marginTop: 12, background: barcodeValido(codice) && !caricando ? LIME : "#222226", color: barcodeValido(codice) && !caricando ? "#1a1a00" : "#8B9199", border: "none", borderRadius: 10, padding: "12px", fontWeight: 700, fontSize: 13, cursor: barcodeValido(codice) && !caricando ? "pointer" : "default", fontFamily: "inherit" }}>
              {caricando ? "Cerco…" : "Cerca prodotto"}
            </button>

            {scannerDisponibile() && (
              <button onClick={() => { setErrore(""); setFase("camera"); }}
                style={{ width: "100%", marginTop: 8, background: "transparent", border: "1px solid #3A3A40", borderRadius: 10, color: "#A3A9B1", padding: "10px", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
                Usa la fotocamera
              </button>
            )}
          </>
        )}

        {errore && <div style={{ fontSize: 13, color: "#F0883E", marginTop: 10, lineHeight: 1.5 }}>{errore}</div>}

        <div style={{ fontSize: 13, color: "#8B9199", marginTop: 14, borderTop: "1px solid #1f1f22", paddingTop: 8, lineHeight: 1.5 }}>
          <a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer" style={{ color: "inherit" }}>{ATTRIBUZIONE}</a>. Database collaborativo: verifica i valori prima di salvarli.
        </div>
      </div>
    </div>
  );
}

// Pannello che compare dopo la scansione: si sceglie la quantità e si vedono
// i valori ricalcolati prima di confermare.
export function ProdottoTrovato({ prodotto, daCache, onConferma, onAnnulla }) {
  useIndietro(onAnnulla);
  const [grammi, setGrammi] = useState(() => String(grammiDaTesto(prodotto.porzione) || 100));
  const [p, setP] = useState(() => ({ ...prodotto.per100 }));
  const val = porzione(p, grammi);
  const microPresenti = MICRONUTRIENTI.filter(m => Number(p[m.id]) > 0);

  const setMacro = (k, v) => setP(prev => ({ ...prev, [k]: Number(v) || 0 }));

  return (
    <div onClick={onAnnulla} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1100, padding: 16 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#141416", borderRadius: 16, padding: 18, width: "100%", maxWidth: 420, border: "1px solid #3A3A40", boxSizing: "border-box", maxHeight: "88vh", overflowY: "auto" }}>
        <div style={{ display: "flex", alignItems: "flex-start", marginBottom: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ color: "#F2F3F5", fontSize: 15, fontWeight: 700, lineHeight: 1.3 }}>{prodotto.nome}</div>
            <div style={{ fontSize: 13, color: "#8B9199", marginTop: 2 }}>
              {[prodotto.marca, prodotto.confezione].filter(Boolean).join(" · ")}
              {daCache && <span style={{ color: "#A3A9B1" }}> · dalla memoria</span>}
            </div>
          </div>
          <button onClick={onAnnulla} aria-label="Chiudi" style={{ background: "transparent", border: "none", color: "#8B9199", cursor: "pointer", padding: 0, display: "flex" }}><IconClose size={20} /></button>
        </div>

        <div style={lbl}>Quantità (g o ml)</div>
        <CampoNumero value={grammi} onChange={e => setGrammi(e.target.value)} style={field} />
        {prodotto.porzione && (
          <div style={{ fontSize: 13, color: "#8B9199", marginTop: 5 }}>Porzione indicata sulla confezione: {prodotto.porzione}</div>
        )}

        <div style={{ background: "#0A0A0B", borderRadius: 12, padding: 12, marginTop: 12, display: "flex", alignItems: "center", gap: 10 }}>
          <div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 34, color: LIME, lineHeight: 1 }}>{val.kcal}</div>
            <div style={{ fontSize: 13, color: "#8B9199" }}>kcal</div>
          </div>
          <div style={{ display: "flex", gap: 12, marginLeft: "auto", textAlign: "right" }}>
            {[["C", val.carb, C_CARB], ["P", val.prot, C_PROT], ["G", val.gras, C_GRAS]].map(([k, v, c]) => (
              <div key={k}>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 17, color: c }}>{v}</div>
                <div style={{ fontSize: 13, color: "#8B9199" }}>{k}</div>
              </div>
            ))}
          </div>
        </div>

        {microPresenti.length > 0 && (
          <details style={{ marginTop: 12 }}>
            <summary style={{ fontSize: 13, color: "#A3A9B1", cursor: "pointer" }}>
              Altri {microPresenti.length} nutrienti presenti nella scheda
            </summary>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "5px 12px", marginTop: 9 }}>
              {microPresenti.map(m => (
                <div key={m.id} style={{ display: "flex", fontSize: 13, gap: 6 }}>
                  <span style={{ color: "#A3A9B1", flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.label}</span>
                  <span style={{ color: "#F2F3F5", fontFamily: "var(--font-display)" }}>
                    {val[m.id]}<span style={{ fontSize: 13, color: "#8B9199" }}> {m.unita}</span>
                  </span>
                </div>
              ))}
            </div>
            <div style={{ fontSize: 13, color: "#8B9199", marginTop: 7, lineHeight: 1.5 }}>
              Vengono salvati insieme all'alimento e conteggiati nel riepilogo giornaliero.
            </div>
          </details>
        )}

        <details style={{ marginTop: 12 }}>
          <summary style={{ fontSize: 13, color: "#8B9199", cursor: "pointer" }}>Correggi i valori per 100 g</summary>
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            {[["Kcal", "kcal"], ["Carb", "carb"], ["Prot", "prot"], ["Gras", "gras"]].map(([label, k]) => (
              <div key={k} style={{ flex: 1 }}>
                <div style={lbl}>{label}</div>
                <CampoNumero value={p[k]} onChange={e => setMacro(k, e.target.value)} style={field} />
              </div>
            ))}
          </div>
          <div style={{ fontSize: 13, color: "#8B9199", marginTop: 6, lineHeight: 1.5 }}>
            I dati sono inseriti dagli utenti di Open Food Facts e possono essere incompleti.
          </div>
        </details>

        <button onClick={() => onConferma({
          nome: prodotto.nome + (prodotto.marca ? ` (${prodotto.marca})` : ""),
          qta: `${grammi} g`, ...val,
        })} disabled={!(Number(grammi) > 0 && val.kcal > 0)}
          style={{ width: "100%", marginTop: 14, background: Number(grammi) > 0 && val.kcal > 0 ? LIME : "#222226", color: Number(grammi) > 0 && val.kcal > 0 ? "#1a1a00" : "#8B9199", border: "none", borderRadius: 10, padding: "13px", fontWeight: 700, fontSize: 15, cursor: Number(grammi) > 0 && val.kcal > 0 ? "pointer" : "default", fontFamily: "inherit" }}>
          Aggiungi al pasto
        </button>

        <div style={{ fontSize: 13, color: "#8B9199", marginTop: 10, textAlign: "center" }}><a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer" style={{ color: "inherit" }}>{ATTRIBUZIONE}</a></div>
      </div>
    </div>
  );
}
