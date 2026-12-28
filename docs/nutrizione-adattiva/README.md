# Sistema di adattamento nutrizionale — progetto tecnico

Stima dinamica del dispendio energetico e adattamento automatico di calorie e
macronutrienti a partire dai dati reali dell'utente.

Il documento è autoconclusivo: modello dei dati, matematica, pipeline, API,
database, eventi, scheduler, edge case, validazioni e codice di riferimento in
TypeScript e Dart. I numeri riportati nella sezione 24 non sono stime a
tavolino: vengono dall'esecuzione di [`simulazione.mjs`](simulazione.mjs).

---

## Indice

1. [Sintesi e decisioni chiave](#1-sintesi-e-decisioni-chiave)
2. [Cosa è osservabile e cosa no](#2-cosa-è-osservabile-e-cosa-no)
3. [Data model](#3-data-model)
4. [L'algoritmo: modello a stati](#4-lalgoritmo-modello-a-stati)
5. [Trend weight](#5-trend-weight)
6. [Robustezza e outlier](#6-robustezza-e-outlier)
7. [NEAT e scomposizione del dispendio](#7-neat-e-scomposizione-del-dispendio)
8. [Riconoscimento dei regimi](#8-riconoscimento-dei-regimi)
9. [Livello di confidenza](#9-livello-di-confidenza)
10. [Controller delle calorie](#10-controller-delle-calorie)
11. [Macronutrienti](#11-macronutrienti)
12. [Personalizzazione appresa](#12-personalizzazione-appresa)
13. [Confronto degli algoritmi](#13-confronto-degli-algoritmi)
14. [Pipeline dei dati](#14-pipeline-dei-dati)
15. [Pseudocodice](#15-pseudocodice)
16. [API](#16-api)
17. [Database](#17-database)
18. [Eventi](#18-eventi)
19. [Scheduler](#19-scheduler)
20. [Edge case](#20-edge-case)
21. [Validazioni](#21-validazioni)
22. [Contratto di output](#22-contratto-di-output)
23. [Architettura software](#23-architettura-software)
24. [Validazione scientifica](#24-validazione-scientifica)
25. [Innesto su S&C](#25-innesto-su-sc)
26. [Limiti dichiarati](#26-limiti-dichiarati)

---

## 1. Sintesi e decisioni chiave

Sette decisioni reggono tutto il resto. Le anticipo perché il resto del
documento è, in sostanza, la loro conseguenza.

**1. Un unico modello a stati, non una catena di filtri.** Trend del peso,
fluttuazioni idriche e TDEE non sono tre problemi separati risolti in cascata:
sono tre stati latenti dello stesso sistema, legati dal bilancio energetico e
stimati insieme da un filtro di Kalman. Chi li separa (prima liscio il peso, poi
faccio la regressione) butta via l'informazione che li lega e propaga l'errore
del primo stadio nel secondo senza saperlo quantificare.

**2. Il glicogeno e l'acqua sono uno stato, non rumore da filtrare.** Il
compartimento fluidi `G` è una variabile del modello con dinamica propria
(ritorno alla media) e con ingressi noti: variazione dei carboidrati, sodio,
carico di allenamento. È la componente che rende il sistema capace di *ignorare*
i +1,5 kg del giorno dopo il refeed invece di scambiarli per grasso. Nella
simulazione è il singolo componente di maggior valore: toglierlo peggiora
l'errore sul TDEE del 45%.

**3. La formula tradizionale è il prior, non un ramo `if`.** Mifflin-St Jeor
entra come media a priori gaussiana con deviazione standard 260 kcal. Il
passaggio a "completamente data-driven" non è una soglia da attraversare al
giorno 21: è la varianza a posteriori che si contrae da sola man mano che i dati
arrivano. Nessun peso di miscelazione da tarare a mano, nessuno scalino visibile
all'utente. La misura mostra che il prior vale davvero: con un prior non
informativo l'errore nelle prime tre settimane è del 45% più alto.

**4. Si stima il TDEE *apparente*, e va bene così.** Ogni utente sotto-riporta
le calorie, tipicamente del 10-30%. Il sistema non può correggerlo: stima il
TDEE *coerente con quanto riportato*. Ma poiché anche il target calorico viene
espresso nelle stesse unità sfalsate, l'errore si cancella nel loop di
controllo. Chi mangia il target lo mangia con lo stesso bias con cui lo registra
e ottiene il risultato previsto. È il punto meno intuitivo di tutto il sistema e
va detto esplicitamente all'utente, non nascosto.

**5. Il rilevatore di cambio di regime è ciò che rende il sistema utile.** Un
filtro tarato per essere stabile è, per costruzione, lento; e la lentezza non è
un difetto finché il metabolismo non cambia davvero. Una CUSUM sulle innovazioni
riconosce quando l'errore di predizione smette di essere rumore bianco e apre
temporaneamente la banda del filtro. Costo: 10 kcal di MAE globale. Beneficio:
l'errore al cambio di attività scende da 124 a 72 kcal e il tempo di risposta da
15 a 5 giorni.

**6. Le covariate osservabili vanno usate, e il modello a stati le accoglie
gratis.** Un calo di attività si vede nei passi lo stesso giorno; aspettare che
si manifesti nel peso costa due settimane. Il termine `κ·(passi − riferimento)`
entra nell'equazione di bilancio come ingresso noto. È la ragione architetturale
per cui il modello a stati batte la regressione a finestra mobile: quest'ultima
non ha un posto dove metterlo.

**7. Il controller è progettato per stare fermo.** Zona morta, limite di
pendenza, contrazione proporzionale alla confidenza. Nella simulazione il 53%
delle settimane non produce alcuna modifica. Un sistema che ritocca le calorie
ogni lunedì non sta adattando: sta inseguendo il rumore, e insegna all'utente a
non fidarsi.

---

## 2. Cosa è osservabile e cosa no

La legge di conservazione su cui poggia tutto:

```
ΔEnergia_immagazzinata = Intake − Dispendio
```

Su una finestra di N giorni, esprimendo l'energia immagazzinata come massa per
densità energetica del tessuto ρ:

```
TDEE = Intake_medio − (Δpeso_tendenziale × ρ) / N
```

Questa è l'unica equazione veramente necessaria. Tutto il resto del documento
esiste per rispondere a tre domande che essa lascia aperte:

| Domanda | Sezione |
|---|---|
| Come si ottiene `Δpeso_tendenziale` senza farsi ingannare da acqua e glicogeno? | 4, 5, 6 |
| Quanto vale `ρ`, e come cambia? | 4.3 |
| Cosa si fa del risultato senza destabilizzare l'utente? | 10, 11 |

### Gerarchia dell'osservabilità

Non tutte le grandezze richieste hanno lo stesso statuto epistemico, e mescolarle
è il modo più rapido per costruire un sistema che mente con sicurezza.

| Grandezza | Statuto | Errore atteso |
|---|---|---|
| Peso tendenziale | **osservabile**, stimato bene | ±0,3 kg |
| TDEE apparente | **osservabile** dal bilancio | ±100 kcal (4%) |
| TDEE reale | non osservabile senza acqua doppiamente marcata | ±10-30% (bias di reporting) |
| NEAT | **derivato** per differenza, non misurato | ±200-300 kcal |
| Adattamento metabolico | **derivato** da un modello di riferimento | ±150 kcal |
| Massa grassa | osservabile solo con strumenti dedicati | ±5 punti percentuali |

Il sistema restituisce tutte queste grandezze, ma la confidenza dichiarata deve
riflettere la riga della tabella, non essere un numero unico spalmato su tutto.
NEAT e adattamento vanno presentati come *scomposizioni plausibili*, non come
misure.

---

## 3. Data model

### 3.1 Ingressi grezzi

```ts
type UserId = string;
type LocalDate = string;   // 'YYYY-MM-DD' nel fuso dell'utente, mai UTC

interface WeightMeasurement {
  userId: UserId;
  date: LocalDate;
  measuredAt: string;        // ISO 8601 con offset
  kg: number;
  source: 'manual' | 'smart_scale' | 'health_kit' | 'google_fit';
  bodyFatPct?: number;       // se la bilancia lo fornisce (impedenziometria)
}

interface NutritionLog {
  userId: UserId;
  date: LocalDate;
  kcal: number;
  proteinG: number;
  fatG: number;
  carbG: number;
  fiberG?: number;
  sodiumMg?: number;         // guida il compartimento fluidi
  completeness: 'complete' | 'partial' | 'missing';
  entriesCount: number;      // 1 sola voce in un giorno = quasi certamente parziale
}

interface ActivityDay {
  userId: UserId;
  date: LocalDate;
  steps?: number;
  activeKcalDevice?: number;   // dal wearable — usare con cautela, vedi §20
  restingHr?: number;
  hrvMs?: number;
  sleepMinutes?: number;
  sleepEfficiency?: number;
}

interface WorkoutSession {
  userId: UserId;
  date: LocalDate;
  kind: 'strength' | 'conditioning' | 'cardio' | 'sport';
  durationMin: number;
  volumeLoadKg?: number;      // serie × ripetizioni × carico
  avgHr?: number;
  rpe?: number;
  met?: number;               // se assente si deriva da kind + intensità
}

interface BodyComposition {          // opzionale, a bassa frequenza
  userId: UserId;
  date: LocalDate;
  method: 'dexa' | 'bodpod' | 'caliper' | 'bia' | 'tape_rfm';
  fatMassKg?: number;
  leanMassKg?: number;
  bodyFatPct?: number;
}
```

### 3.2 Profilo e obiettivo

```ts
interface UserProfile {
  userId: UserId;
  birthDate: LocalDate;
  sex: 'M' | 'F';
  heightCm: number;
  timezone: string;              // 'Europe/Rome'
  trainingExperience: 'novice' | 'intermediate' | 'advanced';
  medicalFlags: string[];        // 'pregnancy' | 'thyroid' | 'ed_history' | ...
}

interface Goal {
  userId: UserId;
  kind: 'cut' | 'bulk' | 'maintain' | 'recomp';
  targetRatePctPerWeek: number;  // −0,5 = perdere lo 0,5% del peso a settimana
  targetWeightKg?: number;
  targetDate?: LocalDate;
  minCalories?: number;          // pavimento scelto dall'utente, mai sotto quello di sicurezza
  proteinPolicy: 'standard' | 'high' | 'custom';
  updatedAt: string;
}
```

### 3.3 Griglia giornaliera (l'unità di lavoro dell'algoritmo)

Tutto viene proiettato su una griglia a passo giornaliero, **senza buchi**: i
giorni mancanti esistono come record con campi nulli. È la struttura che rende
il filtro corretto in presenza di dati mancanti, e rende la ricostruzione
deterministica.

```ts
interface DailyFrame {
  date: LocalDate;
  dayIndex: number;              // giorni dall'inizio della serie
  weightKg: number | null;
  intakeKcal: number | null;
  intakeImputed: boolean;
  proteinG: number | null;
  carbG: number | null;
  fatG: number | null;
  sodiumMg: number | null;
  steps: number | null;
  trainingLoad: number;          // 0 se riposo — mai null, è una somma
  sleepMinutes: number | null;
  flags: DataFlag[];             // 'weight_outlier' | 'intake_suspicious' | ...
}
```

### 3.4 Stato del modello (persistito)

```ts
interface ModelState {
  userId: UserId;
  version: number;               // versione dello schema del filtro
  asOfDate: LocalDate;
  x: [number, number, number];   // [L, G, E] — massa tissutale, fluidi, dispendio
  P: number[][];                 // 3×3, covarianza a posteriori
  cusumPos: number;
  cusumNeg: number;
  boostDaysLeft: number;
  fatMassKg: number;             // massa grassa stimata, guida ρ
  stepsRef: number | null;
  kappaKcalPerStep: number;      // appreso, vedi §12
  betaCarbKgPerG: number;        // appreso
  balanceEwma: number;
  intakeEwma: number;
  updatedAt: string;
}
```

Lo stato è **serializzabile e piccolo** (< 1 KB): sta in una colonna `jsonb`, o
in `localStorage` in un'app locale. Ma non è la fonte di verità — i dati grezzi
lo sono. Lo stato è una cache ricostruibile per replay, e questo è ciò che rende
possibile correggere il passato (§14.3).

---

## 4. L'algoritmo: modello a stati

### 4.1 Il modello

Stato latente a tre componenti, passo giornaliero:

```
x[t] = [ L[t], G[t], E[t] ]ᵀ

L = massa tissutale "vera"    (kg)  — cambia solo per bilancio energetico
G = compartimento fluidi       (kg)  — glicogeno, acqua, contenuto intestinale
E = dispendio a attività di riferimento (kcal/giorno)
```

Equazioni di transizione:

```
L[t] = L[t−1] + ( I[t−1] − E[t−1] − κ·(passi[t−1] − passi_rif) ) / ρ[t]  + w_L
G[t] = φ·G[t−1] + β_c·(C[t] − C̄) + β_na·(Na[t] − N̄a) + β_tl·TL[t]       + w_G
E[t] = E[t−1]                                                            + w_E
```

Osservazione — la bilancia legge la somma di tessuto e fluidi:

```
y[t] = L[t] + G[t] + v[t]
```

In forma matriciale, con `ρ` e i passi noti al tempo `t−1`:

```
       ⎡ 1   0   −1/ρ ⎤          ⎡ (I − κ·Δpassi)/ρ ⎤
F  =   ⎢ 0   φ    0   ⎥     u =  ⎢ β_c·ΔC + β_na·ΔNa ⎥     H = [1  1  0]
       ⎣ 0   0    1   ⎦          ⎣        0          ⎦

Q  = diag(q_L, q_G, q_E)         R = σ_y²
```

Il ciclo è il filtro di Kalman standard:

```
predizione:   x⁻ = F·x + u                    P⁻ = F·P·Fᵀ + Q
innovazione:  ν  = y − H·x⁻                   S  = H·P⁻·Hᵀ + R
guadagno:     K  = P⁻·Hᵀ / S
correzione:   x  = x⁻ + K·ν                   P  = (I − K·H)·P⁻
```

Se la pesata manca si esegue **solo la predizione**: `P` cresce, e la prima
misura successiva riceve automaticamente un guadagno più alto. È il meccanismo
che soddisfa il requisito "recuperi rapidamente dati mancanti" senza una sola
riga di logica dedicata.

### 4.2 Parametri di rumore

Valori tarati per ricerca a griglia su coorti simulate (§24), da intendersi come
punto di partenza da adattare per utente (§12.4):

| Parametro | Valore | Significato |
|---|---|---|
| `σ_L` | 0,05 kg/giorno | incertezza sul bilancio: assorbe l'errore di riporto delle calorie |
| `σ_G` | 0,20 kg/giorno | ampiezza delle escursioni idriche non spiegate |
| `σ_E` | 9 kcal/giorno | deriva del metabolismo — 9·√30 ≈ 49 kcal al mese |
| `σ_y` | 0,13 kg | rumore di misura della bilancia |
| `φ` | 0,70 | emivita del compartimento fluidi ≈ 2 giorni |
| `σ_E0` | 260 kcal | incertezza della formula predittiva iniziale |

`σ_L` merita una nota. Sembra enorme (0,05 kg/giorno ≈ 270 kcal), ma non
rappresenta rumore biologico: rappresenta l'**incertezza sull'ingresso**. Le
calorie riportate hanno un errore giornaliero di 150-250 kcal, e in un filtro di
Kalman l'incertezza sul controllo va sommata a `Q`. Formalmente:

```
q_L = σ_tessuto² + (σ_intake / ρ)²  +  (σ_passi·κ / ρ)²
```

Chi imposta `σ_L` piccolo perché "la massa magra non cambia di 50 g al giorno"
costruisce un filtro troppo sicuro di sé, che attribuisce a `E` ogni scostamento
e produce un TDEE che oscilla di 300 kcal a settimana.

### 4.3 La densità energetica ρ

`ρ` è il cambio fra kcal e kg, e un errore qui si traduce in bias sul TDEE
proporzionale alla velocità di variazione del peso. A −0,5 kg/settimana un errore
del 20% su ρ produce ~110 kcal/giorno di bias: non trascurabile.

Non è una costante. Dipende da **quanto tessuto della variazione è grasso**,
che secondo la relazione di Forbes dipende dalla massa grassa di partenza:

```
p_grasso = FM / (FM + 10,4)
ρ = p_grasso · 7700 + (1 − p_grasso) · 1800        [kcal/kg]
```

e dipende dalla **direzione** del bilancio: in surplus con allenamento contro
resistenza la quota magra è maggiore, quindi ρ è più basso. La transizione fra i
due regimi va fatta in modo continuo, non con un `if`, per non creare
discontinuità al cambio di segno:

```
w_surplus = σ( bilancio_levigato / 150 )              [sigmoide]
ρ = (1 − w_surplus)·ρ_deficit + w_surplus·ρ_surplus
ρ_surplus usa  p_grasso' = max(0,30 ,  0,8 · p_grasso)
ρ ∈ [4000, 7700]                                       [saturazione di sicurezza]
```

Questo non è un dettaglio cosmetico: nella simulazione, usare sempre ρ del
deficit produceva −139 kcal di bias sistematico durante la fase di surplus.
Correggendo la direzione il bias è sceso a −69.

La massa grassa che alimenta la formula va **propagata**, non assunta costante:
a ogni passo `FM += p_grasso · ΔL`. Assumere una percentuale di grasso fissa fa
derivare ρ man mano che il peso cambia, proprio nella fase in cui serve preciso.

### 4.4 Perché tre stati e non due

La tentazione è modellare `[livello, pendenza]` come in un local linear trend
classico e ricavare il TDEE dalla pendenza. Non funziona bene per due ragioni.

La prima: la pendenza del peso e il TDEE non sono la stessa cosa: sono legati
dall'intake, che è **noto**. Mettere `E` nello stato invece della pendenza
significa che il filtro sfrutta l'informazione dell'intake, invece di ricavare
una pendenza e poi combinarla a mano.

La seconda, più importante: `L` e `G` hanno dinamiche completamente diverse — una
integra, l'altra torna alla media — e sono proprio le dinamiche a renderle
distinguibili da una singola serie di osservazioni. Un modello a due stati deve
scegliere: o è lento (e ignora le escursioni idriche ma anche i cambi reali) o è
veloce (e le insegue). Con tre stati non deve scegliere.

---

## 5. Trend weight

Il peso tendenziale che si mostra all'utente **è lo stato `L`** del filtro, non
una media mobile calcolata a parte. Questo garantisce che il numero visualizzato
e il numero usato per la stima energetica siano lo stesso numero — sorgente
frequente di incoerenze visibili ("il grafico scende ma le calorie non cambiano").

I quattro requisiti richiesti, e come emergono:

| Requisito | Meccanismo |
|---|---|
| stabile | `σ_L` piccolo rispetto a `σ_y`: il guadagno di Kalman a regime è basso |
| reagisce lentamente | il guadagno è ~0,10-0,15 a regime, equivalente a una EMA a 14 giorni |
| ignora gli spike | update robusto (§6): l'influenza di un'osservazione è limitata |
| recupera dopo i buchi | `P` cresce durante le predizioni cieche → guadagno alto al rientro |

L'ultimo punto è quello che le medie mobili sbagliano. Una EMA con α fisso,
dopo dieci giorni di silenzio, tratta la prima nuova pesata come una qualsiasi:
la incorpora al 12% e resta indietro per settimane. Il filtro, avendo `P`
cresciuta, la incorpora al 60-70% e si riallinea in due o tre misure. **Il
guadagno adattivo non è una raffinatezza: è la differenza fra un trend che
sopravvive a una vacanza e uno che no.**

Misura (§24): MAE del trend contro la massa tissutale vera **0,280 kg** contro
**0,521 kg** della EMA con clipping. Quasi il doppio della precisione, sugli
stessi dati.

### Presentazione: filtrato o levigato?

Per il **grafico storico** si usa lo smoother di Rauch-Tung-Striebel a intervallo
fisso: ripassando all'indietro si ottiene una curva più regolare e più accurata
nel passato. Per le **decisioni** si usa il valore filtrato causale: usare lo
smoother per decidere significa usare informazione futura, e in produzione quel
futuro non c'è. Tenere le due cose distinte evita di ingannarsi in backtest —
è l'errore più comune nella validazione di questi sistemi.

---

## 6. Robustezza e outlier

Le pesate anomale sono la norma, non l'eccezione: bilancia diversa, vestiti,
disidratazione, sale, errore di digitazione, unità sbagliate.

### Update robusto invece di cancellazione

Non si scartano i dati: si **limita la loro influenza**. Dall'innovazione
standardizzata `z = ν/√S`:

```
|z| ≤ c          →  update normale                     (c = 2,5)
c < |z| ≤ c_rej  →  R_eff = R · (|z|/c)²               (stile Huber)
|z| > c_rej      →  nessun update, si registra un'anomalia   (c_rej = 6)
```

Il gonfiaggio di `R` riduce il guadagno esattamente nella proporzione che rende
l'influenza dell'osservazione limitata (bounded influence). È preferibile al
clipping del valore perché non introduce bias sistematico quando gli outlier
sono unilaterali — e nel peso lo sono quasi sempre, verso l'alto.

`c_rej = 6` è deliberatamente permissivo: un vero cambio fisiologico rapido
(malattia, carico di creatina, ciclo mestruale) non deve essere scartato, deve
essere *rallentato*. Lo scarto vero è riservato agli errori grossolani.

### Cosa fa e cosa non fa

Nella simulazione l'update robusto vale poco: MAE 98 con, 101 senza. La ragione
è istruttiva — **il compartimento `G` sta già facendo gran parte del lavoro**:
uno spike idrico viene assorbito dallo stato veloce e restituito nei giorni
successivi, invece di contaminare `L`. La robustezza serve per gli errori che `G`
non può spiegare (unità sbagliate, pesata di un'altra persona), che sono rari ma
catastrofici. Vale come assicurazione, non come motore di precisione.

Confronto onesto: togliere `G` costa il **45% di MAE** (98 → 142). È il
componente che va difeso per primo se si deve semplificare.

### Rilevatore di cambio di regime (CUSUM)

Un filtro robusto e lento non distingue un outlier da un cambiamento vero che
inizia. La CUSUM bilaterale sulle innovazioni standardizzate lo fa, perché
guarda la *persistenza del segno* invece dell'ampiezza:

```
s⁺ = max(0, s⁺ + clip(z, ±3) − k)          k = 0,30    (banda morta)
s⁻ = max(0, s⁻ − clip(z, ±3) − k)
se s⁺ > h  oppure  s⁻ > h:                 h = 3,0
    q_E ← q_E · 30   per i prossimi 7 giorni
    s⁺ = s⁻ = 0
    emetti evento regime.change_detected
```

Aprire la banda di `E` per una settimana permette al filtro di riallinearsi in
giorni invece che in settimane. Il compromesso misurato:

| | MAE globale | bias al gradino | risposta |
|---|---|---|---|
| con CUSUM | 98 kcal | +72 kcal | 5,2 giorni |
| senza CUSUM | **88 kcal** | +124 kcal | ~13 giorni |

Senza CUSUM il MAE globale è *migliore*. È il compromesso classico
bias/varianza, e la scelta dipende da quanti cambi di regime contiene la vita
reale rispetto alla simulazione — che ne conteneva uno solo in 180 giorni. Nella
realtà (stagioni, infortuni, viaggi, cambi di lavoro, blocchi di allenamento) ce
ne sono molti di più, e la reattività vale più dei 10 kcal di MAE. **La
raccomandazione è tenere la CUSUM, con soglia conservativa `h = 3` e boost
limitato a 7 giorni.**

---

## 7. NEAT e scomposizione del dispendio

Il filtro stima `E`, il totale. La scomposizione serve per spiegare all'utente
*perché* il numero è cambiato, e per riconoscere i regimi (§8).

```
E = BMR + TEF + EAT + NEAT
```

**BMR** — Katch-McArdle se la massa magra è nota (più accurata nei soggetti
allenati, perché usa la massa magra invece del peso totale), Mifflin-St Jeor
altrimenti:

```
BMR = 370 + 21,6 · FFM                              [Katch-McArdle]
BMR = 10·kg + 6,25·cm − 5·età + (5 | −161)          [Mifflin-St Jeor]
```

**TEF** — effetto termico, pesato per macronutriente invece del solito 10%:

```
TEF = 0,25·kcal_prot + 0,08·kcal_carb + 0,02·kcal_gras
```

**EAT** — dispendio dell'allenamento, da MET o da frequenza cardiaca:

```
EAT = MET · 3,5 · kg / 200 · minuti
```

**NEAT** — per differenza, ed è qui che va detta la verità: assorbe *tutti* gli
errori degli altri tre termini più il bias di riporto delle calorie. Il valore
puntuale ha una barra d'errore di ±250 kcal.

```
NEAT = max(100, E − BMR − TEF − EAT)
```

### Rendere il NEAT informativo

Il numero assoluto è debole, la **variazione** è utile. Si separa la parte
spiegata dai passi da quella residua, con regressione robusta pesata
esponenzialmente su finestra di 60 giorni:

```
NEAT[t] ≈ a + b · passi[t]
```

- `b̂` (kcal/passo, tipicamente 0,04-0,05 a 80 kg) è il coefficiente `κ` usato
  come covariata nel filtro. Si chiude il cerchio: il filtro produce `E`, la
  scomposizione stima `κ`, `κ` rientra nel filtro (§12.1).
- `â` è il NEAT non locomotorio — postura, gesticolazione, termoregolazione. È
  la componente che crolla per prima in un deficit prolungato ed è il marcatore
  più precoce di adattamento metabolico.

Un calo di `â` con passi costanti è un segnale diverso da un calo dei passi: il
primo è adattamento involontario, il secondo è comportamento. La distinzione
cambia la raccomandazione — nel primo caso si valuta un diet break, nel secondo
si suggerisce di muoversi di più.

---

## 8. Riconoscimento dei regimi

Si valuta settimanalmente su tre grandezze: pendenza del trend `s` (%peso/sett),
bilancio energetico medio `b` (kcal/giorno), e composizione se disponibile.

```
MAINTENANCE   |s| < 0,15  e  |b| < 100
CUT           s ≤ −0,25   e  b < −150
BULK          s ≥ +0,15   e  b > +150
RECOMP        |s| < 0,15  e  ΔFM < 0  e  ΔFFM > 0     [richiede composizione]
ACTIVITY_UP   Δpassi > +2σ persistente ≥ 5 giorni
ACTIVITY_DOWN Δpassi < −2σ persistente ≥ 5 giorni
```

**Isteresi obbligatoria**: un regime cambia solo se la condizione persiste per
due valutazioni consecutive. Senza isteresi il sistema oscilla fra CUT e
MAINTENANCE ogni settimana e ogni messaggio all'utente si contraddice.

`RECOMP` merita una precisazione onesta: senza dati di composizione corporea
**non è distinguibile** da `MAINTENANCE`. Dichiararlo comunque significa
inventare. Se mancano i dati si riporta `MAINTENANCE` con una nota.

### Adattamento metabolico

Si definisce come scarto fra il dispendio osservato e quello **atteso alla massa
e all'attività correnti**:

```
E_atteso[t] = BMR(FFM[t]) + TEF[t] + EAT[t] + NEAT_baseline · (passi[t]/passi_baseline)
adattamento% = 100 · (E_atteso − Ê) / E_atteso
```

Si dichiara adattamento solo se lo scarto supera `2σ_E` e persiste ≥ 3 settimane.
Valori tipici in deficit prolungato: 5-15%. Sopra il 20% il sospetto più probabile
non è il metabolismo, è la deriva del riporto calorico (§20) — e il sistema deve
dirlo, non assecondare la spiegazione più lusinghiera.

---

## 9. Livello di confidenza

Cinque componenti in [0,1], combinate con **media geometrica pesata**. La scelta
è deliberata: con la media aritmetica, quattro componenti buone mascherano una
disastrosa (zero pesate negli ultimi 14 giorni resterebbe "confidenza 78%"). Con
la geometrica, un componente vicino a zero trascina giù il totale, che è
esattamente la semantica corretta.

```
C_precisione = clamp01( 1 − (σ_E − 40) / 210 )                    peso 0,35
C_pesate     = clamp01( giorni_con_pesata_su_21 / 0,70 )          peso 0,20
C_intake     = clamp01( giorni_con_intake_su_14 / 0,80 )          peso 0,25
C_aderenza   = 1 − clamp01( MAD(z) / 2 )                          peso 0,10
C_storia     = clamp01( giorni_totali / 28 )                      peso 0,10

confidence = 100 · Π Cᵢ^wᵢ
```

Vincoli rigidi che scavalcano il calcolo:

- copertura intake < 50% negli ultimi 14 giorni → confidenza ≤ 35, **nessuna
  modifica** al target salvo quelle di sicurezza
- nessuna pesata da > 10 giorni → confidenza ≤ 25
- < 14 giorni di storia → confidenza ≤ 50, si dichiara "stima basata sulla formula"

### Il numero va calibrato, non solo calcolato

Nella simulazione l'intervallo al 95% dichiarato dal filtro copre in realtà il
**91,5%** dei casi. Il filtro è leggermente troppo sicuro di sé — è normale, la
varianza a posteriori di un Kalman assume che il modello sia corretto, e non lo è
mai del tutto.

La correzione è empirica: si misura la copertura reale su una coorte di
validazione e si applica un fattore di inflazione a `σ_E` finché la copertura
nominale e quella osservata coincidono. **Una confidenza non calibrata è peggio
di nessuna confidenza**, perché l'utente vi costruisce sopra decisioni.

---

## 10. Controller delle calorie

Gira una volta a settimana, nel giorno scelto dall'utente.

```
1.  Ê, σ_E  ← media degli ultimi 7 giorni filtrati
2.  b_req   = tasso_obiettivo · peso_trend · ρ / 7          [kcal/giorno]
3.  T_raw   = Ê + b_req
4.  Δ_raw   = T_raw − T_precedente

5.  contrazione per confidenza:
        Δ = Δ_raw · (0,30 + 0,70 · confidenza)

6.  zona morta:
        se |Δ| < max(60 kcal, 2,5% · T_precedente)  →  Δ = 0

7.  limite di pendenza:
        Δ = clamp(Δ, ±min(200 kcal, 8% · T_precedente))
        e cumulativamente  ±400 kcal su 4 settimane

8.  pavimenti di sicurezza:
        T ≥ max(BMR · 1,10 ,  25 kcal/kg (M) | 22 kcal/kg (F))
        T ≤ Ê + 700                                        [tetto in surplus]

9.  isteresi:
        ≥ 7 giorni dall'ultima modifica
        se il regime è appena cambiato, si aspetta una valutazione in più
```

I quattro meccanismi dei passi 5-8 rispondono direttamente al requisito "non
modificare aggressivamente le calorie", e si comportano diversamente:

- la **contrazione** rende il sistema prudente quando *sa* di non sapere
- la **zona morta** elimina il ritocco insignificante — è ciò che produce il 53%
  di settimane senza modifiche
- il **limite di pendenza** protegge dagli errori grossolani della stima
- i **pavimenti** proteggono l'utente dal proprio obiettivo

### Perché non un PID

La tentazione è un controllore proporzionale-integrale sull'errore di traiettoria
del peso. È ridondante e dannoso: **il filtro sta già facendo l'integrazione**.
Ogni scostamento persistente fra peso previsto e osservato viene assorbito da `E`
e si ripresenta al passo 3 come feedforward. Aggiungere un termine integrale
esterno significa due integratori in serie sullo stesso segnale: sovraelongazione
e oscillazione garantite.

Un piccolo termine proporzionale sull'errore di traiettoria (`k_p ≈ 0,3`, attivo
solo dopo due settimane consecutive di scostamento > 1 kg) è difendibile quando
l'utente ha una scadenza rigida. Va tenuto **disattivato per default** e va
capito che serve a correggere la *non aderenza*, non la stima.

Stabilità misurata: |Δ| medio **54 kcal/settimana**, massimo 199 (il limite di
pendenza morde), **53% di settimane senza alcuna modifica**.

---

## 11. Macronutrienti

Ordine di assegnazione: prima le proteine, poi i grassi, i carboidrati prendono
quello che resta. Non è arbitrario — riflette la gerarchia delle evidenze su cosa
conta in un deficit.

```
massa di riferimento M_ref = FFM se nota, altrimenti peso · (1 − BF_stimato)

proteine   cut        2,2 – 2,6 g/kg M_ref
           maintain   2,0 – 2,2
           bulk       1,8 – 2,0
           tetto: 40% delle kcal

grassi     max(0,6 g/kg peso , 20% kcal)
           pavimento assoluto 0,5 g/kg — sotto, l'assetto ormonale ne risente
           tetto 40% kcal

carboidrati  resto
             se il resto < 2 g/kg nei giorni di allenamento intenso,
             si riducono prima i grassi verso il loro pavimento
```

### La regola che rende il piano stabile

**Quando le calorie cambiano, proteine e grassi restano fissi in grammi e il
delta va tutto sui carboidrati.** L'utente vede cambiare un solo numero invece di
tre, il piano resta riconoscibile, e i carboidrati sono effettivamente il
macronutriente giusto su cui muoversi (è la riserva energetica flessibile). Solo
se un vincolo viene violato si ricalcola tutto.

### Periodizzazione settimanale (opzionale)

Distribuzione dei carboidrati sul carico di allenamento, a totale settimanale e
proteine/grassi invariati:

```
carbo[i] = carbo_medi · (1 + λ · (TL[i]/TL_medio − 1))      λ = 0,25
```

Ha un effetto marginale sulla composizione corporea e un effetto reale sulla
qualità delle sedute e sull'aderenza. Va presentata per quello che è.

---

## 12. Personalizzazione appresa

Quattro parametri passano da valori di popolazione a valori individuali. Tutti
con lo stesso schema: **prior di popolazione + contrazione verso il dato
individuale proporzionale alla quantità di dati** (stimatore di James-Stein).
Nessuno dei quattro può muoversi liberamente: ognuno ha un intervallo
fisiologico oltre il quale viene saturato e segnalato.

### 12.1 Risposta ai carboidrati (β_c)

Regressione robusta di `G` stimato sulla variazione di carboidrati, finestra 90
giorni. Prior 0,0015 kg/g, intervallo [0,0005, 0,004].

Utilità concreta: dopo un refeed il sistema sa *quanto* del +1,8 kg è acqua e
glicogeno, e mostra all'utente un trend che non si è mosso invece di un allarme.

### 12.2 Coefficiente dei passi (κ)

Dalla regressione NEAT/passi (§7). Prior `0,00055 · peso_kg` kcal/passo (≈ 0,044
a 80 kg), intervallo [0,02, 0,08].

Nella simulazione il prior era volutamente sbagliato del 14% e il sistema ha
comunque tratto vantaggio dalla covariata: **risposta al cambio di attività 5,2
giorni contro 7,1 senza passi e 14,8 con la regressione a finestra mobile**.
Un κ approssimativo è enormemente meglio di nessun κ.

### 12.3 Densità energetica del tessuto (ρ)

Quando esistono ≥ 2 misure di composizione a ≥ 60 giorni di distanza, si stima
la partizione reale `ΔFM/ΔW` dell'utente e la si contrae verso Forbes. Migliora
la stima proprio nei soggetti su cui Forbes sbaglia di più: molto magri e molto
allenati.

### 12.4 Rumore di processo per utente (σ_E, σ_G)

Chi ha un peso molto rumoroso (ciclo mestruale, lavoro con turni, dieta molto
variabile) ha bisogno di un `σ_G` più grande. Stima adattiva dalla MAD delle
innovazioni su finestra mobile:

```
σ̂_y_eff = 1,4826 · MAD(ν)
se σ̂_y_eff² > S_atteso:  σ_G ← σ_G · min(1,5, √(σ̂²/S_atteso))
```

Aggiornamento mensile, variazione massima ±30% per volta.

### 12.5 Dispendio per blocco di allenamento

Si mantiene un `E` medio stimato per ciascun blocco (ipertrofia, forza,
condizionamento, scarico). All'inizio di un blocco già visto, il valore storico
entra come prior sul salto di `E` — il sistema anticipa invece di inseguire.
Richiede ≥ 2 esposizioni al blocco per essere attivato.

---

## 13. Confronto degli algoritmi

| Algoritmo | Dove nel sistema | Vantaggi | Svantaggi | Verdetto |
|---|---|---|---|---|
| **EMA / EWMA** | fallback, riferimenti (passi, intake) | O(1), un solo parametro, spiegabile, nessun fallimento numerico | ritardo fisso, nessuna incertezza, gestisce male i buchi, nessuna pendenza | **fallback**: usato quando lo stato è corrotto o i dati sono < 7 giorni |
| **Filtro di Kalman** | motore centrale | stima congiunta livello/fluidi/TDEE, dati mancanti nativi, guadagno adattivo, incertezza in uscita, estensibile con covariate | richiede taratura di Q/R, sensibile alla cattiva specificazione, non robusto di suo, più difficile da debuggare | **scelto** — le prime tre proprietà non sono replicabili altrimenti |
| **Bayesian updating** | cold start, personalizzazione | gestisce il prior da formula in modo naturale, contrazione gerarchica popolazione→utente, confidenza interpretabile | prior da scegliere, Bayes completo (MCMC) improponibile su dispositivo | **adottato in forma gaussiana** — il Kalman *è* l'aggiornamento bayesiano coniugato |
| **Rolling window regression** | baseline di confronto, spiegazione all'utente | trasparente, facile da validare a mano, robusto se con regressione mediana | effetti di bordo (un outlier che esce dalla finestra fa saltare la stima), velocità di reazione fissa, non accoglie covariate, nessuna incertezza corretta (residui autocorrelati) | **usato come baseline** e come vista "calcolo verificabile" per l'utente |
| **Adaptive linear regression / RLS** | — | equivalente al Kalman nel caso lineare, economico, nessun effetto di bordo | un solo fattore di dimenticanza per tutti gli stati, meno espressivo | **superato** dal modello multi-stato |
| **Robust statistics** (Huber, MAD) | update, stima del rumore, regressioni | influenza limitata, MAD è lo stimatore di scala corretto per code pesanti | perdita di efficienza sotto gaussianità, soglie da calibrare, rischio di ignorare cambi veri | **adottato**, con soglia di scarto alta (c_rej = 6) |
| **Outlier detection** (z su innovazioni, Hampel) | ingresso e update | intercetta errori di unità e di digitazione | può mascherare cambi reali se troppo aggressivo | **adottato in forma non distruttiva**: si segnala e si pesa meno, non si cancella mai |
| **CUSUM / change-point** | banda adattiva, eventi | rileva cambi persistenti che l'ampiezza non rivela, costo computazionale nullo | falsi positivi con soglia bassa, peggiora leggermente il MAE globale | **adottato** — vedi il compromesso in §6 |
| **ML (GBM, GP, reti)** | estensione futura | cattura non linearità (ciclo, sonno, stagionalità) | assetato di dati per singolo utente, opaco, difficile da rendere sicuro | **rinviato**, con l'architettura predisposta (§23.4) |

### La regola che sta dietro alla tabella

I metodi statistici classici sono migliori quando il segnale è debole e i dati
sono pochi — che è esattamente la situazione di ogni utente nuovo, per sempre.
Un modello a stati con la fisica giusta dentro estrae più informazione da 30
giorni di dati di quanta ne estragga un modello flessibile da 300. L'apprendimento
automatico entra dove la fisica non arriva: le non linearità individuali. Non al
posto della fisica.

---

## 14. Pipeline dei dati

```
   ingestione            normalizzazione         validazione
 ┌──────────────┐      ┌──────────────────┐    ┌──────────────┐
 │ manuale      │      │ unità → kg/kcal  │    │ intervalli   │
 │ wearable     │─────▶│ fuso → data loc. │───▶│ coerenza     │
 │ bilancia     │      │ dedup per fonte  │    │ Δ plausibile │
 │ import       │      │ precedenze       │    │ macro↔kcal   │
 └──────────────┘      └──────────────────┘    └──────┬───────┘
                                                      │
        ┌─────────────────────────────────────────────┘
        ▼
 ┌──────────────┐     ┌──────────────┐     ┌──────────────────┐
 │ griglia      │     │ filtro a     │     │ derivazioni      │
 │ giornaliera  │────▶│ stati        │────▶│ NEAT, regime,    │
 │ (no buchi)   │     │ (§4)         │     │ confidenza (§7-9)│
 └──────────────┘     └──────────────┘     └────────┬─────────┘
                             │                      │
                    stato persistito                ▼
                                            ┌──────────────────┐
                                            │ controller       │
                                            │ settimanale (§10)│
                                            └────────┬─────────┘
                                                     ▼
                                        snapshot + eventi + notifica
```

### 14.1 Precedenze delle sorgenti

Con più fonti per la stessa grandezza serve una regola deterministica, non
"l'ultima che arriva":

```
peso:    bilancia connessa > inserimento manuale > import
         più pesate nello stesso giorno → la prima dopo il risveglio,
         o la mediana se manca l'orario
passi:   una sola fonte per utente, scelta esplicitamente (mai la somma:
         telefono + orologio contano gli stessi passi due volte)
kcal attive del wearable: MAI sommate all'allenamento loggato — si sceglie
         una delle due vie e si documenta quale
```

### 14.2 Idempotenza

Ogni passo è una funzione pura dello stato precedente e degli ingressi del
giorno. Rieseguire un giorno due volte deve produrre lo stesso risultato: è ciò
che rende sicuri i retry, i replay e i job concorrenti.

### 14.3 Ricostruzione (replay)

Quando arriva un dato **in ritardo** (l'utente compila mercoledì il diario di
lunedì), non si può applicarlo allo stato corrente: violerebbe l'ordine
temporale del filtro. Si ricarica lo stato al giorno precedente a quello
modificato e si riesegue in avanti.

Per questo si conservano gli snapshot dello stato con cadenza settimanale: il
replay costa al massimo sette passi. È anche il motivo per cui lo stato non è la
fonte di verità — i dati grezzi lo sono, e lo stato è sempre rigenerabile.

---

## 15. Pseudocodice

### Passo giornaliero

```
funzione passo_giornaliero(stato, giorno, profilo):

    # ---- ingressi ----
    imputato ← giorno.intake == null
    I ← imputato ? stato.intakeEwma : giorno.intake
    se non imputato: stato.intakeEwma ← 0,85·stato.intakeEwma + 0,15·giorno.intake

    # ---- densità energetica, dipendente dalla direzione ----
    w ← sigmoide(stato.bilancioEwma / 150)
    ρ ← (1−w)·rho(stato.FM, deficit) + w·rho(stato.FM, surplus)

    # ---- covariata attività ----
    se stato.passiRif ≠ null e giorno.passi ≠ null:
        dev ← stato.κ · (giorno.passi − stato.passiRif)
    altrimenti:
        dev ← 0

    # ---- predizione ----
    F ← [[1,0,−1/ρ], [0,φ,0], [0,0,1]]
    u ← [(I − dev)/ρ,  stato.β_c·(carbo − carboEwma),  0]
    q_L ← σ_L² + (imputato ? (350/ρ)² : 0) + (passi mancanti ? (120/ρ)² : 0)
    q_E ← σ_E² · (stato.boostRimanenti > 0 ? 30 : 1)

    x ← F·stato.x + u
    P ← F·stato.P·Fᵀ + diag(q_L, σ_G², q_E)
    se stato.boostRimanenti > 0: stato.boostRimanenti −= 1

    # ---- correzione robusta ----
    se giorno.peso ≠ null:
        ν ← giorno.peso − (x.L + x.G)
        S ← H·P·Hᵀ + σ_y²
        z ← ν / √S
        se |z| ≤ 6:
            R_eff ← σ_y² · (|z| > 2,5 ? (|z|/2,5)² : 1)
            K ← P·Hᵀ / (H·P·Hᵀ + R_eff)
            x ← x + K·ν
            P ← (I − K·H)·P
            aggiorna_cusum(stato, clip(z, ±3))
        altrimenti:
            registra_anomalia(giorno, 'peso_fuori_scala')

    # ---- propagazione della massa grassa ----
    ΔL ← x.L − stato.x.L
    p ← clamp(forbes(stato.FM) · (w > 0,5 ? 0,8 : 1), 0,25, 0,95)
    stato.FM ← max(3, stato.FM + p·ΔL)
    stato.bilancioEwma ← 0,90·stato.bilancioEwma + 0,10·(I − dev − x.E)

    stato.x ← x;  stato.P ← P
    ritorna stato


funzione aggiorna_cusum(stato, z):
    stato.s⁺ ← max(0, stato.s⁺ + z − 0,30)
    stato.s⁻ ← max(0, stato.s⁻ − z − 0,30)
    se stato.s⁺ > 3,0 o stato.s⁻ > 3,0:
        stato.boostRimanenti ← 7
        stato.s⁺ ← 0;  stato.s⁻ ← 0
        emetti evento 'regime.change_detected'
```

### Revisione settimanale

```
funzione revisione_settimanale(stato, storico, obiettivo, profilo, targetPrec):

    Ê    ← media(E filtrato, ultimi 7 giorni) + κ·(passi_recenti − passiRif)
    σ_E  ← √stato.P[E][E]
    conf ← confidenza(σ_E, copertura_pesate, copertura_intake, MAD(ν), giorni)

    se conf < 35 o copertura_intake < 0,50:
        ritorna nessuna_modifica(motivo: 'dati insufficienti')

    b_req ← obiettivo.tasso · pesoTrend · ρ / 7
    Δ     ← (Ê + b_req − targetPrec) · (0,30 + 0,70·conf/100)

    se |Δ| < max(60, 0,025·targetPrec):  Δ ← 0
    Δ ← clamp(Δ, ±min(200, 0,08·targetPrec))
    Δ ← applica_limite_cumulativo(Δ, storico_4_settimane, 400)

    T ← clamp(targetPrec + Δ,  pavimento_sicurezza(profilo),  Ê + 700)
    macro ← distribuisci_macro(T, profilo, obiettivo, targetPrec)

    ritorna { T, macro, Δ, conf, regime: classifica(...), previsione: proietta(30) }
```

### Proiezione a 30 giorni

```
funzione proietta(stato, T, giorni = 30):
    W ← stato.x.L;  E ← stato.x.E
    per i in 1..giorni:
        ρ_i ← rho(FM, segno(T − E))
        ΔW  ← (T − E) / ρ_i
        W   ← W + ΔW
        FM  ← FM + forbes(FM)·ΔW
        E   ← E + 22·ΔW                          # il dispendio segue la massa
        E   ← E − adattamento_atteso(i, deficit_cumulato)

    # L'errore sul dispendio è un bias PERSISTENTE: si accumula linearmente nei
    # giorni, non con la radice. Lo scostamento dal target è invece rumore, e
    # quello sì va con la radice. Confonderli produce intervalli di ±0,2 kg a
    # un mese, cioè una precisione che nessuno possiede.
    σ_W ← √( (σ_E·giorni/ρ)²  +  (σ_aderenza·√giorni/ρ)² )
    ritorna { W, intervallo: W ± 1,28·σ_W }               # 80%
```

---

## 16. API

REST, versionata, `Content-Type: application/json`. Tutte le date sono locali
`YYYY-MM-DD`; tutti i timestamp sono ISO 8601 con offset.

### Scrittura

```http
POST /v1/users/{userId}/measurements/weight
Idempotency-Key: <uuid>

{ "date": "2026-08-03", "measuredAt": "2026-08-03T07:12:00+02:00",
  "kg": 84.3, "source": "smart_scale" }

201 Created
{ "id": "...", "accepted": true, "flags": [], "willRecomputeFrom": "2026-08-03" }
```

```http
POST /v1/users/{userId}/nutrition-logs
{ "date": "2026-08-03", "kcal": 2410, "proteinG": 185, "fatG": 70, "carbG": 245,
  "sodiumMg": 3200, "completeness": "complete", "entriesCount": 14 }
```

```http
POST /v1/users/{userId}/activity     { "date": "...", "steps": 8420, "sleepMinutes": 445 }
POST /v1/users/{userId}/workouts     { "date": "...", "kind": "strength", "durationMin": 65 }
POST /v1/users/{userId}/body-composition
PUT  /v1/users/{userId}/goal
```

Le scritture su date passate rispondono `202 Accepted` con
`willRecomputeFrom`, perché innescano un replay (§14.3).

### Lettura

```http
GET /v1/users/{userId}/nutrition/status
```

```json
{
  "asOf": "2026-08-03",
  "estimated_tdee": 2812,
  "confidence": 78,
  "recommended_calories": 2350,
  "protein": 185,
  "fat": 72,
  "carbs": 240,
  "weekly_adjustment": -50,
  "trend_weight": 84.62,
  "estimated_fat_loss_rate": 0.41,
  "estimated_neat": 612,
  "predicted_weight_30_days": 82.9,
  "diagnostics": {
    "regime": "cut",
    "regimeSince": "2026-06-15",
    "tdeeStdDev": 96,
    "predictionInterval30d": [81.7, 84.1],
    "metabolicAdaptationPct": 6.2,
    "dataCoverage": { "weight21d": 0.76, "intake14d": 0.93, "steps14d": 1.0 },
    "explanation": "Il target scende di 50 kcal: il dispendio stimato è calato
                    di circa 90 kcal dopo la riduzione dei passi delle ultime
                    due settimane.",
    "modelVersion": "kf-3s-1.2.0",
    "estimatorId": "state_space_v1"
  }
}
```

Altri endpoint:

```http
GET  /v1/users/{userId}/tdee/history?from=&to=&granularity=day|week
GET  /v1/users/{userId}/trend-weight?from=&to=      # filtrato e levigato
GET  /v1/users/{userId}/anomalies?status=open
POST /v1/users/{userId}/anomalies/{id}/acknowledge  { "verdict": "valid" | "error" }
POST /v1/users/{userId}/nutrition/recompute         { "fromDate": "..." }
GET  /v1/users/{userId}/nutrition/explain?date=     # scomposizione del calcolo
```

### Convenzioni trasversali

- `Idempotency-Key` obbligatorio su tutti i POST di misure
- `ETag` + `If-None-Match` su `status` (cambia una volta al giorno)
- errori RFC 7807 (`application/problem+json`)
- ogni risposta di stima riporta `modelVersion` ed `estimatorId`: senza,
  confrontare due esecuzioni a distanza di mesi è impossibile

---

## 17. Database

PostgreSQL. Le tabelle dei dati grezzi sono **append-only con soft delete**: la
correzione di un dato è una nuova riga, mai un `UPDATE`. È ciò che rende il
replay possibile e l'audit onesto.

```sql
CREATE TABLE weight_measurements (
  id            uuid PRIMARY KEY,
  user_id       uuid NOT NULL REFERENCES users(id),
  local_date    date NOT NULL,
  measured_at   timestamptz NOT NULL,
  kg            numeric(5,2) NOT NULL CHECK (kg BETWEEN 25 AND 400),
  source        text NOT NULL,
  body_fat_pct  numeric(4,1),
  superseded_by uuid REFERENCES weight_measurements(id),
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON weight_measurements (user_id, local_date DESC)
  WHERE superseded_by IS NULL;

CREATE TABLE nutrition_logs (
  id           uuid PRIMARY KEY,
  user_id      uuid NOT NULL,
  local_date   date NOT NULL,
  kcal         numeric(6,1) NOT NULL CHECK (kcal BETWEEN 0 AND 15000),
  protein_g    numeric(5,1), fat_g numeric(5,1), carb_g numeric(6,1),
  fiber_g      numeric(5,1), sodium_mg numeric(7,1),
  completeness text NOT NULL,
  entries_count smallint NOT NULL DEFAULT 0,
  created_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, local_date)
);

CREATE TABLE activity_days (
  user_id uuid NOT NULL, local_date date NOT NULL,
  steps integer CHECK (steps BETWEEN 0 AND 100000),
  active_kcal_device numeric(6,1),
  resting_hr smallint, hrv_ms smallint,
  sleep_minutes smallint, sleep_efficiency numeric(4,1),
  source text NOT NULL,
  PRIMARY KEY (user_id, local_date, source)
);

-- stato del filtro: una riga corrente + snapshot settimanali per il replay
CREATE TABLE model_states (
  user_id     uuid NOT NULL,
  as_of_date  date NOT NULL,
  is_snapshot boolean NOT NULL DEFAULT false,
  schema_ver  smallint NOT NULL,
  state       jsonb NOT NULL,          -- x, P, cusum, FM, kappa, ...
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, as_of_date, is_snapshot)
);

-- una riga per giorno: è la serie storica mostrata nei grafici
CREATE TABLE tdee_estimates (
  user_id uuid NOT NULL, local_date date NOT NULL,
  tdee numeric(6,1) NOT NULL,
  tdee_sd numeric(6,1) NOT NULL,
  trend_weight numeric(5,2) NOT NULL,
  trend_weight_smoothed numeric(5,2),   -- riempito a posteriori dallo smoother
  fluid_offset numeric(4,2),
  neat numeric(6,1), bmr numeric(6,1), tef numeric(6,1), eat numeric(6,1),
  confidence smallint NOT NULL,
  regime text,
  model_version text NOT NULL,
  PRIMARY KEY (user_id, local_date)
);

CREATE TABLE nutrition_targets (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL,
  effective_from date NOT NULL,
  kcal integer NOT NULL, protein_g integer NOT NULL,
  fat_g integer NOT NULL, carb_g integer NOT NULL,
  delta_kcal integer NOT NULL,
  reason text NOT NULL,               -- perché è cambiato: mostrato all'utente
  confidence smallint NOT NULL,
  superseded_at timestamptz,
  UNIQUE (user_id, effective_from)
);

CREATE TABLE anomalies (
  id uuid PRIMARY KEY, user_id uuid NOT NULL, local_date date NOT NULL,
  kind text NOT NULL,                 -- 'weight_outlier' | 'macro_mismatch' | ...
  severity text NOT NULL, payload jsonb NOT NULL,
  status text NOT NULL DEFAULT 'open',
  user_verdict text, created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE algorithm_runs (        -- audit: cosa ha girato, con quali dati
  id uuid PRIMARY KEY, user_id uuid NOT NULL,
  kind text NOT NULL,                 -- 'daily' | 'weekly' | 'replay'
  from_date date, to_date date,
  model_version text NOT NULL, estimator_id text NOT NULL,
  input_digest text NOT NULL,         -- hash degli ingressi: riproducibilità
  duration_ms integer, error text,
  created_at timestamptz NOT NULL DEFAULT now()
);
```

Note di progetto che si pagano care se ignorate:

- `local_date` è `date`, **non** `timestamptz`. Il giorno dell'utente non è un
  istante UTC. Convertire con `toISOString()` sposta la mezzanotte italiana al
  giorno prima e trasforma le finestre di 28 giorni in 29.
- `UNIQUE (user_id, local_date)` su `nutrition_logs`: una riga aggregata al
  giorno, con le singole voci in una tabella figlia. Il filtro lavora sul totale.
- `tdee_estimates` è **derivata e ricostruibile**: si può troncare e rigenerare.
- `input_digest` in `algorithm_runs` permette di rispondere alla domanda "perché
  a marzo il sistema diceva 2900?" senza congetture.

---

## 18. Eventi

Bus a consegna almeno-una-volta, ordinamento per chiave `(user_id, local_date)`,
consumatori idempotenti.

| Evento | Emesso quando | Payload essenziale | Consumatori |
|---|---|---|---|
| `weight.logged` | pesata accettata | userId, date, kg, source | griglia, rilevatore anomalie |
| `nutrition.logged` | diario salvato | userId, date, kcal, macro, completeness | griglia |
| `activity.synced` | sincronizzazione wearable | userId, dateRange, sorgente | griglia |
| `day.finalized` | chiusura giornaliera (03:00 locali) | userId, date, frame completo | filtro |
| `estimate.updated` | il filtro ha prodotto una stima | userId, date, tdee, sd, confidence | persistenza, UI |
| `week.closed` | fine settimana dell'utente | userId, weekStart | controller |
| `targets.updated` | il target è cambiato | userId, from, to, delta, reason | notifica, UI, storico |
| `targets.unchanged` | revisione senza modifica | userId, reason | notifica ("il piano funziona") |
| `regime.changed` | classificazione cambiata con isteresi | userId, from, to, since | notifica, UI |
| `regime.change_detected` | CUSUM ha aperto la banda | userId, date, direzione | diagnostica |
| `anomaly.detected` | dato sospetto | userId, date, kind, severity | UI, richiesta conferma |
| `adaptation.flagged` | adattamento metabolico persistente | userId, pct, weeks | notifica, suggerimento diet break |
| `backfill.requested` | dato in ritardo | userId, fromDate | job di replay |
| `model.recalibrated` | parametri individuali aggiornati | userId, quali, valori | audit |

`targets.unchanged` non è ridondante: comunicare esplicitamente "abbiamo
guardato, va bene così" è ciò che distingue un sistema che pondera da uno che
sembra rotto. Il silenzio viene letto come malfunzionamento.

---

## 19. Scheduler

Tutti gli orari sono **locali dell'utente**, non del server. Un utente a Tokyo e
uno a Roma chiudono la giornata a quattordici ore di distanza.

| Job | Cadenza | Cosa fa | Note |
|---|---|---|---|
| `day-close` | ogni giorno 03:00 locali | consolida la griglia del giorno precedente, un passo di filtro, emette `estimate.updated` | le 03:00 danno margine ai diari tardivi |
| `weekly-review` | giorno scelto, 06:00 locali | controller, macro, snapshot, notifica | default lunedì; l'utente può cambiarlo |
| `replay` | su evento, con debounce 15 min | ricarica lo snapshot e riesegue in avanti | debounce: chi corregge tre giorni non innesca tre replay |
| `smoother` | ogni giorno 03:30 locali | RTS all'indietro sugli ultimi 60 giorni per il grafico | non tocca le decisioni |
| `recalibrate` | mensile | ristima κ, β_c, ρ, σ_G | variazione max ±30% per volta |
| `state-gc` | settimanale | conserva snapshot settimanali, comprime i giornalieri > 90 giorni | |
| `data-health` | ogni giorno | copertura in calo, wearable scollegato, target scaduto | genera promemoria, non modifiche |

Requisiti di esecuzione:

- **lock per utente** durante `day-close`, `weekly-review` e `replay`: due
  scritture concorrenti sullo stato lo corrompono
- **finestra di tolleranza**: se un job non gira (server giù, dispositivo
  offline), il successivo deve recuperare i giorni saltati eseguendoli in ordine,
  non saltarli
- **massimo una modifica del target ogni 7 giorni**, imposto a livello di
  scheduler *e* di dominio: la doppia difesa evita che un replay generi una
  seconda modifica nella stessa settimana

---

## 20. Edge case

### Dati assenti o scarsi

| Caso | Comportamento |
|---|---|
| < 7 giorni di dati | solo formula, confidenza ≤ 50, nessuna modifica del target |
| 7-21 giorni | filtro attivo, prior ancora dominante, modifiche limitate a ±100 kcal |
| nessuna pesata da 10+ giorni | si continua a predire, `P` cresce, confidenza ≤ 25, nessuna modifica |
| rientro dopo 30+ giorni | si azzera `G`, si gonfia `P`, si riparte con prior sul TDEE precedente allargato del 50% |
| intake loggato < 50% dei giorni | stima congelata, messaggio esplicito: senza calorie non c'è bilancio |
| solo weekend non loggati | **bias sistematico**: i giorni non loggati sono quelli abbondanti. Si imputa con un termine di weekend appreso, non con la media |

### Misure anomale

| Caso | Comportamento |
|---|---|
| pesata con unità sbagliate (lb come kg) | rapporto ≈ 2,2 rispetto al trend → rifiuto + richiesta di conferma |
| più pesate nello stesso giorno | la prima dopo il risveglio; mediana se manca l'orario |
| cambio di bilancia (offset costante) | scalino persistente nelle innovazioni → si stima un bias di sorgente, non si attribuisce a `L` |
| kcal incoerenti con i macro | \|kcal − (4P+4C+9F)\| > 10% → anomalia, si usa la somma dei macro |
| un solo alimento loggato in un giorno | `completeness = partial` → trattato come mancante, non come 400 kcal |

### Fisiologia

| Caso | Comportamento |
|---|---|
| ciclo mestruale | ritenzione di 1-2 kg con periodicità ~28 giorni. Estensione: componente periodica in `G` con fase appresa. Nel frattempo `σ_G` più alto per le utenti donne |
| carico di creatina | +1-2 kg in una settimana, tutto acqua intracellulare. Se dichiarato, si inietta un ingresso noto in `G`; se no, la CUSUM lo rileva e la robustezza lo contiene |
| refeed / ricarica di carboidrati | gestito nativamente da `β_c` |
| malattia, cortisonici | scostamenti grandi e persistenti: si segnala e si sospende l'adattamento su richiesta |
| ricomposizione | peso fermo, composizione che cambia: senza dati di composizione **non è distinguibile** dal mantenimento. Si dichiara mantenimento con nota |
| plateau vero vs sotto-riporto crescente | distinguibili dalle innovazioni: nel plateau vero il filtro predice bene il peso e `E` scende; nel sotto-riporto il filtro predice *male* (innovazioni con segno persistente) mentre `E` sembra crollare. **Il secondo caso va detto con tatto e senza accusare** |

### Sicurezza e vincoli

| Caso | Comportamento |
|---|---|
| gravidanza o allattamento | adattamento **disattivato**, rinvio a un professionista |
| storia di disturbi alimentari (dichiarata) | pavimenti più alti, nessuna notifica sul peso, opzione di nascondere le calorie |
| obiettivo irrealistico (−2%/settimana) | si accetta l'obiettivo, si applica il pavimento, si spiega la differenza fra richiesto e applicato |
| utente molto magro (BF < 8%) o molto obeso (BF > 45%) | Forbes è meno affidabile agli estremi: si allarga l'incertezza su ρ e si abbassa la confidenza |
| target sotto il pavimento di sicurezza | si satura, si notifica, **non si applica in silenzio** |

### Tecnici

| Caso | Comportamento |
|---|---|
| fuso orario cambiato in viaggio | la data locale segue il fuso del profilo, non del dispositivo; il cambio di fuso è un evento esplicito |
| ora legale | passo giornaliero su date locali, non su intervalli di 24 h: nessun effetto |
| dato con data futura | rifiutato (tolleranza 1 giorno per gli sfasamenti di orologio) |
| doppia sorgente di passi | una sola sorgente attiva, mai la somma |
| kcal attive del wearable + allenamento loggato | doppio conteggio: si sceglie una via e si documenta |
| reinstallazione dell'app | lo stato si ricostruisce per replay dai dati grezzi |
| stato corrotto o versione di schema ignota | fallback su EWMA + regressione a finestra, confidenza ≤ 40, `model.state_rebuilt` |

---

## 21. Validazioni

### In ingresso (rifiuto o segnalazione)

```
peso        25 – 400 kg          | Δ dal trend > 4 kg in 1 giorno → anomalia
kcal        0 – 15000            | > 3× la media a 28 giorni → anomalia
proteine    0 – 500 g            | > 5 g/kg → anomalia
grassi      0 – 500 g
carboidrati 0 – 2000 g
sodio       0 – 20000 mg
passi       0 – 100000           | > 60000 → probabile doppia sorgente
FC riposo   30 – 120 bpm
sonno       0 – 1000 min
data        non nel futuro (tolleranza 1 giorno), non oltre 5 anni indietro
coerenza    |kcal − (4P + 4C + 9F)| ≤ 10% del totale
```

### Invarianti di dominio (asserzioni nel codice, non solo nei test)

```
0 < confidence ≤ 100
recommended_calories ≥ pavimento_sicurezza(profilo)
4·protein + 9·fat + 4·carbs  ∈ recommended_calories ± 2%
|weekly_adjustment| ≤ 200
P simmetrica e definita positiva          → altrimenti si rigenera lo stato
σ_E ∈ [20, 400] kcal                      → fuori intervallo: stato corrotto
trend_weight entro ±5 kg dall'ultima pesata valida
estimated_tdee ∈ [0,6·BMR, 2,5·BMR]       → saturazione fisiologica
```

L'invariante sulla positività di `P` non è pedanteria: gli aggiornamenti di
Kalman in aritmetica a precisione finita perdono la simmetria dopo qualche
migliaio di iterazioni. Si applica la **forma di Joseph** per la covarianza e si
risimmetrizza `P ← (P + Pᵀ)/2` a ogni passo. Costa nulla e previene una classe
di guasti che si manifesta dopo mesi, in produzione, su un utente solo.

### Test consigliati

- **proprietà**: con intake = TDEE vero costante, il trend deve restare piatto
  entro ±0,2 kg su 90 giorni
- **proprietà**: iniettando un gradino di −300 kcal, la stima deve convergere
  entro 21 giorni e non oltrepassare del 20%
- **regressione numerica**: `P` simmetrica e definita positiva dopo 10 000 passi
- **idempotenza**: rieseguire lo stesso giorno due volte dà lo stesso stato,
  bit per bit
- **replay**: inserire un dato vecchio di 5 giorni e verificare che lo stato
  finale coincida con quello ottenuto inserendolo in ordine
- **golden**: coorti simulate con seed fisso, soglie sulle metriche di §24 —
  è il test che intercetta le regressioni silenziose dell'algoritmo

---

## 22. Contratto di output

```json
{
  "estimated_tdee": 2812,
  "confidence": 78,
  "recommended_calories": 2350,
  "protein": 185,
  "fat": 72,
  "carbs": 240,
  "weekly_adjustment": -50,
  "trend_weight": 84.62,
  "estimated_fat_loss_rate": 0.41,
  "estimated_neat": 612,
  "predicted_weight_30_days": 82.9
}
```

| Campo | Unità | Derivazione |
|---|---|---|
| `estimated_tdee` | kcal/giorno | stato `E` + covariata attività recente |
| `confidence` | 0-100 | media geometrica pesata (§9), calibrata empiricamente |
| `recommended_calories` | kcal/giorno | controller (§10), già saturato ai pavimenti |
| `protein` / `fat` / `carbs` | g | §11, coerenti con le kcal entro ±2% |
| `weekly_adjustment` | kcal | delta applicato questa settimana, 0 se zona morta |
| `trend_weight` | kg | stato `L` filtrato (non levigato) |
| `estimated_fat_loss_rate` | kg grasso/settimana | pendenza del trend × partizione di Forbes |
| `estimated_neat` | kcal/giorno | `E − BMR − TEF − EAT`, ±250 |
| `predicted_weight_30_days` | kg | proiezione con TDEE dipendente dalla massa e adattamento atteso |

Il contratto minimo è quello richiesto. In produzione va accompagnato da
`diagnostics` (§16): senza `regime`, `tdeeStdDev`, `dataCoverage` e soprattutto
`explanation`, l'utente riceve numeri che cambiano senza motivo apparente — ed è
il modo più rapido per far disinstallare l'app.

---

## 23. Architettura software

Clean Architecture, dipendenze rivolte verso il dominio.

```
┌───────────────────────────────────────────────────────────┐
│ DOMAIN                          nessuna dipendenza esterna│
│  Entity          TrendPoint, TdeeEstimate, NutritionTarget│
│  Value Object    Kcal, Kilograms, Confidence, MacroSplit  │
│  Domain Service  EnergyDensity, MacroDistributor,         │
│                  RegimeClassifier, ConfidenceScorer       │
│  Port            TdeeEstimator, *Repository               │
└───────────────────────────────────────────────────────────┘
                            ▲
┌───────────────────────────────────────────────────────────┐
│ APPLICATION                             dipende da DOMAIN │
│  Use Case        IngestDailyData, RecomputeEstimate,      │
│                  RunWeeklyReview, GetNutritionStatus,     │
│                  ReplayFrom                               │
│  DTO / Mapper    NutritionStatusDto, *Mapper              │
└───────────────────────────────────────────────────────────┘
                            ▲
┌───────────────────────────────────────────────────────────┐
│ INFRASTRUCTURE            dipende da APPLICATION + DOMAIN │
│  StateSpaceTdeeEstimator (implementa la porta)            │
│  SqlRepository / LocalStorageRepository                   │
│  SchedulerAdapter, EventBusAdapter, HealthKitAdapter      │
│  Composition root                                         │
└───────────────────────────────────────────────────────────┘
```

Codice di riferimento:

| | TypeScript | Dart |
|---|---|---|
| dominio | [`esempi/typescript/domain.ts`](esempi/typescript/domain.ts) | [`esempi/dart/domain.dart`](esempi/dart/domain.dart) |
| stimatore | [`esempi/typescript/estimator.ts`](esempi/typescript/estimator.ts) | [`esempi/dart/estimator.dart`](esempi/dart/estimator.dart) |
| applicazione | [`esempi/typescript/application.ts`](esempi/typescript/application.ts) | [`esempi/dart/application.dart`](esempi/dart/application.dart) |
| infrastruttura | [`esempi/typescript/infrastructure.ts`](esempi/typescript/infrastructure.ts) | [`esempi/dart/infrastructure.dart`](esempi/dart/infrastructure.dart) |

### 23.1 La porta che rende sostituibile il motore

```ts
export interface TdeeEstimator {
  readonly id: string;
  readonly version: string;
  initialize(profile: UserProfile, prior: PriorEstimate): EstimatorState;
  step(state: EstimatorState, frame: DailyFrame): StepResult;
  project(state: EstimatorState, plannedKcal: Kcal, days: number): Projection;
}
```

Tre righe di firma che determinano se fra due anni si potrà sostituire il motore
senza riscrivere l'app. Ogni caso d'uso dipende da questa interfaccia, mai dalla
classe concreta.

### 23.2 Perché il dominio non conosce il filtro

`RunWeeklyReview` non sa che esiste un filtro di Kalman. Riceve una
`TdeeEstimate` (valore + incertezza + confidenza) e applica le regole di
dominio: zona morta, pavimenti, distribuzione dei macro. Se domani lo stimatore
diventa una rete neurale, il caso d'uso non cambia di una riga — e i suoi test,
che sono quelli che proteggono l'utente dai target pericolosi, restano validi.

### 23.3 Il dominio è dove stanno le regole di sicurezza

I pavimenti calorici, il tetto in surplus, il minimo di grassi: **nel dominio**,
non nel controller e men che meno nel modello. Sono invarianti che devono valere
qualunque cosa produca lo stimatore, incluso uno stimatore sperimentale in
shadow mode. Metterli altrove significa doverli riscrivere a ogni motore nuovo,
e dimenticarsene una volta.

### 23.4 Estensione a modelli di machine learning

Tre punti di innesto, in ordine crescente di ambizione e di rischio:

**a) Stimatore alternativo.** Una nuova classe che implementa `TdeeEstimator`.
Selezione per utente tramite registro:

```ts
const registry = new EstimatorRegistry();
registry.register(new StateSpaceTdeeEstimator());
registry.register(new HybridMlTdeeEstimator());   // futuro
const estimator = registry.resolve(user.estimatorId ?? 'state_space_v1');
```

**b) Correzione residuale (l'innesto raccomandato).** Il modello a stati resta il
motore; un modello ML predice il *residuo* che il modello fisico non spiega —
effetto del sonno, ciclo mestruale, stagionalità, risposta individuale ai
carboidrati:

```
Ê_finale = Ê_stato + f_ML(caratteristiche)      con  |f_ML| ≤ 150 kcal
```

La saturazione non è negoziabile: garantisce che un modello mal addestrato possa
degradare la stima, non renderla pericolosa. È il modo di introdurre ML
mantenendo un limite dimostrabile sul danno.

**c) Prior gerarchici di popolazione.** Un modello addestrato su tutti gli utenti
predice i parametri iniziali (`κ`, `β_c`, `σ_G`, TDEE di partenza) da
caratteristiche note. Migliora il cold start, che è il momento di massima
fragilità, e non tocca il regime stazionario.

**Percorso obbligatorio per ogni nuovo motore:**

```
1. shadow mode        gira in parallelo, scrive in tdee_estimates_shadow,
                      non tocca i target di nessuno              ≥ 8 settimane
2. valutazione        metriche di §24 su coorte reale, confronto appaiato
3. rollout gradino    1% → 5% → 25% → 100%, con metriche di guardia
4. kill switch        ritorno allo stimatore precedente per configurazione,
                      senza deploy
```

Le **metriche di guardia** che fermano il rollout: percentuale di utenti che
tocca il pavimento calorico, |Δ| medio settimanale, tasso di inversione del
segno, tasso di disinstallazione. Un motore più accurato che raddoppia le
oscillazioni del target è un peggioramento, non un miglioramento.

---

## 24. Validazione scientifica

### 24.1 Il problema di fondo

**Il TDEE reale non è osservabile** se non con acqua doppiamente marcata
(centinaia di euro a misura, 7-14 giorni per misura). Qualunque validazione su
dati reali che dichiari di misurare l'errore sul TDEE sta usando un riferimento
che non ha. Servono quindi due binari separati, e non vanno confusi.

**Binario 1 — simulazione, dove la verità esiste per costruzione.** Un
simulatore metabolico genera dati con TDEE noto; si misura direttamente
l'errore. Vale per confrontare algoritmi e per intercettare regressioni.

**Binario 2 — dati reali, dove si valida ciò che è osservabile.** Il peso futuro
è osservabile. La metrica primaria diventa: *dato lo stato al giorno t, quanto
bene predice la traiettoria del peso nei 28 giorni successivi?* Un modello che
predice bene il peso ha necessariamente un buon modello del dispendio, e la
metrica non richiede di conoscere la verità.

Il gold standard resta un sotto-studio con acqua doppiamente marcata su 20-30
soggetti: costoso, ma è l'unica àncora assoluta. Tutto il resto è relativo.

### 24.2 Il simulatore

[`simulazione.mjs`](simulazione.mjs) — eseguibile con `node simulazione.mjs`,
nessuna dipendenza.

Genera coorti con:

- TDEE vero = base + κ·(passi − riferimento) − adattamento(deficit cumulato)
  − 22·(peso perso) − calo NEAT non osservato
- **gradino di attività al giorno 60**: 9000 → 5400 passi, di cui 70 kcal *non*
  spiegate dai passi (per non regalare al modello un'osservazione perfetta)
- cambio di regime al giorno 90: da deficit a surplus
- intake vero con rumore σ = 220 kcal/giorno e schema del weekend (+260)
- **sotto-riporto sistematico del 7%** più rumore di riporto
- compartimento fluidi con dinamica di ritorno alla media guidata dai carboidrati
- **30% di pesate mancanti, 12% di intake mancante, 8% di passi mancanti**
- **5% di outlier** unilaterali (+0,6…+2,0 kg)
- κ del prior sbagliato del 14% rispetto al vero

Sono condizioni deliberatamente ostili: più sporche di quelle di un utente
diligente, meno di quelle di un utente distratto.

### 24.3 Risultati — 30 coorti × 180 giorni

Errore sul **TDEE apparente** (§1, decisione 4), valutato dal giorno 28:

| Modello | MAE | MAPE | MAE trend | risposta al gradino |
|---|---|---|---|---|
| A. EWMA + regressione a finestra 28g | 110 kcal | 4,62% | 0,521 kg | 14,8 giorni |
| B. Modello a stati, senza passi | 108 kcal | 4,52% | 0,288 kg | 7,1 giorni |
| **C. Modello a stati + passi** | **98 kcal** | **4,06%** | **0,280 kg** | **5,2 giorni** |

Il modello completo migliora il MAE dell'11%, dimezza l'errore sul peso
tendenziale e reagisce a un cambio reale di attività **quasi tre volte più in
fretta**. Il vantaggio sul trend è quello che l'utente vede tutti i giorni; il
vantaggio sulla reattività è quello che gli evita un mese di dieta sul target
sbagliato.

### 24.4 Ablazioni: ogni componente si giustifica?

| Variante | MAE | Δ vs completo | lettura |
|---|---|---|---|
| completo (C) | 98 | — | |
| senza compartimento `G` | 142 | **+45%** | il componente più prezioso |
| senza update robusto | 101 | +3% | assicurazione, non motore (§6) |
| senza CUSUM | 88 | **−10%** | migliore globalmente, molto peggio ai cambi |

L'ablazione della CUSUM è la più interessante perché **contraddice la scelta
progettuale**, ed è giusto riportarla così. Il MAE globale migliora del 10%
togliendola; l'errore al gradino di attività peggiora da +72 a +124 kcal e la
risposta passa da 5 a ~13 giorni. La simulazione contiene un solo cambio di
regime in sei mesi; la vita reale ne contiene molti di più, e su una popolazione
reale il bilancio si sposta a favore della reattività. La decisione è
argomentata, non dimostrata — e va rimisurata su dati veri.

### 24.5 Calibrazione della confidenza

L'intervallo dichiarato al 95% copre in realtà il **91,5%** dei casi: il filtro è
lievemente troppo sicuro. Correzione: fattore di inflazione su `σ_E` stimato su
coorte di validazione, verificato con diagramma di affidabilità (confidenza
dichiarata in ascissa, accuratezza osservata in ordinata) ed **expected
calibration error** come metrica sintetica.

### 24.6 Stabilità delle raccomandazioni

| Metrica | Modello C | Baseline A |
|---|---|---|
| \|Δ\| medio settimanale | 54 kcal | 41 kcal |
| Δ massimo | 199 kcal | 200 kcal |
| settimane senza modifica | 53% | 66% |
| inversioni di segno | 38% | 50% |

Il baseline sembra più stabile (più settimane ferme), ma è la stabilità di chi
non si accorge dei cambiamenti: reagisce al gradino in 15 giorni. Il tasso di
inversione di segno — quanto spesso una correzione va nella direzione opposta
alla precedente — è più basso nel modello C (38% contro 50%), ed è l'indicatore
che conta davvero: **le inversioni sono il sintomo dell'inseguimento del
rumore**. Entrambi i valori sono comunque alti e vanno migliorati allargando la
zona morta.

### 24.7 Metriche complete per la validazione su dati reali

**Primarie (osservabili):**

- MAE della traiettoria del peso a 7, 14, 28 giorni, in valutazione prequenziale
  con origine mobile
- copertura degli intervalli di predizione all'80% e al 95%
- MAE del trend contro la media a 7 giorni centrata delle pesate future
  (osservabile, senza guardare avanti al momento della decisione)

**Secondarie (comportamentali):**

- scarto fra tasso realizzato e tasso obiettivo a 8 e 12 settimane
- aderenza: giorni loggati per settimana, prima e dopo l'attivazione
- ritocchi manuali del target da parte dell'utente (proxy di sfiducia)
- abbandono a 4 e 12 settimane

**Di guardia (bloccano il rollout):**

- % utenti al pavimento calorico
- % settimane con |Δ| > 150 kcal
- tasso di inversione di segno
- % di anomalie segnalate poi confermate valide dall'utente (falsi positivi)

**Statistica:** confronto appaiato fra modelli sugli stessi utenti, intervalli di
confidenza per bootstrap sulla differenza di MAE, test di Diebold-Mariano per il
confronto di accuratezza predittiva (tiene conto dell'autocorrelazione dei
residui, che qui è forte e invalida il t-test ingenuo).

### 24.8 Cosa la simulazione non prova

Onestà sui limiti del binario 1:

- il simulatore condivide con lo stimatore la **struttura del modello** (bilancio
  energetico, fluidi che tornano alla media): un vantaggio ingiusto. Il baseline
  soffre della stessa struttura, quindi il *confronto* resta informativo, ma i
  valori assoluti di MAE sono ottimistici
- il sotto-riporto è costante al 7%: nella realtà **deriva** nel tempo, tipicamente
  peggiorando nelle diete lunghe, e questo è il singolo errore più grande di
  tutto il sistema
- niente ciclo mestruale, viaggi, malattia, cambio di bilancia
- un solo cambio di regime in 180 giorni, che è ciò che penalizza la CUSUM

Il passo successivo è rieseguire tutto contro un modello a due compartimenti
indipendente (tipo Hall) come generatore, per rimuovere il vantaggio strutturale.

---

## 25. Innesto su S&C

Questo progetto è indipendente dal codice di S&C, ma l'app ha già le fondamenta
giuste e vale la pena annotare dove si aggancerebbe.

Esiste già in [`src/lib/nutrizione.js`](../../src/lib/nutrizione.js):
Mifflin-St Jeor (`metabolismoBasale`), fattori di attività e `fabbisogno` — sono
esattamente il **prior** della sezione 4. E in
[`src/lib/fasiNutrizionali.js`](../../src/lib/fasiNutrizionali.js) ci sono già i
pavimenti di sicurezza che la sezione 10 richiede: `LIMITE_KCAL_KG` (25 M / 22 F)
e `MIN_GRASSI_G_KG` (0,5). In
[`src/lib/composizione.js`](../../src/lib/composizione.js) c'è RFM per stimare la
massa grassa da altezza e girovita, che è ciò che alimenta ρ (§4.3).

Il lavoro nuovo sarebbe:

- `src/lib/tdeeFilter.js` — il filtro, logica pura senza React, coerente con la
  regola del progetto per cui `lib/` è testabile in ambiente node
- `src/lib/trendPeso.js` — trend e derivazioni
- estensione dello stato in `useAppState.js` con una chiave `pb_tdee_state`
- un job "chiusura giornaliera" all'apertura dell'app invece che uno scheduler
  server (l'app è locale e offline)

Due vincoli del progetto valgono anche qui, e sono già scritti in
[CLAUDE.md](../../CLAUDE.md): le date sono stringhe locali `YYYY-MM-DD` via
`lib/dateKeys.js` — il filtro lavora su una griglia di date locali, e usare
`toISOString()` sposterebbe la mezzanotte; e la distinzione fra seduta svolta e
solo programmata (timbro `ts`) è ciò che determina quale carico di allenamento
entra nel modello.

**Non è una proposta di implementazione**: è la mappa, se e quando deciderai di
farlo.

---

## 26. Limiti dichiarati

Quello che questo sistema **non** fa, e che è bene sia scritto:

1. **Non misura il TDEE reale.** Misura il TDEE coerente con quanto l'utente
   riporta. Se il riporto è sbagliato del 20%, la stima lo è altrettanto — ma
   resta utile per fissare i target (§1, decisione 4).
2. **Non rileva la deriva del sotto-riporto.** Se l'utente diventa
   progressivamente meno accurato, il sistema legge "adattamento metabolico". È
   il limite più serio e non ha soluzione algoritmica: solo il confronto con
   misure indipendenti (passi, prestazione, circonferenze) può suggerirlo.
3. **Non distingue la ricomposizione senza dati di composizione corporea.**
4. **Non è un dispositivo medico** e non gestisce condizioni cliniche.
5. **Il NEAT che restituisce è una scomposizione, non una misura** (§7).
6. **La taratura dei parametri di rumore viene da dati simulati.** Va rifatta sui
   primi utenti reali prima di dichiararla definitiva.

Un sistema che dichiara i propri limiti è più utile di uno che promette
precisione che non ha: l'utente che capisce cosa sta guardando prende decisioni
migliori di quello a cui viene mostrato un numero senza contesto.

---

## Prove su tre anni (`coorti.mjs`)

`simulazione.mjs` dura 180 giorni e genera i dati con le stesse formule del filtro:
per questo non aveva visto i guasti che compaiono dopo. `coorti.mjs` fa vivere 14
persone per tre anni fra definizione, mantenimento e massa, con un corpo che usa
altre equazioni (Hall, Forbes, adattamento metabolico, glicogeno, ciclo, vacanze).

    node docs/nutrizione-adattiva/coorti.mjs                       # seguendo Andamento
    node docs/nutrizione-adattiva/coorti.mjs src/lib '{"modo":"fase"}'

Le soglie stanno in `src/coorti_nutrizione.test.js`.
