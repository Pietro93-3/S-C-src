# S&C — Strength & Conditioning

PWA personale per programmare e registrare allenamenti di forza e condizionamento.
Gira interamente in locale: nessuna chiamata di rete, tutti i dati in `localStorage`.
Interfaccia in italiano, usata da telefono.

**Stack:** Vite 5 + React 18 + Vitest (jsdom). Nessuna libreria di UI: gli stili sono
inline, i token stanno in `src/lib/tokens.js`.

---

## Comandi

```bash
npm install          # una volta, dopo aver clonato
npm run dev          # server di sviluppo su :5173
npm test             # suite completa — deve restare tutta verde
npm run build        # produzione in dist/
```

### Su Windows, se npm non parte

Due trappole di questa macchina, indipendenti dal progetto:

1. **Node può non essere nel PATH della shell.** Aggiungerlo per la sessione:
   `$env:PATH += ';C:\Program Files\nodejs'`
2. **La `&` in `Desktop\S&C` rompe `npx`**, che passa il percorso a `cmd` senza
   quotarlo. Chiamare gli eseguibili direttamente con node:
   ```powershell
   node ".\node_modules\vitest\vitest.mjs" run
   node ".\node_modules\vite\bin\vite.js" build
   ```
   Rinominare la cartella senza `&` fa sparire il problema una volta per tutte.

---

## Pubblicazione

Il repository GitHub `Pietro93-3/S-C` **non contiene il sorgente**: contiene il sito
già compilato, servito da GitHub Pages. Sta in una cartella separata (`../S-C-repo`).

Rilascio:

1. `npm run build`
2. copiare `dist/index.html` e `dist/assets/*` dentro `S-C-repo/`
3. **incrementare `CACHE_VERSION` in `public/sw.js` prima della build** (v38 → v39, …) e copiare anche `dist/sw.js`:
   la build scrive quel numero nell'app, e `index.html` lo confronta con quello del service worker
4. commit e push da `S-C-repo`

Il passo 3 non è opzionale. La build produce nomi di file fissi
(`assets/index.js`, `assets/index.css`, vedi `vite.config.js`): l'URL non cambia mai
fra una versione e l'altra, quindi il browser confronta il service worker byte per
byte per decidere se c'è un aggiornamento. Se `sw.js` è identico, l'utente continua a
vedere la versione vecchia anche dopo il push.

Basta riaprire l'app: il service worker chiede i file saltando la cache del browser, e se l'app era
rimasta aperta `index.html` la ricarica da sola quando non si perde niente (`window.__scLibera` in
`App.jsx`), altrimenti mostra "Aggiorna". Con rete lenta dopo 3 secondi parte la copia salvata.

---

## Come è fatto

```
src/
  App.jsx                  root: viste, overlay, gestione del tasto "indietro"
  store/
    useAppState.js         tutto lo stato + persistenza su localStorage (chiavi pb_*)
    AppContext.jsx         il contesto che lo distribuisce
  views/                   Calendar, Dashboard (Progressi), Nutrition, Timer,
                           Conditioning, Protocolli
  components/              DayLog (la scheda del giorno), SetPopup, Glossario, …
  data/                    protocolli, esercizi, WOD, circuiti di condizionamento
  lib/                     logica pura, senza React — è qui che vivono i calcoli
  *.test.js(x)             i test stanno accanto al codice, non in una cartella a parte
```

### Regole che si pagano care se si dimenticano

- **`lib/` non importa React.** È la parte testabile senza DOM: i test `.js` girano in
  ambiente node, solo i `.jsx` in jsdom (vedi `environmentMatchGlobs` in `vite.config.js`).
- **Le date sono stringhe locali `YYYY-MM-DD`, mai `toISOString()`.** In Italia la
  mezzanotte locale cade nel giorno prima in UTC, e le finestre "ultimi 28 giorni"
  finivano per contarne 29. Usare `lib/dateKeys.js`.
- **I protocolli precompilano kg *e* ripetizioni.** Per distinguere una seduta svolta
  da una solo programmata serve il timbro `ts` (lo scrive `updateSet`) o la spunta
  `eseguita`. Guardare i numeri non basta: c'è già scritto tutto.
