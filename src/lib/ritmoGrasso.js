// ─── RITMO SOSTENIBILE IN BASE AL GRASSO CORPOREO ─────────────────────────────
//
// Quanto in fretta si può scendere senza pagarla in massa magra non è lo stesso
// numero per tutti: dipende da quanto grasso c'è da cui attingere. Chi è al 10%
// e chi è al 35% non possono correre alla stessa velocità.
//
// PERCHÉ NON UNA TABELLA A FASCE. La strada facile sarebbe scrivere "sotto il
// 12% → 0,25%/sett, sopra il 30% → 1%/sett". Funziona, ma le soglie le
// deciderei io, e chi sta a cavallo di una fascia vedrebbe il consiglio saltare
// di colpo passando dal 12,4% al 12,6%.
//
// Esiste una grandezza fisiologica che fa lo stesso lavoro in modo continuo: il
// TETTO DI MOBILIZZAZIONE. Il tessuto adiposo può cedere una quantità limitata
// di energia al giorno, proporzionale a quanto ne hai. Alpert (2005), rianalisi
// dei dati di digiuno prolungato, la colloca intorno a 30 kcal al giorno per
// ogni kg di grasso. Sotto quel tetto il deficit lo paga il grasso; sopra, la
// differenza la mette la massa magra.
//
// Il bello è che la formula ricostruisce da sola le fasce che avrei scritto a
// mano — e ci cade quasi esatta:
//
//   78 kg al 10%  →  7,8 kg di grasso  →  235 kcal/g  →  0,27 %peso/sett
//   80 kg al 20%  →  16 kg             →  480 kcal/g  →  0,54 %peso/sett
//  100 kg al 35%  →  35 kg             → 1050 kcal/g  →  0,95 %peso/sett
//
// che sono le raccomandazioni note per atleti naturali (Helms 2014: 0,5-1% del
// peso a settimana, la parte bassa per chi è già asciutto).

// Energia cedibile al giorno per kg di grasso. È un TETTO, non un obiettivo:
// starci sopra il naso significa erodere massa magra.
export const KCAL_PER_KG_GRASSO_GIORNO = 30;

// Densità energetica del tessuto adiposo: ~87% lipidi a 9400 kcal/kg.
export const KCAL_PER_KG_ADIPE = 7700;

// Quanto del tetto usare davvero. Nessuno vuole vivere al 100% del massimo
// fisiologico: è il punto in cui la massa magra inizia ad andarsene, non una
// meta. Le tre andature sono frazioni del tetto, non numeri inventati.
export const ANDATURE = {
  conservativo: { quota: 0.45, label: "Con calma", nota: "protegge di più la massa magra" },
  standard:     { quota: 0.65, label: "Normale",      nota: "il compromesso abituale" },
  aggressivo:   { quota: 0.85, label: "Veloce",       nota: "più veloce, meno margine" },
};

// Fasce per la scelta visiva. I numeri sono le categorie standard di massa
// grassa; la descrizione serve a scegliere senza dover indovinare una cifra.
export const FASCE_BF = {
  M: [
    { min: 3,  max: 4,  label: "3–4 %",   desc: "Vascolarizzazione evidente, definizione da gara" },
    { min: 5,  max: 7,  label: "5–7 %",   desc: "Addominali marcati anche a riposo" },
    { min: 8,  max: 12, label: "8–12 %",  desc: "Addominali visibili, vene sulle braccia" },
    { min: 13, max: 17, label: "13–17 %", desc: "Addome piatto, addominali accennati" },
    { min: 18, max: 23, label: "18–23 %", desc: "Addome piatto senza definizione" },
    { min: 24, max: 29, label: "24–29 %", desc: "Girovita leggermente sporgente" },
    { min: 30, max: 34, label: "30–34 %", desc: "Girovita marcato, forme arrotondate" },
    { min: 35, max: 39, label: "35–39 %", desc: "Girovita più largo del torace" },
    { min: 40, max: 50, label: "40 % +",  desc: "Adipe abbondante su addome e fianchi" },
  ],
  F: [
    { min: 10, max: 13, label: "10–13 %", desc: "Definizione da gara, poca curva" },
    { min: 14, max: 17, label: "14–17 %", desc: "Addominali visibili, forme asciutte" },
    { min: 18, max: 23, label: "18–23 %", desc: "Addome piatto, curve morbide" },
    { min: 24, max: 28, label: "24–28 %", desc: "Forme piene, addome piatto" },
    { min: 29, max: 33, label: "29–33 %", desc: "Fianchi e cosce più pieni" },
    { min: 34, max: 37, label: "34–37 %", desc: "Girovita più marcato" },
    { min: 38, max: 42, label: "38–42 %", desc: "Forme arrotondate su tutto il tronco" },
    { min: 43, max: 49, label: "43–49 %", desc: "Adipe abbondante su addome e fianchi" },
    { min: 50, max: 60, label: "50 % +",  desc: "Adipe molto abbondante" },
  ],
};

export const centroFascia = (f) => (f.min + f.max) / 2;

// Fascia di appartenenza di una percentuale, per rileggere una scelta salvata.
export function fasciaDi(bfPct, sesso = "M") {
  const fasce = FASCE_BF[sesso === "F" ? "F" : "M"];
  // Number(null) è 0, ed è finito: senza questo controllo "nessun dato" si
  // leggerebbe come "zero per cento" e ricadrebbe nella prima fascia.
  if (bfPct == null || bfPct === "") return null;
  const p = Number(bfPct);
  if (!Number.isFinite(p) || p <= 0) return null;
  return fasce.find(f => p >= f.min && p <= f.max) || (p < fasce[0].min ? fasce[0] : fasce[fasce.length - 1]);
}

