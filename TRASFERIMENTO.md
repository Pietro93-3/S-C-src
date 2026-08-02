# Spostare il progetto su un altro computer

Ci sono **tre** cose separate da portare, ed è facile ricordarsene solo una:

| Cosa | Dove sta adesso | Se la dimentichi |
|---|---|---|
| Il **codice sorgente** | solo su questo PC, in `SC_claudecode` | lo perdi: su GitHub c'è solo il sito compilato |
| Il **sito pubblicato** | GitHub, `Pietro93-3/S-C` | niente, si riclona |
| I **tuoi allenamenti** | `localStorage` del browser/telefono | li perdi: non sono in nessun file |

---

## Prima di spegnere questo PC

### 1. Esporta i tuoi dati dall'app

Apri l'app dove la usi (telefono o browser) → **Altro → Backup → Esporta**.
Scarica un file `strength-hypertrophy-backup-<data>.json`. Mettilo al sicuro
(mail a te stesso, cloud, chiavetta). Contiene diario, protocolli, nutrizione,
peso e misure: è l'unica copia.

> Il backup segue il browser, non il computer. Se sul telefono usi la PWA
> installata, quei dati sono già lì e non serve spostarli — l'export serve
> comunque come rete di sicurezza.

### 2. Metti il sorgente su GitHub

Il codice è già preparato per essere versionato (c'è un `.gitignore` che tiene
fuori `node_modules` e `dist`). Da questa cartella:

```bash
git init
git add .
git commit -m "Sorgente S&C"
```

Poi crea un repository **nuovo e privato** su github.com — chiamalo per esempio
`S-C-src`, **senza** README né .gitignore iniziali — e collega:

```bash
git remote add origin https://github.com/Pietro93-3/S-C-src.git
git branch -M main
git push -u origin main
```

> Perché un repo separato: `Pietro93-3/S-C` è servito da GitHub Pages, la sua
> radice *è* il sito. Mettere dentro anche il sorgente funzionerebbe, ma rende
> il deploy più facile da sbagliare.

> Perché privato: dentro non ci sono password, ma ci sono i tuoi protocolli di
> allenamento e i due `.docx` da cui li ho ricavati. Pubblico va bene lo stesso
> se ti sta bene condividerli.

---

## Sul computer nuovo

### 3. Installa Node

Scarica la versione **LTS** da [nodejs.org](https://nodejs.org) e installala.
Verifica in un terminale nuovo:

```bash
node -v
npm -v
```

Qualsiasi versione da 20 in su va bene (qui gira la 24).

### 4. Riprendi le due cartelle

```bash
git clone https://github.com/Pietro93-3/S-C-src.git SC_claudecode
git clone https://github.com/Pietro93-3/S-C.git S-C-repo
```

Tienile **una accanto all'altra**, come qui: la procedura di rilascio copia da
una all'altra.

> Evita di chiamare la cartella che le contiene `S&C`. La `&` nel percorso rompe
> `npx` su Windows, ed è la ragione per cui in questo progetto i comandi si
> lanciano con `node ./node_modules/...`. Un nome come `SC` toglie il problema.

### 5. Installa le dipendenze e prova

Dentro `SC_claudecode`:

```bash
npm install
npm test
npm run dev
```

I test devono essere tutti verdi (sono ~700). `npm run dev` apre l'app su
http://localhost:5173.

### 6. Rimetti dentro i tuoi allenamenti

Apri l'app → **Altro → Backup → Ripristina** → scegli il file `.json` del
punto 1.

### 7. Configura git per il push

Al primo `git push` GitHub chiede le credenziali: serve un
[Personal Access Token](https://github.com/settings/tokens) (classic, permesso
`repo`) al posto della password. In alternativa installa
[GitHub CLI](https://cli.github.com) e fai `gh auth login`, che sistema tutto
da solo.

---

## Come si pubblica un aggiornamento

Da `SC_claudecode`:

1. `npm test` — tutto verde
2. `npm run build`
3. copia `dist/index.html` e `dist/assets/*` in `../S-C-repo/`
4. in `../S-C-repo/sw.js` alza `CACHE_VERSION` di uno (v38 → v39)
5. da `S-C-repo`: `git add -A && git commit -m "..." && git push`

Il punto 4 è obbligatorio: senza, il telefono continua a servire la versione
vecchia dalla cache. Dopo il push, sul telefono ricarica **due volte**.

---

## Cosa non viene copiato, e va bene così

- `node_modules/` — 82 MB che `npm install` ricrea identici
- `dist/` — si rigenera con `npm run build`
- `.claude/settings.local.json` — i permessi valgono per questa macchina