- **Verde = fatto, ovunque** (riquadro della serie, pallini del calendario): si decide solo con
  `serieSvolta` / `sedutaFatta`. Le serie aggiunte o copiate dall'app nascono con `daFare: true`,
  che vince sugli altri segni e lo toglie `updateSet`. Per sapere se una seduta si può
  riscrivere o cancellare usare `sedutaToccata`. Peso vuoto e nessun segno = non compilata, mai fatta (solo per chi un peso ce l'ha: `vuoleIlPeso`).
- **Peso in grigio** = quello dell'ultima volta, solo suggerito. Il pallino dello sforzo e la spunta lo scrivono (`comeIlGrigio` in `InlineSetCard.jsx`), ripetizioni comprese; mai in un giorno futuro.
- **I carichi dei metodi vengono dai *carichi di riferimento***
  (`lib/carichiRiferimento.js`): il meglio degli ultimi 30 giorni, col massimale del
  profilo solo come riserva. Non usare `profile.squat1rm` direttamente.
  Contano le serie fino a 6 ripetizioni; una più lunga solo se fatta con almeno lo stesso peso (`massimaleDaSerie`): 32,5 × 9 poi × 6 da stanco non è un calo. Una regola sola per carichi e Progressi.
- **Schermata Protocolli**: in cima quello in corso (`ProtocolloInCorso.jsx`: anello, prossima seduta, tasti piccoli), che non si ripete nell'elenco; gli altri sono righe, i metodi stanno chiusi.
- **Modifiche a un protocollo in corso** (`ConfermaModifiche.jsx`): `salvaProtocollo` tiene in `protocolState.prima` com'era; finché è diverso l'app chiede "Vuoi confermare le modifiche?" e solo allora riscrive il diario.
  In pausa non chiede: valgono riprendendolo. "Ricalcola i kg" serve senza modifiche, coi massimali saliti.
- **Tenere premuto per spostare** (`components/useTrascina.js`): gli esercizi dei due tipi di protocollo. Le frecce nella riga aperta restano, per chi non trascina.
- **Tasti**: uno solo grande per schermata (`btnPrimary`); le azioni secondarie sono pastiglie piccole (`pastiglia` in `lib/stiliSetup.js`, con la classe `tocco`), non tasti larghi in fila.
- **I protocolli li crea l'utente** (`pb_miei_protocolli`), componendo i metodi di
  `lib/metodi.js`; le tabelle sono solo numeri. I programmi pronti di una volta sono stati tolti (v130): in
  `data/protocols.js` ne restano nome e durata, perché le sedute in diario ne citano l'id. Non rimetterli.
- **Protocolli a settimane** (`lib/settimane.js`, `views/ProtocolloSettimane.jsx`): hanno `piano` al posto di `sedute`, copiato dal diario o fatto a mano;
  distinguerli con `aSettimane(p)`. In diario le sedute nascono senza `daFare` né risultati. `ex.settMetodo` = settimana del metodo di quell'esercizio e vince su
  quella del protocollo. `ex.previsto` = cardio programmato: fatto, scrive `runData` e conta come un'attività libera (luogo e dislivello compresi).
- **Circuiti e cardio nei protocolli** (`lib/voceInDiario.js`): voci `{ t: "circ" }` e `{ t: "cardio" }`, uguali nei due tipi. Nei protocolli a sedute stanno in `esercizi`
  accanto agli esercizi, che `t` non ce l'hanno: prima di leggere `e.nome` o `e.metodo` guardare `eVoce(e)`. `piuMin` = minuti in più a settimana.
- **Intervalli nei protocolli**: `reps: "8-10"` è un testo, `serieMax` un numero facoltativo accanto a `serie`, `rec: "2'-4'"` il recupero (`scriviRecupero`); il timer prende il più corto. In diario nascono le serie minime; le altre si aggiungono
  dal riquadro tratteggiato "fino a 5", e non contano finché non ci sono.
- **Settimana per settimana** nei protocolli a sedute: `e.perSett[w]` = i numeri di quella settimana, tutti insieme. Leggerli sempre con `valoriSettimana(e, w)`, scriverli con `cambiaSettimana`:
  `pct` e `reps` ci sono solo se scritte a mano, altrimenti seguono l'aumento (`passo` in punti di %, `piuReps` in ripetizioni). I numeri di partenza si cambiano con `cambiaBase`.
- **Plank e tenute** nei protocolli a sedute (`aTempo(e)`): `reps` sono secondi, e in diario diventano `sec` con le ripetizioni vuote.
- **Stima di un protocollo** (`lib/stimaProtocollo.js`): costruisce le sedute vere e le conta con `serieSettimanaliPerGruppo`, la funzione di Progressi. Non rifare il conto a parte.
  Forza, massa e resistenza: le fasce di Progressi (1-5, 6-12, 13+) corrette dalla percentuale. Il cardio passa da `riepilogoCardio`; un circuito senza durata resta fuori dai minuti e si dice.
- **Protocollo non ancora cominciato** (`lib/carichiInAttesa.js`): i massimali usati stanno in `protocolState.carichi`; fino alla prima serie svolta, se salgono, si alzano i kg
  delle sue sedute (mai quelli scritti a mano, mai in giù). Dopo restano fermi: li ricalcolano solo "Ricalcola i kg" e la conferma di una modifica.
- **Superset**: `ss: true` = in superset con la voce dopo, uguale nei due tipi di protocollo; in diario diventa `superset`. Sull'ultima voce non vale.
- **ABA / BAB**: con meno sedute che giorni le sedute girano da sole (`ordineSolito`); `ordine` in `p.calendario` c'è solo se l'utente l'ha cambiato: leggerlo con `ordineScelto`.
  Giorni e ordine si scelgono già modificando il protocollo, perché le serie a settimana dipendono da quelli.
- **Rimandare** (`lib/rimanda.js`): sposta quello che resta del protocollo; ogni seduta tiene `settimana` e `giornoNellaSettimana`. Per questo la conferma delle modifiche
  passa da `ricolloca` (o da `aggiornaSedute`), che cerca le sedute per quei due numeri e non per data. **Fine** (`lib/fineProtocollo.js`): prima settimana contro la migliore dopo, mai
  contro l'ultima, che spesso è di scarico. `setPaginaProtocolli` apre Protocolli su una pagina precisa.
  I protocolli fatti si ricavano dal diario (`protocolliFatti`), non si salvano; fra due protocolli si confronta il massimale stimato della serie migliore, mai i kg.
- **I nomi degli esercizi si salvano in italiano e si mostrano in inglese**: il nome è
  la chiave dello storico. A schermo passare sempre da `nomeEn()` / `testoEn()`.
- **`* { touch-action: pan-y }`** in `styles.css` impedisce a iOS di consegnare i
  gesti orizzontali al JS: i caroselli usano lo scroll-snap nativo, non handler.
- **`* { overscroll-behavior: contain }`** rende ogni `overflow: hidden` un contenitore
  di scroll che rifiuta di propagare al genitore. È stata la causa di più di un
  "la pagina non scrolla".
- **Afterburner ha una scheda sua** (`lib/afterburner.js`, `Afterburner.jsx`, `TimerTappe.jsx`): profilo,
  cronometro a tappe (`mode: "tappe"`) che a fine lavoro scrive da solo `runData` + `sprint`. In
  `runData.sec` ci va solo la Zona 2. In diario ▶ sta accanto al nome (`AvviaAfterburner`) e fatto si chiude come gli altri circuiti. Le modifiche al piano del giorno stanno in `ex.aft`.
- **Recupero fra le serie** (`lib/recupero.js`, `Recupero.jsx`): lo avvia `updateSet` quando una serie
  di oggi passa da "da fare" a "fatta", non i componenti. Si vede nella voce Timer della barra e cede
  a un cronometro vero (`timerOccupato`). La durata: scelta per l'esercizio, poi quella scritta, poi `base`.
  Il tasto "Avvia" della scheda (`avviaRecuperoAMano`) parte sempre, anche con l'automatico spento; se la serie si spunta entro 30 s il conto non riparte.
- **Stile unico** (`stile_unico.test.js` lo controlla): testi solo a 13·15·17·20·26·34 (oltre, le cifre
  giganti; 11 solo i nomi della barra in basso); i titoli delle schermate a 20; due grigi, `ui.t2` e `ui.t3`. Un colore, un significato: lime = si tocca, è selezionato o è
  un progresso; verde = fatto; arancione = attenzione; blu nel timer = riposo. Altri colori solo per
  distinguere dati (macro, gruppi muscolari, sforzo), mai per decorare una sezione.
- **Schermo a colore pieno** (`components/SchermoFase.jsx`, colori in `FASI` di `lib/tema.js`): mentre un cronometro corre la pagina prende il colore della fase. I testi fuori dai riquadri
  si colorano con `su(…)`; quello che sta sul colore e ha uno sfondo suo usa `ui.card`. Zona 2, riscaldamento e ritmo costante restano scuri; pausa e fine pure.
- **Anelli del calendario** (`lib/anelliGiorno.js`, `components/AnelloGiorno.jsx`): fuori i pesi, che si chiudono serie dopo serie; dentro cardio (rosso) o circuiti (viola); lime spento = in programma.
  Quello che scrive il cronometro sta dove sta il suo circuito (finisher coi pesi, CBI e CAI nel cardio): viola solo il resto. Un giorno futuro non è mai verde. Mese e striscia usano lo stesso componente: disco pieno = giorno aperto, numero acceso = oggi.
- **Giorno senza allenamento** (`GiornoVuoto.jsx`, `lib/prossimaSeduta.js`): luna, "Oggi riposi" e una riga sulla prossima seduta; il riposo non è una pagina da riempire.
  "Aggiungi" e "Copia un giorno" (`TastiGiorno.jsx`) sono gli stessi in fondo a ogni giorno.
  La luna (`lib/luna.js`, `Luna.jsx`) ha la fase vera del giorno e si ridisegna solo mentre si muove. Sempre grigia, mai del colore dell'app.
- **Copia un giorno** (`lib/copiaGiorno.js`): gli allenamenti diversi fra loro, una volta sola; prima i fatti, poi quelli mai fatti.
- **Tasto indietro** (`lib/pilaIndietro.js`, `useIndietro(chiudi, aperto)`): chiude solo l'ultima cosa aperta. Ogni foglio, menu o pagina interna nuova deve chiamarlo (`Foglio`, `ConfirmDialog` e `PaginaInterna` lo fanno già), prima di ogni `return null`.
- **Barra in basso** (`BarraSezioni.jsx`): icona e nome accesi = la sezione aperta, una sola; pillola tenue = un tempo che corre mentre si è altrove.
  Alta 50 px (`--navbar-h`): il tasto prende tutta l'altezza, sotto i 44 il dito non ci arriva. Quello che ci si appoggia usa la variabile.
- **Schermata Timer**: niente titolo, lo dice già la barra in basso; prima di partire (`PreparaTimer.jsx`) un anello già diviso com'è il lavoro (`lib/disegnoTimer.js`), sotto le caselle da toccare e una riga di tasti piccoli che aprono
  esercizi e suoni: niente che serva di rado resta aperto. Un formato nuovo va aggiunto a `disegnoTimer` e a `righe()`.
  "Avvia il timer" parte subito (con la preparazione) e resta fisso in fondo; la pagina col ▶ è solo per i circuiti, dove prima si legge.
  Suoni, preparazione e recupero stanno in `OpzioniTimer.jsx`. ✕ e ↺ a cronometro partito chiedono. Le cifre si misurano su `LATO`, il lato del cerchio.
- **Copia fuori dal telefono** (`lib/salvataggio.js`): `sc_copia_fuori` non ha il prefisso `pb_` di
  proposito, così non entra nei backup. Chrome su Android non condivide i `.json`: si mandano come `.txt`.
- **Copia nella cartella** (`lib/cartella.js`): solo Chrome, una al giorno, in `sc_cartella` + IndexedDB. Su Android la scrittura non è atomica: una copia sola, ma sempre un file
  nuovo, riletto, e solo dopo si tolgono i vecchi. Il permesso può decadere: si richiede solo da un tocco. Non spegne il promemoria, che è per il telefono perso.
- **Copie nell'app** (`lib/storage.js`, `lib/compressione.js`): compresse nel campo `z`; quelle vecchie hanno `json`. Si leggono solo con
  `leggiCopia()`, asincrona come `createInternalBackup()`. Se una non ci sta, `copiaFallita()` lo fa dire all'app.
- **Spazio** (`lib/alleggerisci.js`): all'avvio toglie dalle sedute quello che pesa e non serve. Ogni serie nasce già scritta in calendario: un campo in più sulla serie
  si moltiplica per centinaia. `note` = scritta dai metodi, non si mostra; `nota` = dell'utente, non si tocca.
- **Calcoli su tutto il diario**: nel DayLog passano da `ricorda()` (`lib/memoria.js`), perché la vista si rimonta a ogni ritorno. Lo stato
  è immutabile: chi riceve quei risultati non li modifica.
- **Scheda dell'esercizio compatta** (`Tasto.jsx`, `InlineSetCard.jsx`): sotto il nome una riga sola di tasti ("Max", "Warm up", recupero ▶), che aprono i pannelli sotto. Quattro serie per fila (`QUARTO`),
  in flex perché fra le serie passano i riquadri dei metodi. Nome e kg a 17, ripetizioni a 13, i kg senza unità: a 320 px "102,5" deve leggersi intero. Più piccolo di così no. `ex.rec` si scrive solo se è un intervallo o se il tasto non c'è.
- **Finisher e circuiti in diario**: ▶ tondo accanto al nome (`TastoCronometro`); "Sostituisci" sta solo nei tre puntini; niente + (non hanno serie di pesi). Il risultato è una riga: toccandola, volte precedenti e cestino
  (`StoricoCircuito`); con un record la stellina, non anche "Meglio di ieri". Della descrizione si vede la prima riga dello `schema` che non sia il riscaldamento, il resto si apre toccandola (`Descrizione.jsx`).
  Chi è già finito quando si apre il giorno (`circuitoFinito`) si vede chiuso (`CircuitoChiuso.jsx`); chi finisce mentre si è lì resta aperto.
- **Sotto il nome di un esercizio** (`lib/testoEsercizio.js`): una riga sola ("4-5×8 @ 70% · rec 2'-5'"). Il commento salvato dai protocolli la ripete: a schermo se ne mostra solo quello che non c'è già altrove.
  I metodi non hanno riquadri: una riga di testo grigio, solo per quello che la tabella del metodo non dice.
- **Riscaldamento e dischi** (`lib/riscaldamento.js`): bilanciere 20, dischi da 25 in giù. È solo un
  suggerimento a schermo, non scrive serie nel diario; sparisce appena si spunta la prima serie. Si legge "ripetizioni × kg" ("5 × 40 kg"). Col peso non scritto parte da quello dell'ultima volta.
- **"Questa settimana" va da lunedì a domenica** (`lunediDi` in `dateKeys.js`). Gli ultimi 7 giorni
  sono un'altra cosa e vanno chiamati così.
- **Risultato a mano** (`RisultatoCircuito.jsx`): va in `timerWodLog` con `aMano: true`, stesso formato del timer.
- **Record** (`lib/recordSerie.js`, `lib/recordCardio.js`): la stellina si calcola, non si salva. Nel cardio
  solo passo, distanza e circuiti a tempo o AMRAP; mai la durata, mai l'Afterburner. Il timer salva i
  risultati come testo ("12:30"): leggerli con `valoreRisultato`.
- **I miei circuiti** (`lib/mieiCircuiti.js`, `pb_miei_circuiti`): si creano e si modificano nella schermata del
  Timer (`circuitoBozza`). Nel diario ne resta una copia in `condData.mio`; `prova` dice se due risultati
  sono confrontabili. `ex.fatto` = circuito con un risultato, lo scrive `logTimerWod`.
- **Un risultato si vede una volta sola**: se il circuito è nella scheda del giorno sta lì ("Oggi"), non anche in `TimerWodList`.
  I giri toccati sul cronometro passano da soli al finisher (`giriDalTimer`).
- **Cardio a fasi** (`lib/fasi.js`, `FormFasi`, `TimerFasi`): i CBI/CAI creati dall'utente sono circuiti miei con
  `mode: "fasi"`. In corso la sessione è `mode: "tappe"` con `cond`; senza `cond` è l'Afterburner.
  Una fase ha una misura sola: `sec`, `m` o `libera`; le ultime due nel cronometro sono tappe con `sec: null` che chiude
  il tasto "Fatto". I cfg della v100 (`{ volte, forte, lento }`) vivono ancora nei dati: leggerli sempre con `normale()`.
- **`runData.dalTimer`** = id del risultato che ha scritto quei minuti: `removeTimerWod` li toglie insieme; una correzione a mano perde il segno e resta.
  Limiti contro le cifre sbagliate: `lib/misureCorpo.js` (peso, girovita) e `CARDIO_MAX` (`lib/schedule.js`).
- **Togliere dal diario** (esercizio, serie, cardio, risultato, giorno): dai componenti sempre con `conAnnulla(testo, giorno, () => remove…)`, che mostra "Annulla".
- **Battiti** (`lib/battiti.js`, `Battiti.jsx`): `bpm` in cardioLog e `runData`, sempre facoltativi. Si confrontano solo prove uguali e di durata simile;
  non dire mai "sei migliorato" e basta, la resistenza della spinbike l'app non la conosce.
- **Salita** (`data/cardio.js`): `salita: true` (escursione, trail, bici) = `luogo` e `dislivello` in metri, solo in cardioLog; `montagna: true` (escursione, trail) = durata
  in ore a schermo, sempre `durataMin` nei dati, e fuori da `MEZZI_CIRCUITO`. Il trail non è "corsa": il passo in salita falserebbe tempi e livello. Con una salita i
  battiti si confrontano solo nello stesso posto. Il totale dell'anno sta in `raccontaAnno().salita`.
- **I 150 minuti dell'OMS** (`lib/statsCardio.js`): facile e moderato 1 a 1, intenso doppio; fuori solo la camminata facile e ciò che non ha intensità. "Facile" nell'app è la Zona 2, non l'attività leggera dell'OMS.
- **Suoni** (`lib/suonoTimer.js`): i timer chiamano `segnala("conta" | "via" | "riposo" | "fine" | "meta")`, mai una
  nota; lo stile lo sceglie l'utente. **EMOM** (`lib/emom.js`): `min` dice in che minuto sta un esercizio.
- **Audio su iPhone** (`lib/suonoTimer.js`): in silenzioso Safari zittisce la pagina. `audioSession.type = "playback"` lo evita ma ferma la musica delle altre app: è una scelta (`sc_suona_in_silenzioso`), mai il valore di partenza.
  Dopo un'interruzione lo stato è `interrupted`, non `suspended`: guardare sempre `!== "running"`. Le note passano da `suona()`. La vibrazione su Safari non esiste: il suo tasto si mostra solo con `navigator.vibrate`.
- **Testi e nomi dei circuiti sono scritti da noi** (dicembre 2026): non copiarli né tradurli da libri o siti, nemmeno i nomi propri. I nomi possono cambiare, gli `id` no:
  `lib/nomiCircuiti.js` riallinea all'avvio diario e risultati. Il nome di un circuito non dice mai che muscolo allena: vale `ex.gruppo`.
- **Niente maiuscolo continuo**: nomi dei circuiti ed etichette in minuscolo con l'iniziale grande ("Corsa variabile"); restano le sigle (AMRAP, EMOM, CBI). Mai `textTransform: "uppercase"`.
- **Spinbike**: `mezzo: "cyclette"` nel catalogo = il circuito parte da lì; `spin: true` = va bene anche lì. Il filtro in Condizionamento usa tutti e due.
- **Condizionamento** (`views/ConditioningView.jsx`): senza titolo, come il Timer; in cima i circuiti fatti negli ultimi 90 giorni (`lib/circuitiSoliti.js`, si calcolano), poi le categorie con un nome in parole, una aperta alla volta.
  Le righe di uno schema si mostrano con `rigaCircuito()` (`lib/rigaCircuito.js`), che le scrive tutte allo stesso modo: l'originale non si tocca, lo legge il cronometro.
  Le versioni (Classica, Base, Avanzata) stanno una volta sola: la riga che le spiega è quella che le sceglie.
- **WOD** (`components/WodPanel.jsx`): righe col proprio record (★), RX o Scaled si sceglie una volta e vale per tutto; il cronometro è quello del Timer, non ne ha uno suo.
- **"Murph" è un marchio**: il WOD ha un nome nostro, l'`id` resta `murph`. Mai scrivere CrossFit nell'app.
- **Livelli di forza** (`data/strengthStandards.js`): curve calcolate da `strumenti/standardForza.py` su OpenPowerlifting. Solo squat, panca e stacco; uomini e donne a parte.
- **Crediti** (Impostazioni → Crediti e licenze, `public/licenze.txt`): aggiungendo una libreria, un font o dei dati di altri, metterli lì.
- **Circuiti CAI a intervalli** (`lib/fasiCatalogo.js`): partono col cronometro a fasi; aggiungendone uno, metterlo lì. `timerDelCircuito(ex)` è l'unico
  modo di sapere che timer ha un circuito in diario. `ex.giriCircuito` = giri scelti. Lo schema di Base/Avanzata sta in `data/versioniCircuiti.js`: se una
  versione cambia giri, esercizi o durata va scritto lì. Recuperi e regole devono stare nello `schema`: il diario non mostra la descrizione.
- **Minuti del cardio**: CBI e CAI li scrive il timer a fine lavoro (`segnaCircuitoFatto`); si chiedono all'aggiunta solo in un giorno passato.
- **Il timer di un circuito si legge dallo `schema`** (`lib/timerDaCondizionamento.js`), mai dalla
  descrizione: quella serve solo per la durata della versione scelta. Aggiungendo un circuito con un
  formato dichiarato, metterlo nella tabella di `timer_condizionamento.test.js`.
- **Per i numeri usare `<CampoNumero>` (`intero` senza decimali), mai `select()` al tocco** (Android apre il menu "Copia, Taglia") **né `<input type="number">`**: legge la
  virgola secondo la lingua del browser, e "82,5" diventava 825.
- **`sw.js` deve precaricare anche `assets/index.js` e `.css`**, o la prima apertura offline dopo
  un aggiornamento è una schermata vuota. `public/sw.js` e quello di `S-C-repo` restano uguali.
- **Nutrizione ha tre schede, una domanda ciascuna**: Oggi (quanto resta), Andamento (sta
  funzionando?), Piano (dove voglio arrivare). I calcoli comuni stanno in `NutritionView.jsx`; le
  analisi si aprono da una riga, non si aggiungono in fila. La direzione (perdere/mantenere/
  aumentare) si deduce dal peso da raggiungere: `direzionePeso()`.
- **Quanto si consuma viene da `stimaAdattiva` e basta**, calcolata una volta in `NutritionView`. Prima di toccarne i
  parametri: `node docs/nutrizione-adattiva/coorti.mjs` (tre anni simulati; accetta la cartella di un'altra versione per
  confrontarle). Il minimo di calorie è `pavimentoCalorico()`, mai kcal/kg da sole. Con una fase scelta la direzione è sua.
- **Quantità senza unità**: "50" si legge "50 g" e "1" "1 pezzo" con `qtaLeggibile()`, solo a schermo; nei dati resta com'è scritta. I campi di un cibo sono un componente solo (`CampiCibo.jsx`), per crearlo e per correggerlo.
- **Giorno vuoto ≠ digiuno**: `kcalGiorno()` dà null se non è segnato e 0 se c'è una voce `digiuno`. Non usare `kcal > 0` per
  sapere se un giorno è compilato.
- **Digiuno e obiettivo** (`lib/digiuno.js`): le calorie di un digiuno vanno nei sei giorni dopo. L'obiettivo di un giorno è
  `kcalDi(k)` in `NutritionView`; `g.kcal` è la media, ed è quella che usano stime, fasi e proiezioni.
- **Condividere** (`lib/condividi.js`): l'allenamento sta nel link dopo `#ricevi=`. Quello che arriva è di qualcun altro: ogni campo
  passa da `apriPacchetto`, che prende solo ciò che conosce. Aggiungendo un campo a serie, circuiti o voci di un protocollo, aggiungerlo anche lì.
  La dieta (`lib/dieta.js`) usa lo stesso link, più un testo leggibile senza app; peso e obiettivi non partono mai.
- **Lista della spesa** (`lib/spesa.js`): somma le quantità scritte a mano per nome e misura, apre le ricette negli ingredienti,
  arrotonda in su. Quello che non ha un numero resta in lista senza quantità: non inventarne una.
- **La tua settimana** (`lib/settimanaCibo.js`): da domenica a martedì compare in Oggi, con la spesa pronta. I giorni non segnati valgono
  la media degli altri; `sc_settimana_vista` ricorda quella già guardata.
- **Pasti previsti** (`lib/programmaPasti.js`, `pb_piano_pasti`): "Ripeti la settimana". Stanno fuori da `foodLog` finché non si dice
  "Mangiato": così non contano in nessun calcolo. Non metterli mai in `foodLog` con un segno da filtrare.
- **Traguardi** (`lib/traguardi.js`, `pb_traguardi`): si salva cosa si vuole, a che punto si è lo dicono i dati. **Il tuo anno**
  (`lib/anno.js`, vista `anno`) in evidenza a dicembre e gennaio. È una schermata sola: il bilanciere dei mesi (`lib/bilanciereAnno.js`, stesse misure per schermo e immagine), i dettagli si aprono dai riquadri. **Voce** (`lib/voceGuida.js` → `dici`): in coda al suono, mai al suo posto.
- **Scelta esercizi** (`views/ExercisesView.jsx`): si apre sui soliti (`lib/soliti.js`: giorni svolti degli ultimi 90, non si salvano), con l'ultima volta accanto (`ultimeVolte`, per chiave e non per nome). Poi l'ultima scheda usata, in
  `sc_scheda_esercizi`. I gruppi sono a sezioni chiuse, senza i soliti che stanno già sopra; i numeri accanto ai nomi sono l'ordine in cui entrano nel diario. Quello che non c'è si crea dalla ricerca.
- **L'app resta aperta per giorni, e anche in due finestre** (`useAppState.js`): dopo un'ora di pausa in un giorno nuovo si torna su oggi
  (non subito a mezzanotte: c'è chi si allena). L'evento `storage` prende quello che ha salvato l'altra finestra: una nuova chiave `pb_`
  tenuta nello stato va aggiunta a quell'elenco, o l'altra la cancella.
- **I totali di una seduta** vengono da `totaliSeduta` / `sessionsToArray`, mai da `sess.kg`: con le serie spuntate di un protocollo resta a zero.
- **Impostazioni** (`views/ImpostazioniView.jsx`): da un'altra sezione si aprono con `apriImpostazioni(pagina, torna)`. I dati personali si cambiano
  solo lì (`DatiPersonali.jsx`); bilanciere e dischi stanno in `lib/attrezzi.js`: mai scrivere 20 kg a mano.
- **Preferenze** (`lib/preferenze.js`): serie di un esercizio nuovo, lingua dei nomi, testo grande. `nomeEn()` mostra nella lingua scelta: per cercare
  o confrontare usare `inInglese()`. Il testo grande è il `viewport` più stretto (`index.html`): ogni schermata deve stare anche in 320 px.
- **Colore dell'app** (`lib/tema.js`, `strumenti/coloriDelTema.js`): nel codice si scrive sempre il lime `#CFEF32` e i soliti grigi scuri; in
  compilazione ogni testo che li contiene passa da `tinta()`. Si legge all'avvio: cambiare colore ricarica. Un colore che distingue dati e cade
  nel giallo-verde va messo in `DATI`. In `styles.css` e `index.html` il plugin non arriva: lì `var(--accento)` e `window.__scAccento`.
  I temi con `neutri` (Carta, Cobalto, Tramonto, Terminale) cambiano tutti i grigi, testi compresi; Carta è **chiara**: niente `"white"`/`"black"` o colori presi dal
  bianco e nero per nome. Testo sopra un tasto colorato (rosso, arancione): `#FFFFFF`, che non si traduce; sopra l'accento: `#1A1A00`. Il fondo sta anche in `index.html`.
- **Zoom** (`index.html`): ricaricando, Chrome rimette l'ingrandimento di prima; il `viewport` lo blocca per un secondo, o da "Grande" a "Normale" la pagina resta tagliata.
- **Bersagli da 44px**: su iPhone il dito deve cadere dentro l'elemento. Se il disegno è più piccolo si allarga l'area
  (classe `tocco`), non si conta sul fatto che su Android funzioni.
- **Test dei massimali** (`lib/testMassimale.js`, `TestMaxView`): in corso sta in `pb_test_max`. Finisce nel diario come serie normali;
  In `Prova` il peso è già proposto e si tocca solo quante ne sono salite; i gradini vengono da `scalaTest`.
  `ex.riparti` = da quel giorno le serie di prima non contano più per quell'esercizio (`ripartenze`).
  In programma (`lib/testProgrammati.js`, `pb_test_programmati`, scheda `TestInProgramma.jsx`): stanno fuori da `sessions` finché non si fanno, come i pasti previsti; salvato il test, spariscono da lì.
- **Un massimale solo per esercizio**: in Progressi viene da `lib/statsAlzate.js` ed è lo stesso
  dei carichi di riferimento (30 giorni, solo serie svolte, trazioni e dip col peso di quel
  giorno). Non tornare a mostrare accanto il valore del profilo o il record come se fossero lui.
- **Progressi compatto**: frase in cima a 17, il resto a 13, una riga per alzata; niente elenchi che ripetono le righe sotto. "Ferma da" conta dal record, ma se nei 3 mesi si risale
  (2% o più) dal meglio di quei mesi: mai "ferma da 26 settimane" accanto a "+12 kg".
- **Progressi, muscoli**: "Questa settimana" e le 8 settimane del dettaglio vengono da `settimaneMuscoli`, che usa lo stesso conteggio
  della media di 4 settimane (`serieSettimanaliPerGruppo`). Non contare le serie in un altro modo.
- **Le tue settimane** (`lib/blocco.js`, vista `blocco`): 4, 6 o 12 settimane del calendario. I confronti sono fra prove uguali: stessa
  distanza e intensità (entro il 3%, l'Afterburner fuori) o `stessaProva`; "prima" è la prima volta, "poi" la migliore dopo. I km si contano per tipo, mai sommati.
  Le settimane prima finiscono nello stesso giorno della settimana di oggi. Il peso non entra nell'immagine se non lo si accende.
- **Su iOS `new AudioContext()` può lanciare** (limite per pagina): nel timer il
  comando va eseguito *prima* dell'audio, e l'audio va sempre in `try/catch`.

---

## Verifica

Prima di considerare finito un lavoro: `npm test` verde, `npm run build` pulito, e
— se il cambiamento si vede — una prova nel browser con dati seminati in
`localStorage`, ricordandosi di ripulirli dopo.

I dati dell'utente si esportano dall'app stessa: menù **Altro → Impostazioni → Backup → Esporta**,
che scarica un `strength-hypertrophy-backup-<data>.json`. Lo stesso pannello lo
ricarica con **Ripristina**.
