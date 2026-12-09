// Listino Stealth Energy 2027 (Ugo 9/12/2026, «Price_List_2027.pdf» di Stealth Energy Technology GmbH, Düsseldorf, data 01.2027,
// spedito dal magazzino in Germania, trasporto escluso). Prezzi = COSTO d'acquisto di P&C; il prezzo al cliente è costo × 3,2.
// Vale per Solaris Studio (SolarisComponente) e per il listino Solaris delle offerte (modelli SOLBC_…). File puro: niente DB.

export const RICARICO_STEALTH = 3.2;
export const FORNITORE_STEALTH = "Stealth Energy Technology GmbH";

export type VoceStealth2027 = {
  codice: string;
  descrizione: string;
  costo: number;
  categoria: "INVERTER" | "BATTERIA" | "ACCESSORIO";
  /** Nome in Solaris Studio (CATALOGO_STEALTH in stealth.ts). */
  studio: string;
  /** Modello del listino Solaris delle offerte (quelli già portati da BConsole tengono la loro tipologia). */
  tipologia: string;
  immagine: string;
};

const IMG = "/immagini/solaris-bc/";

export const LISTINO_STEALTH_2027: VoceStealth2027[] = [
  // Bassa tensione (48 V)
  { codice: "ST-INV-SL6.0", descrizione: "Inverter ibrido monofase da 6 kW (bassa tensione 48 V)", costo: 765, categoria: "INVERTER", studio: "Stealth ST-INV-SL6.0 6 kW (ibrido, batteria 48 V)", tipologia: "SOLBC_FV_INVERTER_STINVSL60", immagine: IMG + "stinvs60.jpg" },
  { codice: "ST-INV-SL8.0", descrizione: "Inverter ibrido monofase da 8 kW (bassa tensione 48 V)", costo: 935, categoria: "INVERTER", studio: "Stealth ST-INV-SL8.0 8 kW (ibrido, batteria 48 V)", tipologia: "SOLBC_FV_INVERTER_STINVSL80", immagine: IMG + "stinvs60.jpg" },
  { codice: "ST-INV-SL10.0", descrizione: "Inverter ibrido monofase da 10 kW (bassa tensione 48 V)", costo: 1056, categoria: "INVERTER", studio: "Stealth ST-INV-SL10.0 10 kW (ibrido, batteria 48 V)", tipologia: "SOLBC_FV_INVERTER_STINVSL100", immagine: IMG + "stinvs60.jpg" },
  { codice: "SP-HE48100", descrizione: "Batteria a bassa tensione (48 V) da 5,12 kWh", costo: 805, categoria: "BATTERIA", studio: "Stealth SP-HE48100 5,12 kWh", tipologia: "SOLBC_FV_BATTERIE_SPHE48100", immagine: IMG + "sphe10227.jpg" },
  // Alta tensione
  { codice: "ST-INV-S5.0", descrizione: "Inverter ibrido monofase da 5 kW", costo: 662, categoria: "INVERTER", studio: "Stealth ST-INV-S5.0 5 kW (ibrido)", tipologia: "SOLBC_FV_INVERTER_STINVS50", immagine: IMG + "stinvs50.jpg" },
  { codice: "ST-INV-S6.0", descrizione: "Inverter ibrido monofase da 6 kW", costo: 662, categoria: "INVERTER", studio: "Stealth ST-INV-S6.0 6 kW (ibrido)", tipologia: "SOLBC_FV_INVERTER_STINVS60", immagine: IMG + "stinvs60.jpg" },
  { codice: "ST-INV-T10.0", descrizione: "Inverter ibrido trifase da 10 kW", costo: 1201, categoria: "INVERTER", studio: "Stealth ST-INV-T10.0 10 kW trifase (ibrido)", tipologia: "SOLBC_FV_INVERTER_INV10KWHSTINVT100", immagine: IMG + "inv10kwhstinvt100.jpg" },
  { codice: "ST-INV-T15.0", descrizione: "Inverter ibrido trifase da 15 kW", costo: 1998, categoria: "INVERTER", studio: "Stealth ST-INV-T15.0 15 kW trifase (ibrido)", tipologia: "SOLBC_FV_INVERTER_STINVT150", immagine: IMG + "inv10kwhstinvt100.jpg" },
  { codice: "ST-INV-T20.0", descrizione: "Inverter ibrido trifase da 20 kW", costo: 2063, categoria: "INVERTER", studio: "Stealth ST-INV-T20.0 20 kW trifase (ibrido)", tipologia: "SOLBC_FV_INVERTER_STINVT200", immagine: IMG + "inv10kwhstinvt100.jpg" },
  { codice: "SP-HEHV50", descrizione: "Controller BMS con base per batterie da 5,12 kWh (1 ogni 2–4 moduli)", costo: 343, categoria: "ACCESSORIO", studio: "Stealth SP-HEHV50 controller BMS con base", tipologia: "SOLBC_FV_BATTERIE_SPHEHV50", immagine: IMG + "sphvc600b.jpg" },
  { codice: "SP-HE10250", descrizione: "Batteria ad alta tensione da 5,12 kWh (modulo, serve il controller SP-HEHV50)", costo: 948, categoria: "BATTERIA", studio: "Stealth SP-HE10250 5,12 kWh", tipologia: "SOLBC_FV_BATTERIE_SPHE10250", immagine: IMG + "sphe10227.jpg" },
];

/** Prezzo al cliente: costo × 3,2, all'euro. */
export const venditaStealth = (costo: number) => Math.round(costo * RICARICO_STEALTH);

/** Sconto d'acquisto del modello (sul prezzo di vendita) che dà il costo del listino 2027. */
export const scontoStealth = (costo: number) => Math.round((1 - costo / venditaStealth(costo)) * 10000) / 100;

/** Voci nel formato del listino Solaris da BConsole (per i modelli che BConsole non aveva). */
export const vociListinoStealth2027 = () =>
  LISTINO_STEALTH_2027.map((v) => ({
    tipologia: v.tipologia,
    tipo: v.tipologia.includes("_INVERTER_") ? "FV_INVERTER" : "FV_BATTERIE",
    codice: v.codice,
    nome: `Stealth ${v.codice} — ${v.descrizione}`,
    descrizione: "",
    vendita: venditaStealth(v.costo),
    acquisto: v.costo,
    um: "pz",
    fornitore: FORNITORE_STEALTH,
    codiceFornitore: v.codice,
    immagine: v.immagine,
  }));

/** Moduli di batteria e controller BMS per i kWh scelti (minimo di moduli e moduli per controller dalla scheda). */
export function moduliEControllerBatteria(
  kwhRichiesti: number,
  kwhModulo: number,
  regole?: { minModuli?: number; bms?: { maxModuli?: number } | null } | null,
): { moduli: number; controller: number } {
  if (!(kwhRichiesti > 0) || !(kwhModulo > 0)) return { moduli: 0, controller: 0 };
  let moduli = Math.ceil(kwhRichiesti / kwhModulo - 1e-9);
  if (regole?.minModuli && moduli < regole.minModuli) moduli = regole.minModuli;
  const max = regole?.bms ? regole.bms.maxModuli || moduli : 0;
  return { moduli, controller: regole?.bms ? Math.ceil(moduli / max) : 0 };
}
