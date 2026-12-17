# Listino serramenti PLASMA 30 SLIM (Ugo 17/12/2026): due versioni sulla stessa griglia del fornitore, prezzo AL CLIENTE con vetro di serie.
#   «Plasma 30 Slim» in PVC (PLASMASLIM_) e «Plasma 30 Slim» in PVC-alluminio con cover esterna (PLASMASLIMK_).
# Ingresso: scripts/listini/lumen_griglie_listino.json = griglie di listino del fornitore (solo telaio e anta): è la STESSA griglia del Lumen K
# (lette dal configurator il 17/12/2026, codice listino identico). Cambia l'anta (più sottile, vetro più grande). Regola verificata sul configurator
# del fornitore il 17/12/2026 su 11 misure (scarto ≤ 0,02 €):
#   listino = griglia + vetro di serie al m² × m² delle lastre (ogni lastra almeno 0,5 m²) + supplemento linea
#           (+ 10% cover in alluminio solo per la versione PVC-alluminio) + ferramenta di serie (cerniere + maniglia, come Lumen K)
#   lastre: 1 anta (L − 92) × (H − 100); 2 ante 2 × ((L − 190)/2) × (H − 100), anche con soglia ribassata
#   prezzo cliente = listino × 0,5 (sconto) × 3,2 (ricarico) = listino × 1,6
# Uso: python3 -I scripts/listini/calcola_plasma30slim.py scripts/listini/lumen_griglie_listino.json prisma/seed-data/plasma30slim_prodotti.json
import json, sys

RICARICO = 0.5 * 3.2
COVER = 1.10
VETRO_F, VETRO_PF = 256.95, 293.99   # €/m² listino vetro di serie (finestre 4/18/33.1, portefinestre 33.1/16/33.1, argon)
SUPP_F, SUPP_PF = 36.24, 50.75
MANIGLIA = 5.02

# codice griglia -> (apertura P&C, ante, portafinestra, ferramenta)
TIPI = {
    "0F1": ("F1A", 1, False, 11.15 + MANIGLIA), "0F2": ("F2A", 2, False, 12.26 + MANIGLIA), "0FX": ("FF", 1, False, 0.0),
    "00W": ("W", 1, False, 12.26 + MANIGLIA), "PF1": ("PF1A", 1, True, 11.15 + MANIGLIA), "PF11": ("PF1A_SOGLIA", 1, True, 11.15 + MANIGLIA),
    "PF2": ("PF2A", 2, True, 12.26 + MANIGLIA), "PF22": ("PF2A_SOGLIA", 2, True, 12.26 + MANIGLIA), "PFX": ("PFF", 1, True, 0.0),
}

def area_vetro(ante, L, H):
    l = (L - 190) / 2 if ante > 1 else L - 92
    return ante * max(0.5, max(0, l) * max(0, H - 100) / 1e6)

def tipologia(codice, griglia, L, H):
    """Valore «Tipologia» del configurator (griglia + vetro + supplemento linea)."""
    _, ante, pf, _ = TIPI[codice]
    return griglia + (VETRO_PF if pf else VETRO_F) * area_vetro(ante, L, H) + (SUPP_PF if pf else SUPP_F)

def listino(codice, griglia, L, H, cover):
    return tipologia(codice, griglia, L, H) * (COVER if cover else 1) + TIPI[codice][3]

if __name__ == "__main__":
    griglie = json.load(open(sys.argv[1]))
    out = []
    for prefisso, cover in (("PLASMASLIM_", False), ("PLASMASLIMK_", True)):
        for codice, g in griglie.items():
            apertura = TIPI[codice][0]
            for i, H in enumerate(g["H"]):
                for j, L in enumerate(g["W"]):
                    v = g["v"][i][j]
                    if v is None: continue
                    out.append({"tipologia": f"{prefisso}{apertura}", "colore": "STANDARD", "larghezzaMm": L, "altezzaMm": H,
                                "prezzoBase": round(listino(codice, v, L, H, cover) * RICARICO, 2)})
    json.dump(out, open(sys.argv[2], "w"), ensure_ascii=False)
    print(len(out), "righe")
