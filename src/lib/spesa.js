// ─── LISTA DELLA SPESA ────────────────────────────────────────────────────────
// Dai pasti segnati, o da una dieta ricevuta, quanto serve di ogni cibo per
// rifarli. Le quantità sono testo libero ("150 g", "2 fette", "un filo"): si
// sommano quelle che si capiscono, le altre restano senza numero.
import { numeroQta, unitaQta } from "./nutrizione.js";

const MISURE = { g: ["g", 1], gr: ["g", 1], grammi: ["g", 1], grammo: ["g", 1], hg: ["g", 100], etti: ["g", 100], etto: ["g", 100], kg: ["g", 1000], ml: ["ml", 1], cl: ["ml", 10], dl: ["ml", 100], l: ["ml", 1000], lt: ["ml", 1000], litro: ["ml", 1000], litri: ["ml", 1000] };
const pulito = s => String(s || "").trim().replace(/\s+/g, " ");
const minuscolo = s => pulito(s).toLowerCase();
const it = n => String(Math.round(n * 100) / 100).replace(".", ",");

// "fetta" e "fette" sono la stessa cosa
const plurale = u => (!/^[a-zà-ù]{3,}$/.test(u) ? u : /io$/.test(u) ? u.slice(0, -1) : /[eo]$/.test(u) ? `${u.slice(0, -1)}i` : /a$/.test(u) ? `${u.slice(0, -1)}e` : u);

function misura(qta) {
  const n = numeroQta(qta);
  if (!(n > 0)) return null;
  const [prima, ...resto] = minuscolo(unitaQta(qta)).split(" "), m = MISURE[prima.replace(/\.$/, "")];
  // "100 g cotto": il peso si somma, "cotto" resta accanto al nome
  if (m) return { n: n * m[1], u: m[0], nota: resto.join(" ").replace(/^\(|\)$/g, "") };
  const u = [prima, ...resto].join(" ");
  return { n, u: n > 1 ? u : plurale(u), una: n > 1 ? null : u, nota: "" };
}

// Una ricetta nel diario è "2 porzioni" di qualcosa: si comprano i suoi ingredienti
function ingredienti(v, ricette) {
  const r = /^porzion/.test(minuscolo(unitaQta(v.qta))) && ricette.find(x => minuscolo(x.nome) === minuscolo(v.nome));
  if (!r?.ingredienti?.length) return [{ ...v, volte: 1 }];
  const volte = numeroQta(v.qta) / Math.max(1, Number(r.porzioni) || 1);
  return r.ingredienti.map(i => ({ ...i, volte }));
}

// Si arrotonda in su: meglio che avanzi
const scrivi = ({ n, u, una }) => {
  if (u === "g" || u === "ml") {
    const t = n >= 20 ? Math.ceil(n / 10 - 1e-6) * 10 : Math.ceil(n - 1e-6);
    return t >= 1000 ? `${it(t / 1000)} ${u === "g" ? "kg" : "l"}` : `${t} ${u}`;
  }
  const t = Math.ceil(n * 2 - 1e-6) / 2;
  return `${it(t)}${u ? ` ${t <= 1 && una ? una : u}` : ""}`;
};

// → [{ id, nome, qta }] in ordine alfabetico; qta vuota se non c'è un numero
export function listaSpesa(giorni, { ricette = [], persone = 1 } = {}) {
  const cibi = new Map();
  for (const { voci } of giorni) for (const v of voci) {
    if (v.riepilogo) continue;
    for (const i of ingredienti(v, ricette)) {
      if (!pulito(i.nome)) continue;
      const m = misura(i.qta), nome = pulito(i.nome) + (m?.nota ? ` (${m.nota})` : ""), id = nome.toLowerCase();
      if (!cibi.has(id)) cibi.set(id, { id, nome: nome[0].toUpperCase() + nome.slice(1), somme: new Map() });
      if (!m) continue;
      const { somme } = cibi.get(id), s = somme.get(m.u) || { n: 0, u: m.u, una: null };
      somme.set(m.u, { ...s, n: s.n + m.n * i.volte * persone, una: s.una || m.una });
    }
  }
  return [...cibi.values()].map(({ id, nome, somme }) => ({ id, nome, qta: [...somme.values()].map(scrivi).join(" + ") }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "it"));
}

export const testoSpesa = righe => righe.map(r => `- ${r.nome}${r.qta ? `: ${r.qta}` : ""}`).join("\n");
