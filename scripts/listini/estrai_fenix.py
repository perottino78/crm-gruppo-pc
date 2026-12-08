# Listino serramenti PVC Fenix: griglie larghezza × altezza dai file Excel «FENIX K 2026 UKW 1.2» (zona climatica F, doppio vetro, prefisso FENIX_)
# e «FENIX 2026 UKW 1.0» (triplo vetro, prefisso FENIXTV_). I prezzi dei fogli sono già al cliente (base × coefficiente del file).
# Uso: python3 -I scripts/listini/estrai_fenix.py <fenix_k_ukw12.xlsx> <fenix_ukw10.xlsx> prisma/seed-data/fenix_prodotti.json
import openpyxl, re, json, sys
# foglio -> tipologia; PF1A ha due tabelle con le stesse larghezze (la seconda = soglia ribassata in alluminio)
BASE = {"FF": "FF", "w": "W", "F1A": "F1A", "F2A": "F2A", "F3A": "F3A", "PF1A": "PF1A", "PF2A": "PF2A",
        "PF2ASoglia": "PF2A_SOGLIA", "PF3A": "PF3A", "PF3ASoglia": "PF3A_SOGLIA", "BLC": "BILICO",
        "TraslanteF": "TRASLANTE", "TraslanteAntaFissa": "TRASLANTE_RIP"}
FILE = [(sys.argv[1], "FENIX_"), (sys.argv[2], "FENIXTV_")]
out = sys.argv[3]
prodotti = []; riepilogo = {}
for src, prefisso in FILE:
  wb = openpyxl.load_workbook(src, data_only=True)
  for foglio, base in BASE.items():
    tip = prefisso + base
    ws = wb[foglio]
    griglie = {}; header = None; corrente = tip; visti = set()
    for row in ws.iter_rows(values_only=True):
        if row[0] == "H/L":
            header = {}
            for i, v in enumerate(row):
                if isinstance(v, str) and re.fullmatch(r"L\d+", v.strip()): header[i] = int(v.strip()[1:])
            larg = tuple(sorted(header.values()))
            corrente = tip + "_SOGLIA" if (foglio == "PF1A" and larg in visti) else tip
            visti.add(larg)
            continue
        if header and isinstance(row[0], (int, float)):
            H = int(row[0]); g = griglie.setdefault(corrente, {})
            for i, L in header.items():
                v = row[i] if i < len(row) else None
                if isinstance(v, (int, float)): g[(L, H)] = round(float(v), 2)
                elif isinstance(v, str) and v.strip() == "*": g[(L, H)] = "*"
    for t, g in griglie.items():
        # «*» = prendere il primo prezzo disponibile: stessa altezza a destra, altrimenti stessa larghezza più in alto
        Ls = sorted({k[0] for k in g}); Hs = sorted({k[1] for k in g})
        def primo(L, H):
            for L2 in Ls:
                if L2 >= L and isinstance(g.get((L2, H)), float): return g[(L2, H)]
            for H2 in Hs:
                if H2 > H and isinstance(g.get((L, H2)), float): return g[(L, H2)]
            for H2 in Hs:
                if H2 > H:
                    for L2 in Ls:
                        if L2 >= L and isinstance(g.get((L2, H2)), float): return g[(L2, H2)]
            return None
        n = 0
        for (L, H), v in sorted(g.items(), key=lambda x: (x[0][1], x[0][0])):
            p = v if isinstance(v, float) else primo(L, H)
            if p is None: continue
            prodotti.append({"tipologia": t, "colore": "STANDARD", "larghezzaMm": L, "altezzaMm": H, "prezzoBase": p}); n += 1
        riepilogo[t] = (n, min(Ls), max(Ls), min(Hs), max(Hs))
# refuso del file triplo vetro: nel foglio F2A la seconda tabella (L1700-2300) è scritta a mano con numeri più bassi (998 invece di 1.352 a 1700×500),
# mentre la prima è «TabListino × coefficiente 2,6». Stessa base del file K (1.2): prezzo = prezzo K ÷ 2,9 × 2,6.
K = {(p["larghezzaMm"], p["altezzaMm"]): p["prezzoBase"] for p in prodotti if p["tipologia"] == "FENIX_F2A"}
corretti = 0
for p in prodotti:
    if p["tipologia"] == "FENIXTV_F2A" and p["larghezzaMm"] >= 1700:
        p["prezzoBase"] = round(K[(p["larghezzaMm"], p["altezzaMm"])] / 2.9 * 2.6, 2); corretti += 1
print("corretti F2A triplo vetro oltre 1700:", corretti)
json.dump(prodotti, open(out, "w"), ensure_ascii=False)
for k, v in riepilogo.items(): print(k, v)
print("totale", len(prodotti))
