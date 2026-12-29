#!/usr/bin/env python3
"""Calcola i coefficienti di src/data/strengthStandards.js.

Dati: OpenPowerlifting (https://www.openpowerlifting.org), di pubblico dominio.
    git clone --depth 1 https://github.com/sstangl/openpowerlifting.git
    python3 strumenti/standardForza.py openpowerlifting/meet-data

Gare dal 2015, senza attrezzatura (Raw). Ogni atleta conta una volta per fascia d'età, col
suo risultato migliore rispetto al peso. I livelli sono percentili di chi gareggia:
Intermedio 5, Avanzato 25, Elite 80. Per ognuno si adatta una curva al peso corporeo:
    ln(kg) = a + b·x + c·x²,  con x = ln(peso / 75)
e un fattore per l'età, uguale per i tre livelli.
"""
import csv, glob, json, math, os, sys
from multiprocessing import Pool
import numpy as np

ALZATE = {"squat": "Best3SquatKg", "bench": "Best3BenchKg", "dead": "Best3DeadliftKg"}
PERCENTILI = [5, 25, 80]
PESI = {"M": range(55, 131, 5), "F": range(45, 101, 5)}
ETA = [(14, 18), (18, 40), (40, 50), (50, 60), (60, 70), (70, 100)]


def numero(v):
    try: return float(v or 0)
    except ValueError: return 0.0


def leggi(p):
    try:
        with open(os.path.join(os.path.dirname(p), "meet.csv"), encoding="utf8") as h:
            data = next(csv.DictReader(h))["Date"]
    except (OSError, StopIteration, KeyError):
        return []
    if data < "2015": return []
    out = []
    with open(p, encoding="utf8") as h:
        for r in csv.DictReader(h):
            if r.get("Equipment") != "Raw" or r.get("Sex") not in PESI or r.get("Place") in ("DQ", "DD", "NS"): continue
            nascita = numero(r.get("BirthYear") or (r.get("BirthDate") or "")[:4])
            eta = numero(r.get("Age")) or (int(data[:4]) - nascita if nascita else 0)
            out.append((r["Name"], r["Sex"], eta, numero(r.get("BodyweightKg")), *(numero(r.get(k)) for k in ALZATE.values())))
    return out


def main(cartella):
    with Pool() as pool:
        righe = [x for l in pool.imap_unordered(leggi, sorted(glob.glob(cartella + "/**/entries.csv", recursive=True)), 200) for x in l]
    ris, atleti = {}, set()
    for s in PESI:
        ris[s] = {}
        for j, alzata in enumerate(ALZATE):
            migliori = {}
            for r in righe:
                nome, sesso, eta, peso, kg = r[0], r[1], r[2], r[3], r[4 + j]
                if sesso != s or kg <= 0 or not 40 <= peso <= 160: continue
                f = next((i for i, (a, b) in enumerate(ETA) if a <= eta < b), None)
                if f is None: continue
                k = (nome, f)
                if k not in migliori or kg / peso > migliori[k][1] / migliori[k][0]: migliori[k] = (peso, kg)
                atleti.add(nome)
            per = {f: np.array([v for (n, g), v in migliori.items() if g == f]) for f in range(len(ETA))}
            adulti, curve = per[1], []
            for q in PERCENTILI:
                x, y, w = [], [], []
                for b in PESI[s]:
                    m = adulti[abs(adulti[:, 0] - b) <= 2.5]
                    if len(m) < 100: continue
                    x.append(math.log(b / 75)); y.append(math.log(np.percentile(m[:, 1], q))); w.append(math.sqrt(len(m)))
                c, b1, a = np.polyfit(x, y, 2, w=w)
                curve.append([round(float(v), 4) for v in (a, b1, c)])
            # Età: dove cadono i percentili rispetto alla curva degli adulti, in media sui tre livelli
            eta = []
            for f in range(len(ETA)):
                m = per[f]; lx = np.log(m[:, 0] / 75); r = []
                for q, (a, b1, c) in zip(PERCENTILI, curve):
                    r.append(np.percentile(m[:, 1] / np.exp(a + b1 * lx + c * lx * lx), q))
                eta.append(round(float(np.mean(r)), 3))
            ris[s][alzata] = {"curve": curve, "eta": eta}
            print(s, alzata, [len(per[f]) for f in range(len(ETA))], eta, file=sys.stderr)
    print(len(atleti), "atleti", file=sys.stderr)
    print(json.dumps(ris))


if __name__ == "__main__":
    main(sys.argv[1])
