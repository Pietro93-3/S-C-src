// Oltre questi limiti è una cifra saltata ("5" per "65"): una pesata così sballerebbe
// calorie, trazioni e dip.
export const pesoValido = kg => Number(kg) >= 30 && Number(kg) <= 300;
export const vitaValida = cm => Number(cm) >= 40 && Number(cm) <= 200;
export const bpmValido = b => Number(b) >= 40 && Number(b) <= 230;
export const AVVISO_BPM = "I battiti vanno da 40 a 230.";
