import { testoEn } from "../lib/nomiEsercizi.js";
// ─── PROTOCOL CARD ────────────────────────────────────────────────────────────
const LIVELLO_COLORE = {
  'Principiante':             '#3FB950',
  'Principiante-Intermedio':  '#58A6FF',
  'Intermedio-Avanzato':      '#F0883E',
  'Avanzato':                 '#F85149',
  'Elite':                    '#B47FE0',
};

export function ProtocolCard({ proto, onSelect, selected = false }) {
  if (!proto) return null;
  const livColore = LIVELLO_COLORE[proto.livello] || '#A1A1AA';
  return (
    <button
      onClick={onSelect}
      style={{
        background: selected ? '#1A1A1D' : '#141416',
        border: `1px solid ${selected ? '#CFEF32' : '#2A2A2E'}`,
        borderRadius: 14, padding: '16px 18px', textAlign: 'left',
        cursor: 'pointer', fontFamily: 'inherit', width: '100%', display: 'block',
      }}
    >
      {/* Nome + durata in badge */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 8 }}>
        <span style={{ fontSize: 16, fontWeight: 800, color: '#fff', lineHeight: 1.2 }}>{proto.nome}</span>
        {proto.durataTxt && (
          <span style={{ fontSize: 11, fontWeight: 700, color: '#71717A', background: '#1F1F23', borderRadius: 6, padding: '3px 8px', whiteSpace: 'nowrap', flexShrink: 0 }}>
            {proto.durataTxt}
          </span>
        )}
      </div>

      {/* Badge livello + obiettivo */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: proto.descrizione ? 8 : 0 }}>
        {proto.livello && (
          <span style={{ fontSize: 11, fontWeight: 700, color: livColore, border: `1px solid ${livColore}`, borderRadius: 6, padding: '2px 8px' }}>
            {proto.livello}
          </span>
        )}
        {proto.obiettivo && (
          <span style={{ fontSize: 11, fontWeight: 700, color: '#A1A1AA', background: '#1F1F23', borderRadius: 6, padding: '2px 8px' }}>
            {proto.obiettivo}
          </span>
        )}
      </div>

      {/* Descrizione */}
      {proto.descrizione && (
        <div style={{ fontSize: 12, color: '#71717A', lineHeight: 1.5, marginBottom: proto.parametri?.length ? 8 : 0 }}>
          {testoEn(proto.descrizione)}
        </div>
      )}

      {/* Parametri tecnici */}
      {proto.parametri?.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 4 }}>
          {proto.parametri.map((p) => (
            <span key={p} style={{ fontSize: 10, fontWeight: 700, color: '#555', border: '1px solid #2A2A2E', borderRadius: 5, padding: '1px 6px' }}>
              {p}
            </span>
          ))}
        </div>
      )}
    </button>
  );
}
