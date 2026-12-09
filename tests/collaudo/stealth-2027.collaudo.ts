// Collaudo: listino Stealth 2027 (Ugo 9/12/2026). Solaris Studio e listino Solaris: costo 2027, prezzo al cliente × 3,2,
// modelli nuovi creati, una volta sola per versione; offerta dallo Studio con il controller BMS.
// DATABASE_URL=postgresql://t:t@localhost:5432/crmtest node --require ./tests/collaudo/registra.cjs --import tsx tests/collaudo/stealth-2027.collaudo.ts
import { prisma } from "../../src/lib/prisma";
import { assicuraStealth2027, caricaStealth2027 } from "../../src/lib/solaris/stealth-2027-server";
import { LISTINO_STEALTH_2027 } from "../../src/lib/solaris/stealth-2027";
import { CATALOGO_STEALTH } from "../../src/lib/solaris/stealth";

if (!process.env.DATABASE_URL?.includes("localhost")) throw new Error("Solo su database locale di prova!");
let ok = 0, ko = 0;
const verifica = (cond: unknown, nome: string, info?: unknown) => { if (cond) { ok++; console.log("  ✓", nome); } else { ko++; console.log("  ✗", nome, info ?? ""); } };

async function main() {
  await prisma.$executeRawUnsafe('TRUNCATE "Prodotto","ModelloProdotto","SolarisComponente","Configurazione","Brand","Soggetto" CASCADE');
  const b = await prisma.brand.create({ data: { nome: "Solaris" } });
  const forn = await prisma.soggetto.create({ data: { ragioneSociale: "Stealth Energy Technology GmbH", ruoli: ["FORNITORE"] } });
  // com'era prima: S6 a 675 € (BConsole) e il T10 a 3.920 €, il listino delle offerte con i prezzi di BConsole
  await prisma.solarisComponente.create({ data: { brandId: b.id, categoria: "INVERTER", nome: "Stealth ST-INV-S6.0 6 kW (ibrido)", potenzaW: 6000, prezzoVendita: 675, costoAcquisto: 0 } });
  await prisma.solarisComponente.create({ data: { brandId: b.id, categoria: "INVERTER", nome: "Stealth ST-INV-T10.0 10 kW trifase (ibrido)", potenzaW: 10000, prezzoVendita: 3920, costoAcquisto: 1225 } });
  await prisma.prodotto.create({ data: { brandId: b.id, tipologia: "SOLBC_FV_INVERTER_INV10KWHSTINVT100", colore: "Standard", altezzaMm: 0, larghezzaMm: 0, prezzoBase: 3920, coefficienteRicarico: 1 } });
  await prisma.modelloProdotto.create({ data: { brandId: b.id, tipologia: "SOLBC_FV_INVERTER_INV10KWHSTINVT100", modalitaCalcolo: "GRIGLIA", famiglia: "SOLARIS", gruppo: "FOTOVOLTAICO", scontoAcquisto: 68.75, codiceFornitore: "INV/10KWH.ST-INV-T10.0", immagineUrl: "/x.jpg" } });

  const r = await assicuraStealth2027();
  verifica(r && r.studioAggiornati === 2 && r.studioCreati === 9, "Studio: 2 prodotti aggiornati e 9 nuovi", r);
  const s6 = await prisma.solarisComponente.findFirstOrThrow({ where: { nome: "Stealth ST-INV-S6.0 6 kW (ibrido)" } });
  verifica(s6.costoAcquisto === 662 && s6.prezzoVendita === 2118, "S6.0: costo 662 €, al cliente 2.118 € (× 3,2)", s6);
  const t20 = await prisma.solarisComponente.findFirstOrThrow({ where: { nome: "Stealth ST-INV-T20.0 20 kW trifase (ibrido)" } });
  verifica(t20.costoAcquisto === 2063 && t20.prezzoVendita === 6602 && t20.faseTipo === "TRIFASE" && t20.ibrido, "T20.0 nuovo: trifase ibrido, 2.063 → 6.602 €", t20);
  const he = await prisma.solarisComponente.findFirstOrThrow({ where: { nome: "Stealth SP-HE10250 5,12 kWh" } });
  verifica(he.categoria === "BATTERIA" && he.potenzaW === 5120 && (he.misureJson as { bms?: { sigla: string } }).bms?.sigla === "SP-HEHV50", "batteria SP-HE10250 da 5,12 kWh con il suo controller", he.misureJson);
  const bms = await prisma.solarisComponente.findFirstOrThrow({ where: { categoria: "ACCESSORIO" } });
  verifica(bms.prezzoVendita === 1098 && bms.costoAcquisto === 343, "controller SP-HEHV50: 343 → 1.098 €", bms);

  const t10p = await prisma.prodotto.findFirstOrThrow({ where: { tipologia: "SOLBC_FV_INVERTER_INV10KWHSTINVT100" } });
  const t10m = await prisma.modelloProdotto.findFirstOrThrow({ where: { tipologia: "SOLBC_FV_INVERTER_INV10KWHSTINVT100" } });
  verifica(t10p.prezzoBase === 3843 && Math.abs(3843 * (1 - (t10m.scontoAcquisto ?? 0) / 100) - 1201) < 0.5 && t10m.fornitoreId === forn.id && t10m.codiceFornitore === "INV/10KWH.ST-INV-T10.0",
    "listino offerte: T10 a 3.843 €, costo 1.201 €, fornitore Stealth, codice tenuto", { t10p, t10m });
  const nuovi = await prisma.modelloProdotto.count({ where: { tipologia: { in: LISTINO_STEALTH_2027.map((v) => v.tipologia) } } });
  const prezzi = await prisma.prodotto.count({ where: { tipologia: { in: LISTINO_STEALTH_2027.map((v) => v.tipologia) } } });
  verifica(nuovi === 11 && prezzi === 11, "listino offerte: 11 modelli con il loro prezzo", { nuovi, prezzi });
  const sl = await prisma.modelloProdotto.findFirstOrThrow({ where: { tipologia: "SOLBC_FV_INVERTER_STINVSL80" } });
  verifica(sl.gruppo === "FOTOVOLTAICO" && sl.famiglia === "SOLARIS" && sl.fornitoreId === forn.id && sl.codiceFornitore === "ST-INV-SL8.0", "SL8.0 nuovo nel gruppo Fotovoltaico", sl);

  // seconda volta: non fa nulla (anche se qualcuno cambia un prezzo a mano)
  await prisma.solarisComponente.update({ where: { id: s6.id }, data: { prezzoVendita: 2200 } });
  const r2 = await assicuraStealth2027();
  verifica(r2 === null && (await prisma.solarisComponente.findUniqueOrThrow({ where: { id: s6.id } })).prezzoVendita === 2200, "una volta sola: i prezzi cambiati dopo restano", r2);
  const r3 = await caricaStealth2027();
  verifica(r3 && r3.studioCreati === 0 && r3.modelliCreati === 0 && (await prisma.solarisComponente.count()) === 11, "rilanciato a mano: nessun doppione", r3);
  verifica(CATALOGO_STEALTH.length >= 11, "catalogo completo");

  console.log(`\n${ok} ok, ${ko} ko`);
  await prisma.$disconnect();
  if (ko) process.exit(1);
}
main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
