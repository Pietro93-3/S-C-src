// ─── DATI CONDIZIONAMENTO: SESSIONI E, HIC, CLUSTER SE/FIGHTER ───────────────
// Catalogo sessioni di Endurance, HIC e cluster suggeriti.
// Usato da EnduranceView, ConditioningView e altri componenti.

// (Le tabelle e la logica specifica del Blocco 1 sono state rimosse.)

// ── Sessioni E disponibili ────────────────────────────────────────────────────
// `dettaglio` (opzionale) è la scheda completa mostrata in "Sessioni di endurance":
// corpo = paragrafi descrittivi, base/avanzata = varianti. Le voci senza dettaglio
// mostrano descrizione + note come ripiego finché la scheda completa non c'è.
export const SESSIONI_E = [
  {
    id: 'lss',
    nome: 'LSS — Long Steady State',
    sottotitolo: 'Allenamento a ritmo costante',
    emoji: '🏃',
    descrizione: 'Corsa, ciclismo, nuoto o canottaggio a ritmo costante (120-150 bpm, 50-70% FC max). Dovresti poter sostenere una conversazione.',
    attivita: ['Corsa', 'Ciclismo', 'Nuoto', 'Canottaggio'],
    durata: '60 minuti',
    intensita: 'Bassa',
    note: 'Lavora per tempo, non per distanza. Rallenta se necessario.',
    dettaglio: {
      corpo: [
        "Scegli una delle attività indicate ed eseguila per 60 minuti, o come prescritto dal tuo protocollo. L'intensità deve essere bassa e il ritmo relativamente costante. Dovresti essere in grado di sostenere una conversazione durante l'esercizio. Rallenta se necessario. Lavora per tempo, non per distanza. Con il progredire dell'allenamento, noterai che coprirai le stesse distanze più velocemente, il che è un ottimo indicatore di miglioramento.",
        "Non sottolineerò mai abbastanza l'importanza della bassa intensità in questo caso. Non è necessario avere un cardiofrequenzimetro, ma se lo usi, dovresti rimanere nel range di 120-150 bpm o tra il 50% e il 70% della tua frequenza cardiaca massima. Se pensi di avere difficoltà a mantenere una conversazione, significa che ti stai allenando troppo intensamente. Se non sei sicuro, rallenta. Meglio essere troppo lenti che troppo veloci. Il ritmo dovrebbe potersi definire \"confortevole\". Non inserire intervalli, scatti e non cercare appositamente salite. Se ci sono alcune colline lungo il percorso, va bene, non è un problema: affrontale con calma.",
      ],
      base: "Inizia con una delle attività in lista che trovi più semplice. Punta a completare 30 minuti di lavoro o movimento. Aumenta gradualmente il tempo nel corso delle settimane man mano che le tue prestazioni migliorano. Lavora per arrivare a completare sessioni da 45-60 minuti. Se stai correndo e hai bisogno di fermarti ogni tanto per camminare, va bene. Poiché non sei in forma, probabilmente la tua frequenza cardiaca sarà comunque nella zona di lavoro; semplicemente, non riposare così a lungo da tornare a uno stato di riposo completo. Anche in questo caso, non serve un monitor: ricomincia a correre prima di sentirti completamente riposato, mentre sei ancora affannato per lo sforzo. Una sessione di \"corsa-camminata-corsa\" è assolutamente accettabile se sei un principiante.",
      avanzata: "Aumenta la durata fino a 90-120 minuti o più.",
    },
  },
  {
    id: 'ruck',
    nome: 'Ruck Up — Marcia con zaino',
    sottotitolo: 'Marcia con zaino zavorrato',
    emoji: '🎒',
    descrizione: 'Marcia con zaino da 22,5 kg per 90 minuti a ~120-150 bpm.',
    attivita: ['Marcia con zaino'],
    durata: '90 minuti',
    carico: '22,5 kg',
    intensita: 'Bassa-Media',
    note: 'Base: 5-10 kg, 30-60 min. Avanzata: 2-4 ore, 30-45 kg.',
    dettaglio: {
      corpo: [
        "Usa uno zaino da trekking o uno zaino militare. Marcia a un passo sostenuto, più veloce di una semplice passeggiata, con determinazione. L'obiettivo è mantenere la frequenza cardiaca approssimativamente nel range di 120-150 bpm, ovvero lavorare al 50%-70% della frequenza cardiaca massima.",
        "Se non hai mai fatto escursionismo o non hai mai portato uno zaino pesante, assicurati che il carico non sbatta contro la schiena. Se trasporti pesi, kettlebell o oggetti duri, avvolgili in asciugamani o in un cuscino prima di metterli nello zaino. In caso contrario, continueranno a sbattere contro la zona lombare e la situazione può diventare molto scomoda col passare del tempo.",
      ],
      base: "Inizia con un carico più leggero di 5-10 kg e/o inizia con 30-45-60 minuti.",
      avanzata: "Aumenta la durata a 2-4 ore o più. E/o aumenta il carico a 30-45 kg o più.",
      alternativa: "Lavora sulla distanza invece che sul tempo. Scegli percorsi da 5 a 16 km a seconda del tuo livello di abilità e cerca di completarli il più rapidamente possibile senza iniziare a correre.",
    },
  },
  {
    id: 'triples',
    nome: 'Triples',
    sottotitolo: 'Circuito aerobico a ritmo costante',
    emoji: '🔄',
    descrizione: 'Corda 10 min + Corsa 10 min + Vogatore 10 min = 1 circuito. Nessun riposo tra attività o circuiti.',
    attivita: ['Corda', 'Corsa', 'Vogatore'],
    durata: '2 circuiti',
    intensita: 'Bassa',
    note: '2 circuiti standard. Base: 1 circuito. Avanzata: 3-4 circuiti.',
    dettaglio: {
      schema: [
        'Salto con la corda: 10 minuti',
        'Corsa: 10 minuti',
        'Canottaggio (vogatore): 10 minuti',
        'Totale: 2 circuiti',
      ],
      corpo: [
        "I Triples sono un modo relativamente semplice per chi ama la varietà di affrontare un lavoro aerobico in stile \"ritmo costante\" (steady state). Possono essere svolti al chiuso e rappresentano un'ottima alternativa all'LSS se il tempo non è clemente o se vuoi semplicemente cambiare routine.",
        "La chiave di questo allenamento è la bassa intensità e la facilità di esecuzione. L'attenzione deve essere rivolta a un lavoro costante, a un ritmo che ti consenta di sostenere una conversazione. Salto leggero, corsa lenta e vogata facile. Punta a lavorare approssimativamente tra i 120-150 bpm o al 50%-70% della frequenza cardiaca massima.",
      ],
      base: "Completa 1 circuito.",
      avanzata: "Completa 3-4 circuiti.",
      alternativa: "Corsa / Vogatore / Cyclette. All'aperto: ciclismo/corsa/nuoto oppure corsa/nuoto per 15-20 minuti ciascuno (\"doubles\").",
    },
  },
  {
    id: 'funrun_standard',
    nome: 'Fun-Run: Standard Issue',
    sottotitolo: 'Corsa con blocchi a corpo libero',
    emoji: '🏅',
    descrizione: '10 km LSS con blocchi A (10 burpees) e B (squat×20 + push-up×20) alternati ogni 6 minuti.',
    attivita: ['Corsa'],
    durata: '10 km',
    intensita: 'Media',
    note: 'Base: 5 km, A×5, B×10. Avanzata: 3 esercizi ogni 6 min o giubbotto 4,5-7 kg.',
    dettaglio: {
      schema: [
        'Corsa LSS a ritmo costante: 10 km',
        'A: Burpees × 10',
        'B: Squat × 20 + Piegamenti × 20',
      ],
      corpo: [
        "Imposta il tuo orologio affinché suoni ogni 6 minuti. Corri il tuo percorso di 10 km a un ritmo confortevole (50%-70% della frequenza cardiaca massima). Quando scatta l'allarme, fermati e fai il blocco \"A\" (10 burpees). Rialzati e continua a correre. Quando l'allarme suona per la seconda volta, fermati e fai il blocco \"B\" (squat a corpo libero e piegamenti). Continua a correre. Ogni volta che l'allarme suona, alterna tra \"A\" e \"B\" finché non avrai completato il percorso di 10 km. Non ci sono periodi di riposo quando si passa dalla corsa agli esercizi.",
      ],
      base: "Corsa LSS 5 km · A: Burpees × 5 · B: Squat × 10 + Piegamenti × 10.",
      avanzata: "Opzione 1 — Corsa LSS 10 km; ogni 6 minuti esegui tutti e 3 gli esercizi: Burpees × 10, Squat × 50, Piegamenti × 30. Opzione 2 — Corsa LSS 10 km con giubbotto zavorrato da 4,5-7 kg, alternando A e B ogni 6 minuti come nella versione standard.",
    },
  },
  {
    id: 'funrun_cannonball',
    nome: 'Fun-Run: Cannonball Run',
    sottotitolo: 'Corsa con kettlebell nello zaino',
    emoji: '💣',
    descrizione: '5 km LSS con KB nello zaino. A: KB Swings×10, B: Goblet Squat×10, C: Push-up×10 ogni 7 minuti.',
    attivita: ['Corsa', 'Kettlebell'],
    durata: '5 km',
    intensita: 'Media',
    note: 'Base: 2,4 km. Avanzata: 9,6 km, ×20 per ogni esercizio.',
    dettaglio: {
      schema: [
        'Corsa LSS a ritmo costante: 5 km',
        'A: Kettlebell Swings × 10',
        'B: Goblet Squats × 10',
        'C: Piegamenti × 10',
      ],
      corpo: [
        "Per questa piccola chicca, inizia con un kettlebell o un manubrio che puoi oscillare facilmente con una mano. Generalmente nel range di 12-24 kg per gli uomini e di circa 4-16 kg per le donne. Avrai anche bisogno di uno zaino in cui riporre il kettlebell per la corsa. Imbottisci quell'arnese con un cuscino, asciugamani, coperte piccole o qualsiasi cosa. Prima di uscire, assicurati di poter correre con il kettlebell ben fermo nello zaino, con il minimo movimento possibile. È estremamente importante fissare e imbottire il peso nello zaino: i cuscini ripiegati attorno alla base del kettlebell funzionano molto bene.",
        "Imposta il timer affinché suoni ogni 7 minuti. Corri a un ritmo lento e confortevole. Quando l'allarme suona, fermati, tira fuori il kettlebell ed esegui l'esercizio \"A\" (10 KB swing). Puoi farli a due mani, a una mano o alternare: assicurati solo di sollevare il kettlebell per 10 volte. Rimettilo immediatamente nello zaino e continua a correre. La volta successiva che l'allarme suona, fermati ed esegui \"B\" (goblet squat con KB). Alla sosta successiva, esegui i piegamenti (esercizio \"C\") lasciando però il kettlebell nello zaino. Ogni 7 minuti di corsa, alterna tra \"A\", \"B\" e \"C\" finché non avrai completato la corsa. Dovresti iniziare a sentirlo piacevolmente nei muscoli posteriori della coscia (femorali) e nella schiena. Provare a correre subito dopo gli swing con kettlebell è un vero spasso.",
        "Nota: se stai usando un manubrio, lascialo nello zaino ed esegui gli squat indossando lo zaino zavorrato. Non ci sono periodi di riposo. Non impiegare troppo tempo a rimettere il kettlebell nello zaino dopo gli esercizi: vuoi tornare a correre rapidamente dopo ogni serie. Usa la corsa lenta e confortevole come tempo per recuperare.",
      ],
      base: "Corsa LSS ridotta a circa 2,4 km.",
      avanzata: "Corsa LSS di circa 9,6 km. E/o: A: Kettlebell Swings × 20 · B: Goblet Squats × 20 · C: Piegamenti zavorrati × 20. Puoi anche aumentare il peso del kettlebell utilizzato.",
    },
  },
  {
    id: 'funrun_stupid',
    nome: 'Fun-Run: 03 at Stupid-Dark 30',
    sottotitolo: 'Corsa a tempo con blocchi intensi',
    emoji: '🌙',
    descrizione: '10 km a ritmo sostenuto. A: Push-up×25+Squat×25, B: Mountain Climbers×50, C: Burpees×10+Sit-up×25 ogni 7 min.',
    attivita: ['Corsa'],
    durata: '10 km',
    intensita: 'Media-Alta',
    note: 'Obiettivo: completare nel minor tempo. Base: 3,2-4,8 km, volumi ridotti. Avanzata: 15 km.',
    dettaglio: {
      schema: [
        'Corsa: 10 km',
        'A: Piegamenti × 25 + Squat × 25',
        'B: Mountain Climbers × 50',
        'C: Burpees × 10 + Sit-up × 25',
      ],
      corpo: [
        "Imposta il timer affinché suoni ogni 7 minuti. Quando l'allarme suona la prima volta, fermati ed esegui \"A\" il più velocemente possibile. Poi rialzati e continua a correre per altri 7 minuti, al ritmo più veloce che riesci a tenere. Il tempo di corsa si ferma quando fai gli esercizi e riparte quando ti rialzi per correre. La volta successiva che suona l'allarme, esegui \"B\". Continua a ciclare tra A, B e C ogni 7 minuti finché non avrai completato la corsa. Il tuo obiettivo è finire la corsa il più velocemente possibile: più sei rapido, meno soste dovrai fare. Inutile dire che il tuo ritmo non sarà confortevole o lento come nelle altre sessioni LSS o Fun-Run.",
        "I mountain climbers si contano per gamba: 25 spinte per gamba per un totale di 50, non 50 per gamba. I sit-up vanno eseguiti immediatamente dopo i burpees.",
      ],
      base: "Corsa 3,2-4,8 km · A: Piegamenti × 10 + Squat × 15 · B: Mountain Climbers × 20 · C: Burpees × 10 + Sit-up × 10.",
      avanzata: "Corsa 15 km. A/B/C uguali alla versione standard.",
    },
  },
  {
    id: 'warrior_run',
    nome: 'Warrior Run',
    sottotitolo: 'Corsa del guerriero',
    emoji: '⚔️',
    descrizione: 'Corri il più lontano possibile in 45 minuti. Registra la distanza per monitorare i progressi.',
    attivita: ['Corsa'],
    durata: '45 minuti',
    intensita: 'Media',
    note: 'Base: 30 min. Avanzata: 60 min. Usarla con moderazione (1 volta ogni 2 mesi).',
    dettaglio: {
      corpo: [
        "Corri il più lontano possibile in 45 minuti. Registra le tue distanze durante l'anno. È utile includerla una volta ogni due mesi circa per monitorare i tuoi progressi. Usala con moderazione.",
      ],
      base: "30 minuti.",
      avanzata: "60 minuti.",
    },
  },
];

