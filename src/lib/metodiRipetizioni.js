// ─── TABELLE DI A.P.R.E.E. E RIRR ─────────────────────────────────────────────
// Solo numeri. A.P.R.E.E.: percentuali su A, il 6RM (poi il 3RM); B, C e D sono i
// carichi corretti dopo ogni serie al massimo. RIRR: percentuali sul massimale.
export const APREE = [
  {blocco:"6RM",rif:"A",serie:[{reps:10,pct:50,ref:"A",tipo:"warmup"},{reps:6,pct:75,ref:"A",tipo:"warmup"},{reps:"Max",pct:100,ref:"A",tipo:"top"},{reps:"Max",pct:100,ref:"B",tipo:"top"},{reps:"Max",pct:85,ref:"B",tipo:"backoff"}]},
  {blocco:"6RM",rif:"B",serie:[{reps:10,pct:50,ref:"B",tipo:"warmup"},{reps:6,pct:75,ref:"B",tipo:"warmup"},{reps:"Max",pct:100,ref:"B",tipo:"top"},{reps:"Max",pct:100,ref:"C",tipo:"top"},{reps:"Max",pct:90,ref:"C",tipo:"backoff"},{reps:"Max",pct:80,ref:"C",tipo:"backoff"}]},
  {blocco:"6RM",rif:"C",serie:[{reps:10,pct:50,ref:"C",tipo:"warmup"},{reps:6,pct:75,ref:"C",tipo:"warmup"},{reps:"Max",pct:100,ref:"C",tipo:"top"},{reps:"Max",pct:100,ref:"D",tipo:"top"},{reps:"Max",pct:90,ref:"D",tipo:"backoff"},{reps:"Max",pct:80,ref:"D",tipo:"backoff"}]},
  {blocco:"3RM",rif:"A",serie:[{reps:6,pct:50,ref:"A",tipo:"warmup"},{reps:3,pct:75,ref:"A",tipo:"warmup"},{reps:"Max",pct:100,ref:"A",tipo:"top"},{reps:"Max",pct:100,ref:"B",tipo:"top"},{reps:"Max",pct:90,ref:"B",tipo:"backoff"}]},
  {blocco:"3RM",rif:"B",serie:[{reps:6,pct:50,ref:"B",tipo:"warmup"},{reps:3,pct:75,ref:"B",tipo:"warmup"},{reps:"Max",pct:100,ref:"B",tipo:"top"},{reps:"Max",pct:100,ref:"C",tipo:"top"},{reps:"Max",pct:90,ref:"C",tipo:"backoff"},{reps:"Max",pct:80,ref:"C",tipo:"backoff"}]},
  {blocco:"3RM",rif:"C",serie:[{reps:6,pct:50,ref:"C",tipo:"warmup"},{reps:3,pct:75,ref:"C",tipo:"warmup"},{reps:"Max",pct:100,ref:"C",tipo:"top"},{reps:"Max",pct:100,ref:"D",tipo:"top"},{reps:"Max",pct:90,ref:"D",tipo:"backoff"},{reps:"Max",pct:80,ref:"D",tipo:"backoff"}]},
];

export const RIRR = [
  {blocco:"p3",serie:5,reps:4,pct:80,rec:"3'"},
  {blocco:"p3",serie:6,reps:3,pct:84,rec:"2'30''"},
  {blocco:"p3",serie:8,reps:2,pct:88,rec:"2'"},
  {blocco:"p3",serie:10,reps:1,pct:92,rec:"1'30''"},
  {blocco:"p3",serie:5,reps:4,pct:82,rec:"3'"},
  {blocco:"p3",serie:6,reps:3,pct:86,rec:"2'30''"},
  {blocco:"p3",serie:8,reps:2,pct:90,rec:"2'"},
  {blocco:"p3",serie:10,reps:1,pct:94,rec:"1'30''"},
];

// Ripetizioni fatte nella serie al massimo → di quanti kg cambiare la successiva
export const CORREZIONI_APREE = {
  "6RM": [
    {min:0,max:2,adj:[-5,-2.5]},
    {min:3,max:4,adj:[-2.5,0]},
    {min:5,max:7,adj:[0,0]},
    {min:8,max:12,adj:[2.5,5]},
    {min:13,max:99,adj:[5,7.5]},
  ],
  "3RM": [
    {min:1,max:2,adj:[-5,-2.5]},
    {min:3,max:4,adj:[0,0]},
    {min:5,max:6,adj:[2.5,5]},
    {min:7,max:99,adj:[5,7.5]},
  ],
};
