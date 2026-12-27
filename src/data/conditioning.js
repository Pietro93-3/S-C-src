// ─── CONDIZIONAMENTO ──────────────────────────────────────────────────────────
// Tutte le sessioni di condizionamento: CBI, CAI, Work Capacity, Power.
// Struttura: { id, nome, categoria, schema?, corpo, base?, avanzata?, alternativa? }

export const COND_CATEGORIE = {
  cbi: {
    label: "Condizionamento a Bassa Intensità (CBI)",
    sigla: "CBI",
    intro: "Il CBI deve costituire il 70-80% del lavoro settimanale di condizionamento. L'intensità deve essere bassa: dovresti poter sostenere una conversazione durante l'esercizio.",
  },
  cai: {
    label: "Condizionamento ad Alta Intensità (CAI)",
    sigla: "CAI",
    intro: "Il CAI deve costituire il 20-30% del lavoro settimanale di condizionamento. Sessioni ad alta intensità per sviluppare i sistemi energetici anaerobici e la capacità cardiovascolare.",
  },
  wc: {
    label: "Work Capacity",
    sigla: "WC",
    intro: "Sviluppano la capacità di lavoro e la forma fisica generale. Molti dei sistemi energetici già allenati vengono combinati insieme a intensità e durate variabili. Non usare queste sessioni come unica fonte di lavoro: alternale con le sessioni CBI e CAI.",
  },
  power: {
    label: "Power",
    sigla: "PWR",
    intro: "Si concentrano sullo sviluppo della potenza, della resistenza alla potenza e dell'esplosività. Non dovrebbero costituire la parte principale del tuo lavoro. Inserisci lo sviluppo della potenza solo occasionalmente.",
  },
  finisher: {
    label: "Finisher",
    sigla: "FIN",
    intro: "Brevi circuiti da eseguire a fine sessione: core e condizionamento concentrato in pochi minuti. Non sostituiscono il lavoro principale.",
  },
};

