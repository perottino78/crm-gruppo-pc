// Collaudo: porte interne ECO (Ugo 17/12/2026) caricate da sole, nell'albero dell'offerta sotto PORTE INTERNE e usate in un'offerta.
// DATABASE_URL=postgresql://t:t@localhost:5432/crmtest node --require ./tests/collaudo/registra.cjs --import tsx tests/collaudo/porte-eco.collaudo.ts
import { prisma } from "../../src/lib/prisma";
import { aggiungiRigaPreventivo, aggiungiOptionalARiga } from "../../src/app/actions";
import { assicuraPorteEco } from "../../src/lib/listini/porte-eco-server";
import { tassonomiaListino } from "../../src/lib/listini/tassonomia";
import { prodottiPorteEco, optionalPorteEco, TIPOLOGIE_PORTE_ECO } from "../../src/lib/listini/porte-eco";

if (!process.env.DATABASE_URL?.includes("localhost")) throw new Error("Solo su database locale di prova!");
let ok = 0, ko = 0;
const verifica = (cond: unknown, nome: string, info?: unknown) => { if (cond) { ok++; console.log("  ✓", nome); } else { ko++; console.log("  ✗", nome, info ?? ""); } };
const g = globalThis as { __utente?: unknown };
const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };

async function main() {
  await prisma.$executeRawUnsafe('TRUNCATE "RigaOptional","RigaPreventivo","Preventivo","Optional","Prodotto","ModelloProdotto","Cliente","Utente","Brand","Configurazione" CASCADE');
  const b = await prisma.brand.create({ data: { nome: "P&C" } });
  const u = await prisma.utente.create({ data: { nome: "Ugo Perottino", email: "u@x.it", username: "ugo", ruolo: "AMMINISTRATORE" } });
  g.__utente = u;

  const r1 = await assicuraPorteEco();
  verifica(r1 && r1.prodotti === prodottiPorteEco().length && r1.modelli === 8 && r1.optional === optionalPorteEco().length, "listino caricato da solo (varianti, modelli, optional)", r1);
  verifica((await assicuraPorteEco()) === null, "seconda volta: niente (versione già caricata)");
  await prisma.configurazione.deleteMany({ where: { chiave: "porte_eco_versione" } });
  const r2 = await assicuraPorteEco();
  verifica(r2 && r2.prodotti === 0 && r2.modelli === 0 && r2.optional === 0, "ricaricando non si crea nessun doppione", r2);
  const m = await prisma.modelloProdotto.findFirstOrThrow({ where: { tipologia: "PORTEECO_OLMONOCCIOLA_BATT" } });
  verifica(m.famiglia === "INDOOR" && m.gruppo === "PORTE INTERNE" && m.immagineUrl === "/immagini/porte-eco/olmo-nocciola.webp", "modello: INDOOR › PORTE INTERNE con la foto della finitura", m);

  // un prezzo cambiato a mano (aumento) non viene riscritto da un nuovo caricamento
  await prisma.prodotto.updateMany({ where: { tipologia: "PORTEECO_BIANCO_BATT", colore: "Luce netta 80 cm" }, data: { prezzoBase: 399 } });
  await prisma.configurazione.deleteMany({ where: { chiave: "porte_eco_versione" } });
  await assicuraPorteEco();
  verifica((await prisma.prodotto.findFirstOrThrow({ where: { tipologia: "PORTEECO_BIANCO_BATT", colore: "Luce netta 80 cm" } })).prezzoBase === 399, "i prezzi già presenti non si toccano");
  await prisma.prodotto.updateMany({ where: { tipologia: "PORTEECO_BIANCO_BATT", colore: "Luce netta 80 cm" }, data: { prezzoBase: 350 } });

  const albero = await tassonomiaListino(b.id);
  const porte = albero.find((f) => f.nome === "INDOOR")?.gruppi.find((gr) => gr.nome === "PORTE INTERNE");
  const sg = porte?.sottogruppi?.find((s) => s.nome === "Porte ECO");
  verifica(sg && sg.tipologie.length === 8 && sg.tipologie.every((t) => t.assiIsomax && !t.haMisura), "nell'offerta: INDOOR › PORTE INTERNE › Porte ECO, 8 voci con le 2 tendine e senza misure", sg?.tipologie.length);
  const bianco = sg?.tipologie.find((t) => t.value === "PORTEECO_BIANCO_BATT");
  verifica(bianco?.varianti?.length === 4 && bianco.varianti.some((v) => v.colore === "Luce netta 60 cm" && v.prezzoBase === 390), "bianco liscio battente: 4 luci nette, la 60 a 390 €", bianco?.varianti);
  const olmo = sg?.tipologie.find((t) => t.value === "PORTEECO_OLMOBIANCO_SCORR");
  verifica(olmo?.varianti?.length === 3 && !olmo.varianti.some((v) => v.colore.includes("60")), "olmo bianco: niente luce 60", olmo?.varianti);

  const c = await prisma.cliente.create({ data: { nome: "Rossi", brandId: b.id } });
  const pr = await prisma.preventivo.create({ data: { clienteId: c.id, brandId: b.id, commercialeId: u.id } });
  const pP = await prisma.prodotto.findFirstOrThrow({ where: { tipologia: "PORTEECO_PALISSANDROBIANCO_SCORR", colore: "Luce netta 90 cm" } });
  await aggiungiRigaPreventivo(fd({ preventivoId: pr.id, prodottoId: pP.id, quantita: "2" }));
  const riga = await prisma.rigaPreventivo.findFirstOrThrow({ where: { preventivoId: pr.id, prodottoId: pP.id } });
  verifica(riga.quantita === 2 && riga.prezzoUnitario === 530, "scorrevole palissandro 90 cm × 2 a 530 € l'una", riga);

  // maniglia: solo quella dello scorrevole è proposta per lo scorrevole
  const { listinoDiTipologia } = await import("../../src/lib/prodotti");
  verifica(listinoDiTipologia("PORTEECO_PALISSANDROBIANCO_SCORR") === "PORTEECO_SCORR", "listino degli optional = quello dello scorrevole");
  const man = await prisma.optional.findFirstOrThrow({ where: { listino: "PORTEECO_SCORR" } });
  verifica(man.categoria === "Maniglia" && man.gruppiApplicabili.includes("PORTE INTERNE"), "optional «Maniglia» dello scorrevole", man);
  await aggiungiOptionalARiga(fd({ preventivoId: pr.id, rigaId: riga.id, optionalId: man.id, quantita: "1" }));
  verifica(await prisma.rigaOptional.findFirst({ where: { rigaId: riga.id, optionalId: man.id } }), "maniglia aggiunta alla riga");

  verifica(TIPOLOGIE_PORTE_ECO.length === 8, "8 tipologie");
  console.log(`\n${ok} verifiche superate, ${ko} fallite`);
  await prisma.$disconnect();
  if (ko) process.exit(1);
}
main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
