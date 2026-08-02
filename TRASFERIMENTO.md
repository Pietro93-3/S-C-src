# Spostare il progetto su un altro PC Windows

Ci sono **tre** cose separate da portare, ed è facile ricordarsene solo una:

| Cosa | Dove sta adesso | Se la dimentichi |
|---|---|---|
| Il **codice sorgente** | solo su questo PC, in `SC_claudecode` | lo perdi: su GitHub c'è solo il sito compilato |
| Il **sito pubblicato** | GitHub, `Pietro93-3/S-C` | niente, si riclona |
| I **tuoi allenamenti** | `localStorage` del browser/telefono | li perdi: non sono in nessun file |

---

## Su questo PC

### 1. Esporta i tuoi dati dall'app

Apri l'app dove la usi (telefono o browser) → **Altro → Backup → Esporta**.
Scarica un file `strength-hypertrophy-backup-<data>.json`. Mettilo al sicuro:
mail a te stesso, cloud, chiavetta. Contiene diario, protocolli, nutrizione,
peso e misure — è l'unica copia che esiste.

> Il backup segue il browser, non il computer. Se sul telefono usi la PWA
> installata, quei dati restano lì e non serve spostarli: l'export vale
> comunque come rete di sicurezza.

### 2. Crea il repository del sorgente

Su [github.com/new](https://github.com/new):

- **Repository name:** `S-C-src`
- **Private** ✔
- **non** spuntare README, .gitignore né licenza (il repo dev'essere vuoto)

Poi, da questa cartella (`SC_claudecode`), in PowerShell:

```powershell
git remote add origin https://github.com/Pietro93-3/S-C-src.git
git push -u origin main
```

Il commit è già pronto: 194 file, 1,3 MB, senza `node_modules` né `dist`.

Se al push chiede le credenziali, la password normale di GitHub non funziona:
serve un [Personal Access Token](https://github.com/settings/tokens/new)
(classic, spunta `repo`) da incollare al posto della password.

> Perché un repo separato da `S-C`: quello è servito da GitHub Pages, la sua
> radice *è* il sito pubblicato. Mettere dentro anche il sorgente funzionerebbe,
> ma rende il deploy più facile da sbagliare.

---

## Sul PC nuovo

### 3. Installa Node e Git

- **Node:** versione **LTS** da [nodejs.org](https://nodejs.org) — durante
  l'installazione lascia spuntato *"Add to PATH"*
- **Git:** da [git-scm.com](https://git-scm.com/download/win)

Apri un terminale **nuovo** (il PATH non si aggiorna in quelli già aperti) e
verifica:

```powershell
node -v
npm -v
git --version
```

Se `node` non viene trovato, per quella sessione basta:

```powershell
$env:PATH += ';C:\Program Files\nodejs'
```

### 4. Scarica le due cartelle

Scegli una cartella di lavoro **senza `&` nel nome** — per esempio
`C:\Users\<tuonome>\Progetti\SC`. La `&` di `Desktop\S&C` rompe `npx` su
Windows, ed è l'unico motivo per cui qui i comandi si lanciano nella forma
lunga `node .\node_modules\...`. Cambiando nome il problema sparisce.

```powershell
cd C:\Users\<tuonome>\Progetti\SC
git clone https://github.com/Pietro93-3/S-C-src.git SC_claudecode
git clone https://github.com/Pietro93-3/S-C.git S-C-repo
```

Tienile **una accanto all'altra**, come qui: la procedura di rilascio copia
da una all'altra.

### 5. Installa le dipendenze e prova

```powershell
cd SC_claudecode
npm install
npm test
npm run dev
```

`npm install` scarica ~82 MB e ci mette un minuto. I test devono essere tutti
verdi (sono circa 700). `npm run dev` apre l'app su http://localhost:5173.

### 6. Rimetti dentro i tuoi allenamenti

Nell'app → **Altro → Backup → Ripristina** → scegli il `.json` del punto 1.

---

## Come si pubblica un aggiornamento

Da `SC_claudecode`:

1. `npm test` — tutto verde
2. `npm run build`
3. copia `dist\index.html` e `dist\assets\*` dentro `..\S-C-repo\`
4. in `..\S-C-repo\sw.js` alza `CACHE_VERSION` di uno (v38 → v39)
5. da `S-C-repo`: `git add -A`, `git commit -m "..."`, `git push`

Il punto 4 non è opzionale. La build produce nomi di file fissi
(`assets/index.js`, `assets/index.css`): l'URL non cambia mai fra una versione
e l'altra, e il browser decide se c'è un aggiornamento confrontando `sw.js`
byte per byte. Se resta identico, sul telefono continui a vedere la versione
vecchia. Dopo il push ricarica **due volte**: la prima installa il service
worker nuovo, la seconda serve i file nuovi.

---

## Cosa non viene copiato, ed è giusto così

- `node_modules\` — 82 MB che `npm install` ricrea identici
- `dist\` — si rigenera con `npm run build`
- `.claude\settings.local.json` — i permessi valgono per la singola macchina
