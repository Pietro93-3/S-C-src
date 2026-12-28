// ─── COMPRESSIONE ─────────────────────────────────────────────────────────────
// Quella del browser. In localStorage lo spazio si conta in caratteri, non in byte:
// 14 bit per carattere, in una zona di Unicode senza surrogati, che JSON lascia com'è.
export async function attraversa(bytes, flusso, max = Infinity) {
  const w = flusso.writable.getWriter();
  w.write(bytes).catch(() => {}); w.close().catch(() => {});
  const r = flusso.readable.getReader(), pezzi = [];
  let n = 0;
  for (;;) {
    const { done, value } = await r.read();
    if (done) break;
    n += value.length;
    if (n > max) { r.cancel().catch(() => {}); throw new Error("troppo grande"); }
    pezzi.push(value);
  }
  const out = new Uint8Array(n);
  pezzi.reduce((i, p) => (out.set(p, i), i + p.length), 0);
  return out;
}

const BASE = 0x4e00, BIT = 14, MASCHERA = (1 << BIT) - 1;

export function impacca(bytes) {
  const pezzi = [`${bytes.length}:`];
  let codici = [], acc = 0, bit = 0;
  for (const b of bytes) {
    acc = (acc << 8) | b; bit += 8;
    if (bit >= BIT) { bit -= BIT; codici.push(BASE + ((acc >> bit) & MASCHERA)); acc &= (1 << bit) - 1; }
    if (codici.length === 8192) { pezzi.push(String.fromCharCode(...codici)); codici = []; }
  }
  if (bit) codici.push(BASE + ((acc << (BIT - bit)) & MASCHERA));
  pezzi.push(String.fromCharCode(...codici));
  return pezzi.join("");
}

export function spacchetta(testo) {
  const i = testo.indexOf(":"), n = Number(testo.slice(0, i));
  if (i < 1 || !Number.isInteger(n) || n > testo.length * 2) throw new Error("copia illeggibile");
  const out = new Uint8Array(n);
  let acc = 0, bit = 0, o = 0;
  for (let k = i + 1; k < testo.length && o < n; k++) {
    acc = (acc << BIT) | (testo.charCodeAt(k) - BASE); bit += BIT;
    while (bit >= 8 && o < n) { bit -= 8; out[o++] = (acc >> bit) & 255; }
    acc &= (1 << bit) - 1;
  }
  return out;
}

export const comprimi = async testo => impacca(await attraversa(new TextEncoder().encode(testo), new CompressionStream("deflate-raw")));
export const decomprimi = async z => new TextDecoder().decode(await attraversa(spacchetta(z), new DecompressionStream("deflate-raw")));
