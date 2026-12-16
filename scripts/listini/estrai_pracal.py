#!/usr/bin/env python3
"""Estrae dal listino Pracal 2026 (PDF) le tabelle degli avvolgibili: famiglia × densità × terminale × categoria colore (€/m²)
e i profili (stecche) al metro. Uso: python3 -I estrai_pracal.py <listino.pdf> <cartella-uscita>
Serve `pdftotext` (poppler). I prezzi restano quelli del listino del fornitore: il ricarico lo applica il CRM (src/lib/listini/pracal.ts)."""
import json, re, subprocess, sys

PDF, OUT = sys.argv[1], sys.argv[2]

def mezze(p):
    info = subprocess.run(["pdfinfo", "-f", str(p), "-l", str(p), PDF], capture_output=True, text=True).stdout
    m = re.search(r"Page\s+%d size:\s+([\d.]+) x ([\d.]+)" % p, info)
    w, h = float(m.group(1)), float(m.group(2))
    spl = [(0, w / 2), (w / 2, w / 2)] if w > h * 1.2 else [(0, w)]
    res = []
    for x, ww in spl:
        t = subprocess.run(["pdftotext", "-layout", "-f", str(p), "-l", str(p), "-x", str(int(x)), "-y", "0", "-W", str(int(ww)), "-H", str(int(h)), PDF, "-"], capture_output=True, text=True).stdout
        res.append(t)
    return res

PREZZO = re.compile(r"€\s*([\d.]*\d,\d\d)|(?<![\w,])(-)(?![\w,])")
def prezzi(riga):
    out = []
    for m in PREZZO.finditer(riga):
        out.append(None if m.group(2) else float(m.group(1).replace(".", "").replace(",", ".")))
    return out

CATEGORIE = ["SUPER EFFETTO LEGNO", "SUPER PARTICOLARI", "EFFETTO LEGNO / MATT", "EFFETTO LEGNO", "PARTICOLARI / RAFFAELLO", "TINTA UNITA", "SUPERIOR", "PARTICOLARI", "RAFFAELLO", "START", "MATT",
             "STANDARD / STANDARD", "A SCELTA / STANDARD", "STANDARD / A SCELTA", "A SCELTA / A SCELTA", "MATT/ MATT", "MATT / MATT", "GREZZO", "LEGNO"]
RIGA = re.compile(r"^\s*(" + "|".join(re.escape(c) for c in CATEGORIE) + r")\s+(mq|ml)\b(.*)$")

# (id, nome, materiale, pagina, mezza, marcatore di inizio nella mezza pagina, tipo colonne)
# tipo 4 = MD-PVC, MD-ALU, HD-PVC, HD-ALU · "1" = una colonna · "vega" = telo, stecche · "bic" = MD, HD · "2md" = PVC morbido, ALU (solo media)
FAMIGLIE = [
    ("ARIEL", "Ariel L16", "ALLUMINIO", 3, 1, None, "4"), ("ZAZA", "Zazà", "ALLUMINIO", 4, 0, None, "4"),
    ("OBLIQUA", "Obliqua", "ESTRUSO", 4, 1, "Lamelle Orientabili", "1"), ("LUPIN", "Lupin", "ESTRUSO", 4, 1, "Autobloccante", "1"),
    ("BICOLORE", "Bicolore", "ALLUMINIO", 5, 0, None, "bic"), ("PANORAMICA", "Panoramica", "ALLUMINIO", 5, 1, "Avvolgibile Panoramica", "pan"), ("SOLEIL", "Soleil", "PVC", 5, 1, "Profilo in PVC + Rinforzo", "vega"),
    ("ALEAES", "Aléa Essential", "ALLUMINIO", 6, 0, None, "4"), ("ALEAMAXI", "Aléa Maxi", "ALLUMINIO", 6, 1, None, "4"), ("ALEASCREEN", "Aléa Screen", "ALLUMINIO", 7, 0, None, "4"),
    ("SECURE09", "Secure E09", "ESTRUSO", 8, 0, "Secure E 09", "1"), ("SECURE11", "Secure E11", "ESTRUSO", 8, 0, "Secure E 11", "1"),
    ("SECURE12", "Secure E12", "ESTRUSO", 8, 1, "Secure E 12", "1"), ("SECURE13", "Secure E13", "ESTRUSO", 8, 1, "Secure E 13", "1"),
    ("L08", "L08", "ALLUMINIO", 9, 0, None, "4"), ("L8P", "L8P piatto", "ALLUMINIO", 9, 1, None, "4"), ("L09", "L09", "ALLUMINIO", 10, 0, None, "4"),
    ("L14", "L14", "ALLUMINIO", 10, 1, None, "4"), ("L14S", "L14 con tappo a scarpetta", "ALLUMINIO", 11, 0, None, "4"), ("L15", "L15", "ALLUMINIO", 11, 1, None, "4"),
    ("C09", "C09 acciaio", "ACCIAIO", 12, 0, None, "4"), ("C12", "C12 acciaio", "ACCIAIO", 12, 1, None, "4"),
    ("VEGA4", "Vega 4", "PVC", 14, 0, "VEGA 4\n", "vega"), ("VEGA42", "Vega 4.2", "PVC", 14, 0, "VEGA 4.2", "vega"),
    ("VEGA45", "Vega 4.5", "PVC", 14, 1, "VEGA 4.5", "vega"), ("VEGA5", "Vega 5", "PVC", 14, 1, "VEGA 5", "vega"), ("VEGA6", "Vega 6", "PVC", 15, 0, "VEGA 6", "vega"), ("VEGATL", "Vega con tappo laterale", "PVC", 15, 1, "AVVOLGIBILE M13", "tl"),
    ("L19", "Serranda L19", "ALLUMINIO", 31, 0, None, "2md"), ("C19", "Serranda C19 acciaio", "ACCIAIO", 31, 1, None, "2md"),
]
def righe_famiglia(testo, marc, fine):
    t = testo
    if marc:
        i = t.find(marc)
        if i < 0:
            mm = re.search(re.escape(marc.strip()), t, re.I)
            if not mm: print("MARCATORE NON TROVATO:", marc); return t
            i = mm.start()
        t = t[i:]
    if fine:
        j = t.find(fine)
        if j > 0: t = t[:j]
    return t