export const COND_WORKOUTS = [
  // ══════════════════════════════════════════════════════════════════════════════
  // CBI — Condizionamento a Bassa Intensità
  // ══════════════════════════════════════════════════════════════════════════════
  {
    id: "cbi-1",
    nome: "CARDIO LSS",
    categoria: "cbi",
    schema: [
      "Attività cardio in Zona 2",
      "Durata: 30–120 minuti",
      "Ritmo blando e costante",
    ],
    corpo: [
      "Da 30 a 120 minuti di attività cardio in Zona 2 (ritmo blando e costante). Scegli un'attività tra corsa, ciclismo, nuoto, vogatore o camminata veloce.",
      "Non è necessario avere un cardiofrequenzimetro, ma se lo usi dovresti rimanere nel range di 120-150 bpm o tra il 50% e il 70% della frequenza cardiaca massima. Se pensi di avere difficoltà a mantenere una conversazione, stai andando troppo forte.",
    ],
    base: "Inizia con 30 minuti e aumenta gradualmente.",
    avanzata: "Aumenta la durata fino a 90-120 minuti.",
  },
  {
    id: "cbi-2",
    nome: "TRAIL RUN",
    categoria: "cbi",
    schema: [
      "Corsa su colline e/o terreno irregolare",
      "Ritmo conversazionale",
      "Alternare corsa e camminata veloce",
    ],
    corpo: [
      "Corsa su colline e/o terreno irregolare. Ignora la frequenza cardiaca. Mantieni un ritmo che ti permetta di parlare facilmente, alternando la corsa a una camminata veloce se il terreno si fa troppo ripido.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "cbi-3",
    nome: "VIR (CORSA A INTENSITÀ VARIABILE)",
    categoria: "cbi",
    schema: [
      "Corsa: 30–50 minuti",
      "Ritmo base di bassa intensità",
      "Variazioni occasionali (scale, colline, scatti brevi)",
    ],
    corpo: [
      "Corsa da 30 a 50 minuti a ritmo di bassa intensità. Durante il percorso puoi variare inserendo salite di scale, colline, spostamenti laterali o brevi scatti occasionali.",
      "L'unica regola è che subito dopo devi ritornare a un ritmo blando di bassa intensità.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "cbi-4",
    nome: "AFTERBURNER (AFT)",
    categoria: "cbi",
    schema: [
      "PARTE A: Cardio LSS in Zona 2 — 30–120 min",
      "PARTE B: Sprint × 3–5 — 30–60 sec",
      "Riposo: 2–5 min tra ogni sprint",
    ],
    corpo: [
      "Parte A: Esegui da 30 a 120 minuti di Cardio LSS in Zona 2.",
      "Parte B: Subito dopo aver finito il cardio, esegui da 3 a 5 sprint della durata di 30-60 secondi l'uno. Riposa da 2 a 5 minuti tra ogni sprint.",
    ],
    base: "3 sprint da 30 secondi.",
    avanzata: "5 sprint da 60 secondi.",
  },
  {
    id: "cbi-5",
    nome: "CONTINUOUS LOADED CARRY",
    categoria: "cbi",
    schema: [
      "Camminata con pesi (KB o manubri)",
      "Durata: 30–120 minuti",
      "Peso leggero, bassa intensità",
    ],
    corpo: [
      "Camminata trasportando pesi (kettlebell o manubri) per un tempo da 30 a 120 minuti. Usa un peso molto leggero, l'attività deve rimanere a bassa intensità.",
      "Se la presa delle mani inizia a cedere, fai delle piccole pause libere e poi riprendi.",
    ],
    base: "30 minuti con peso minimo.",
    avanzata: "Aumenta gradualmente durata e peso.",
  },
  {
    id: "cbi-6",
    nome: "RUCK / WEIGHT VEST HIKE",
    categoria: "cbi",
    schema: [
      "Camminata con zaino o giubbotto zavorrato",
      "Carico: 10–20% del peso corporeo",
      "Ritmo costante in Zona 2",
    ],
    corpo: [
      "Camminata con zaino zavorrato o giubbotto zavorrato. Usa un peso pari al 10% o 20% del tuo peso corporeo attuale. Cammina mantenendo un ritmo costante in Zona 2.",
    ],
    base: "10% del peso corporeo, 30-45 minuti.",
    avanzata: "20% del peso corporeo, durata più lunga.",
  },

  // ══════════════════════════════════════════════════════════════════════════════
  // CAI — Condizionamento ad Alta Intensità
  // ══════════════════════════════════════════════════════════════════════════════
  {
    id: "cai-1",
    nome: "400 METER REPEATS",
    categoria: "cai",
    schema: [
      "Corsa 400m",
      "Recupero: 400m di camminata o corsa lenta",
      "Ripetere × 4–15+ round",
    ],
    corpo: [
      "400 metri di corsa seguiti da 400 metri di camminata o corsa lenta come recupero attivo. Ripeti per il numero di round previsto.",
    ],
    base: "4 round, aumenta gradualmente nel tempo.",
    avanzata: "15+ round.",
  },
  {
    id: "cai-2",
    nome: "4×8 INTERVAL RUN",
    categoria: "cai",
    schema: [
      "Riscaldamento: 10 min",
      "Corsa 8 min @ 85–90% FCmax",
      "Recupero: 2 min camminata o corsa lenta",
      "Ripetere × 4 intervalli",
      "Defaticamento: 5 min",
    ],
    corpo: [
      "10 minuti di riscaldamento + 4 round di intervalli (8 minuti di corsa all'85-90% della frequenza cardiaca massima seguiti da 2 minuti di recupero camminando o correndo lentamente) + 5 minuti di defaticamento finale.",
      "Non devi arrivare allo sfinimento all'ultimo intervallo. Lo sforzo deve essere impegnativo, ma devi sentirti come se avessi l'energia per fare un altro round.",
    ],
    base: "2–3 intervalli, aumenta gradualmente fino a 4.",
    avanzata: null,
  },
  {
    id: "cai-3",
    nome: "HILL SPRINTS",
    categoria: "cai",
    schema: [
      "Sprint in salita × 10 sec — massimo sforzo",
      "Ritorno camminando",
      "Riposo: 2–5 min tra gli scatti",
      "Ripetere × 5–10 round",
    ],
    corpo: [
      "Da 5 a 10 round. Fai uno scatto in salita per 10 secondi al massimo sforzo, poi torna indietro camminando. Riposa da 2 a 5 minuti tra uno scatto e l'altro.",
    ],
    base: "5 round, aumenta gradualmente fino a 10.",
    avanzata: "10+ round e/o giubbotto zavorrato (5–10 kg).",
  },
  {
    id: "cai-4",
    nome: "PEGASUS HILLS (PEGGY)",
    categoria: "cai",
    schema: [
      "Collina o scalinata: 30–100m",
      "Timer: 30–120 minuti",
      "Corri su e giù a ritmo sostenibile",
      "In cima: 20 piegamenti",
    ],
    corpo: [
      "Trova una collina o una scalinata di 30-100 metri con una buona pendenza. Imposta un timer da 30 a 120 minuti. Corri su e giù a un ritmo basso, lento e sostenibile. Ogni volta che arrivi in cima, 20 piegamenti.",
      "Riposa solo quando ne hai bisogno durante la sessione, ma l'obiettivo a lungo termine è completare tutto il tempo senza pause.",
    ],
    base: "Timer da 30 minuti, riposo libero.",
    avanzata: "Timer più lungo e/o completamento senza riposo.",
  },
  {
    id: "cai-5",
    nome: "SILDI SUICIDES (SILDI)",
    categoria: "cai",
    schema: [
      "Collina ripida + pesi leggeri (6–16 kg per mano)",
      "Timer: 30–120 minuti",
      "Porta pesi in cima, scendi e risali a mani vuote",
    ],
    corpo: [
      "Trova una collina ripida e usa pesi leggeri (6-16 kg per mano, poi nel tempo puoi salire oltre i 20 kg). Imposta un timer da 30 a 120 minuti. Inizia dal fondo, porta i pesi in cima camminando a passo svelto, e lasciali lì. Scendi e risali di corsa a mani vuote. Ripeti fino allo scadere del tempo.",
      "Riposa quando necessario. L'obiettivo a lungo termine è finire la sessione senza pause. Quando hai i pesi in mano, cammina veloce; a mani vuote, corri.",
    ],
    base: "Timer da 30 minuti, peso 6–8 kg.",
    avanzata: "Carico sopra i 20 kg. Completamento senza riposo.",
  },
  {
    id: "cai-6",
    nome: "4×4 NORWEGIAN",
    categoria: "cai",
    schema: [
      "Riscaldamento: 10 min",
      "Corsa 4 min @ 85–95% FCmax",
      "Recupero: 3 min corsa leggera o camminata veloce",
      "Ripetere × 4 round",
      "Defaticamento: 5 min — Totale ~40 min",
    ],
    corpo: [
      "10 minuti di riscaldamento + 4 round totali (4 minuti di corsa all'85-95% della frequenza cardiaca massima seguiti da 3 minuti di corsa leggera o camminata veloce) + 5 minuti di defaticamento.",
    ],
    base: "2–3 intervalli, aumenta gradualmente fino a 4.",
    avanzata: null,
  },
  {
    id: "cai-7",
    nome: "CONNAUGHT RANGE (10 A 1)",
    categoria: "cai",
    schema: [
      "10 Burpees → Sprint 100m",
      "9 Burpees → Sprint 100m",
      "… fino a 1 Burpee",
    ],
    corpo: [
      "Completa nel minor tempo possibile questo circuito scalando i burpees. 10 burpees, 100 metri di sprint, 9 burpees, 100 metri di sprint... e così via fino ad arrivare a 1 burpee finale.",
    ],
    base: "Inizia da 5 burpees a scendere (5, 4, 3, 2, 1).",
    avanzata: null,
  },
  {
    id: "cai-8",
    nome: "FAST 5 (CORSA A TEMPO)",
    categoria: "cai",
    schema: [
      "Corsa di 5 km — 80–85% FCmax",
    ],
    corpo: [
      "Corsa di 5 chilometri cercando di mantenere l'80-85% della frequenza cardiaca massima.",
    ],
    base: "2,5 chilometri.",
    avanzata: "10 chilometri.",
  },
  {
    id: "cai-9",
    nome: "600 METER RESETS",
    categoria: "cai",
    schema: [
      "Riscaldamento: 10 min",
      "Sprint/Corsa 600m — massimo sforzo",
      "Riposo: 4–5 min",
      "Ripetere × 6 round",
    ],
    corpo: [
      "10 minuti di riscaldamento iniziale, seguiti da 6 round. Ogni round consiste in 600 metri di corsa o sprint al massimo sforzo, seguiti da 4-5 minuti di riposo.",
    ],
    base: "4 round.",
    avanzata: "10 round.",
  },
  {
    id: "cai-10",
    nome: "HEAVY RESETS",
    categoria: "cai",
    schema: [
      "Attività cardio — 90 sec — Massimo Sforzo",
      "Riposo: 2–5 min",
      "Ripetere × 5 round",
    ],
    corpo: [
      "5 round di attività cardio. Ogni round dura 90 secondi eseguiti al massimo sforzo, seguiti da 2-5 minuti di riposo.",
    ],
    base: "4 round e/o riduci il tempo di lavoro a 60 secondi invece di 90.",
    avanzata: "Fino a 10 round e/o aumenta il tempo di lavoro a 2 minuti.",
  },
  {
    id: "cai-11",
    nome: "INDOOR POWER INTERVALS",
    categoria: "cai",
    schema: [
      "Attività cardio — 2 min — Massimo Sforzo (80–90% FCmax)",
      "Riposo: 4–5 min",
      "Ripetere × 5 round",
    ],
    corpo: [
      "5 round di attività cardio (cercando di raggiungere l'80-90% della frequenza cardiaca massima). Ogni round dura 2 minuti al massimo sforzo, seguiti da 4-5 minuti di riposo.",
    ],
    base: "Intervalli da 1 minuto anziché 2.",
    avanzata: "Fino a 10 round.",
  },
  {
    id: "cai-12",
    nome: "KB INTERVAL",
    categoria: "cai",
    schema: [
      "Snatch × 1 min → Burpees × 1 min",
      "Snatch × 30 sec → Burpees × 30 sec",
      "Riposo: 2–3 min — Ripetere × 5 round",
    ],
    corpo: [
      "1 minuto di Snatch, 1 minuto di Burpees, 30 secondi di Snatch, 30 secondi di Burpees. Riposa da 2 a 3 minuti alla fine. Ripeti per 5 round.",
    ],
    base: "3 round totali.",
    avanzata: "1 minuto per ciascuno dei quattro movimenti, ripetuto per 5 round.",
    alternativa: "Al posto dello Snatch puoi fare Push-Press con manubri o bilanciere.",
  },
  {
    id: "cai-13",
    nome: "BLACK ON OXYGEN",
    categoria: "cai",
    schema: [
      "Kettlebell Swing × 60 sec",
      "Corsa 800m (o altro cardio)",
      "Riposo: 2–3 min — Ripetere × 5 round",
    ],
    corpo: [
      "60 secondi di Kettlebell Swing seguiti da 800 metri di corsa (o altro cardio). Riposa da 2 a 3 minuti alla fine. Ripeti per 5 round.",
    ],
    base: "3 round totali.",
    avanzata: "Usa un peso più alto OPPURE tieni lo stesso peso ma fai 2 minuti di swing anziché 1.",
  },
  {
    id: "cai-14",
    nome: "BOO II",
    categoria: "cai",
    schema: [
      "10 Burpees → Corsa 800m → 5 Burpees → Corsa 400m",
      "Riposo: 2–3 min — Ripetere × 3 round",
    ],
    corpo: [
      "10 Burpees, Corsa di 800m, 5 Burpees, Corsa di 400m. Riposo: 2-3 minuti. Ripeti per 3 round.",
    ],
    base: "5 Burpees, 400m corsa, 5 Burpees, 400m corsa.",
    avanzata: "20 Burpees, 800m corsa, 10 Burpees, corsa 400m. Riposo 2 minuti tra i round. Esegui da 3 a 5 round totali.",
  },
  {
    id: "cai-15",
    nome: "FOBBIT INTERVALS",
    categoria: "cai",
    schema: [
      "Tapis/Vogatore/Corda × 2 min",
      "KB Swing × 20",
      "Tapis/Vogatore/Corda × 2 min",
      "KB Snatch × 10 per braccio",
      "Ripetere per 20 min totali",
    ],
    corpo: [
      "Tapis roulant, vogatore o salto della corda per 2 minuti, poi fai 20 Kettlebell Swing, poi di nuovo tapis roulant, vogatore o corda per 2 minuti, infine 10 Kettlebell Snatch per braccio. Ripeti continuamente fino a completare 20 minuti totali.",
    ],
    base: "Fai 10 swing e 5 snatch per braccio, e/o riduci la durata totale della sessione a 15 minuti.",
    avanzata: "Usa kettlebell più pesanti e/o aumenta la durata totale della sessione a 30 minuti.",
    alternativa: "Puoi usare la cyclette o lo step al posto del tapis roulant, manubri al posto del kettlebell, e push-press con bilanciere o manubri al posto dello snatch.",
  },
  {
    id: "cai-16",
    nome: "OXYGEN DEBT 101",
    categoria: "cai",
    schema: [
      "Sprint 200m × 3 — Riposo 30 sec tra gli sprint",
      "Riposo: 3 min tra i round",
      "Ripetere × 3–4 round",
    ],
    corpo: [
      "200m di sprint, seguiti da 30 secondi di riposo. Ripeti questa sequenza per 3 volte consecutive per completare 1 round. Riposa 3 minuti tra i round. Esegui da 3 a 4 round totali.",
    ],
    base: "Esegui solo 2 round totali.",
    avanzata: "Esegui 5 round totali.",
  },
  {
    id: "cai-17",
    nome: "SPEED-ENDURANCE LADDERS",
    categoria: "cai",
    schema: [
      "400m (40s riposo) → 300m (30s) → 200m (20s) → 100m (10s)",
      "Poi risali: 100m → 200m → 300m → 400m",
    ],
    corpo: [
      "Esegui la seguente scala: 400m di corsa (riposo 40 secondi), 300m (riposo 30 secondi), 200m (riposo 20 secondi), 100m (riposo 10 secondi). Subito dopo, risali la scala al contrario: 100m, 200m, 300m, 400m. Quando finisci l'ultimo gradino (lo sprint da 100m), riposa 10 secondi e ricomincia a salire.",
    ],
    base: "Esegui solo la discesa della scala. Una volta arrivato in fondo, riposa 2 minuti completi prima di iniziare la risalita.",
    avanzata: "Sali e scendi la scala continuamente per il maggior numero di volte possibile (una discesa e una risalita completa contano come 1 round). Fai più round totali possibili. Se necessario, inserisci un riposo di 2 minuti alla base della scala.",
  },
  {
    id: "cai-18",
    nome: "MEAT-EATER",
    categoria: "cai",
    schema: [
      "Sprint 100m + KB Swing × 20 (24–48 kg)",
      "Camminata di ritorno",
      "Ripetere × 10 round",
    ],
    corpo: [
      "100m sprint + 20 Kettlebell Swing (peso da 24kg a 48kg) + camminata lenta per ritornare al punto di partenza. Ripeti per 10 round totali.",
    ],
    base: "Fai solo 5 round totali e/o inizia con un kettlebell più leggero se necessario.",
    avanzata: "Completa la sessione a tempo nel minor tempo possibile (significa che puoi fare jogging per tornare al punto di partenza anziché camminare) e/o usa un kettlebell più pesante.",
    alternativa: "Puoi usare un manubrio al posto del kettlebell.",
  },
  {
    id: "cai-19",
    nome: "MEAT-EATER II",
    categoria: "cai",
    schema: [
      "KB Swing × 10 + Burpees × 10",
      "Riposo: 60 sec",
      "Ripetere × 10 round",
    ],
    corpo: [
      "10 Kettlebell Swing + 10 Burpees + 60 secondi di riposo. Ripeti per 10 round totali.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "cai-20",
    nome: "DISARMED",
    categoria: "cai",
    schema: [
      "10 Burpees + Swing × 2 min",
      "Riposo: 60 sec — Ripetere × 3–5 round",
      "Finisher: Plank & Plank laterale × 3 round",
    ],
    corpo: [
      "10 Burpees + 2 minuti di swing. Riposo 60 secondi alla fine. Ripeti per 3-5 round totali.",
      "Finisher: Tabata (30 secondi di lavoro e 10 secondi di riposo) alternando Plank e Plank laterale. Ripeti per 3 round.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "cai-21",
    nome: "STANDARD ISSUE HILLS",
    categoria: "cai",
    schema: [
      "Sprint in salita — 5–10 ripetizioni",
      "Riposo: 1–2 min tra ogni sprint",
    ],
    corpo: [
      "Da 5 a 10 sprint in salita. Riposa da 1 a 2 minuti tra ogni sprint.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "cai-22",
    nome: "APEX HILLS",
    categoria: "cai",
    schema: [
      "Sprint in salita",
      "KB Swing × 10 in cima",
      "Camminata verso il basso",
      "Riposo: 1–2 min — Ripetere × 5–10",
    ],
    corpo: [
      "Esegui uno sprint in salita, fai 10 kettlebell swing in cima, poi torna indietro camminando. Riposa da 1 a 2 minuti in fondo prima di ripartire. Ripeti per 5-10 round totali.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "cai-23",
    nome: "BLOODY LUNGS I",
    categoria: "cai",
    schema: [
      "10 Piegamenti alla base",
      "Sprint in salita",
      "10 Burpees in cima",
      "Camminata di ritorno — Ripetere × 5",
    ],
    corpo: [
      "10 piegamenti, sprint in salita, 10 Burpees in cima, camminata per tornare indietro. Ripeti per 5 round totali.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "cai-24",
    nome: "BLOODY LUNGS II",
    categoria: "cai",
    schema: [
      "10 Burpees alla base",
      "Sprint in salita",
      "5 Snatch per braccio in cima",
      "Camminata verso il basso",
      "Riposo: 1–2 min — Ripetere × 5–10",
    ],
    corpo: [
      "10 Burpees, sprint in salita, 5 Snatch con kettlebell o manubrio per braccio in cima, camminata per tornare indietro. Riposo da 1 a 2 minuti in fondo. Ripeti per 5-10 round.",
    ],
    base: "Esegui solo 5 round totali.",
    avanzata: "Esegui 10 o più round totali, ed elimina l'intervallo di riposo tra i round.",
  },
  {
    id: "cai-25",
    nome: "ANAEROBIC CAPACITY",
    categoria: "cai",
    schema: [
      "Jogging 800m → Sprint 400m",
      "Jogging 800m → Sprint 400m",
      "Jogging 400m → Sprint 200m",
      "Jogging 400m → Sprint 200m",
      "Finisher: 50 Piegamenti",
    ],
    corpo: [
      "Corsa a intervalli variati: Jogging 800m, Sprint 400m, Jogging 800m, Sprint 400m, Jogging 400m, Sprint 200m, Jogging 400m, Sprint 200m. Subito dopo esegui 50 piegamenti dopo l'ultimo sprint.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "cai-26",
    nome: "BUFFALO LAPS",
    categoria: "cai",
    schema: [
      "10 Burpees → Corsa 400m → 10 KB Swing",
      "Riposo: 45–60 sec — Ripetere × 4 round",
    ],
    corpo: [
      "10 Burpees, Corsa 400m, 10 Kettlebell Swing. Riposo da 45 a 60 secondi alla fine di ogni giro. Ripeti per 4 round totali.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "cai-27",
    nome: "MEAT-EATER III",
    categoria: "cai",
    schema: [
      "10 Double KB Clean and Press",
      "Sprint 300m",
      "Affondi 100m (ritorno alla partenza)",
      "Ripetere × 4–6 round",
    ],
    corpo: [
      "10 Double Kettlebell Clean and Press, Sprint 300m, esegui 100m di affondi per tornare alla linea di partenza. Ripeti per 4-6 round totali.",
    ],
    base: null,
    avanzata: null,
  },

  // ══════════════════════════════════════════════════════════════════════════════
  // WORK CAPACITY
  // ══════════════════════════════════════════════════════════════════════════════
  {
    id: "wc-1",
    nome: "GC#1 — BEAT YOUR FACE",
    categoria: "wc",
    schema: [
      "Burpees × 3 min → Riposo 3 min",
      "Burpees × 2 min → Riposo 2 min",
      "Burpees × 1 min → Riposo 1 min",
      "Ripetere × 1–3 round",
    ],
    corpo: [
      "Fai il massimo dei burpees nel tempo indicato. Segna il totale e prova a superarti le volte successive.",
    ],
    base: "1 round, aumenta gradualmente.",
    avanzata: null,
  },
  {
    id: "wc-2",
    nome: "GC#2",
    categoria: "wc",
    schema: [
      "10 Trazioni, 10 Burpees, 10 Jump Squat, 10 Piegamenti",
      "Poi 9/8/7/… fino a 1 — scala discendente",
      "Da completare a tempo",
    ],
    corpo: [
      "Circuito a tempo con serie decrescenti da 10 a 1 (10, 9, 8, 7, 6, 5, 4, 3, 2, 1). Esercizi: 10 Trazioni, 10 Burpees, 10 Jump Squat, 10 Piegamenti. Nel giro dopo fai 9 ripetizioni di tutto, poi 8, e così via.",
      "Segna il tempo finale e prova a migliorarti.",
    ],
    base: "Elimina i burpees dal circuito.",
    avanzata: null,
  },
  {
    id: "wc-3",
    nome: "GC#3",
    categoria: "wc",
    schema: [
      "Burpees × 30 sec → Dips × 30 sec",
      "Burpees × 30 sec → Squat × 30 sec",
      "Burpees × 30 sec → Iperestensioni × 30 sec",
      "Riposo: 1 min — Ripetere × 3–5 round",
    ],
    corpo: [
      "30 secondi Burpees, 30 secondi Dips, 30 secondi Burpees, 30 secondi Squat, 30 secondi Burpees, 30 secondi Iperestensioni a terra. Riposa 1 minuto alla fine di ogni giro. Ripeti da 3 a 5 round.",
      "Segna il tempo finale o il totale delle ripetizioni e prova a migliorarti.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-4",
    nome: "GC#4",
    categoria: "wc",
    schema: [
      "Trazioni × 100 → Corsa 400m",
      "Piegamenti × 100 → Corsa 400m",
      "KB Swing × 100 → Corsa 400m",
      "1 round — Da completare a tempo",
    ],
    corpo: [
      "1 solo round da completare nel minor tempo possibile. 100 Trazioni, Corsa 400 metri, 100 Piegamenti, Corsa 400 metri, 100 Kettlebell Swing, Corsa 400 metri.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-5",
    nome: "GC#5",
    categoria: "wc",
    schema: [
      "PARTE A — 3 round:",
      "Dip × max reps in 1 min → Riposo 90 sec",
      "Piegamenti × max reps in 1 min → Riposo 90 sec",
      "PARTE B — 3 round:",
      "5 Trazioni + 10 Burpees",
    ],
    corpo: [
      "Parte A: Massime ripetizioni di Dip per 1 minuto (riposo 90 secondi), poi massime ripetizioni di Piegamenti per 1 minuto (riposo 90 secondi). Ripeti per 3 round.",
      "Parte B: 5 Trazioni, 10 Burpees. Ripeti per 3 round a tempo.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-6",
    nome: "GC#6",
    categoria: "wc",
    schema: [
      "KB Swing × 10 + Burpees × 5 + Squat × 10",
      "AMRAP in 5 min → Riposo 60–90 sec",
      "Ripetere × 3 round",
    ],
    corpo: [
      "AMRAP di 5 minuti (fai più giri possibili in 5 minuti). Esercizi: 10 Kettlebell Swing, 5 Burpees, 10 Squat. Riposo di 60-90 secondi alla fine del tempo. Ripeti per 3 round totali.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-7",
    nome: "GC#7",
    categoria: "wc",
    schema: [
      "Burpees × 50 + Squat × 50 + Piegamenti × 50",
      "Corsa 800m",
      "Ripetere × 3–5 round — A tempo",
    ],
    corpo: [
      "Da 3 a 5 round a tempo. 50 Burpees, 50 Squat, 50 Piegamenti, 800 metri di corsa. Segna il tempo finale e prova a migliorarlo.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-8",
    nome: "GC#8",
    categoria: "wc",
    schema: [
      "PARTE A — 4 round a tempo:",
      "KB Snatch × 10/braccio + Box Jump × 25",
      "Hanging Knees to Elbow × 25 + Dip × 25 + Burpees × 5",
      "PARTE B — 3 round:",
      "Handstand 60 sec — Riposo 2–3 min",
    ],
    corpo: [
      "Parte A (4 round a tempo): 10 Snatch con Kettlebell o Manubrio, 25 Salti sul box, 25 Hanging Knees to Elbow (ginocchia ai gomiti alla sbarra), 25 Dip, 5 Burpees.",
      "Parte B: Handstand (tenuta statica in verticale al muro) per 60 secondi (riposo 2-3 minuti). Ripeti per 3 round.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-9",
    nome: "GC#9",
    categoria: "wc",
    schema: [
      "PARTE A — AMRAP 10 min:",
      "3 Trazioni + 5 Burpees + 10 Squat",
      "PARTE B:",
      "Sprint 100m × 10",
    ],
    corpo: [
      "Parte A: AMRAP di 10 minuti (fai più giri possibili) di: 3 Trazioni, 5 Burpees, 10 Squat.",
      "Parte B: Subito dopo i 10 minuti, esegui 10 sprint da 100 metri.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-10",
    nome: "GC#10",
    categoria: "wc",
    schema: [
      "PARTE A — 4 round:",
      "Jogging 2 min + Burpees × 30",
      "PARTE B (Tabata 30s/10s):",
      "Sit-up, Plank laterale SX, Plank laterale DX, Sit-up",
    ],
    corpo: [
      "Parte A: Jogging per 2 minuti + 30 Burpees. Ripeti per 4 round.",
      "Parte B (Tabata 30 secondi di lavoro e 10 secondi di riposo): Sit-up, Plank laterale sinistro, Plank laterale destro, Sit-up.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-11",
    nome: "GC#11 — OUTSIDE THE WIRE",
    categoria: "wc",
    schema: [
      "PARTE A — 3–5 round a tempo:",
      "Sprint 100m → Bear Crawl 50m",
      "PARTE B — a tempo:",
      "100 Burpees oppure 100 Trazioni",
    ],
    corpo: [
      "Parte A (a tempo): 100 metri sprint + 50 metri bear crawl (camminata dell'orso). Ripeti per 3-5 round.",
      "Parte B: Finito il blocco A, esegui subito 100 Burpees oppure 100 Trazioni alla sbarra.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-12",
    nome: "GC#12",
    categoria: "wc",
    schema: [
      "PARTE A — a tempo:",
      "Corsa 2,5 km",
      "PARTE B — 3–5 round a tempo:",
      "Push Press × 20 (15–30% 1RM)",
      "Iperestensioni × 20 + Trazioni × 20",
    ],
    corpo: [
      "Parte A: 2,5 chilometri di corsa a tempo.",
      "Parte B (3-5 round a tempo): 20 Push Press con bilanciere (carico leggero, tra il 15% e il 30% del tuo massimale), 20 Iperestensioni a terra, 20 Trazioni alla sbarra.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-13",
    nome: "GC#13",
    categoria: "wc",
    schema: [
      "10 Piegamenti → Corsa 100m → 10 Squat → Corsa 100m",
      "Alterna fino a 50 rep totali = 1 round",
      "Riposo: 5 min — Ripetere × 2–5 round",
    ],
    corpo: [
      "Esegui senza sosta: 10 Piegamenti, 100 metri di corsa, 10 Squat, 100 metri di corsa, 10 Piegamenti... continua così fino a quando non hai completato 50 piegamenti totali per finire il round.",
      "Esegui da 2 a 5 round totali. Riposa 5 minuti tra ogni round. Segna il tempo di ogni singolo round.",
    ],
    base: null,
    avanzata: null,
  },

  // ══════════════════════════════════════════════════════════════════════════════
  // POWER
  // ══════════════════════════════════════════════════════════════════════════════
  {
    id: "pwr-1",
    nome: "POWER 35",
    categoria: "power",
    schema: [
      "PARTE A — 3–5 round:",
      "Piegamenti pliometrici × 10 + Jump Squat × 10",
      "Trazioni pliometriche × 5",
      "Riposo: 1–2 min tra gli esercizi",
      "PARTE B — 5 round:",
      "Sprint 50m — Riposo 3–5 min",
    ],
    corpo: [
      "Parte A (da 3 a 5 round): 10 piegamenti pliometrici, 10 jump squat, 5 trazioni pliometriche. Riposa da 1 a 2 minuti tra un esercizio e l'altro.",
      "Parte B (finiti i round precedenti): 5 round di sprint da 50 metri. Riposa da 3 a 5 minuti tra ogni sprint.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "pwr-2",
    nome: "POWER 36",
    categoria: "power",
    schema: [
      "Push-Press bilanciere × 5 (60–70% 1RM) — Riposo 1–2 min",
      "Squat Jump doppia KB × 10 (8–24 kg) — Riposo 1–2 min",
      "Snatch KB × 5/braccio (8–24 kg) — Riposo 1–2 min",
      "Trazioni pliometriche × 5 — Riposo 1–2 min",
      "Ripetere × 3 round",
    ],
    corpo: [
      "3 round totali. 5 Push-Press con bilanciere (usando il 60% o 70% del tuo massimale 1RM) - Riposo 1-2 minuti. 10 Squat jump tenendo due kettlebell o manubri (peso da 8kg a 24kg) - Riposo 1-2 minuti. 5 Snatch con kettlebell o manubrio per braccio (peso da 8kg a 24kg) - Riposo 1-2 minuti. 5 Trazioni pliometriche - Riposo 1-2 minuti.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "pwr-3",
    nome: "POWER 37",
    categoria: "power",
    schema: [
      "PARTE A — 5 round:",
      "Sprint 50m + Piegamenti pliometrici × 5",
      "Riposo: 3–5 min",
      "PARTE B — 3 round:",
      "Sprint 50m + Jump Squat × 5",
      "Riposo: 3–5 min",
    ],
    corpo: [
      "Parte A (5 round): 50 metri di sprint + 5 piegamenti pliometrici. Riposa da 3 a 5 minuti tra i round.",
      "Parte B (finita la parte A): 3 round di 50 metri di sprint + 5 jump squat. Riposa da 3 a 5 minuti tra i round.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "pwr-4",
    nome: "POWER 38",
    categoria: "power",
    schema: [
      "Front Squat × 3 (85% 1RM) → Squat Jump × 10 — Riposo 2 min",
      "Military Press × 3 (85% 1RM) → Piegamenti pliometrici × 10 — Riposo 2 min",
      "Trazioni zavorrate × 3 (5–20 kg) → Medicine Ball Slams × 10",
      "Ripetere × 2–3 round",
    ],
    corpo: [
      "Da 2 a 3 round totali. 3 Front Squat (all'85% del tuo massimale 1RM) + 10 Squat Jumps - Riposo 2 minuti. 3 Military Press (all'85% del tuo massimale 1RM) + 10 Piegamenti pliometrici - Riposo 2 minuti. 3 Trazioni zavorrate (peso da 5kg a 20kg) + 10 Lanci con palla medica a terra (Medicine Ball Slams).",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "pwr-5", // l'id resta pwr-5: è referenziato come finisher da Blocco Base e Circuiti FR
    nome: "AB TRIAD",
    categoria: "finisher",
    schema: [
      "5 Hanging Leg Raise",
      "5 Hanging Knee Raise",
      "5 Hanging Toes to Bar",
      "Ripetere × 3–5 round",
    ],
    corpo: [
      "Esercizi: 5 Hanging Leg Raise (sollevamento gambe tese alla sbarra), 5 Hanging Knee Raise (sollevamento ginocchia al petto), 5 Hanging Toes to Bar (piedi alla sbarra). Da 3 a 5 round totali.",
      "Obiettivo 1: Cerca di unire i 3 movimenti senza riposo nello stesso round (15 ripetizioni totali di fila). Obiettivo 2: Quando ci riesci, prova a fare tutti i round di fila senza riposare tra i round. Obiettivo 3: Quando ci riesci, aumenta a 10 ripetizioni per ogni singolo esercizio e ricomincia la progressione.",
    ],
    base: "Se hai problemi a rimanere appeso alla sbarra, esegui gli esercizi sulla stazione con i poggiagomiti (parallele per addominali).",
    avanzata: "10 ripetizioni per esercizio, tutti i round senza riposo.",
  },
  {
    id: "fin-1",
    nome: "BARCHETTA, PLANK",
    categoria: "finisher",
    schema: [
      "Tabata 20\"/10\"",
      "Plank · Barchetta · Plank laterale · Plank laterale",
      "× 2 round · riposo 1' tra i round",
    ],
    corpo: [
      "Protocollo Tabata: 20\" di lavoro, 10\" di riposo. Sequenza: Plank, Barchetta, Plank laterale (un lato), Plank laterale (altro lato).",
      "Completa 2 round della sequenza con 1' di riposo tra un round e l'altro.",
    ],
    base: null,
    avanzata: null,
  },

  // ══════════════════════════════════════════════════════════════════════════════
  // FINISHER — aggiunte Guida A
  // ══════════════════════════════════════════════════════════════════════════════
  {
    id: "fin-3",
    nome: "AB LADDER",
    categoria: "finisher",
    schema: [
      "Protocollo:",
      "10 Sit-up",
      "9 V-up",
      "8 Reverse Crunch",
      "7 Hanging Knee Raise",
      "6 Hanging Leg Raise",
      "5 Toes to Bar",
    ],
    corpo: [
      "Protocollo: 10 Sit-up · 9 V-up · 8 Reverse Crunch · 7 Hanging Knee Raise · 6 Hanging Leg Raise · 5 Toes to Bar",
      "Obiettivo: completare senza pause.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-4",
    nome: "DEAD BUG FINISHER",
    categoria: "finisher",
    schema: [
      "3 round:",
      "10 Dead Bug per lato",
      "20 Bird Dog",
      "30\" Hollow Hold",
      "30\" Side Plank per lato",
    ],
    corpo: [
      "3 round: 10 Dead Bug per lato · 20 Bird Dog · 30\" Hollow Hold · 30\" Side Plank per lato",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-5",
    nome: "CORE CARRY",
    categoria: "finisher",
    schema: [
      "5 round:",
      "Farmer Carry 40 m",
      "Plank 30\"",
      "Suitcase Carry 20 m per lato",
      "Riposo: 30\"",
    ],
    corpo: [
      "5 round: Farmer Carry 40 m · Plank 30\" · Suitcase Carry 20 m per lato",
      "Riposo: 30\"",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-6",
    nome: "HANGING GAUNTLET",
    categoria: "finisher",
    schema: [
      "3-5 round:",
      "10\" Dead Hang",
      "5 Knee Raise",
      "5 Leg Raise",
      "5 Toes to Bar",
    ],
    corpo: [
      "3-5 round: 10\" Dead Hang · 5 Knee Raise · 5 Leg Raise · 5 Toes to Bar",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-7",
    nome: "RUSSIAN CORE",
    categoria: "finisher",
    schema: [
      "4 round:",
      "20 Russian Twist",
      "20 Mountain Climber",
      "20 Bicycle Crunch",
      "30\" Hollow Hold",
    ],
    corpo: [
      "4 round: 20 Russian Twist · 20 Mountain Climber · 20 Bicycle Crunch · 30\" Hollow Hold",
      "Tabata Core: 20\"/10\"",
      "8 round alternando: Hollow Hold Mountain Climber",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-8",
    nome: "CORE EMOM",
    categoria: "finisher",
    schema: [
      "10 minuti",
      "Minuto dispari:",
      "10 Hanging Knee Raise",
      "Minuto pari:",
      "30\" Plank",
      "30\" Side Plank",
    ],
    corpo: [
      "10 minuti",
      "Minuto dispari: 10 Hanging Knee Raise",
      "Minuto pari: 30\" Plank · 30\" Side Plank",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-9",
    nome: "CRAWL FINISHER",
    categoria: "finisher",
    schema: [
      "3-5 round:",
      "20 m Bear Crawl",
      "20 m Crab Walk",
      "20 Mountain Climber",
      "20\" Hollow Hold",
    ],
    corpo: [
      "3-5 round: 20 m Bear Crawl · 20 m Crab Walk · 20 Mountain Climber · 20\" Hollow Hold",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-10",
    nome: "ANTI-ROTATION",
    categoria: "finisher",
    schema: [
      "3-4 round:",
      "30\" Side Plank sinistra",
      "30\" Side Plank destra",
      "20 Suitcase March (10+10)",
      "30\" Farmer Hold",
    ],
    corpo: [
      "3-4 round: 30\" Side Plank sinistra · 30\" Side Plank destra · 20 Suitcase March (10+10) · 30\" Farmer Hold",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-11",
    nome: "100 CORE CHALLENGE",
    categoria: "finisher",
    schema: [
      "Per tempo:",
      "25 Sit-up",
      "25 Reverse Crunch",
      "25 Bicycle Crunch",
      "25 V-up",
    ],
    corpo: [
      "Per tempo: 25 Sit-up · 25 Reverse Crunch · 25 Bicycle Crunch · 25 V-up",
      "100 ripetizioni totali.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-12",
    nome: "CORE DEATH LADDER",
    categoria: "finisher",
    schema: [
      "Scala crescente.",
      "1 V-Up",
      "2 Sit-up",
      "3 Mountain Climber per lato",
      "4 Flutter Kick per lato",
      "5\" Hollow Hold",
      "+1 ogni giro fino a 10",
    ],
    corpo: [
      "Scala crescente.",
      "1 V-Up · 2 Sit-up · 3 Mountain Climber per lato · 4 Flutter Kick per lato · 5\" Hollow Hold",
      "Riparti aumentando di 1 ogni giro fino a 10.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-13",
    nome: "HOLLOW HELL",
    categoria: "finisher",
    schema: [
      "3-5 round",
      "Hollow Hold 30\"",
      "Hollow Rock ×20",
      "V-Up ×10",
      "Flutter Kick ×30\"",
    ],
    corpo: [
      "3-5 round · Hollow Hold 30\" · Hollow Rock ×20 · V-Up ×10 · Flutter Kick ×30\"",
      "Riposo 45\"",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-14",
    nome: "NAVAL CORE",
    categoria: "finisher",
    schema: [
      "5 round",
      "20 Sit-up",
      "20 Leg Raise",
      "20 Mountain Climber per lato",
      "30\" Plank",
    ],
    corpo: [
      "5 round · 20 Sit-up · 20 Leg Raise · 20 Mountain Climber per lato · 30\" Plank",
      "Riposo 30\"",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-15",
    nome: "CRUNCH PYRAMID",
    categoria: "finisher",
    schema: [
      "10-9-8-7-6-5-4-3-2-1",
      "Per ogni gradino:",
      "Sit-up",
      "Reverse Crunch",
      "V-Up",
    ],
    corpo: [
      "10-9-8-7-6-5-4-3-2-1",
      "Per ogni gradino: Sit-up",
      "Reverse Crunch: V-Up",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-16",
    nome: "ABC CORE",
    categoria: "finisher",
    schema: [
      "AMRAP 10'",
      "10 Sit-up",
      "10 Reverse Crunch",
      "10 Plank Shoulder Tap per lato",
    ],
    corpo: [
      "AMRAP 10' · 10 Sit-up · 10 Reverse Crunch · 10 Plank Shoulder Tap per lato",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-17",
    nome: "SIX MINUTES OF PAIN",
    categoria: "finisher",
    schema: [
      "Senza pause.",
      "1' Plank",
      "1' Flutter Kick",
      "1' Side Plank SX",
      "1' Side Plank DX",
      "1' Mountain Climber",
      "1' Barchetta",
    ],
    corpo: [
      "Senza pause.",
      "1' Plank · 1' Flutter Kick · 1' Side Plank SX · 1' Side Plank DX · 1' Mountain Climber · 1' Barchetta",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-18",
    nome: "CORE BURNER",
    categoria: "finisher",
    schema: [
      "4 round",
      "15 V-Up",
      "20 Russian Twist",
      "20 Heel (tallone) Touch",
      "30\" Hollow Hold",
    ],
    corpo: [
      "4 round · 15 V-Up · 20 Russian Twist · 20 Heel (tallone) Touch · 30\" Hollow Hold",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-19",
    nome: "INFANTRY CORE",
    categoria: "finisher",
    schema: [
      "5 round",
      "20 Sit-up",
      "10 Push-up",
      "20 Mountain Climber",
      "20 Air Squat",
    ],
    corpo: [
      "5 round · 20 Sit-up · 10 Push-up · 20 Mountain Climber · 20 Air Squat",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-20",
    nome: "CORE TABATA PLUS",
    categoria: "finisher",
    schema: [
      "20\"/10\"",
      "8 round",
      "Alterna:",
      "Hollow Hold",
      "Bicycle Crunch",
      "Poi: 2' Plank",
    ],
    corpo: [
      "20\"/10\" · 8 round",
      "Alterna: Hollow Hold Bicycle Crunch Poi: 2' Plank continuo.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-21",
    nome: "MARINE SIX PACK",
    categoria: "finisher",
    schema: [
      "4 round",
      "15 Sit-up",
      "15 Reverse Crunch",
      "15 Flutter Kick per lato",
      "30\" Side Plank SX",
      "30\" Side Plank DX",
    ],
    corpo: [
      "4 round · 15 Sit-up · 15 Reverse Crunch · 15 Flutter Kick per lato · 30\" Side Plank SX · 30\" Side Plank DX",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-22",
    nome: "PYRAMID HOLD",
    categoria: "finisher",
    schema: [
      "20\" Plank",
      "20\" Side Plank SX",
      "20\" Side Plank DX",
      "20\" Barchetta",
      "40\" Plank",
      "40\" Side Plank SX",
      "40\" Side Plank DX",
      "40\" Barchetta",
      "Poi ridiscendi",
    ],
    corpo: [
      "20\" Plank · 20\" Side Plank SX · 20\" Side Plank DX · 20\" Barchetta · 40\" Plank · 40\" Side Plank SX · 40\" Side Plank DX · 40\" Barchetta",
      "Poi ridiscendi.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-23",
    nome: "300 CORE",
    categoria: "finisher",
    schema: [
      "Per tempo",
      "50 Sit-up",
      "50 Flutter Kick",
      "50 Bicycle Crunch",
      "50 Heel Touch",
      "50 Mountain Climber per lato",
      "50 Reverse Crunch",
    ],
    corpo: [
      "Per tempo: 50 Sit-up · 50 Flutter Kick · 50 Bicycle Crunch · 50 Heel Touch · 50 Mountain Climber per lato · 50 Reverse Crunch",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-24",
    nome: "SPARTAN CORE",
    categoria: "finisher",
    schema: [
      "5 round",
      "20 Sit-up",
      "20 Jumping Jack",
      "20 Mountain Climber",
      "20 Squat",
      "30\" Plank",
    ],
    corpo: [
      "5 round · 20 Sit-up · 20 Jumping Jack · 20 Mountain Climber · 20 Squat · 30\" Plank",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-25",
    nome: "CORE EMOM 12",
    categoria: "finisher",
    schema: [
      "Ogni minuto per 12'",
      "15 Sit-up",
      "20 Mountain Climber per lato",
      "30\" Hollow Hold",
    ],
    corpo: [
      "Ogni minuto per 12' · 15 Sit-up · 20 Mountain Climber per lato · 30\" Hollow Hold",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-26",
    nome: "HELL CORE 500",
    categoria: "finisher",
    schema: [
      "Preparazione: Nessuna attrezzatura. Cronometra il tempo totale.",
      "Protocollo",
      "Completa nel minor tempo possibile:",
      "100 Sit-up",
      "100 Mountain Climber per lato (200 totali)",
      "100 Flutter Kick per lato (200 totali)",
      "100 V-Up",
      "100 Bicycle Crunch per lato (200 totali)",
    ],
    corpo: [
      "Preparazione: Nessuna attrezzatura. Cronometra il tempo totale.",
      "Protocollo Completa nel minor tempo possibile: 100 Sit-up · 100 Mountain Climber per lato (200 totali) · 100 Flutter Kick per lato (200 totali) · 100 V-Up · 100 Bicycle Crunch per lato (200 totali)",
      "Totale: 500 ripetizioni (considerando gli esercizi unilaterali come indicato).",
      "Regole: Riposa solo quando necessario.",
      "Ogni pausa deve essere in posizione di plank (non puoi sdraiarti o sederti).",
      "Se interrompi il plank, esegui 10 Burpees come penalità e poi riprendi.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "fin-27",
    nome: "AB APOCALYPSE",
    categoria: "finisher",
    schema: [
      "Protocollo",
      "10 round:",
      "10 V-Up",
      "10 Sit-up",
      "10 Reverse Crunch",
      "10 Hollow Rock",
      "30\" Hollow Hold",
    ],
    corpo: [
      "Protocollo 10 round: 10 V-Up · 10 Sit-up · 10 Reverse Crunch · 10 Hollow Rock · 30\" Hollow Hold",
      "Totale: 400 ripetizioni · 5 minuti complessivi di Hollow Hold",
      "Regole: Nessun riposo tra gli esercizi.",
      "Riposo massimo di 60 secondi tra i round.",
    ],
    base: null,
    avanzata: "Se superi i 60 secondi di riposo tra i round, devi recuperare con 20 Mountain Climber per lato prima di iniziare il round successivo.",
  },

  // ══════════════════════════════════════════════════════════════════════════════
  // CAI — aggiunte Guida A
  // ══════════════════════════════════════════════════════════════════════════════
  {
    id: "cai-28",
    nome: "FARTLEK",
    categoria: "cai",
    schema: [
      "10' riscaldamento",
      "6× (1' veloce 80-90% + 2' lento 60-70%)",
      "10' defaticamento",
    ],
    corpo: [
      "Protocollo 1: 10' di riscaldamento, 6× (1' di corsa veloce 80–90% dello sforzo massimo + 2' di corsa lenta 60–70%). 10' di defaticamento.",
      "Protocollo 2: 8× (1' veloce + 2' lento). Protocollo 3: 6× (2' veloce + 2' lento). Protocollo 4: 5× (3' veloce + 2' lento).",
      "Protocollo 5 (piramide): 1'+1', 2'+2', 3'+2', 4'+2', 3'+2', 2'+1', 1' veloce. Protocollo 6: 20' di fartlek libero alternando 30-90\" veloce e 1-3' lento.",
    ],
    base: "Protocollo 1: 6× (1' veloce + 2' lento).",
    avanzata: "Protocollo 5 (piramide) o Protocollo 6 (fartlek libero 20').",
  },
  {
    id: "cai-29",
    nome: "TEMPO RUN",
    categoria: "cai",
    schema: [
      "10-15' riscaldamento",
      "20' corsa al 75-85% FCmax",
      "10' defaticamento",
    ],
    corpo: [
      "Protocollo base: 10-15' riscaldamento, 20' di corsa al 75-85% della frequenza cardiaca massima, 10' defaticamento.",
    ],
    base: null,
    avanzata: "Progressione: 25' → 30' → 40' di corsa a tempo.",
  },
  {
    id: "cai-30",
    nome: "BIKE VO₂",
    categoria: "cai",
    schema: [
      "5× 3' al 90-95%",
      "Recupero: 3'",
    ],
    corpo: [
      "5 round da 3 minuti al 90-95% dello sforzo, con 3 minuti di recupero tra i round.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "cai-31",
    nome: "REPEAT SPRINT ABILITY",
    categoria: "cai",
    schema: [
      "10 round: 30 m sprint + 30\" recupero",
      "Poi 5' recupero completo",
      "Ripeti",
    ],
    corpo: [
      "10 round: 30 metri di sprint seguiti da 30 secondi di recupero. Poi 5 minuti di recupero completo e ripeti.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "cai-32",
    nome: "30/30 INTERVALS",
    categoria: "cai",
    schema: [
      "10' riscaldamento",
      "15-30× (30\" forte al 90% + 30\" lento)",
      "10' defaticamento",
    ],
    corpo: [
      "10' di riscaldamento, da 15 a 30 ripetizioni di 30 secondi forte (90%) alternati a 30 secondi lenti, 10' di defaticamento.",
    ],
    base: "15 ripetizioni.",
    avanzata: "30 ripetizioni.",
  },
  {
    id: "cai-33",
    nome: "800 METER REPEATS",
    categoria: "cai",
    schema: [
      "800 m corsa",
      "800 m camminata o corsa lenta",
      "Ripetere × 4-15 round",
    ],
    corpo: [
      "Da 4 a 15 (o più) round. Esegui 800 metri di corsa seguiti da 800 metri di camminata o corsa lenta.",
    ],
    base: "4 round.",
    avanzata: "15 o più round.",
  },
  {
    id: "cai-34",
    nome: "100 METER SPRINTS",
    categoria: "cai",
    schema: [
      "10' riscaldamento",
      "6-12× 100 m sprint al 90-95%",
      "Recupero: 60-120\" · 10' defaticamento",
    ],
    corpo: [
      "10' di riscaldamento, 6-12 sprint da 100 metri al 90-95% dello sforzo massimo. Recupero 60-120 secondi camminando o con corsa molto lenta tra le ripetute. 10' di defaticamento.",
    ],
    base: "6 sprint.",
    avanzata: "12 sprint.",
  },
  {
    id: "cai-35",
    nome: "MILE REPEATS",
    categoria: "cai",
    schema: [
      "10' riscaldamento",
      "2-4× 1,6 km al ritmo gara 10 km (85-90%)",
      "Recupero: 2'30\"-3' · 10' defaticamento",
    ],
    corpo: [
      "10' di riscaldamento, 2-4 ripetute da 1,6 km al ritmo gara dei 10 km (85-90% dello sforzo massimo). Recupero 2'30\"-3' di corsa lenta tra le ripetute. 10' di defaticamento.",
    ],
    base: "2 ripetute.",
    avanzata: "4 ripetute.",
  },
  {
    id: "cai-36",
    nome: "2/1 RUN",
    categoria: "cai",
    schema: [
      "10' riscaldamento",
      "8-12× (2' all'85-90% + 1' lento 60-70%)",
      "10' defaticamento",
    ],
    corpo: [
      "10' di riscaldamento, 8-12 round di 2 minuti di corsa all'85-90% dello sforzo massimo seguiti da 1 minuto di corsa lenta al 60-70%. 10' di defaticamento.",
    ],
    base: "8 round.",
    avanzata: "12 round.",
  },
  {
    id: "cai-37",
    nome: "PEGASUS FLAT (PEGGY IN PIANO)",
    categoria: "cai",
    schema: [
      "Timer 30-120 min",
      "150-200 m corsa lenta (Zona 2)",
      "10-12 affondi camminati + 20 piegamenti",
    ],
    corpo: [
      "Trova un tratto pianeggiante all'aperto o una pista di atletica. Imposta un timer da 30 a 120 minuti. Corri per 150-200 metri a ritmo basso, lento e sostenibile (Zona 2). Esegui immediatamente 10-12 affondi camminati e, subito dopo, 20 piegamenti.",
      "Riposa solo quando ne hai bisogno, ma l'obiettivo a lungo termine è completare tutto il tempo senza pause.",
    ],
    base: "Timer 30 minuti.",
    avanzata: "Timer 120 minuti senza pause.",
  },
  {
    id: "cai-38",
    nome: "SILDI FLAT (SILDI IN PIANO)",
    categoria: "cai",
    schema: [
      "Timer 30-120 min · rettilineo 50-100 m",
      "Farmer's walk con pesi fino in fondo",
      "Ritorno di corsa a vuoto → ripeti",
    ],
    corpo: [
      "Trova una pista, un rettilineo o uno spazio pianeggiante di 50-100 metri. Prepara due pesi leggeri (6-16 kg per mano, salendo oltre i 20 kg nel tempo). Imposta un timer da 30 a 120 minuti. Trasporta i pesi (farmer's walk) fino alla fine del rettilineo camminando a passo svelto e appoggiali a terra. Torna indietro di corsa a mani vuote, poi corri di nuovo verso i pesi. Ripeti fino allo scadere del tempo.",
      "Riposa quando necessario. Quando hai i pesi in mano cammina veloce con schiena dritta e spalle attive; a mani vuote, corri.",
    ],
    base: "Timer 30 minuti, pesi 6-8 kg.",
    avanzata: "Timer 120 minuti senza pause, pesi oltre 20 kg.",
  },
  {
    id: "cai-39",
    nome: "APEX FLAT (APEX IN PIANO)",
    categoria: "cai",
    schema: [
      "Sprint 30-50 m in piano",
      "10 kettlebell swing a fine percorso",
      "Ritorno camminando · riposo 1-2' · × 5-10 round",
    ],
    corpo: [
      "Trova un rettilineo in piano di circa 30-50 metri e posiziona un kettlebell alla fine del percorso. Esegui uno sprint alla massima velocità fino al kettlebell, fai 10 swing, poi torna indietro camminando a passo lento. Riposa 1-2 minuti al punto di partenza prima di ripartire. Ripeti per 5-10 round totali.",
    ],
    base: "5 round.",
    avanzata: "10 round.",
  },

  // ══════════════════════════════════════════════════════════════════════════════
  // WORK CAPACITY — aggiunte Guida A
  // ══════════════════════════════════════════════════════════════════════════════
  {
    id: "wc-14",
    nome: "GC#14",
    categoria: "wc",
    schema: [
      "Scala crescente 1 → 10",
      "Trazioni, Affondi (per gamba), Piegamenti, KB Swing",
      "Da completare a tempo",
    ],
    corpo: [
      "Circuito a tempo con serie crescenti da 1 a 10. Esercizi: Trazioni alla sbarra, Affondi (ripetizioni per gamba), Piegamenti, Kettlebell Swing. Nel primo giro fai 1 ripetizione di tutto, nel secondo giro 2, e così via fino a 10.",
      "Segna il tempo finale e prova a migliorarti.",
    ],
    base: "Esegui la progressione da 1 a 8.",
    avanzata: null,
  },
  {
    id: "wc-15",
    nome: "GC#15",
    categoria: "wc",
    schema: [
      "PARTE A — 4 round a tempo, senza recupero:",
      "Corsa 400 m + 15 Burpees",
      "PARTE B — 3 round:",
      "1' Plank + 20 Crunch inversi + 30\" Hollow · riposo 60\"",
    ],
    corpo: [
      "Parte A: Corsa 400 metri + 15 Burpees. Ripeti per 4 round nel minor tempo possibile (senza recupero tra i round).",
      "Parte B (3 round): 1 minuto di Plank, 20 Crunch inversi, 30 secondi di Hollow Position. Riposa 60 secondi alla fine di ogni round.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-16",
    nome: "GC#16",
    categoria: "wc",
    schema: [
      "EMOM 15 minuti",
      "Min 1: 15 KB Swing · Min 2: 10 Burpees · Min 3: 15 Squat",
      "Ripetere la sequenza × 5",
    ],
    corpo: [
      "EMOM di 15 minuti. Minuto 1: 15 Kettlebell Swing. Minuto 2: 10 Burpees. Minuto 3: 15 Squat a corpo libero. Ripeti questa sequenza da 3 minuti per 5 volte totali.",
      "Se non riesci a completare le ripetizioni entro il minuto, riduci il target di 2-3 ripetizioni per i giri successivi.",
    ],
    base: "Riduci il target di 2-3 reps per esercizio.",
    avanzata: null,
  },
  {
    id: "wc-17",
    nome: "GC#17",
    categoria: "wc",
    schema: [
      "1 round a tempo — piramide:",
      "50 Squat Jump, 40 Piegamenti, 30 Sit-up, 20 Dip, 10 Burpees",
      "20 Dip, 30 Sit-up, 40 Piegamenti, 50 Squat Jump",
    ],
    corpo: [
      "1 solo round da completare nel minor tempo possibile: 50 Squat Jump, 40 Piegamenti, 30 Sit-up, 20 Dip, 10 Burpees, 20 Dip, 30 Sit-up, 40 Piegamenti, 50 Squat Jump.",
      "Gestisci le pause come preferisci all'interno del round, ma mantieni il cronometro attivo fino alla fine dell'ultimo Squat Jump.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-18",
    nome: "GC#18",
    categoria: "wc",
    schema: [
      "PARTE A — 3 round a tempo:",
      "Corsa 800 m, 20 Trazioni, 30 Piegamenti",
      "PARTE B — AMRAP 3 min di Burpees",
    ],
    corpo: [
      "Parte A (3 round a tempo): Corsa 800 metri, 20 Trazioni, 30 Piegamenti.",
      "Parte B: Subito dopo aver finito la Parte A, esegui un AMRAP di 3 minuti di soli Burpees.",
      "Segna il tempo della Parte A e il numero di Burpees della Parte B.",
    ],
    base: null,
    avanzata: null,
  },

  // ══════════════════════════════════════════════════════════════════════════════
  // WC — aggiunte Guida A (GC19-GC47 del documento)
  // ══════════════════════════════════════════════════════════════════════════════
  {
    id: "wc-19",
    nome: "GC#19 — CHIPPER",
    categoria: "wc",
    schema: [
      "Protocollo: Completa nel minor tempo possibile.",
      "100 Air Squat",
      "80 Sit-up",
      "60 Push-up",
      "40 Burpees",
      "20 Pull-up",
    ],
    corpo: [
      "Protocollo: Completa nel minor tempo possibile.",
      "100 Air Squat · 80 Sit-up · 60 Push-up · 40 Burpees · 20 Pull-up",
    ],
    base: null,
    avanzata: "Dopo ogni blocco: 200 metri corsa.",
  },
  {
    id: "wc-20",
    nome: "GC#20 — DEATH BY BURPEE",
    categoria: "wc",
    schema: [
      "Ogni minuto parte un nuovo round.",
      "Minuto 1:1 Burpee",
      "Minuto 2:2 Burpees",
      "Continua fino a quando non riesci più a terminare il lavoro entro il minuto.",
    ],
    corpo: [
      "Ogni minuto parte un nuovo round.",
      "Minuto 1:1 Burpee · Minuto 2:2 Burpees",
      "Continua fino a quando non riesci più a terminare il lavoro entro il minuto.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-21",
    nome: "GC#21 — DEVIL MILE",
    categoria: "wc",
    schema: [
      "5 round:",
      "400 m corsa",
      "20 Affondi",
      "20 Push-up",
      "20 Mountain Climber per lato",
    ],
    corpo: [
      "5 round: 400 m corsa · 20 Affondi · 20 Push-up · 20 Mountain Climber per lato",
      "Nessun recupero.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-22",
    nome: "GC#22 — TACTICAL GRINDER",
    categoria: "wc",
    schema: [
      "45 minuti AMRAP",
      "400 metri corsa",
      "20 Squat",
      "15 Push-up",
      "10 Pull-up",
      "5 Burpees",
    ],
    corpo: [
      "45 minuti AMRAP · 400 metri corsa · 20 Squat · 15 Push-up · 10 Pull-up · 5 Burpees",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-23",
    nome: "GC#23 — THE GAUNTLET",
    categoria: "wc",
    schema: [
      "10 round",
      "10 Burpees",
      "10 Pull-up",
      "10 Push-up",
      "100 metri sprint",
    ],
    corpo: [
      "10 round · 10 Burpees · 10 Pull-up · 10 Push-up · 100 metri sprint",
      "Riposo: solo quello necessario.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-24",
    nome: "GC#24 — SPARTAN",
    categoria: "wc",
    schema: [
      "5 round",
      "20 Box Jump",
      "20 KB Swing",
      "20 Push-up",
      "400 metri corsa",
    ],
    corpo: [
      "5 round · 20 Box Jump · 20 KB Swing · 20 Push-up · 400 metri corsa",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-25",
    nome: "GC#25 — CARRY GRINDER",
    categoria: "wc",
    schema: [
      "5 round",
      "Farmer Carry 100 m",
      "20 Squat",
      "20 Burpees",
      "400 metri corsa",
    ],
    corpo: [
      "5 round · Farmer Carry 100 m · 20 Squat · 20 Burpees · 400 metri corsa",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-26",
    nome: "GC#26 — BEAR COMPLEX CONDITIONING",
    categoria: "wc",
    schema: [
      "5 round",
      "5 Bear Complex:",
      "1 Power Clean",
      "1 Front Squat",
      "1 Push Press",
      "1 Back Squat",
      "1 Push Press",
      "200 metri corsa",
    ],
    corpo: [
      "5 round",
      "5 Bear Complex: 1 Power Clean · 1 Front Squat · 1 Push Press · 1 Back Squat · 1 Push Press · 200 metri corsa",
      "Recupero: 2'",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-27",
    nome: "GC#27 — CRAWL HELL",
    categoria: "wc",
    schema: [
      "Per tempo:",
      "100 metri Bear Crawl",
      "50 Burpees",
      "100 metri Bear Crawl",
      "50 Push-up",
    ],
    corpo: [
      "Per tempo: 100 metri Bear Crawl · 50 Burpees · 100 metri Bear Crawl · 50 Push-up",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-28",
    nome: "GC#28 — MURPH LITE",
    categoria: "wc",
    schema: [
      "Per tempo",
      "800 metri corsa",
      "50 Pull-up",
      "100 Push-up",
      "150 Squat",
      "800 metri corsa",
    ],
    corpo: [
      "Per tempo: 800 metri corsa · 50 Pull-up · 100 Push-up · 150 Squat · 800 metri corsa",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-29",
    nome: "GC#29 — BODYWEIGHT DENSITY",
    categoria: "wc",
    schema: [
      "20 minuti AMRAP",
      "5 Pull-up",
      "10 Push-up",
      "15 Squat",
      "20 Sit-up",
    ],
    corpo: [
      "20 minuti AMRAP · 5 Pull-up · 10 Push-up · 15 Squat · 20 Sit-up",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-30",
    nome: "GC#30 — LAST MAN STANDING",
    categoria: "wc",
    schema: [
      "30 minuti.",
      "Ogni minuto:",
      "5 Burpees",
      "Alla fine di ogni 5 minuti:",
      "400 metri corsa.",
    ],
    corpo: [
      "30 minuti.",
      "Ogni minuto: 5 Burpees",
      "Alla fine di ogni 5 minuti: 400 metri corsa.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-31",
    nome: "GC#31 — EVERY REP COUNTS",
    categoria: "wc",
    schema: [
      "100 Push-up",
      "100 Squat",
      "100 Sit-up",
      "100 Burpees",
      "100 Mountain Climber per lato",
    ],
    corpo: [
      "100 Push-up · 100 Squat · 100 Sit-up · 100 Burpees · 100 Mountain Climber per lato",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-32",
    nome: "GC#32 — GRINDER 1000",
    categoria: "wc",
    schema: [
      "1000 ripetizioni totali.",
      "250 Squat",
      "250 Mountain Climber",
      "250 Sit-up",
      "250 Push-up",
    ],
    corpo: [
      "1000 ripetizioni totali.",
      "250 Squat · 250 Mountain Climber · 250 Sit-up · 250 Push-up",
      "Gestisci liberamente le pause.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-33",
    nome: "GC#33 — TACTICAL PYRAMID",
    categoria: "wc",
    schema: [
      "1-10-1",
      "Pull-up",
      "Push-up",
      "Burpees",
      "Salita e discesa.",
    ],
    corpo: [
      "1-10-1 · Pull-up · Push-up",
      "Burpees: Salita e discesa.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-34",
    nome: "GC#34 — OPERATOR",
    categoria: "wc",
    schema: [
      "4 round",
      "800 metri corsa",
      "25 Push-up",
      "25 Squat",
      "10 Pull-up",
      "5 Burpees",
    ],
    corpo: [
      "4 round · 800 metri corsa · 25 Push-up · 25 Squat · 10 Pull-up · 5 Burpees",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-35",
    nome: "GC#35 — FINAL EXAM",
    categoria: "wc",
    schema: [
      "Per tempo",
      "100 Burpees",
      "100 Push-up",
      "100 Squat",
      "5 km corsa",
    ],
    corpo: [
      "Per tempo: 100 Burpees · 100 Push-up · 100 Squat · 5 km corsa",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-36",
    nome: "GC#36 — IRON COMPLEX",
    categoria: "wc",
    schema: [
      "Protocollo: 3-5 round.",
      "Esegui senza mai appoggiare il kettlebell:",
      "5 Swing",
      "5 Clean",
      "5 Front Squat",
      "5 Push Press",
      "5 Reverse Lunge per gamba",
    ],
    corpo: [
      "Protocollo: 3-5 round.",
      "Esegui senza mai appoggiare il kettlebell: 5 Swing · 5 Clean · 5 Front Squat · 5 Push Press · 5 Reverse Lunge per gamba",
      "Recupero: 2 minuti.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-37",
    nome: "GC#37 — LONG CYCLE COMPLEX",
    categoria: "wc",
    schema: [
      "Protocollo: 5 round.",
      "Per lato:",
      "5 Clean",
      "5 Push Press",
      "5 Front Squat",
    ],
    corpo: [
      "Protocollo: 5 round.",
      "Per lato: 5 Clean · 5 Push Press · 5 Front Squat",
      "Cambia braccio senza appoggiare il kettlebell.",
      "Recupero: 90-120\".",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-38",
    nome: "GC#38 — TACTICAL KB",
    categoria: "wc",
    schema: [
      "Protocollo: 4-6 round.",
      "10 Swing",
      "5 Snatch per braccio",
      "10 Goblet Squat",
      "10 Push-up",
      "200 m corsa",
    ],
    corpo: [
      "Protocollo: 4-6 round.",
      "10 Swing · 5 Snatch per braccio · 10 Goblet Squat · 10 Push-up · 200 m corsa",
      "Recupero solo al termine del round.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-39",
    nome: "GC#39 — ARMOR BUILDER",
    categoria: "wc",
    schema: [
      "5 round.",
      "2 Double Clean",
      "1 Double Press",
      "3 Double Front Squat",
      "Recupero: 90\"",
    ],
    corpo: [
      "5 round.",
      "2 Double Clean · 1 Double Press · 3 Double Front Squat",
      "Recupero: 90\"",
      "Versione con kettlebell singolo: Per lato: 2 Clean · 1 Press · 3 Front Squat",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-40",
    nome: "GC#40 — GRINDER COMPLEX",
    categoria: "wc",
    schema: [
      "30 minuti.",
      "AMRAP:",
      "10 Swing",
      "10 Goblet Squat",
      "5 Clean per lato",
      "5 Push Press per lato",
    ],
    corpo: [
      "30 minuti.",
      "AMRAP: 10 Swing · 10 Goblet Squat · 5 Clean per lato · 5 Push Press per lato",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-41",
    nome: "GC#41 — DEVIL COMPLEX",
    categoria: "wc",
    schema: [
      "5 round.",
      "Per lato:",
      "5 Swing",
      "5 Clean",
      "5 Snatch",
      "5 Overhead Squat (oppure Front Squat se la mobilità non lo consente)",
    ],
    corpo: [
      "5 round.",
      "Per lato: 5 Swing · 5 Clean · 5 Snatch · 5 Overhead Squat (oppure Front Squat se la mobilità non lo consente)",
      "Recupero: 2-3'",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-42",
    nome: "GC#42 — BEAR BELL",
    categoria: "wc",
    schema: [
      "Per lato.",
      "5 Clean",
      "5 Front Squat",
      "5 Push Press",
      "5 Reverse Lunge",
      "5 Swing",
    ],
    corpo: [
      "Per lato.",
      "5 Clean · 5 Front Squat · 5 Push Press · 5 Reverse Lunge · 5 Swing",
      "5 giri senza appoggiare il kettlebell.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-43",
    nome: "GC#43 — KETTLEBELL CHIPPER",
    categoria: "wc",
    schema: [
      "Per tempo.",
      "100 Swing",
      "75 Goblet Squat",
      "50 Clean",
      "25 Snatch",
    ],
    corpo: [
      "Per tempo.",
      "100 Swing · 75 Goblet Squat · 50 Clean · 25 Snatch",
      "Cambia mano quando necessario.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-44",
    nome: "GC#44 — EVERY MINUTE BELL",
    categoria: "wc",
    schema: [
      "EMOM 20'",
      "Minuto dispari:",
      "15 Swing",
      "Minuto pari:",
      "5 Clean + 5 Push Press per lato",
    ],
    corpo: [
      "EMOM 20'",
      "Minuto dispari: 15 Swing",
      "Minuto pari: 5 Clean + 5 Push Press per lato",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-45",
    nome: "GC#45 — OPERATOR BELL",
    categoria: "wc",
    schema: [
      "5 round.",
      "10 Swing",
      "10 Goblet Squat",
      "5 Clean per lato",
      "5 Push Press per lato",
      "Farmer Carry 40 m",
    ],
    corpo: [
      "5 round.",
      "10 Swing · 10 Goblet Squat · 5 Clean per lato · 5 Push Press per lato · Farmer Carry 40 m",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-46",
    nome: "GC#46 — COMPLEX DOUBLE KB A",
    categoria: "wc",
    schema: [
      "5 round.",
      "5 Double Clean",
      "5 Double Front Squat",
      "5 Double Push Press",
    ],
    corpo: [
      "5 round.",
      "5 Double Clean · 5 Double Front Squat · 5 Double Push Press",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-47",
    nome: "GC#47 — COMPLEX DOUBLE KB B",
    categoria: "wc",
    schema: [
      "5 round.",
      "10 Double Swing",
      "5 Double Clean",
      "5 Double Thruster",
    ],
    corpo: [
      "5 round.",
      "10 Double Swing · 5 Double Clean · 5 Double Thruster",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "wc-48",
    nome: "GC#48 — COMPLEX DOUBLE KB C",
    categoria: "wc",
    schema: [
      "4 round.",
      "5 Double Clean",
      "5 Push Press",
      "5 Front Squat",
      "20 m Front Rack Carry",
    ],
    corpo: [
      "4 round.",
      "5 Double Clean · 5 Push Press · 5 Front Squat · 20 m Front Rack Carry",
    ],
    base: null,
    avanzata: null,
  },

  // ══════════════════════════════════════════════════════════════════════════════
  // POWER — aggiunte Guida A
  // ══════════════════════════════════════════════════════════════════════════════
  {
    id: "pwr-6",
    nome: "POWER 39",
    categoria: "power",
    schema: [
      "PARTE A — 3-5 round:",
      "5 Power Clean @70% 1RM + 5 Broad Jump · riposo 3'",
      "PARTE B — 5× sprint in salita 30 m · riposo 3-5'",
    ],
    corpo: [
      "Parte A (3-5 round): 5 Power Clean con bilanciere al 70% del massimale. Subito dopo: 5 Salti in lungo da fermo (Broad Jumps) massimizzando la distanza. Riposa 3 minuti alla fine di ogni round.",
      "Parte B: 5 round di sprint in salita da 30 metri. Riposa da 3 a 5 minuti tra ogni sprint.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "pwr-7",
    nome: "POWER 40",
    categoria: "power",
    schema: [
      "3 round totali · riposo 2' tra gli esercizi:",
      "5 Muscle-up · 10 Clapping Push-up",
      "5 Box Jump alti · 10 KB Swing pesanti (24-32 kg)",
    ],
    corpo: [
      "3 round totali: 5 Muscle-up alla sbarra (o 5 trazioni esplosive al petto) — riposo 2'. 10 Clapping Push-ups — riposo 2'. 5 Box Jump alti (massima altezza possibile) — riposo 2'. 10 Kettlebell Swing con massima enfasi sull'estensione d'anca (24-32 kg) — riposo 2'.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "pwr-8",
    nome: "POWER 41",
    categoria: "power",
    schema: [
      "3 Stacchi @80-85% + 5 Box Jump alti · riposo 3'",
      "3 Panca piana @80-85% + 5 Piegamenti pliometrici · riposo 3'",
      "3 round totali",
    ],
    corpo: [
      "3 round: 3 Stacchi da terra all'80-85% del massimale + 5 Salti su box alto — riposo 3 minuti. 3 Distensioni su panca piana all'80-85% + 5 Piegamenti pliometrici — riposo 3 minuti.",
      "Esegui il movimento pliometrico immediatamente dopo il sollevamento pesante per sfruttare il potenziamento post-attivazione (PAP).",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "pwr-9",
    nome: "POWER 42",
    categoria: "power",
    schema: [
      "PARTE A — 4 round:",
      "8 Lanci palla medica sopra la testa + 50 m sprint · riposo 3'",
      "PARTE B — 3 round:",
      "8 Chest Pass al muro + 5 Piegamenti pliometrici · riposo 2'",
    ],
    corpo: [
      "Parte A (4 round): 8 Lanci della palla medica all'indietro sopra la testa (esplosivi, massima distanza) + 50 metri di sprint. Riposa 3 minuti tra i round.",
      "Parte B (3 round): 8 Lanci della palla medica al petto contro il muro (Chest Pass esplosivo) + 5 Piegamenti pliometrici. Riposa 2 minuti tra i round.",
    ],
    base: null,
    avanzata: null,
  },
  {
    id: "pwr-10",
    nome: "POWER 43",
    categoria: "power",
    schema: [
      "3-4 round · riposo 1-2' tra gli esercizi:",
      "5 Thruster esplosivi · 10 Tuck Jump",
      "5 Snatch 1 braccio per lato · 10 Affondi saltati",
    ],
    corpo: [
      "3-4 round: 5 Thruster con manubri o bilanciere (carico medio-pesante, movimento esplosivo) — riposo 1-2'. 10 Tuck Jumps — riposo 1-2'. 5 Snatch a un braccio con manubrio per lato (carico pesante) — riposo 1-2'. 10 Affondi saltati pliometrici — riposo 1-2'.",
    ],
    base: null,
    avanzata: null,
  },
];

// Lo schema da mostrare per un circuito già messo in diario. Il diario ne tiene
// una copia, che resta com'era il giorno in cui è stato aggiunto: dove il
// circuito è ancora in catalogo vale quello, così una correzione arriva anche
// alle sedute già pianificate.
export function schemaDi(condData) {
  return COND_WORKOUTS.find(w => w.id === condData?.condId)?.schema || condData?.schema || [];
}

// ─── COSA SI MISURA, PER CATEGORIA ────────────────────────────────────────────
// Il diario chiedeva chilometri e tempo per QUALUNQUE lavoro di condizionamento,
// anche per un finisher di addominali: "Ab Triad" (sollevamenti alla sbarra) si
// presentava col modulo della corsa. La distanza ha senso solo dove c'è
// locomozione — le sei sedute CBI (corsa, camminata, bici, carry, ruck) e tutti
// gli intervalli CAI, che sono corse. I circuiti Work Capacity, i Power e i
// finisher si registrano col risultato, non coi chilometri.
export const CATEGORIE_CON_DISTANZA = new Set(["cbi", "cai"]);

// Gruppo muscolare prevalente, dove esiste: serve a far comparire la giornata
// sotto l'etichetta giusta invece che senza. I finisher presenti sono entrambi
// di addome; per le altre categorie il lavoro è troppo misto perché attribuirlo
// a un gruppo solo sia più informativo che fuorviante.
export const GRUPPO_PER_CATEGORIA = { finisher: "Core" };
