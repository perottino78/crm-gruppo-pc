# Listino serramenti LEGNO-ALLUMINIO PLASMA 30 WOOD (Ugo 11/12/2026): griglie larghezza × altezza al prezzo AL CLIENTE, vetro di serie compreso.
# Ingresso: scripts/listini/plasma30wood_griglie_listino.json = griglie di listino del fornitore (solo telaio e anta, misura uguale o subito
# superiore), lette dal configurator l'11/12/2026. Regola verificata sul configurator su 20 misure (scarto ≤ 0,02 € sul valore di tipologia):
#   listino = griglia + vetro di serie al m² (gas argon compreso) × m² delle lastre (ogni lastra conta almeno 0,5 m²)
#           + supplemento ferramenta 2 ante (per fascia di altezza) + maniglia di serie
#   prezzo cliente = listino × 0,5 (sconto) × 3,2 (ricarico) = listino × 1,6
# Lastre: 1 anta L × H; 2 ante 2 × ((L − 6)/2) × H; portefinestre H − 6.
# Uso: python3 -I scripts/listini/calcola_plasma30wood.py scripts/listini/plasma30wood_griglie_listino.json prisma/seed-data/plasma30wood_prodotti.json
import json, sys

RICARICO = 0.5 * 3.2
VETRO_F, VETRO_PF = 256.95, 293.99   # €/m² listino vetro di serie + argon (finestre 4/18/33.1, portefinestre 33.1/16/33.1)
MANIGLIA = 5.02
# supplemento ferramenta 2 ante: (altezza oltre, fino a, €)
SUPP2_F = [(800, 1000, 90.24), (1000, 1200, 88.88), (1200, 1400, 94.54), (1400, 1600, 95.10), (1600, 1830, 104.57), (1830, 2060, 113.87), (2060, 2290, 123.40), (2290, 2520, 132.66)]
SUPP2_PF = [(1800, 2000, 95.28), (2000, 2200, 108.12), (2200, 2400, 107.71), (2400, 2630, 117.03), (2630, 2860, 126.55), (2860, 3090, 135.85), (3090, 3320, 145.11)]

# codice griglia -> (apertura P&C, ante, portafinestra, apribile)
TIPI = {
    "0F1": ("F1A", 1, False, True), "0F2": ("F2A", 2, False, True), "0FX": ("FF", 1, False, False), "00W": ("W", 1, False, True),
    "PF1": ("PF1A", 1, True, True), "PF11": ("PF1A_SOGLIA", 1, True, True), "PF2": ("PF2A", 2, True, True), "PF22": ("PF2A_SOGLIA", 2, True, True),
    "PFX": ("PFF", 1, True, False),
}

def area_vetro(ante, pf, L, H):
    h = H - 6 if pf else H
    l = (L - 6) / 2 if ante > 1 else L
    return ante * max(0.5, l * h / 1e6)

def supp2(pf, H):
    for lo, hi, v in (SUPP2_PF if pf else SUPP2_F):
        if lo < H <= hi: return v
    return 0.0

def listino(codice, griglia, L, H):
    _, ante, pf, apribile = TIPI[codice]
    v = griglia + (VETRO_PF if pf else VETRO_F) * area_vetro(ante, pf, L, H)
    if ante > 1: v += supp2(pf, H)
    if apribile: v += MANIGLIA
    return v

if __name__ == "__main__":
    griglie = json.load(open(sys.argv[1]))
    out = []
    for codice, g in griglie.items():
        for i, H in enumerate(g["H"]):
            for j, L in enumerate(g["W"]):
                v = g["v"][i][j]
                if v is None: continue
                out.append({"tipologia": f"PLASMAWOOD_{TIPI[codice][0]}", "colore": "STANDARD", "larghezzaMm": L, "altezzaMm": H,
                            "prezzoBase": round(listino(codice, v, L, H) * RICARICO, 2)})
    json.dump(out, open(sys.argv[2], "w"), ensure_ascii=False)
    print(len(out), "righe")
