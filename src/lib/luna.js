// ─── LA LUNA DEL GIORNO DI RIPOSO ─────────────────────────────────────────────
// Una sfera disegnata a mano su un canvas, senza librerie: crateri inventati, fase vera del giorno.
const MESE = 29.530588853, NUOVA = Date.UTC(2000, 0, 6, 18, 14);
export const faseLuna = data => { const g = (data - NUOVA) / 864e5 / MESE; return g - Math.floor(g); }; // 0 nuova, 0,5 piena

const TW = 512, TH = 256;
let mappa = null;
function creaMappa() {
  let seme = 7; const caso = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);
  const punto = () => { const z = caso() * 2 - 1, a = caso() * 2 * Math.PI, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), z, r * Math.sin(a)]; };
  const mari = Array.from({ length: 13 }, () => [...punto(), 0.25 + caso() * 0.35]);
  const crateri = Array.from({ length: 380 }, () => [...punto(), 0.022 + 0.15 * caso() ** 4]);
  const alt = new Float32Array(TW * TH), alb = new Float32Array(TW * TH);
  for (let j = 0; j < TH; j++) {
    const la = (0.5 - (j + 0.5) / TH) * Math.PI, y = Math.sin(la), c = Math.cos(la);
    for (let i = 0; i < TW; i++) {
      const lo = (i / TW) * 2 * Math.PI, x = c * Math.cos(lo), z = c * Math.sin(lo);
      let m = 0, h = 0, chiaro = 0;
      const o = 0.07 * (Math.sin(9 * x + 4 * z) + Math.sin(11 * y - 5 * x) + Math.sin(13 * z + 7 * y));
      for (const q of mari) { const d = Math.sqrt(Math.max(0, 2 - 2 * (x * q[0] + y * q[1] + z * q[2]))) + o * 0.8; if (d < q[3]) m = Math.max(m, Math.min(1, (q[3] - d) * 7)); }
      for (const q of crateri) {
        if (Math.abs(y - q[1]) > q[3] * 1.6) continue;
        const d = Math.sqrt(Math.max(0, 2 - 2 * (x * q[0] + y * q[1] + z * q[2]))) / q[3];
        if (d < 1) { h += (d * d - 0.75) * q[3]; chiaro -= 0.05 * (1 - d); } else if (d < 1.6) { const k = (1.6 - d) / 0.6; h += 0.25 * k * k * q[3]; chiaro += 0.07 * k * k; }
      }
      alt[j * TW + i] = h; alb[j * TW + i] = 0.88 - 0.34 * m + chiaro + o * 0.25;
    }
  }
  const gx = new Float32Array(TW * TH), gy = new Float32Array(TW * TH);
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const k = j * TW + i;
    gx[k] = alt[j * TW + ((i + 1) % TW)] - alt[j * TW + ((i + TW - 1) % TW)];
    gy[k] = alt[Math.min(TH - 1, j + 1) * TW + i] - alt[Math.max(0, j - 1) * TW + i];
  }
  return { gx, gy, alb };
}
// giro e inclina in radianti; L = lato in pixel
export function disegnaLuna(ctx, L, { giro = 0, inclina = 0, fase = 0.5 }) {
  mappa ||= creaMappa();
  const { gx, gy, alb } = mappa, img = ctx.createImageData(L, L), px = img.data, R = L / 2 - 1;
  const a = fase * 2 * Math.PI, lx = Math.sin(a) * 0.97, ly = 0.24, lz = -Math.cos(a) * 0.97, ci = Math.cos(inclina), si = Math.sin(inclina);
  for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) {
    const x = (i + 0.5 - L / 2) / R, y = (L / 2 - j - 0.5) / R, r2 = x * x + y * y;
    if (r2 > 1.03) continue;
    const z = Math.sqrt(Math.max(0, 1 - r2)), y1 = y * ci - z * si, z1 = y * si + z * ci;
    let u = ((Math.atan2(z1, x) + giro) / (2 * Math.PI)) % 1; if (u < 0) u += 1;
    const ux = u * TW, i0 = ux | 0, fx = ux - i0, i1 = (i0 + 1) % TW;
    const vy = Math.min(TH - 1.01, Math.max(0, (0.5 - Math.asin(Math.max(-1, Math.min(1, y1))) / Math.PI) * TH - 0.5)), j0 = vy | 0, fy = vy - j0;
    const p00 = j0 * TW + (i0 % TW), p01 = j0 * TW + i1, p10 = p00 + TW, p11 = p01 + TW, w00 = (1 - fx) * (1 - fy), w01 = fx * (1 - fy), w10 = (1 - fx) * fy, w11 = fx * fy;
    const dx = gx[p00] * w00 + gx[p01] * w01 + gx[p10] * w10 + gx[p11] * w11, dy = gy[p00] * w00 + gy[p01] * w01 + gy[p10] * w10 + gy[p11] * w11;
    const chiaro = alb[p00] * w00 + alb[p01] * w01 + alb[p10] * w10 + alb[p11] * w11;
    const luce = Math.max(0, x * lx + y * ly + z * lz + dx * lx * 9 + dy * ly * 9);
    const v = Math.min(1.1, chiaro * (0.09 + 1.05 * luce ** 0.6)), p = (j * L + i) * 4;
    px[p] = 236 * v; px[p + 1] = 236 * v; px[p + 2] = 230 * v; px[p + 3] = 255 * Math.max(0, Math.min(1, (1 - Math.sqrt(r2)) * R + 0.5));
  }
  ctx.putImageData(img, 0, 0);
}
