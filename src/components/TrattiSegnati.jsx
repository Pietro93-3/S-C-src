// I tratti chiusi col tasto "Fatto": tempo di ognuno, media e passo.
import { riepilogoTratti } from "../lib/fasi.js";
import { ui, tabularNums } from "../lib/tokens.js";

export function TrattiSegnati({ tratti, mezzo, sotto = 0 }) {
  if (!tratti?.length) return null;
  return (
    <div style={{ marginTop: 10, marginBottom: sotto, padding: "2px 14px", background: "rgba(255,255,255,0.04)", borderRadius: 12, textAlign: "left" }}>
      {riepilogoTratti(tratti, mezzo).map((g, i) => (
        <div key={g.titolo} style={{ padding: "10px 0", borderTop: i ? `1px solid ${ui.hairline}` : "none", fontSize: 13, lineHeight: 1.5, color: ui.t2, overflowWrap: "anywhere", ...tabularNums }}>
          <div style={{ color: ui.t1, fontWeight: 650 }}>{g.titolo}{g.media && <span style={{ color: ui.t2, fontWeight: 400 }}> · {g.media}</span>}</div>
          {g.tempi.join(" · ")}
        </div>
      ))}
    </div>
  );
}
