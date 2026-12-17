#!/usr/bin/env python3
"""Estrae dal catalogo 2026 del fornitore delle tapparelle i dati tecnici che servono al «Catalogo tapparelle P&C».

Uso:  python3 -I scripts/listini/estrai_catalogo_tapparelle.py <catalogo.pdf> <uscita.json> [<cartella foto>]
Serve `pdftotext`, `pdftoppm` e `pdfimages` (poppler) e Pillow. Scrive:
  - famiglie: misura nominale, barre al metro, larghezza massima, diametri di avvolgimento, guide e terminali compatibili
  - motori: coppia, giri, potenza, peso e tipo di ogni motoriduttore
  - guida: per ogni profilo la tabella «guida alla scelta» del motore (21 altezze × 24 larghezze, livello di coppia 0-3)
  - (con la cartella foto) le foto dei prodotti ritagliate dalle pagine, su fondo bianco
Il nome del fornitore non va scritto da nessuna parte nei file che escono: il catalogo P&C è rifatto da noi.
"""
import glob
import json
import os
import re
import subprocess
import sys
import tempfile

from PIL import Image

pdf, uscita = sys.argv[1], sys.argv[2]
cartella_foto = sys.argv[3] if len(sys.argv) > 3 else None
tmp = tempfile.mkdtemp()


def testo(raw):
    out = subprocess.run(["pdftotext", "-raw", pdf, "-"], capture_output=True, text=True, check=True).stdout
    return out.split("\f")


T = testo(True)

# ---------- famiglie ----------
PAGINE = {  # id nel catalogo P&C → (pagina della scheda, pagina delle guide/terminali compatibili)
    "ALEA": (40, 41), "L08": (55, 56), "L8P": (57, 58), "L09": (59, 60), "L14": (61, 62), "L15": (64, 65),
    "C09": (68, 69), "C12": (70, 71), "E09": (49, 49), "E11": (50, 50), "E12": (51, 51), "E13": (52, 52),
}


def diametri(p):
    out = {}
    for m in re.finditer(r"RULLO DA [ØO]\s*(\d+)((?:\s*H\s*\d+\s*[ØO]\s*\d+)+)", p):
        out[m.group(1)] = [[int(a), int(b)] for a, b in re.findall(r"H\s*(\d+)\s*[ØO]\s*(\d+)", m.group(2))]
    return out


famiglie = {}
for k, (n, n2) in PAGINE.items():
    p = T[n - 1]
    txt = p + " " + T[n2 - 1]
    d = {}
    m = re.search(r"Misura nominale\s*\n?([\d.,]+\s*x\s*[\d.,]+)", p)
    d["misura"] = m.group(1).replace(".", ",").replace(" ", "") if m else None
    m = re.search(r"Barre per 1 mt di altezza:\s*\n?(\d+)", p)
    d["barre"] = int(m.group(1)) if m else None
    m = re.search(r"Larghezza (?:massima|max consigliata):\s*\n?([\d.]+)", p)
    d["larghezzaMax"] = int(m.group(1).replace(".", "")) if m else None
    d["diametri"] = diametri(p)
    d["guide"] = sorted(set(re.findall(r"\b(GU\d{4}|G\d{2}I|GU8B)\b", txt)))
    d["terminali"] = sorted(set(re.findall(r"\b(TE\d{2}|TI\d{2}(?:\s?REVERSE)?|TERPVCDUO|TERPVCRIG)\b", txt)))
    d["catenacci"] = sorted(set(re.findall(r"\b(CATTER000|CATSTE000)\b", txt)))
    famiglie[k] = d

# guide compatibili delle famiglie che hanno già la loro scheda (pagine descrittive e tecniche di ogni famiglia)
PAGINE_GUIDE = {"ARIEL": (12, 15), "ZAZA": (17, 20), "OBLIQUA": (22, 24), "LUPIN": (26, 28), "BICOLORE": (30, 33),
                "PANORAMICA": (35, 38), "SOLEIL": (45, 47), "VEGA": (82, 87)}
guideFamiglie = {}
for k, (a, b) in PAGINE_GUIDE.items():
    guideFamiglie[k] = sorted(set(re.findall(r"\b(GU\d{4}|G\d{2}I|GU8B)\b", " ".join(T[a - 1:b]))))

# ---------- motori ----------
motori = []
for n in range(91, 111):
    p = T[n - 1]

    def g(rx):
        m = re.search(rx, p)
        return m.group(1).strip() if m else None

    art = re.findall(r"\n(MOT\w+)\s+motoriduttore", p)
    if not art:
        continue
    desc = re.findall(r"(motoriduttore [^\n]+)", p)[0]
    motori.append({
        "codice": art[0],
        "descrizione": desc.replace("Ø 70Nm", "Ø 70 mm").replace("60mm", "Ø 60 mm"),
        "coppia": int(g(r"Coppia (\d+) Nm")),
        "rullo": int(g(r"Per rullo da (\d+) mm") or 60),
        "giri": int(g(r"Giri al minuto (\d+)")),
        "watt": int(g(r"Potenza assorbita (\d+) W")),
        "ampere": g(r"Intensit. assorbita ([\d,]+) A"),
        "kg": g(r"Peso ([\d,]+) Kg"),
    })

