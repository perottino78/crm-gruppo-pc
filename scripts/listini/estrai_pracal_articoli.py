#!/usr/bin/env python3
"""Estrae dal listino Pracal 2026 (PDF) gli articoli a prezzo fisso o al metro: motori, minicassonetti, serrande, accessori per tapparelle.
Uso: python3 -I estrai_pracal_articoli.py <listino.pdf> <uscita.json>. Prezzi del fornitore (listino): il ricarico lo applica il CRM."""
import json, re, subprocess, sys
PDF, OUT = sys.argv[1], sys.argv[2]
PAGINE = range(17, 54)
TITOLI_SEZIONE = {22: ("05", "MINICASSONETTI")}

def mezze(p):
    info = subprocess.run(["pdfinfo", "-f", str(p), "-l", str(p), PDF], capture_output=True, text=True).stdout
    m = re.search(r"Page\s+%d size:\s+([\d.]+) x ([\d.]+)" % p, info)
    w, h = float(m.group(1)), float(m.group(2))
    spl = [(0, w / 2), (w / 2, w / 2)] if w > h * 1.2 else [(0, w)]
    return [subprocess.run(["pdftotext", "-layout", "-f", str(p), "-l", str(p), "-x", str(int(x)), "-y", "0", "-W", str(int(ww)), "-H", str(int(h)), PDF, "-"], capture_output=True, text=True).stdout for x, ww in spl]

PRZ = re.compile(r"(?:€\s*([\d.]*\d,\d\d)|([\d.]*\d,\d\d)\s*€)")
CODICE = re.compile(r"^[A-Z0-9][A-Z0-9\-./]{3,}$")
def eCodice(t): return bool(CODICE.match(t)) and (any(c.isdigit() for c in t) or (t.isupper() and len(t) >= 5)) and not re.match(r"^\d+([.,]\d+)?$", t) and t not in ("PREZZO", "ARTICOLO", "TIPOLOGIA", "DESCRIZIONE", "PROFILO", "COPPIA")
def num(x): return float((x[0] or x[1]).replace(".", "").replace(",", "."))
UM = re.compile(r"(?<![\w])(cd\.|ml|mq|coppia|kg|pz)(?![\w])", re.I)

articoli, scarti = [], []
for pag in PAGINE:
    for mz, testo in enumerate(mezze(pag)):
        gruppo, sezione = "", ""
        righe = [re.sub(r"\s+$", "", r) for r in testo.split("\n")]
        precedenti = []
        for idx, riga in enumerate(righe):
            s = riga.strip()
            if not s or re.match(r"^(pracal\.com|\d{2,3}\s+pracal\.com|pracal\.com\s+\d+)$", s): continue
            prz = list(PRZ.finditer(s))
            if not prz:
                if s.isupper() and len(s) > 6 and not re.search(r"\d{3}", s) and "ARTICOLO" not in s: gruppo = s
                precedenti.append(s); precedenti = precedenti[-3:]
                continue
            toks = re.split(r"\s{2,}", s)
            codici = [t for t in toks if eCodice(t.split()[0] if t.split() else "")]
            if not codici:
                # prezzo senza codice sulla stessa riga: il codice sta in una delle righe vicine (descrizioni a capo)
                for k in (idx - 1, idx + 1, idx - 2, idx + 2):
                    if 0 <= k < len(righe):
                        c0 = [t for t in re.split(r"\s{2,}", righe[k].strip()) if eCodice(t.split()[0] if t.split() else "")]
                        if c0: codici = c0[:1]; break
            if not codici: scarti.append((pag, mz, s)); continue
            desc = PRZ.sub("", s)
            desc = re.sub(r"\s{2,}", " ", desc)
            for c in codici: desc = desc.replace(c, " ", 1)
            um = "pz"
            mu = UM.search(desc)
            if mu: um = {"cd.": "pz", "coppia": "coppia"}.get(mu.group(1).lower(), mu.group(1).lower())
            desc = UM.sub("", desc).strip(" -·")
            if len(desc) < 6 and precedenti: desc = (precedenti[-1] + " " + desc).strip()
            articoli.append({"codice": codici[0].split()[0], "descrizione": re.sub(r"\s+", " ", desc).strip(), "um": um, "listino": num(prz[0].groups()), "gruppo": gruppo, "pagina": pag, "mezza": mz})
            precedenti = []

