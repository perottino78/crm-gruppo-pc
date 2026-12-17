# Alzante scorrevole LEGNO-ALLUMINIO a telaio fisso minimale (Ugo 17/12/2026): griglia larghezza × altezza al prezzo AL CLIENTE, vetro di serie compreso.
# Ingresso: scripts/listini/alzante_legno_griglia_listino.json = griglia di listino del fornitore (solo telaio e ante), letta dal configurator il 17/12/2026.
# Regola verificata sul configurator (2000 × 2200 e 3000 × 1500, scarto ≤ 0,02 €):
#   listino = griglia + vetro di serie 33.1/16/33.1 basso emissivo argon 293,99 €/m² × m² delle due lastre
#   lastre: (L/2 − 68) × (H − 152) + (L/2 − 116) × (H − 152), ogni lastra almeno 0,5 m²
#   prezzo cliente = listino × 0,5 (sconto) × 3,2 (ricarico) = listino × 1,6
# Aggiunge (o rifà) le righe ALZLEGNO_ in prisma/seed-data/alzanti_prodotti.json, lasciando com'erano tutte le altre.
# Uso: python3 -I scripts/listini/calcola_alzante_legno.py scripts/listini/alzante_legno_griglia_listino.json prisma/seed-data/alzanti_prodotti.json
import json, sys

RICARICO = 0.5 * 3.2
VETRO = 293.99

def lastra(l, h):
    return max(0.5, max(0, l) * max(0, h) / 1e6)

def tipologia(griglia, L, H):
    return griglia + VETRO * (lastra(L / 2 - 68, H - 152) + lastra(L / 2 - 116, H - 152))

if __name__ == "__main__":
    g = json.load(open(sys.argv[1]))["MinimaleWoodPA222"]
    righe = [r for r in json.load(open(sys.argv[2])) if not r["tipologia"].startswith("ALZLEGNO_")]
    nuove = []
    for i, H in enumerate(g["H"]):
        for j, L in enumerate(g["W"]):
            v = g["v"][i][j]
            if v is None: continue
            nuove.append({"tipologia": "ALZLEGNO_MIN_2A_FISSA_SOGLIA", "colore": "STANDARD", "larghezzaMm": L, "altezzaMm": H,
                          "prezzoBase": round(tipologia(v, L, H) * RICARICO, 2)})
    json.dump(righe + nuove, open(sys.argv[2], "w"), ensure_ascii=False)
    print(len(nuove), "righe legno-alluminio,", len(righe) + len(nuove), "in tutto")