// Dalla vita e dall'altezza (RFM), quando la percentuale non è stata scelta.
export function grassoDaVita({ waistLog = {}, profile }) {
  const k = Object.keys(waistLog).filter(d => Number(waistLog[d]?.cm) > 0).sort().at(-1);
  if (!k || !(Number(profile?.heightCm) > 0)) return null;
  const pct = (profile?.sex === "F" ? 76 : 64) - 20 * (Number(profile.heightCm) / Number(waistLog[k].cm));
  return pct > 3 && pct < 60 ? pct : null;
}

// Massa grassa in kg. Null se manca un dato: meglio nessuna risposta di una
// risposta costruita su un peso o una percentuale che non ci sono.
export function massaGrassaKg({ pesoKg, bfPct }) {
  const p = Number(pesoKg), b = Number(bfPct);
  if (!(p > 0) || !(b > 0) || b >= 70) return null;
  return (p * b) / 100;
}

// Il tetto, in kcal al giorno.
export function tettoMobilizzazione({ pesoKg, bfPct }) {
  const fm = massaGrassaKg({ pesoKg, bfPct });
  return fm == null ? null : fm * KCAL_PER_KG_GRASSO_GIORNO;
}

// Il tetto tradotto in velocità: % del peso a settimana.
export function ritmoMassimoPctSett({ pesoKg, bfPct }) {
  const tetto = tettoMobilizzazione({ pesoKg, bfPct });
  if (tetto == null) return null;
  const kgSett = (tetto * 7) / KCAL_PER_KG_ADIPE;
  return (kgSett / Number(pesoKg)) * 100;
}

// Sopra queste soglie il consiglio non è "quanto ingrassare piano", è "prima
// asciuga": partire da un surplus con già molto grasso addosso peggiora il
// rapporto fra ciò che si guadagna e ciò che si accumula.
export const BF_TROPPO_ALTA_PER_SURPLUS = { M: 20, F: 30 };

// In salita il limite non è il grasso disponibile — di energia ce n'è in
// abbondanza — ma quanta massa magra il corpo riesce davvero a costruire in una
// settimana. È un tetto quasi piatto, che si abbassa man mano che si ingrassa
// perché la quota di guadagno che finisce in grasso cresce.
export function ritmoSurplusPctSett({ bfPct, sesso = "M" }) {
  const soglia = BF_TROPPO_ALTA_PER_SURPLUS[sesso === "F" ? "F" : "M"];
  const b = Number(bfPct);
  if (!Number.isFinite(b)) return 0.25;
  if (b >= soglia + 10) return 0.10;   // conviene asciugare prima
  if (b >= soglia) return 0.18;
  return 0.35;
}

// ── LA RISPOSTA ───────────────────────────────────────────────────────────────
// direzione: "perdere" | "aumentare" | "mantenere"
// Ritorna il ritmo in % del peso a settimana, NEGATIVO in definizione, più il
// contesto per spiegarlo: il tetto, l'andatura usata, l'avvertimento quando la
// direzione scelta non è quella che consiglierei.
export function ritmoConsigliato({ pesoKg, bfPct, sesso = "M", direzione = "mantenere", andatura = "standard" }) {
  const a = ANDATURE[andatura] || ANDATURE.standard;

  if (direzione === "aumentare") {
    const pct = ritmoSurplusPctSett({ bfPct, sesso });
    const soglia = BF_TROPPO_ALTA_PER_SURPLUS[sesso === "F" ? "F" : "M"];
    return {
      pctSett: pct, tettoPctSett: null, andatura: a.label,
      avviso: Number(bfPct) >= soglia
        ? `Sopra il ${soglia}% di grasso una fase di massa rende poco: gran parte di quello che metti su è grasso. Meglio asciugare prima.`
        : null,
      spiegazione: "In salita il limite non è l'energia ma quanta massa magra riesci davvero a costruire in una settimana.",
    };
  }

  if (direzione !== "perdere") {
    return { pctSett: 0, tettoPctSett: null, andatura: a.label, avviso: null,
      spiegazione: "A mantenimento il ritmo è zero: le calorie inseguono il dispendio." };
  }

  const tettoPct = ritmoMassimoPctSett({ pesoKg, bfPct });
  if (tettoPct == null) {
    // Senza grasso corporeo si resta sul valore prudente storico dell'app.
    return { pctSett: -0.5, tettoPctSett: null, andatura: a.label, avviso: null,
      spiegazione: "Ritmo prudente: senza la percentuale di grasso non posso calcolare quanto puoi permetterti." };
  }

  const pct = tettoPct * a.quota;
  const fm = massaGrassaKg({ pesoKg, bfPct });
  return {
    pctSett: -pct,
    tettoPctSett: tettoPct,
    andatura: a.label,
    avviso: pct < 0.2
      ? "Sei già asciutto: da qui in giù ogni deficit costa massa magra. Vai piano e alza le proteine."
      : null,
    spiegazione: `Con ${fm.toFixed(1).replace(".", ",")} kg di grasso il corpo può cederne circa ${Math.round(fm * KCAL_PER_KG_GRASSO_GIORNO)} kcal al giorno. `
      + `Il ritmo «${a.label.toLowerCase()}» ne usa il ${Math.round(a.quota * 100)}%.`,
  };
}