// ── Intro alle Military Fun-Run (mostrata prima delle sessioni 4-6) ───────────
export const FUNRUN_INTRO = {
  titolo: 'Fun-Runs',
  sottotitolo: 'Come e quando usarle',
  corpo: [
    "Sviluppano notevolmente la capacità aerobica, la resistenza muscolare e la performance anaerobica. Usa una combinazione di fun-run, marce con zaino e semplice corsa.",
    "Usale con moderazione durante il Blocco 1: non usarne più di una a settimana. Quando possibile, inseriscile alla fine della settimana, prima di un giorno di recupero. Questi allenamenti dovrebbero diventare un punto fermo se scegli il \"Protocollo Verde\".",
    "Se sei un neofita, nel Blocco 1 vorrai concentrarti sui fondamentali, principalmente corsa a ritmo costante (LSS), Triples, ecc.",
    "AL CHIUSO (INDOORS): Con un po' di ingegno, la maggior parte di queste Fun-Run può essere eseguita al chiuso usando un tapis roulant, o persino un vogatore, una cyclette o uno stepper al posto della corsa.",
  ],
};

// ── HIC #1-10 ─────────────────────────────────────────────────────────────────
export const SESSIONI_HIC = [
  {
    id: 'hic1',
    numero: 1,
    nome: 'Connaught Range 10 a 1',
    emoji: '💥',
    descrizione: '10 Burpees + Sprint 100m → 9 Burpees + Sprint 100m → ... → 1 Burpee. Navetta andata e ritorno.',
    note: 'Base: 5 a 1, sprint 50m. Avanzata: +10 squat ad ogni fermata.',
  },
  {
    id: 'hic2',
    numero: 2,
    nome: 'Fast 5',
    emoji: '⚡',
    descrizione: 'Corsa di 5 km all\'80-85% della FC max. Ritmo sostenuto, non confortevole.',
    note: 'Base: 2.5 km. Avanzata: 6.5-8 km.',
  },
  {
    id: 'hic3',
    numero: 3,
    nome: '600 Meter Resets',
    emoji: '🔁',
    descrizione: 'Sprint 600m a massimo sforzo. Riposo 3-5 minuti. Ripetere ×6. Riscaldamento 5-10 min prima.',
    note: 'Base: 4 ripetizioni. Avanzata: 10 ripetizioni.',
  },
  {
    id: 'hic4',
    numero: 4,
    nome: 'Heavy Resets',
    emoji: '🏋️',
    descrizione: 'Attività cardio a massimo sforzo per 90 secondi. Riposo 2-5 minuti. ×5 round.',
    note: 'Base: 4 round, 60 sec. Avanzata: 10 round, 2 min.',
  },
  {
    id: 'hic5',
    numero: 5,
    nome: 'Indoor Power Intervals',
    emoji: '🖥️',
    descrizione: 'Tapis roulant/Airdyne/Vogatore a massimo sforzo per 2 minuti. Riposo 3-5 min. ×5.',
    note: 'Base: ripetizioni da 1 min. Avanzata: 10 ripetizioni.',
  },
  {
    id: 'hic6',
    numero: 6,
    nome: 'KB Circuit',
    emoji: '🔔',
    descrizione: 'Snatch 1 min + Corda 1 min + Snatch 30 sec + Corda 30 sec. Riposo 2-3 min. ×5 round.',
    note: 'Base: 3 round. Avanzata: 1 min per ogni movimento, 5 round.',
  },
  {
    id: 'hic7',
    numero: 7,
    nome: 'Black on Oxygen (BOO)',
    emoji: '🖤',
    descrizione: 'KB Swings 60 sec (o 30 reps) + Corsa 800m. Riposo 2-3 min. ×5 round.',
    note: 'Base: 3 round. Avanzata: KB più pesante o swings 2 min.',
  },
  {
    id: 'hic8',
    numero: 8,
    nome: 'BOO II',
    emoji: '🖤🖤',
    descrizione: '10 Burpees + 800m + 5 Burpees + 400m (max sforzo). Riposo 2-3 min. ×3 round.',
    note: 'Base: 5 Burpees + 400m + 5 Burpees + 400m ×2. Avanzata: 20+800m+10+400m ×3-5.',
  },
  {
    id: 'hic9',
    numero: 9,
    nome: 'Fobbit Intervals',
    emoji: '🏃🔔',
    descrizione: 'Tapis 2 min + KB Swings×20 + Tapis 2 min + KB Snatch×10/braccio. Ripetere per 20 minuti.',
    note: 'Base: 10 swings, 5 snatch, 15 min. Avanzata: KB più pesanti, 30 min.',
  },
  {
    id: 'hic10',
    numero: 10,
    nome: 'Short Hills',
    emoji: '⛰️',
    descrizione: 'Sprint in salita (10-15 sec). Riposo 30-60 sec (camminata di ritorno). ×10 ripetizioni.',
    note: 'Base: 5 ripetizioni. Avanzata: 15-20 reps, giubbotto 4.5-9 kg.',
  },
];

