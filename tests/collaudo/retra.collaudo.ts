// Collaudo: pergola bioclimatica Cielo caricata da sola (listino −55% × 3,2), scelta nell'offerta a misura, con l'optional «addossata» negativo e il costo nell'ordine.
// DATABASE_URL=postgresql://t:t@localhost:5432/crmtest node --require ./tests/collaudo/registra.cjs --import tsx tests/collaudo/retra.collaudo.ts
import { prisma } from "../../src/lib/prisma";
import { aggiungiRigaPreventivoPerMisura, aggiungiOptionalARiga } from "../../src/app/actions";
import { assicuraRetra } from "../../src/lib/listini/retra-server";
import { tassonomiaListino } from "../../src/lib/listini/tassonomia";
import { venditaRetra } from "../../src/lib/listini/retra";

if (!process.env.DATABASE_URL?.includes("localhost")) throw new Error("Solo su database locale di prova!");
let ok = 0, ko = 0;
const verifica = (cond: unknown, nome: string, info?: unknown) => { if (cond) { ok++; console.log("  ✓", nome); } else { ko++; console.log("  ✗", nome, info ?? ""); } };
const g = globalThis as { __utente?: unknown };
const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };

async function main() {
  await prisma.$executeRawUnsafe('TRUNCATE "RigaOptional","RigaPreventivo","Preventivo","Optional","Prodotto","ModelloProdotto","Cliente","Utente","Brand","Configurazione","Soggetto" CASCADE');
  const b = await prisma.brand.create({ data: { nome: "P&C" } });
  const u = await prisma.utente.create({ data: { nome: "Ugo Perottino", email: "u@x.it", username: "ugo", ruolo: "AMMINISTRATORE" } });
  g.__utente = u;
  const r1 = await assicuraRetra();
  verifica(r1?.prodotti === 306 && r1.modelli === 4 && r1.optional === 4, "carica 306 celle, 4 configurazioni e 4 optional", r1);
  verifica((await assicuraRetra()) === null, "una volta sola per versione");
  const m = await prisma.modelloProdotto.findFirstOrThrow({ where: { tipologia: "RETRA_SINGOLO" } });
  verifica(m.famiglia === "OUTDOOR" && m.gruppo === "BIOCLIMATICA" && m.scontoAcquisto === 68.75, "Outdoor › Bioclimatica, sconto d'acquisto 68,75 (costo = listino × 0,45)", m);

  const albero = await tassonomiaListino(b.id);
  const gr = albero.find((f) => f.nome === "OUTDOOR")?.gruppi.find((x) => x.nome === "BIOCLIMATICA");
  const sg = gr?.sottogruppi?.find((x) => x.nome === "Bioclimatiche");
  verifica(!!sg && sg.tipologie.length === 4 && sg.tipologie.every((t) => t.assiBioclimatica?.linea.valore === "RETRA"), "nell'albero: Bioclimatiche con le 4 configurazioni, linea Cielo", albero.map((f) => [f.nome, f.gruppi.map((x) => x.nome)]));

  const c = await prisma.cliente.create({ data: { nome: "Rossi Mario", brandId: b.id } });
  const prev = await prisma.preventivo.create({ data: { clienteId: c.id, brandId: b.id, commercialeId: u.id } });
  // 380 × 600 cm → cella 400 × 616 (21.810 di listino)
  await aggiungiRigaPreventivoPerMisura(fd({ preventivoId: prev.id, brandId: b.id, tipologia: "RETRA_SINGOLO", larghezza: "380", altezza: "600", quantita: "1" }));
  const r = await prisma.rigaPreventivo.findFirstOrThrow({ where: { preventivoId: prev.id }, include: { prodotto: true } });
  verifica(r.prezzoUnitario === venditaRetra(21810) && r.prezzoUnitario === 31406.4, "380×600 cm = misura 400×616: 21.810 × 1,44 = 31.406,40 €", r.prezzoUnitario);
  const opt = await prisma.optional.findFirstOrThrow({ where: { listino: "RETRA_SINGOLO" } });
  await aggiungiOptionalARiga(fd({ rigaId: r.id, optionalId: opt.id, preventivoId: prev.id, quantita: "1" }));
  const ro = await prisma.rigaOptional.findFirstOrThrow({ where: { rigaId: r.id } });
  verifica(ro.prezzoUnitario === -901.44, "addossata: − 901,44 € (626 × 0,45 × 3,2) sulla riga", ro);
  // il fornitore lo sceglie Ugo nella scheda del modello: con un fornitore assegnato il costo previsto è il listino scontato del 55%
  const f = await prisma.soggetto.create({ data: { ragioneSociale: "FORNITORE PROVA", ruoli: ["FORNITORE"] } });
  await prisma.modelloProdotto.update({ where: { id: m.id }, data: { fornitoreId: f.id } });
  const { datiAcquisto } = await import("../../src/lib/ordini/server");
  const acq = await datiAcquisto([{ ...r, prodotto: { brandId: b.id, tipologia: "RETRA_SINGOLO" } }]);
  verifica(Math.abs((acq.get(r.id)?.costoPrevisto ?? 0) - 9814.5) < 0.01, "nell'ordine: costo previsto = listino − 55% (21.810 × 0,45 = 9.814,50 €)", acq.get(r.id));

  console.log(`\n${ok} verifiche superate, ${ko} fallite`);
  await prisma.$disconnect();
  if (ko) process.exit(1);
}
main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