# fine del blocco: il marcatore della famiglia successiva nella stessa mezza pagina
FINE = {"VEGA4": "VEGA 4.2", "OBLIQUA": "Autobloccante", "SECURE12": "Secure E 13", "PANORAMICA": "Profilo in PVC + Rinforzo", "VEGA6": "BLINDATURA"}
av, pro = [], []
secure_ml = {}
cache = {}
for fid, nome, mat, pag, mz, marc, tipo in FAMIGLIE:
    if pag not in cache: cache[pag] = mezze(pag)
    t = righe_famiglia(cache[pag][mz], marc, FINE.get(fid))
    if fid == "VEGA45": t = t[: t.find("VEGA 5")] if "VEGA 5" in t else t
    if fid == "SECURE09": t = t[: t.find("Secure E 11")] if "Secure E 11" in t else t
    if fid == "SECURE11": t = t[: t.find("Secure E 12")] if "Secure E 12" in t else t
    sez = "av"
    for riga in t.split("\n"):
        if re.match(r"^\s*PROFIL[OI]\b", riga): sez = "pro"
        m = RIGA.match(riga)
        if not m: continue
        cat, um, resto = m.group(1).strip(), m.group(2), m.group(3)
        # nelle pagine con due tabelle affiancate (Panoramica: avvolgibili + profili sulla stessa riga) prendo solo i prezzi di questa famiglia
        pr = prezzi(resto)
        if tipo == "pan" and um == "mq":
            pr = prezzi(resto)  # telo mq, poi profilo barre e su misura (ml, stessa riga)
        voce = {"famiglia": fid, "categoria": cat, "um": um, "prezzi": pr, "tipo": tipo, "sez": sez}
        if tipo == "1" and fid.startswith("SECURE") and um == "mq" and len(pr) == 2:
            av.append({**voce, "prezzi": pr[:1]}); secure_ml.setdefault(fid, []).append(pr[1]); continue
        if tipo == "1" and fid.startswith("SECURE") and um == "ml":
            secure_ml.setdefault(fid, []).append(pr[0]); continue
        if tipo == "pan" and len(pr) == 3:
            av.append({**voce, "prezzi": pr[:1]}); pro.append({**voce, "um": "ml", "prezzi": pr[1:], "sez": "pro"}); continue
        (av if um == "mq" else pro).append(voce)
for fid, vals in secure_ml.items():
    for cat, v in zip(["GREZZO", "TINTA UNITA", "PARTICOLARI / RAFFAELLO", "EFFETTO LEGNO"], vals):
        pro.append({"famiglia": fid, "categoria": cat, "um": "ml", "prezzi": [v], "tipo": "1", "sez": "pro"})
json.dump({"famiglie": [dict(id=f[0], nome=f[1], materiale=f[2], tipo=f[6]) for f in FAMIGLIE], "mq": av, "ml": pro}, open(OUT + "/pracal_grezzo.json", "w"), ensure_ascii=False, indent=0)
import collections
print("righe mq", len(av), "ml", len(pro))
print(collections.Counter(v["famiglia"] for v in av))
print(collections.Counter(v["famiglia"] for v in pro))

ATTESE = {"4": (4, 4), "1": (1, 1), "vega": (2, 0), "bic": (2, 4), "2md": (2, 2), "pan": (1, 2), "tl": (5, 0)}
for v in av + pro:
    att = ATTESE[v["tipo"]][0 if v in av else 1]
    if len(v["prezzi"]) != att: print("ATTENZIONE colonne", v["famiglia"], v["categoria"], v["um"], v["prezzi"])
