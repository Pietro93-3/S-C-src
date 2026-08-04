# Design system — app di allenamento e nutrizione

Sistema visivo per un'app che deve trasmettere **precisione, affidabilità e
semplicità**. Non imita MacroFactor: ne condivide l'obiettivo, cioè far sembrare
credibile un numero stimato.

Riferimenti di linguaggio, per cosa si prende da ciascuno:

| Fonte | Cosa se ne prende |
|---|---|
| Apple Health | densità dei dati senza rumore, ring come sintesi, rispetto del pollice |
| MacroFactor | il numero stimato con la sua incertezza dichiarata accanto |
| Notion | gerarchia costruita con spazio e peso, quasi senza linee |
| Linear | superfici piatte, bordi capillari, movimento breve e deciso |
| Stripe Dashboard | tabelle e grafici che restano leggibili ad alta densità |

**I colori dei grafici di questo documento non sono stati scelti a occhio.** Sono
passati per il validatore della skill `dataviz`: banda di luminosità, soglia di
croma, separazione sotto protanopia e deuteranopia (Machado-Oliveira-Fernandes,
severità 1.0), soglia per vista normale e contrasto sulla superficie. I risultati
misurati sono riportati in §3.4. Un errore che questo processo ha intercettato è
documentato in §3.5, perché è istruttivo.

---

## Indice