# ---------- guida alla scelta del motore ----------
# pagine 112-116 (doppie): per ogni quadrante il profilo, il rullo e la lettura dei livelli di grigio delle celle.
TITOLI = {
    112: ["L08", "L09", "L8P", "L14"], 113: ["L15", "ZAZA", "ARIEL", "BICOLORE"], 114: ["OBLIQUA", "E09", "LUPIN", "E11"],
    115: ["E12", "C09", "E13", "C12"], 116: ["VEGA", "PANORAMICA", "SOLEIL"],
}
RULLO = {"E12": 70}
LIV = {i: [20, 30, 50, 80][i] for i in range(4)}
bbox = subprocess.run(["pdftotext", "-bbox", "-f", "112", "-l", "116", pdf, "-"], capture_output=True, text=True, check=True).stdout
pagine_bbox = bbox.split("<page ")[1:]
S = 100 / 72
guida = []
with tempfile.TemporaryDirectory() as td:
    subprocess.run(["pdftoppm", "-png", "-r", "100", "-f", "112", "-l", "116", pdf, os.path.join(td, "g")], check=True)
    for pi, pg in enumerate(pagine_bbox):
        pn = 112 + pi
        w = [(float(a), float(b), float(c), float(d), t) for a, b, c, d, t in
             re.findall(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</word>', pg)]
        img = Image.open(sorted(glob.glob(os.path.join(td, f"g-{pn}.png")))[0]).convert("L")
        larg = [x for x in w if x[4] == "LARGHEZZA"]
        alt = [x for x in w if x[4] == "ALTEZZA"]
        griglie = []
        for L in larg:
            cols = sorted((x[0] + x[2]) / 2 for x in w if re.fullmatch(r"\d{2,3}", x[4]) and 70 <= int(x[4]) <= 300 and L[1] + 4 < x[1] < L[1] + 20)
            cols = [c for c in cols if L[0] - 5 < c < L[0] + 300]
            A = min(alt, key=lambda a: abs(a[0] - (L[0] - 27)) + abs(a[1] - (L[1] + 75)))
            rows = sorted((x[1] + x[3]) / 2 for x in w if re.fullmatch(r"\d{3}", x[4]) and 100 <= int(x[4]) <= 300 and A[0] - 5 < x[0] < A[0] + 22 and L[1] < x[1] < L[1] + 330)
            if len(cols) != 24 or len(rows) != 21:
                continue
            m = [[img.getpixel((int(c * S), int(r * S))) for c in cols] for r in rows]
            griglie.append((L[1] // 300, L[0] // 600, m))  # (riga, colonna, valori di grigio)
        griglie.sort(key=lambda g: (g[0], g[1]))
        for (nome, (_, _, m)) in zip(TITOLI[pn], griglie):
            def livello(v):
                return 0 if v >= 220 else 1 if v >= 170 else 2 if v >= 110 else 3
            righe = ["".join(str(livello(v)) for v in r) for r in m]
            massimo = max(int(c) for r in righe for c in r)
            guida.append({"profilo": nome, "rullo": RULLO.get(nome, 60), "livelli": massimo + 1, "righe": righe})

json.dump({"famiglie": famiglie, "guideFamiglie": guideFamiglie, "motori": motori, "guida": guida, "coppie": [20, 30, 50, 80]}, open(uscita, "w"), ensure_ascii=False, indent=0)
print("famiglie", len(famiglie), "motori", len(motori), "guide", len(guida))

# ---------- foto ----------
if cartella_foto:
    os.makedirs(cartella_foto, exist_ok=True)
    FOTO = {"l08": 55, "l8p": 57, "l09": 59, "l14": 61, "l15": 64, "c09": 68, "c12": 70, "alea": 40,
            "secure09": 49, "secure11": 50, "secure12": 51, "secure13": 52}
    for nome, n in FOTO.items():
        with tempfile.TemporaryDirectory() as td:
            subprocess.run(["pdfimages", "-png", "-f", str(n), "-l", str(n), pdf, os.path.join(td, "i")], check=True)
            grandi = [f for f in sorted(glob.glob(os.path.join(td, "i-*.png"))) if Image.open(f).size[0] > 300]
            im = Image.open(grandi[0]).convert("RGB")
            if len(grandi) > 1:  # la seconda è la maschera di trasparenza
                mask = Image.open(grandi[1]).convert("L")
                if mask.size != im.size:
                    mask = mask.resize(im.size)
                bg = Image.new("RGB", im.size, (255, 255, 255))
                bg.paste(im, mask=mask)
                im = bg
            im.save(os.path.join(cartella_foto, nome + ".jpg"), quality=86)
    print("foto", len(FOTO))
