# Listino serramenti PVC-alluminio LUMEN K (Ugo 10/12/2026): griglie larghezza × altezza al prezzo AL CLIENTE, vetro di serie compreso.
# Ingresso: scripts/listini/lumen_griglie_listino.json = griglie di listino del fornitore (finestra/portafinestra, solo telaio e anta,
# misura uguale o subito superiore), lette dal configurator il 10/12/2026. Regola verificata sul configurator con 12 misure (scarto ≤ 0,20 €):
#   listino = griglia + vetro di serie al m² × m² di vetro (ogni lastra conta almeno 0,5 m²) + supplemento linea
#   + 10% cover in alluminio (sul totale sopra) + ferramenta di serie (cerniere argento + maniglia)
#   prezzo cliente = listino × 0,5 (sconto) × 3,2 (ricarico) = listino × 1,6
# Uso: python3 -I scripts/listini/calcola_lumen.py scripts/listini/lumen_griglie_listino.json prisma/seed-data/lumen_prodotti.json
import json, sys

RICARICO = 0.5 * 3.2
COVER = 1.10
VETRO_F = 256.79    # €/m² listino del vetro di serie delle finestre (4/18/33.1 basso emissivo, argon)
VETRO_PF = 293.98   # €/m² listino del vetro di serie delle portefinestre (33.1/16/33.1 stratificato su entrambi i lati)
SUPP_F, SUPP_PF = 36.24, 50.75   # supplemento linea a pezzo
MANIGLIA = 5.02

# codice griglia -> (apertura P&C, ante, deduzione larghezza, deduzione altezza, portafinestra, ferramenta)
# lastre lette sul configurator: 1 anta (L−158) × (H−186); 2 ante 2 × ((L−268)/2) × (H−186); soglia ribassata H−156
TIPI = {
    "0F1": ("F1A", 1, 158, 186, False, 11.15 + MANIGLIA),
    "0F2": ("F2A", 2, 268, 186, False, 12.26 + MANIGLIA),
    "0FX": ("FF", 1, 158, 186, False, 0.0),
    "00W": ("W", 1, 158, 186, False, 12.26 + MANIGLIA),
    "PF1": ("PF1A", 1, 158, 186, True, 11.15 + MANIGLIA),
    "PF11": ("PF1A_SOGLIA", 1, 158, 156, True, 11.15 + MANIGLIA),
    "PF2": ("PF2A", 2, 268, 186, True, 12.26 + MANIGLIA),
    "PF22": ("PF2A_SOGLIA", 2, 268, 156, True, 12.26 + MANIGLIA),
    "PFX": ("PFF", 1, 158, 186, True, 0.0),
}

def area_vetro(ante, dl, dh, L, H):
    lastra_l = (L - dl) / ante if ante > 1 else L - dl
    return ante * max(0.5, max(0, lastra_l) * max(0, H - dh) / 1e6)

def listino(codice, griglia, L, H):
    _, ante, dl, dh, pf, ferr = TIPI[codice]
    base = griglia + (VETRO_PF if pf else VETRO_F) * area_vetro(ante, dl, dh, L, H) + (SUPP_PF if pf else SUPP_F)
    return base * COVER + ferr

if __name__ == "__main__":
    griglie = json.load(open(sys.argv[1]))
    out = []
    for codice, g in griglie.items():
        apertura = TIPI[codice][0]
        for i, H in enumerate(g["H"]):
            for j, L in enumerate(g["W"]):
                v = g["v"][i][j]
                if v is None: continue
                out.append({"tipologia": f"LUMENK_{apertura}", "colore": "STANDARD", "larghezzaMm": L, "altezzaMm": H,
                            "prezzoBase": round(listino(codice, v, L, H) * RICARICO, 2)})
    json.dump(out, open(sys.argv[2], "w"), ensure_ascii=False)
    print(len(out), "righe")