# ---- schede a griglia delle pagine 21-22 (codici, descrizioni e prezzi su tre righe): inserite a mano dal listino ----
GRIGLIA = [
 ("TC123-01", "Radiocomando 1 canale", 21.20), ("TC123-01-2", "Radiocomando 2 canali", 24.80), ("TC123-06", "Radiocomando 6 canali", 27.00),
 ("TC123-06-16", "Radiocomando 16 canali", 43.90), ("TC133-01", "Comando a muro 1 canale", 36.85), ("TC133-01-2", "Comando a muro 2 canali", 42.12),
 ("TC133-06", "Comando a muro 5 canali", 32.90), ("TC125-01-1", "Comando a muro 1 canale", 22.80),
 ("SH520-2", "Hub Wi-Fi AC520-2", 117.00), ("S520-3", "Hub AC520-3 USB/Tuya + Wi-Fi", 96.52), ("SH526-Z", "Hub Zigbee AC526", 117.00),
 ("MOTSUPN00021", "Supporto a stella per motore con regolazione verticale, quadro 10x10 per cassonetti", 2.71), ("MOTSUPN00023", "Supporto a stella per motore", 2.28),
 ("MOTSUPN00051", "Supporto motore a murare, quadro 10x10", 2.00), ("MOTSUPN00022", "Supporto motore 5x10 con quadro 10", 4.56), ("MOTSUPN00Q22", "Supporto motore 5x100 con quadro 10", 8.68),
 ("MOTSUPN00043", "Supporto motore con foro quadro 10 per staffa vercelli", 2.00), ("MOTSUPN00020", "Supporto motore con regolazione verticale, quadro 10x10 per murature esistenti", 2.71),
 ("MOTCOP", "Coppiglia singola per motore Ø45 e Ø55", 1.80), ("MOTASTN00", "Asta per manovra di soccorso", 15.92),
 ("MOTSUPN00045", "Supporto motore con foro quadro 10 per supporto a squadra", 2.00), ("MOTSNON0045", "Raccordo con snodo cardanico a 45°", 21.82), ("MOTSNON0090", "Raccordo con snodo cardanico a 90°", 21.82),
 ("MOTADAN0070", "Corona e adattatore per rullo ogiva Ø 70 per tenda da sole, motore Ø 45", 4.78), ("MOTADAN0070A", "Corona e adattatore per rullo ogiva Ø 70, motore Ø 45", 4.78),
 ("MOTADAN0060", "Corona e adattatore per rullo ogiva Ø 60, motore Ø 45", 4.99), ("MOTADAN7855", "Corona e adattatore per rullo ogiva Ø 78 per tenda da sole, motore Ø 55", 8.60),
 ("MOTADAN7045", "Corona e adattatore per rullo ottagonale Ø 70 per tapparella, motore Ø 45", 8.39), ("MOTADAN0060O", "Corona e adattatore per rullo ottagonale Ø 60 modello Sicilia", 4.99),
 ("CENTRUNI", "Centralina universale 43380/301 senza radiocomando 1CH", 63.60),
]
for i, (c, d, v) in enumerate(GRIGLIA):
    articoli.append({"codice": c, "descrizione": d, "um": "pz", "listino": v, "gruppo": "RADIOCOMANDI E SMART HOME" if i < 11 else "SUPPORTI, ASTE E RACCORDI PER MOTORI", "pagina": 21 if i < 11 else 22, "mezza": 0})

# ---- pulizia: codici segnaposto, doppioni, righe già coperte dalle tabelle degli avvolgibili (pag. 31) ----
visti, finale = set(), []
for a in articoli:
    c = a["codice"]
    if "..." in c or "|" in c or a["pagina"] == 31: continue
    if c in visti: continue
    visti.add(c)
    d = re.sub(r"\s+", " ", a["descrizione"]).strip(" .-")
    d = re.sub(r"\s*\bcd\.?$", "", d).strip()
    a["descrizione"] = d
    finale.append(a)

def sezione(a):
    p, mz, g = a["pagina"], a["mezza"], a["gruppo"]
    if p <= 22: return "Motori e comandi", ("Radiocomandi" if a["codice"] in ("S000647N", "MOTRAD5CAN", "S000661N") else ("Radiocomandi e smart home" if g.startswith("RADIO") else ("Supporti, aste e raccordi" if g.startswith("SUPPORTI, ASTE") else ("Motoriduttori A-OK" if p in (19, 20) and (mz == 1 or p == 20) else "Motoriduttori"))))
    if p <= 30: return "Minicassonetti", (g.capitalize() if g else "Accessori per minicassonetti")
    if p <= 35: return "Serrande", (g.capitalize() if g and g not in ("AVVOLGIBILI", "PROFILI") else "Accessori per serrande")
    return "Accessori per tapparelle", (g.capitalize() if g and not g.startswith("MINPUL") else ("Guide e inviti guida" if p in (38, 39) else "Altri accessori"))
for a in finale:
    a["sezione"], a["categoria"] = sezione(a)
    a["categoria"] = re.sub(r"\s+", " ", a["categoria"]).strip()
json.dump(finale, open(OUT, "w"), ensure_ascii=False, indent=0)
print(len(finale), "articoli dopo la pulizia")
import collections
for k, n in sorted(collections.Counter((a["sezione"], a["categoria"]) for a in finale).items()): print(n, k)

