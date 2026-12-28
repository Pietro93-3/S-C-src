// La riga "★ Record" sotto un'attività o un risultato
export function RigaRecord({ testo }) {
  if (!testo) return null;
  return <span role="note" aria-label={`Nuovo record: ${testo}`} style={{ display: "block", color: "#CFEF32", fontSize: 13, fontWeight: 700, lineHeight: 1.4, marginTop: 3 }}>★ {testo}</span>;
}