// ── Cluster SE suggeriti ──────────────────────────────────────────────────────
export const CLUSTER_SE_SUGGERITI = {
  bodyweight: {
    nome: 'Corpo libero',
    esercizi: ['Push-up', 'Squat', 'Kipping Pull-up / Inverted Row', 'Bicycle Crunch', 'Dip', 'Back Extension'],
    note: 'Per rendere più impegnativo: giubbotto zavorrato +4-5 kg.',
  },
  barbell: {
    nome: 'Bilanciere',
    esercizi: ['Push Press', 'Front Squat', 'Rematore', 'Panca / Floor Press', 'Scrollate', 'Stacco Rumeno'],
    note: 'Stesso bilanciere per tutto il circuito. Carico 15-30% 1RM.',
  },
  kettlebell: {
    nome: 'Kettlebell',
    esercizi: ['Swing', 'Goblet Squat', 'Renegade Row', 'Single Arm Floor Press', 'KB Deadlift'],
    note: 'Per esercizi unilaterali: reps divise per lato.',
  },
  dumbbell: {
    nome: 'Manubri',
    esercizi: ['Bench / Floor Press', 'Affondi', 'Rematore', 'Push Press', 'Squat', 'Lying Leg Raise'],
    note: 'Carico 15-30% 1RM. Esercizi unilaterali: reps divise per lato.',
  },
  mixed: {
    nome: 'Misto',
    esercizi: [],
    note: 'Combina liberamente esercizi da diverse categorie.',
  },
};

// ── Cluster Fighter suggeriti (dal libro) ────────────────────────────────────
export const CLUSTER_FIGHTER_SUGGERITI = [
  ['Panca', 'Stacco', 'Squat'],
  ['Panca', 'Stacco', 'Squat', 'Trazioni'],
  ['Panca', 'Squat', 'Trazioni zavorrate', 'Rematore'],
  ['Panca', 'Squat', 'Trazioni zavorrate'],
  ['Panca', 'Squat', 'Rematore'],
  ['OHP (Lento avanti)', 'Stacco', 'Squat', 'Trazioni'],
  ['Power Clean', 'Squat', 'Panca'],
  ['Squat', 'Panca'],
  ['Stacco', 'Panca'],
  ['OHP (Lento avanti)', 'Squat'],
  ['Stacco', 'OHP (Lento avanti)'],
];