1. [Principi](#1-principi)
2. [Fondamenta: superfici, spazio, forma](#2-fondamenta-superfici-spazio-forma)
3. [Palette](#3-palette)
4. [Tipografia](#4-tipografia)
5. [Componenti](#5-componenti)
6. [Data visualization](#6-data-visualization)
7. [Home](#7-home)
8. [Motion design](#8-motion-design)
9. [UX: una mano, pochi tap, insight](#9-ux-una-mano-pochi-tap-insight)
10. [Flutter](#10-flutter)
11. [Tre varianti di stile](#11-tre-varianti-di-stile)

---

## 1. Principi

Sei regole. Quando due sono in conflitto, vince quella più in alto.

**1. Il dato è l'interfaccia.** Ogni pixel che non è un dato, un'etichetta o un
bersaglio da toccare deve giustificarsi. Niente ombre decorative, niente
gradienti d'atmosfera, niente illustrazioni riempitivo.

**2. Un numero stimato non si presenta mai nudo.** TDEE, peso tendenziale,
previsione a 30 giorni: ognuno porta con sé la propria incertezza, in forma
visiva (banda) o testuale (confidenza). È ciò che separa un'app che *sa* da una
che *sembra sapere* — ed è la ragione per cui l'utente si fida quando il numero
cambia.

**3. Tre secondi.** Ogni schermata risponde alla sua domanda principale entro tre
secondi dall'apertura, senza scroll. Ciò che serve un livello più in basso può
richiedere un tap; ciò che serve ogni giorno no.

**4. Il colore significa.** L'accento è riservato all'azione e all'identità di
una serie. Gli stati (verde, ambra, rosso) significano stato e nient'altro, e non
compaiono mai da soli: sempre con icona ed etichetta.

**5. La gerarchia si costruisce con peso e spazio, non con linee e riquadri.** Un
divisore è l'ultima risorsa, non la prima.

**6. Il movimento informa.** Ogni animazione spiega da dove viene una cosa o
conferma che è successa. Nessuna animazione esiste per essere ammirata.

---

## 2. Fondamenta: superfici, spazio, forma

### Superfici

Quattro livelli, non di più. In light mode il piano di fondo è leggermente più
scuro delle card, così le card avanzano senza bisogno di ombre. In dark mode
l'ordine si inverte: il fondo è il più scuro e ogni livello schiarisce.

| Livello | Uso | Light | Dark |
|---|---|---|---|
| `background` | piano della pagina | `#F7F8FA` | `#0C0E11` |
| `surface` | card, fogli, barre | `#FFFFFF` | `#16181C` |
| `surfaceVariant` | card annidate, campi, righe alternate | `#F1F3F6` | `#1D2026` |
| `surfaceElevated` | menu, popover, dialog | `#FFFFFF` | `#242830` |

### Spazio — griglia da 4

```
space-0   0      space-5   20     usi tipici
space-1   4      space-6   24     4  : icona↔etichetta
space-2   8      space-7   32     8  : elementi dentro una riga
space-3   12     space-8   40     16 : padding interno delle card
space-4   16     space-9   48     24 : fra card
                 space-10  64     32 : fra sezioni
```

Margine orizzontale dello schermo: **20 px**. Non 16: a 16 le card toccano quasi
il bordo e su schermi con angoli molto arrotondati sembrano tagliate.

### Raggi

```
radius-xs   6    chip, badge, tag
radius-sm  10    campi, bottoni piccoli
radius-md  14    card standard, bottoni
radius-lg  20    card in evidenza, bottom sheet
radius-xl  28    modali a tutto schermo
radius-full      pill, FAB, avatar
```

### Elevazione

Il sistema è **piatto per default**: la separazione la fa il colore della
superficie più un bordo capillare, non l'ombra. Le ombre esistono solo dove un
elemento galleggia davvero sopra il contenuto.

| Livello | Uso | Light | Dark |
|---|---|---|---|
| `e0` | card a riposo | bordo `1px #E6E9EE` | bordo `1px #262A31` |
| `e1` | card interattiva premuta | `0 1px 2px rgba(11,17,22,.06)` | bordo `1px #313742` |
| `e2` | FAB, snackbar | `0 4px 12px rgba(11,17,22,.10)` | `0 4px 12px rgba(0,0,0,.45)` |
| `e3` | bottom sheet, dialog | `0 12px 32px rgba(11,17,22,.14)` | `0 12px 32px rgba(0,0,0,.60)` |

In dark mode l'ombra da sola non si vede: la separazione la fa il bordo che
schiarisce. Chi copia le ombre da light a dark ottiene card che galleggiano
nel nulla.

---

## 3. Palette

### 3.1 Neutri e testo

| Ruolo | Light | contrasto | Dark | contrasto |
|---|---|---|---|---|
| Testo primario | `#0E1116` | 18,91 | `#F2F4F7` | 16,13 |
| Testo secondario | `#5A6472` | 6,00 | `#A2ADBB` | 7,81 |
| Testo terziario / assi | `#6E7885` | 4,48 | `#7A8492` | 4,69 |
| Divisore | `#E6E9EE` | — | `#262A31` | — |
| Bordo capillare | `rgba(14,17,22,.08)` | — | `rgba(255,255,255,.09)` | — |

Il terziario sta appena sotto 4,5:1 in light: **va usato per etichette degli assi
e metadati, mai per testo che l'utente deve leggere per capire**. Se serve un
grigio per un contenuto reale, si usa il secondario.

### 3.2 Colori funzionali

| Ruolo | Light | contrasto | Dark | contrasto |
|---|---|---|---|---|
| Primary (accento, azioni) | `#2F6BEB` | 4,75 | `#5B8DFF` | 5,67 |
| Primary premuto | `#2559C4` | — | `#7BA3FF` | — |
| Secondary (identità, evidenze) | `#00A38A` | 3,04 | `#10A183` | 4,17 |
| Success | `#0C7F41` | 5,09 | `#2FBF6E` | 7,45 |
| Warning | `#9A6408` | 5,00 | `#E5A93B` | 8,52 |
| Error | `#C4362B` | 5,37 | `#F0625A` | 5,59 |

Tutti i colori di stato superano 4,5:1 come testo in entrambe le modalità: sono
stati ritoccati apposta, i valori "belli" di partenza (`#0E8A47`, `#B0720A`) si
fermavano a 4,43 e 3,99. **Gli stati non compaiono mai da soli**: sempre icona +
etichetta, perché il colore non deve essere l'unico portatore del significato.

Sfondi tenui degli stati (per banner e chip), a opacità e non a tinta piena, così
funzionano su qualunque superficie:

```
success-container   primary/success/warning/error @ 10% in light, 16% in dark
```

### 3.3 Colori dei grafici — palette categorica

Otto slot in **ordine fisso**. L'ordine non è estetico: è il meccanismo che
garantisce la separazione sotto daltonismo, perché nei grafici a barre, linee e
stack solo gli slot adiacenti si toccano. Gli slot si assegnano in sequenza e
non si riciclano mai: una nona serie diventa "Altro", non un nono colore.

| Slot | Tinta | Light | Dark |
|---|---|---|---|
| 1 | blu | `#2F6BEB` | `#5B8DFF` |
| 2 | arancio | `#E8722C` | `#D9713C` |
| 3 | teal | `#00A38A` | `#10A183` |
| 4 | ambra | `#E0A106` | `#BC8A0A` |
| 5 | rosa | `#E2789F` | `#CE6690` |
| 6 | verde | `#1E8A3C` | `#2E8F49` |
| 7 | viola | `#6A4BD6` | `#8B71EE` |
| 8 | rosso | `#DC4C4C` | `#E15A5A` |

**Il colore segue l'entità, mai la posizione in classifica.** Se un filtro toglie
una serie, le superstiti mantengono la loro tinta: un lettore che ha imparato
"le proteine sono blu" non deve essere smentito.

### 3.4 Verifiche misurate

Eseguite con `validate_palette.js` della skill `dataviz`, superficie `#FFFFFF`
in light e `#16181C` in dark:

| Verifica | Light | Dark |
|---|---|---|
| Banda di luminosità (OKLCH L) | 8/8 dentro 0,43–0,77 | 8/8 dentro 0,48–0,67 |
| Soglia di croma (C ≥ 0,10) | 8/8 | 8/8 |
| Separazione CVD, peggior coppia adiacente | **ΔE 11,6** (teal↔arancio, protan) | **ΔE 9,4** (verde↔rosa, deutan) |
| Soglia vista normale, peggior coppia | **ΔE 19,8** | **ΔE 18,3** |
| Contrasto sulla superficie | 6/8 ≥ 3:1 | 8/8 ≥ 3:1 |

Obiettivo CVD ≥ 8: superato in entrambe le modalità. In light, **ambra (2,27) e
rosa (2,83) restano sotto 3:1**: per loro vale la regola di sollievo — quando
compaiono devono portare etichetta diretta visibile oppure essere raggiungibili
dalla vista tabellare. Non è un difetto tollerato in silenzio, è un vincolo che
il componente deve rispettare.

Il verde in dark è passato da `#35A354` a `#2E8F49` proprio per questo controllo:
alla prima misura la coppia verde↔rosa si fermava a ΔE 6,9, dentro la fascia di
avviso. Abbassare la luminosità del verde l'ha portata a 9,4.

### 3.5 Macronutrienti — l'errore che il validatore ha intercettato

Proteine, carboidrati e grassi compaiono negli anelli di progresso, dove **due
archi qualunque possono trovarsi affiancati**: la verifica va fatta su tutte le
coppie, non solo sulle adiacenti.

La scelta istintiva era blu / ambra / viola — cromaticamente gradevole. Misurata:

```
blu #2F6BEB ↔ viola #6A4BD6    ΔE 4,0 (deutan)  ΔE 9,5 (vista normale)   FAIL
```

Sotto deuteranopia i due collassano, e **anche a colori pieni** stanno sotto la
soglia di 15. A occhio non si vedeva. La scelta finale:

| Macro | Light | Dark |
|---|---|---|
| Proteine | `#2F6BEB` (slot 1) | `#5B8DFF` |
| Carboidrati | `#00A38A` (slot 3) | `#10A183` |
| Grassi | `#E8722C` (slot 2) | `#D9713C` |

```
peggior coppia (tutte)  light: ΔE 11,6 CVD · 24,1 normale · 3/3 sopra 3:1
                        dark:  ΔE 10,0 CVD · 21,8 normale · 3/3 sopra 3:1
```

### 3.6 Rampe sequenziali e divergenti

**Sequenziale** (heatmap dell'aderenza, densità di allenamento): una sola tinta,
blu, da chiaro a scuro. Mai un arcobaleno.

```
100 #DCE8FD   250 #93B4F6   400 #4A7FEF   550 #2559C4
150 #C8DAFB   300 #7CA3F3   450 #2F6BEB   600 #1E489F
200 #ADC7F9   350 #6391F1   500 #2A61D6   650 #16357A
```

Per una rampa **ordinale** (livelli discreti ordinati: fasce di RPE, tier di
aderenza) il passo più chiaro deve comunque staccare 2:1 dalla superficie: in
light non si parte più chiari del passo 250, in dark non si va oltre il 550.

**Divergente** (scostamento dal target calorico, surplus/deficit): blu ↔ arancio,
caldo contro freddo, con **grigio neutro al centro** — light `#EEF0F3`, dark
`#22262D`. Mai una tinta al punto medio: il centro deve leggersi come "niente".

---

## 4. Tipografia

### Font

**Inter** (variabile), con fallback di sistema:

```
font-family: Inter, -apple-system, "SF Pro Text", "Segoe UI", Roboto, sans-serif;
font-feature-settings: "cv05" 1, "ss03" 1;   /* l minuscola con coda, @ compatta */
```

Inter è scelto perché ha cifre di larghezza uniforme opzionali, un occhio ampio
che regge le dimensioni piccole dei metadati, e un aspetto neutro che non compete
col dato. Niente font display, niente grazie, **neanche sui numeri grandi**: un
numero in un carattere diverso legge come decorazione, non come misura.

### Scala

Rapporto ~1,20 sulle dimensioni testuali, con una scala separata per i numeri
protagonisti.

| Token | Dim/Interlinea | Peso | Tracking | Uso |
|---|---|---|---|---|
| `display` | 40 / 44 | 700 | −0,022em | numero eroe a tutto schermo |
| `title-1` | 30 / 36 | 700 | −0,018em | titolo di schermata |
| `title-2` | 24 / 30 | 650 | −0,012em | titolo di sezione |
| `title-3` | 20 / 26 | 600 | −0,008em | titolo di card |
| `body-lg` | 17 / 24 | 400 | 0 | testo di lettura |
| `body` | 15 / 22 | 400 | 0 | testo standard |
| `callout` | 15 / 20 | 550 | 0 | etichette di riga, bottoni |
| `label` | 13 / 18 | 550 | +0,004em | etichette di campo |
| `caption` | 12 / 16 | 500 | +0,010em | metadati, assi |
| `overline` | 11 / 14 | 650 | +0,060em | intestazioni di sezione, maiuscoletto |

### Scala numerica

| Token | Dim/Interlinea | Peso | Cifre | Uso |
|---|---|---|---|---|
| `metric-xl` | 44 / 46 | 700 | proporzionali | calorie rimanenti, peso |
| `metric-lg` | 32 / 34 | 650 | proporzionali | valore di card statistica |
| `metric-md` | 22 / 26 | 600 | proporzionali | valore secondario |
| `metric-sm` | 15 / 20 | 600 | **tabulari** | celle di tabella, tick degli assi |

`tabular-nums` **solo dove i numeri si incolonnano**. Su un numero grande isolato
le cifre a larghezza fissa fanno sembrare `121` slegato: lì servono le
proporzionali.

### Gerarchia

Tre livelli visibili per schermata, non di più:

1. **Il numero** — `metric-xl` o `metric-lg`, testo primario
2. **Cosa significa** — `caption` o `label`, testo secondario, sopra o sotto il numero
3. **Contesto e delta** — `caption`, terziario, oppure colore di stato con icona

L'unità di misura sta sempre in `title-3` accanto al numero, mai alla stessa
dimensione: `2350` grande e `kcal` piccolo, così l'occhio cade sulla cifra.

---

## 5. Componenti

### 5.1 Card statistica

Il mattone dell'app. Quattro varianti da una sola struttura.

```
┌─────────────────────────────┐
│ ETICHETTA          ⓘ        │  overline, terziario · info opzionale
│                             │
│ 2 350 kcal                  │  metric-lg + unità in title-3
│ ▲ 50 rispetto a ieri        │  caption + icona + colore di stato
│                             │
│ ▁▂▃▅▆▅▃  (sparkline 32px)   │  opzionale
└─────────────────────────────┘
padding 16 · radius 14 · bordo capillare · nessuna ombra a riposo
```

Varianti: **semplice** (numero + etichetta), **con delta**, **con sparkline**,
**con anello** (l'anello sostituisce la sparkline a destra del numero).

Il delta porta *sempre* l'icona insieme al colore. Un triangolo verde senza
freccia non è leggibile da chi non distingue verde e rosso.

### 5.2 Anello di progresso

Per "quanto manca al target": una grandezza, un obiettivo.

```
diametro    72 (compatto) · 120 (protagonista)
spessore    8 (compatto) · 12 (protagonista)
traccia     surfaceVariant
arco        colore della serie, estremità arrotondate
partenza    ore 12, senso orario
oltre 100%  secondo giro con il colore a opacità piena sopra il primo
centro      valore in metric-md/xl + etichetta in caption
```

Tre anelli concentrici per i macro **non si usano**: concentrici significa
"stesso obiettivo, scale diverse" e induce a confrontare lunghezze d'arco che
non sono confrontabili. I macro vanno in **tre anelli affiancati**, ciascuno con
la propria scala, oppure in barre.

### 5.3 Bottom navigation

Quattro voci. Cinque sono già troppe per il pollice; tre non bastano.

```
altezza      56 + safe area
sfondo       surface con bordo superiore capillare
icone        24px, tratto 1,75px, riempite quando attive
etichette    caption 11px sempre visibili (mai solo icone: aumenta gli errori)
attivo       icona + etichetta in primary, indicatore pill dietro l'icona
tocco        minimo 48×48
```

Voci: **Oggi · Nutrizione · Allenamento · Progressi**. Profilo e impostazioni
vivono nell'avatar in alto a destra, non nella barra: si aprono una volta a
settimana, non meritano un quinto del pollice.

### 5.4 FAB

```
56×56 · radius-full · e2 · primary · icona 24px
posizione: 16 dal bordo destro, 16 sopra la bottom nav
```

Azione contestuale alla scheda, non generica: su Nutrizione registra un pasto,
su Allenamento avvia la seduta, su Progressi registra il peso. Su Oggi si espande
in tre azioni rapide (peso, pasto, allenamento) con `speed dial`.

Scompare in scroll verso il basso e ricompare in scroll verso l'alto: 180 ms,
scala da 0,8 con fade.

### 5.5 Tab bar (dentro una schermata)

Segmenti per periodi e viste, non per navigazione primaria.

```
altezza 36 · radius-full · sfondo surfaceVariant
pillola attiva: surface + e1, testo primario, peso 600
inattivi: testo secondario, peso 500
transizione: la pillola scivola, 240 ms
```

Periodi standard, ovunque gli stessi: **7g · 30g · 90g · 1a**.

### 5.6 Weekly check-in

La schermata più importante dell'app: è dove il sistema spiega cosa ha capito.
Foglio a tutta altezza, tre blocchi in ordine fisso.

```
1. IL VERDETTO
   "Il piano funziona: nessuna modifica."           title-2
   oppure "Target: 2 350 kcal (−50)"                metric-lg + delta
   sotto: la frase di spiegazione, body, secondario

2. COSA È SUCCESSO
   griglia 2×2 di card statistiche:
   peso tendenziale · TDEE stimato · media calorie · aderenza

3. PERCHÉ
   grafico del peso a 28 giorni con il target sovrapposto
   riga di confidenza: barra + "78% · basata su 26 pesate e 13 giorni di diario"
```

Un solo bottone in fondo: **Ho capito**. Nessuna scelta da fare, nessun campo da
riempire: il check-in comunica, non interroga. Se l'utente vuole intervenire, il
link secondario "Modifica obiettivo" è sotto, in `callout`.

### 5.7 Peso

```
inserimento: tastierino numerico grande, incremento ±0,1 con tap lungo per ripetere
             valore precompilato con l'ultima pesata: nove volte su dieci
             la cifra cambia poco e l'utente corregge invece di scrivere
grafico:     peso grezzo come punti tenui + trend come linea piena (vedi §6.3)
```

I punti grezzi non si nascondono mai: mostrarli è ciò che rende credibile la
linea di tendenza. Nasconderli fa sembrare il trend un'invenzione.

### 5.8 Impostazioni, profilo, obiettivi

**Impostazioni** — righe raggruppate in sezioni con intestazione `overline`,
divisori solo *fra* i gruppi, mai fra le righe. Ogni riga: etichetta a sinistra,
valore o controllo a destra, chevron solo se apre una sotto-schermata.

**Profilo** — dati che alimentano le stime (sesso, età, altezza, esperienza), con
una nota sotto ognuno che dice a cosa serve. Un campo di cui non si capisce
l'uso viene compilato a caso, e i dati sbagliati sono peggio di quelli mancanti.

**Obiettivi** — la schermata dove si sceglie il ritmo. Uno slider da −1,0% a
+0,5% del peso a settimana con feedback immediato:

```
−0,5 %/settimana  →  −0,42 kg/settimana  →  arrivi a 80 kg il 14 novembre
```

Le tre righe cambiano insieme mentre si trascina. Le zone non consigliate sono
marcate in `warning` con icona, ma **restano selezionabili**: l'obiettivo è
dell'utente, il sistema applica i pavimenti di sicurezza e lo dice.

---

## 6. Data visualization

Regole comuni a tutti i grafici. Vengono dagli anti-pattern della skill
`dataviz`, e ognuna nasce da un modo documentato di sbagliare.

- **Mai due assi y sullo stesso grafico.** L'allineamento fra le due scale è
  arbitrario e inventa una correlazione che nei dati non c'è. Due misure di scala
  diversa: due grafici, oppure entrambe indicizzate a 100 alla partenza.
- **Segni sottili, griglia recessiva.** Linee da 2 px, griglia capillare di una
  sola tacca dalla superficie, **continua e mai tratteggiata** (il tratteggio
  legge come "soglia" o "proiezione").
- **Mai un numero su ogni punto.** Etichetta diretta selettiva: l'ultimo valore,
  l'estremo, la serie che conta. Il resto lo portano asse e tooltip.
- **Legenda sempre presente da 2 serie in su**, assente con una sola (il titolo
  la nomina).
- **Il tooltip non è mai l'unico accesso al valore.** Ogni grafico ha la sua
  vista tabellare, raggiungibile da un'icona nell'intestazione della card.
- **Distacco di 2 px** fra segmenti di uno stack e barre adiacenti, e anello di
  2 px del colore della superficie sui marcatori sovrapposti — mai un bordo
  disegnato attorno ai segni.
- **Il contenitore include la fascia delle etichette dell'asse x.** Fissare
  l'altezza al solo grafico produce card con uno scroll verticale minuscolo.

### 6.1 Line chart

```
linea      2px, estremità arrotondate, colore della serie
punti      nascosti a riposo; 8px sul punto attivo, con anello di superficie 2px
griglia    solo orizzontale, 4-5 livelli, hairline
asse y     non parte da zero se i dati non lo richiedono (il peso non parte da 0),
           ma il fatto va dichiarato: l'asse mostra il minimo reale
asse x     4-5 tick, formato adattivo (g / g mese / mese)
smoothing  monotone cubic, MAI catmull-rom o bezier libere:
           le curve libere producono minimi sotto il minimo dei dati,
           cioè disegnano valori che non esistono
```

### 6.2 Area chart

Solo per grandezze cumulative o per bande di incertezza. Riempimento a **gradiente
verticale dal 18% allo 0%** del colore della serie, linea piena sopra. Mai aree
sovrapposte opache: da due serie in su si passa allo stacked o alle piccole
multiple.

### 6.3 Trend chart — il grafico firma dell'app

È il grafico su cui si gioca la credibilità del prodotto: mostra
contemporaneamente il rumore e il segnale.

```
punti grezzi     4px, colore serie al 22%, senza linea di collegamento
linea di trend   2,5px, colore serie pieno
banda            ±1σ, colore serie all'12%, senza bordo
target           linea capillare tratteggiata in terziario + etichetta a destra
                 (qui il tratteggio è corretto: è davvero una soglia)
proiezione       oltre l'ultimo dato, linea a 1,5px al 45% + banda che si allarga
                 separata dallo storico da un cambio di opacità, non da una linea
```

La banda è la traduzione visiva del principio 2. Un utente che vede il peso
oscillare dentro la banda capisce da solo che non è successo niente, e smette
di chiedere perché il target non è cambiato.

### 6.4 Stacked bar — macro giornalieri

```
barra      larghezza 60% del passo, radius 4 solo sulle estremità esterne
segmenti   distacco 2px del colore della superficie
ordine     sempre proteine → carboidrati → grassi, dal basso
etichette  dentro il segmento solo se ci stanno con padding; altrimenti fuori,
           altrimenti solo nel tooltip
target     tacca capillare orizzontale sopra la barra, non una seconda barra
```

### 6.5 Progress ring

Vedi §5.2. È un indicatore, non una torta: mostra **una** grandezza rispetto a un
obiettivo. Per confrontare quantità fra loro si usano le barre.

### 6.6 Heatmap — aderenza e densità di allenamento

```
celle      14×14 con gap 3, radius 3
scala      rampa sequenziale blu, 5 classi + "nessun dato" in surfaceVariant
legenda    scala discreta con etichette agli estremi, sempre presente
tooltip    data + valore + contesto
```

Massimo 5-6 classi: oltre, le classi adiacenti si confondono e tanto vale una
tabella. La cella "nessun dato" non è il passo più chiaro della rampa — è un
grigio neutro, altrimenti "zero" e "non registrato" diventano lo stesso colore.

### 6.7 Radar chart — con una riserva esplicita

Il prompt lo chiede, e va detto onestamente: **il radar è una forma debole**. Le
aree crescono col quadrato dei valori (esagera le differenze), l'ordine degli
assi cambia la forma percepita a parità di dati, e confrontare due poligoni
sovrapposti è più difficile che confrontare due file di barre.

Dove è accettabile: **un profilo su assi fissi e normalizzati**, letto come
forma complessiva e non come confronto di valori — per esempio l'equilibrio dei
gruppi muscolari nel mesociclo.

```
assi       5-7, mai di più, ordine fisso e documentato
scala      normalizzata 0-100%, griglia poligonale a 4 livelli
serie      massimo 2: attuale (slot 1, riempimento 15%) e riferimento (terziario)
etichette  sempre visibili sui vertici, valore numerico nel tooltip
```

Sotto ogni radar va la stessa informazione in barre ordinate, come vista
alternativa. Se il grafico a barre rende il radar inutile, quella è la risposta.

### 6.8 Timeline

Per la storia dei blocchi di allenamento e delle fasi nutrizionali.

```
traccia    orizzontale, altezza 28, radius-full
segmenti   colore della fase, distacco 2px, etichetta dentro se ci sta
oggi       marcatore verticale capillare in primary, sempre visibile
tap        apre il dettaglio della fase
```

### 6.9 Interazione

**Tooltip** — su line e area, mirino verticale + tooltip che segue il dito e
mostra *tutte* le serie a quella data. Su barre e celle, tooltip per singolo
segno. Ritardo di apertura 0 ms al tocco, 200 ms al passaggio del mouse.
Posizionamento che evita il dito: sopra il punto su mobile, mai sotto.

**Bersagli** — minimo 24 px anche se il segno è più piccolo. Su scatter densi si
usa uno strato di prossimità (punto più vicino), non il segno stesso.

**Zoom** — pizzico per scalare l'asse x, trascinamento per scorrere, doppio tap
per tornare al periodo intero. **L'asse y non si zooma mai a mano**: si adatta
al periodo visibile. Lasciare all'utente il controllo della scala verticale
significa lasciargli disegnare la conclusione che preferisce.

**Filtri** — una sola riga sopra tutti i grafici che governano, mai dentro la
card di un grafico. Cambiare periodo ridisegna tutto insieme.

**Ricarica** — durante un aggiornamento si tiene il disegno precedente al 45% di
opacità. Mai uno scheletro che lampeggia: fa saltare il layout e sembra un bug.

### 6.10 Accessibilità

- Nessuna informazione è portata dal solo colore: sempre etichetta, icona o forma
- Ogni grafico ha la vista tabellare
- Il dark non è un'inversione automatica: sono passi scelti e validati (§3.4)
- Riempimento a trama (45°/135°) disponibile per daltonismo grave, stampa e
  `forced-colors` — mai attivo per default
- `prefers-reduced-motion` disattiva le animazioni d'ingresso: i grafici
  compaiono già disegnati

---

## 7. Home

Una schermata, scorrimento verticale, **niente scroll orizzontale**. L'ordine
segue la frequenza con cui l'utente cerca l'informazione, non l'importanza
teorica.

```
┌───────────────────────────────────────┐
│ Martedì 3 agosto            [avatar]  │  title-3 + avatar → profilo
│                                       │
│ ┌───────────────────────────────────┐ │
│ │ CALORIE RIMANENTI                 │ │  ← la domanda numero uno
│ │ 640 kcal          ◗ anello 120px  │ │     metric-xl
│ │ di 2 350                          │ │
│ │ ─────────────────────────────────  │ │
│ │  ◯ Prot  ◯ Carb  ◯ Gras           │ │  ← tre anelli affiancati, 72px
│ │   118/185  140/240   48/72        │ │     metric-sm sotto ciascuno
│ └───────────────────────────────────┘ │
│                                       │
│ ┌─────────────────┐ ┌───────────────┐ │
│ │ PESO TREND      │ │ TDEE STIMATO  │ │  ← due card statistiche
│ │ 84,62 kg        │ │ 2 812 kcal    │ │
│ │ ▼ 0,41 kg/sett  │ │ conf. 78%     │ │
│ │ ▁▂▃▂▁▂▁ 28g     │ │ ▔▔▔▁▁▁ 28g    │ │
│ └─────────────────┘ └───────────────┘ │
│                                       │
│ ┌───────────────────────────────────┐ │
│ │ OGGI · Forza — Inferiore          │ │  ← allenamento del giorno
│ │ Squat · Stacco rumeno · Affondi   │ │
│ │ 5 esercizi · ~65 min      [Inizia]│ │
│ └───────────────────────────────────┘ │
│                                       │
│ ┌───────────────────────────────────┐ │
│ │ QUESTA SETTIMANA                  │ │  ← progressi settimanali
│ │ ▪▪▪▫▪▪▫  4 allenamenti su 5       │ │
│ │ Aderenza diario 93%               │ │
│ └───────────────────────────────────┘ │
│                                       │
│ ┌───────────────────────────────────┐ │
│ │ ⓘ Check-in disponibile     lunedì │ │  ← banner, solo quando c'è
│ └───────────────────────────────────┘ │
│                                       │
│ Obiettivo · Definizione −0,5%/sett  › │  ← riga di contesto, callout
└───────────────────────────────────────┘
                              [ + FAB ]
```

Perché quest'ordine: le calorie rimanenti si consultano **più volte al giorno**,
peso e TDEE una volta, l'allenamento una volta, i progressi settimanali quando
ci si pensa. L'obiettivo attuale sta in fondo perché cambia una volta al mese: è
contesto, non dato operativo.

Il check-in appare come banner solo nel giorno in cui è pronto e sparisce dopo
la lettura. Un elemento permanente che non ha sempre qualcosa da dire diventa
invisibile nel giro di due settimane.

---

## 8. Motion design

### Durate

```
instant     80 ms    cambio di stato (pressione, toggle)
fast       160 ms    fade, cambio di colore, comparsa di un tooltip
base       240 ms    transizione fra schermate, apertura di un foglio
slow       320 ms    ingresso di un grafico, foglio a tutta altezza
deliberate 480 ms    conteggio di un numero, riempimento di un anello
```

Sopra i 480 ms l'utente aspetta e se ne accorge. Sotto gli 80 ms non percepisce
un movimento, solo uno scatto.

### Curve

```
standard     cubic-bezier(0.2, 0, 0, 1)      quasi tutto
decelerate   cubic-bezier(0.05, 0.7, 0.1, 1) ciò che entra
accelerate   cubic-bezier(0.3, 0, 0.8, 0.15) ciò che esce
spring       massa 1, rigidità 380, smorzamento 30 — fogli e trascinamenti
```

I fogli trascinabili usano una molla, non una curva a durata fissa: devono
rispondere alla velocità del dito, e una curva fissa rende il rilascio innaturale.

### Microinterazioni

| Evento | Movimento | Aptico |
|---|---|---|
| Pressione di un bottone | scala 0,97, 80 ms | `selectionClick` |
| Serie salvata | pulsazione del bordo in success, 400 ms | `lightImpact` |
| Anello che si riempie | 480 ms `decelerate`, il numero conta insieme | — |
| Grafico che entra | linea che si traccia da sinistra, 320 ms, ritardo 40 ms | — |
| Barre che entrano | crescita dalla base, sfalsate di 25 ms | — |
| Target aggiornato | il numero vecchio sale ed esce, il nuovo entra dal basso | `mediumImpact` |
| Trascinamento su un grafico | il tooltip segue senza inerzia | `selectionClick` sui tick |
| Errore di validazione | oscillazione ±4 px, 200 ms | `heavyImpact` |
| Pull to refresh | anello che si riempie col trascinamento | `lightImpact` allo scatto |

L'aptico si usa per confermare che *qualcosa è stato registrato*, mai come
decorazione. Un'app che vibra a ogni tocco viene silenziata.

### Transizioni fra schermate

- **Navigazione fra le schede**: dissolvenza incrociata 160 ms, senza scorrimento
  laterale — le schede sono pari fra loro, non una dentro l'altra
- **Push di un dettaglio**: scorrimento da destra, 240 ms `standard`, con la
  schermata sotto che si ritira dell'8% e si scurisce
- **Card → dettaglio**: transizione di contenitore, la card si espande a schermo
  intero mantenendo il numero nella stessa posizione
- **Bottom sheet**: molla, con lo sfondo che si scurisce fino al 40%
- **Numero che cambia**: mai un cambio secco, sempre un conteggio di 480 ms — è
  ciò che comunica "questo valore è stato ricalcolato"

---

## 9. UX: una mano, pochi tap, insight

### Zona del pollice

Su uno schermo da 6,1" la zona comoda è il **terzo inferiore**. Da qui la regola:

- Ogni azione primaria sta sotto i 2/3 dell'altezza: FAB, bottoni di conferma,
  navigazione
- L'alto è **sola lettura**: titoli, valori, avatar
- Nessun controllo interattivo nell'angolo in alto a sinistra, il punto più
  lontano dal pollice destro
- I bottoni dei fogli stanno in fondo, a tutta larghezza, altezza 52 px
- Ogni schermata si chiude anche con lo swipe dal bordo, non solo col chevron

### Economia dei tap

| Azione | Tap | Come |
|---|---|---|
| Registrare il peso | 3 | FAB → Peso → conferma (valore precompilato) |
| Registrare un pasto abituale | 2 | FAB → il pasto è nei suggerimenti recenti |
| Vedere le calorie rimanenti | 0 | è la prima cosa sulla Home |
| Avviare l'allenamento di oggi | 1 | bottone sulla card di Home |
| Leggere il check-in | 1 | banner sulla Home |
| Cambiare obiettivo | 3 | Home → riga obiettivo → slider |

Il campo precompilato è la leva più efficace: peso di ieri, pasti recenti,
allenamento programmato. **Correggere è più veloce che comporre.**

### Insight automatici

L'app deve sembrare che lavori, e il modo è mostrare **conclusioni, non dati**.
Ogni insight ha la stessa forma in tre parti: osservazione, causa, conseguenza.

```
"Il peso è fermo da 12 giorni ma il dispendio stimato è sceso di 90 kcal:
 è il calo dei passi delle ultime due settimane, non un blocco del metabolismo."

"Hai chiuso 4 settimane di deficit. Il TDEE stimato è calato del 6%:
 nella norma, ma una settimana a mantenimento aiuterebbe a recuperarlo."

"Le proteine sono sotto il target 5 giorni su 7, tutte nei giorni di allenamento."
```

Regole che rendono gli insight sopportabili:

- **Massimo uno per apertura.** Due diventano rumore, tre diventano una newsletter
- **Mai un insight senza numero.** "Stai andando bene" non è un insight
- **Mai colpevolizzare.** "Le proteine sono sotto il target" e non "hai mancato
  il target": la differenza è fra un dato e un rimprovero
- **Silenzio quando non c'è niente da dire.** Un sistema che parla solo quando
  ha qualcosa viene letto; uno che parla sempre viene ignorato

### Stati vuoti

Ogni schermata senza dati mostra **cosa fare per riempirla** e quanto ci vuole
prima che il sistema diventi utile:

```
"Registra il peso per 7 giorni e potrò stimare il tuo dispendio reale.
 Fino ad allora uso una formula: 2 837 kcal, con un margine ampio."
```

Dichiarare l'attesa è ciò che impedisce all'utente di concludere che l'app non
funziona.

---

## 10. Flutter

Codice completo in [`flutter/tokens.dart`](flutter/tokens.dart) e
[`flutter/theme.dart`](flutter/theme.dart). Qui la struttura e le scelte.

### Struttura

```
lib/design/
  tokens.dart      spazi, raggi, elevazioni, durate, curve, colori grezzi
  theme.dart       ColorScheme, TextTheme, ThemeData, temi dei componenti
  charts.dart      palette dei grafici + specifiche dei segni
  icons.dart       set di icone
```

### ColorScheme

Material 3 in modalità **colori espliciti, non generati**: `ColorScheme.fromSeed`
produce armonie gradevoli ma imprevedibili, e i colori dei grafici sono passati
per un validatore — non possono essere il risultato di un algoritmo di
armonizzazione. Ogni ruolo è scritto a mano.

I colori dei grafici **non stanno nel `ColorScheme`**: Material non ha ruoli per
le serie, e infilarli in `tertiary` o `surfaceTint` significa che prima o poi un
componente li userà per un bordo. Vivono in una `ThemeExtension` dedicata
(`ChartColors`), che è il meccanismo giusto per estendere il tema con ruoli
propri.

### Temi dei componenti

Definiti nel tema, mai per widget: `CardTheme`, `FilledButtonTheme`,
`NavigationBarTheme`, `FloatingActionButtonTheme`, `SegmentedButtonTheme`,
`BottomSheetTheme`, `InputDecorationTheme`, `DividerTheme`, `SnackBarTheme`,
`TooltipTheme`. Se un widget ha bisogno di uno stile diverso, prima si verifica
che non sia un componente nuovo travestito.

### Icone

Set unico a **tratto 1,75 px su griglia 24**, estremità arrotondate, giunzioni
arrotondate. Le icone della navigazione hanno la variante piena per lo stato
attivo; tutte le altre esistono solo in versione a tratto.

Copertura minima: peso, pasto, allenamento, cardio, progressi, obiettivo,
calendario, check-in, impostazioni, profilo, informazioni, chevron, più,
modifica, elimina, esporta, importa, tabella, grafico, filtro, freccia su/giù.

Sorgente consigliata: **Lucide** (tratto coerente, licenza ISC, copertura ampia),
con le poche icone specifiche di dominio disegnate sulla stessa griglia.

---

## 11. Tre varianti di stile

Le tre condividono **struttura, spaziatura, tipografia e regole dei grafici**.
Cambiano superfici, accenti e densità. Sono temi, non design diversi: si passa
dall'una all'altra cambiando i token, senza toccare i componenti.

### A. Scientific Minimal

**Filosofia.** Il dato non ha bisogno di essere venduto. L'interfaccia sparisce:
niente colore che non porti informazione, densità alta, tutto quello che serve
sullo stesso schermo. È il linguaggio di uno strumento di misura.

**Palette.**

```
background   #F7F8FA / #0C0E11        superfici quasi neutre, leggermente fredde
surface      #FFFFFF / #16181C
primary      #2F6BEB / #5B8DFF        blu unico accento, usato con parsimonia
grafici      gli otto slot di §3.3
divisori     visibili: la griglia è parte del linguaggio
```

**Tipografia.** Inter, scala compatta (un passo sotto quella base), `metric-lg`
al posto di `metric-xl` per i numeri protagonisti. Sottotitoli in `overline`
maiuscoletto su ogni sezione.

**Componenti distintivi.** Card senza raggio (radius-xs ovunque). Tabelle come
cittadini di prima classe, affiancate a ogni grafico. Densità: 3-4 card sopra la
piega invece di 2. Nessuna ombra, mai.

**Punti di forza.** Massima informazione per schermata; invecchia bene; il costo
cognitivo del colore è zero perché il colore significa sempre qualcosa.

**Quando sceglierla.** Utente esperto, che consulta l'app più volte al giorno e
sa già cosa cerca. Se il pubblico sono atleti e allenatori, questa.

---

### B. Apple Premium

**Filosofia.** Lo spazio bianco è il messaggio: se c'è tanto vuoto attorno a un
numero, quel numero conta. Poche cose per schermata, ognuna trattata con
generosità. È il linguaggio di un prodotto costoso.

**Palette.**

```
background   #FBFBFD / #000000        il nero puro in dark: su OLED il contrasto
surface      #FFFFFF / #1C1C1E        è massimo e i bordi spariscono davvero
primary      #2F6BEB / #5B8DFF
grafici      gli stessi otto slot, ma usati al massimo a tre per volta
divisori     quasi assenti: separa lo spazio
```

**Tipografia.** SF Pro (Inter come fallback), scala **ampia**: `display` 44 px
per il numero principale di ogni schermata, `body-lg` come testo standard.
Interlinea generosa (1,5 sul corpo).

**Componenti distintivi.** Una card protagonista per schermata, a tutta
larghezza, con un solo numero grande. Anelli di progresso grandi (120 px).
Raggi ampi (radius-lg ovunque). Fogli che coprono lo schermo con la molla.
Header grande che si contrae allo scroll.

**Punti di forza.** Percezione di qualità immediata; bassissimo carico cognitivo;
funziona benissimo alla prima apertura.

**Quando sceglierla.** Pubblico ampio e non tecnico, o quando la ritenzione dei
primi sette giorni conta più della densità. È anche la variante che regge meglio
gli screenshot dello store.

---

### C. Performance AI

**Filosofia.** L'app non mostra dati: mostra conclusioni. Gli accenti reagiscono
allo stato dell'utente e la lettura viene guidata invece che lasciata libera.
Rischio calcolato: se il sistema sbaglia una conclusione, questa variante la
amplifica.

**Palette.**

```
background   #0C0E11 / #0C0E11        dark come modalità PRIMARIA, il light è la variante
surface      #16181C
surfaceVariant #1D2026
primary      #5B8DFF
accento dinamico: cambia con il regime, non con l'umore
             deficit     → teal    #10A183
             mantenimento→ blu     #5B8DFF
             surplus     → arancio #D9713C
grafici      gli otto slot dark, più usati: 4-5 serie per grafico
```

L'accento dinamico è l'unica libertà che questa variante si prende, e ha una
regola precisa: **cambia solo al cambio di regime confermato**, cioè al massimo
una volta ogni due settimane. Un accento che cambia ogni giorno diventa rumore
e fa perdere il riferimento.

**Tipografia.** Inter con `cv05`/`ss03`, pesi più marcati (650-700 sui titoli),
tracking negativo più deciso (−0,025em sul display). Numeri con la variante
tabulare anche nelle card, per l'effetto strumentale.

**Componenti distintivi.** Card di insight in cima alla Home, con la conclusione
in `title-3` e i numeri di supporto sotto. Sparkline ovunque, anche nelle righe
di lista. Grafici con banda di proiezione sempre visibile. Timeline dei blocchi
in evidenza. Micro-animazioni sui dati aggiornati (pulsazione breve sul valore
che è cambiato dall'ultima apertura).

**Punti di forza.** Sembra che l'app pensi; ottima densità informativa; il dark
come default riduce il consumo su OLED e sta bene in palestra.

**Rischio da mettere in conto.** Amplifica gli errori del modello. Va accoppiata
a una comunicazione onesta dell'incertezza (principio 2), altrimenti le
conclusioni sbagliate arrivano con la stessa sicurezza di quelle giuste.

**Quando sceglierla.** Quando il motore di stima è maturo e validato, e il
pubblico apprezza la guida più dell'autonomia. Non come variante di lancio.

---

### Confronto

| | Scientific Minimal | Apple Premium | Performance AI |
|---|---|---|---|
| Densità | alta | bassa | media-alta |
| Card sopra la piega | 3-4 | 1-2 | 2-3 |
| Colore | solo dove significa | solo dove significa | accento dinamico |
| Modalità primaria | light | light | **dark** |
| Raggi | 6 px | 20 px | 14 px |
| Curva di apprendimento | ripida | nulla | media |
| Rischio | sembra austera | sembra povera di dati | amplifica gli errori |
| Pubblico | esperto | ampio | fedele |

**Raccomandazione.** Lanciare con **Apple Premium**, che protegge la prima
settimana, e offrire **Scientific Minimal** come impostazione ("densità: comoda /
compatta") per chi resta. Performance AI quando il motore di stima ha superato
la validazione su dati reali: è la variante che promette di più, e le promesse
vanno mantenute.
