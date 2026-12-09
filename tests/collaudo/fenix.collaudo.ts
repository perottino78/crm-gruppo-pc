// Collaudo: serramenti PVC Fenix (zona F doppio vetro e triplo vetro) caricati da soli (assicuraFenix) o dalla rotta e usati in un'offerta.
// DATABASE_URL=postgresql://t:t@localhost:5432/crmtest node --require ./tests/collaudo/registra.cjs --import tsx tests/collaudo/fenix.collaudo.ts
import { NextRequest } from "next/server";
import { prisma } from "../../src/lib/prisma";
import { aggiungiRigaPreventivoPerMisura, aggiungiOptionalARiga } from "../../src/app/actions";
import * as seed from "../../src/app/api/admin/seed-fenix/route";
import { assicuraFenix } from "../../src/lib/listini/fenix-server";
import { VERSIONE_FENIX } from "../../src/lib/listini/fenix";
import { tassonomiaListino } from "../../src/lib/listini/tassonomia";
import { svuotaCacheListino } from "../../src/lib/listini/cache";

if (!process.env.DATABASE_URL?.includes("localhost")) throw new Error("Solo su database locale di prova!");
let ok = 0, ko = 0;
const verifica = (cond: unknown, nome: string, info?: unknown) => { if (cond) { ok++; console.log("  ✓", nome); } else { ko++; console.log("  ✗", nome, info ?? ""); } };
const g = globalThis as { __utente?: unknown };
const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };
const KEY = process.env.SEED_SECRET || "gpc-2026-seed-x7f2";
const req = (m: string, q = "") => new NextRequest(`http://x/api/admin/seed-fenix${q}`, { method: m, headers: { "x-seed-key": KEY } });

async function main() {
  await prisma.$executeRawUnsafe('TRUNCATE "RigaOptional","RigaPreventivo","Preventivo","Optional","Prodotto","ModelloProdotto","Configurazione","Cliente","Utente","Brand" CASCADE');
  const b = await prisma.brand.create({ data: { nome: "P&C" } });
  const u = await prisma.utente.create({ data: { nome: "Ugo Perottino", email: "u@x.it", username: "ugo", ruolo: "AMMINISTRATORE" } });
  g.__utente = u;

  console.log("1. Caricamento automatico");
  const r1 = await assicuraFenix();
  verifica(r1 && r1.prodotti === 5972 && r1.prodottiCreati === 5972 && r1.modelliCreati === 28 && r1.optCreati > 30, "griglie, 28 modelli e optional creati", r1);
  verifica(await prisma.prodotto.count({ where: { tipologia: { startsWith: "FENIX" } } }) === 5972, "5.972 prezzi di griglia");
  const m = await prisma.modelloProdotto.findFirst({ where: { tipologia: "FENIXTV_F1A" } });
  verifica(m?.gruppo === "SERRAMENTI" && m.famiglia === "INDOOR" && m.immagineUrl === "/immagini/serramenti/f1a.webp" && m.descrizioneTecnica?.includes("triplo vetro"), "modello nei Serramenti con disegno e zona climatica", m);
  const prima = await prisma.configurazione.findUnique({ where: { chiave: "fenix_versione" } });
  verifica(prima?.valore === VERSIONE_FENIX, "versione annotata", prima);
  verifica((await assicuraFenix()) === null, "alla riapertura non rifà nulla");

  console.log("2. Rilanci senza toccare i prezzi");
  const p1 = await prisma.prodotto.findFirstOrThrow({ where: { tipologia: "FENIX_F1A", larghezzaMm: 800, altezzaMm: 1200 } });
  await prisma.prodotto.update({ where: { id: p1.id }, data: { prezzoBase: 2000 } }); // aumento fatto a mano
  await prisma.configurazione.delete({ where: { chiave: "fenix_versione" } });
  const r2 = await assicuraFenix();
  verifica(r2 && r2.prodottiCreati === 0 && r2.modelliCreati === 0 && r2.optCreati === 0, "rilancio senza doppioni", r2);
  verifica((await prisma.prodotto.findUniqueOrThrow({ where: { id: p1.id } })).prezzoBase === 2000, "il prezzo cambiato a mano resta");
  const prova = await (await seed.GET(req("GET", "?riallinea=1"))).json();
  verifica(prova.prova && prova.prodottiAggiornati === 1, "la prova del riallineamento non scrive e vede 1 prezzo diverso", prova);
  const r3 = await (await seed.POST(req("POST", "?riallinea=1"))).json();
  verifica(r3.prodottiAggiornati === 1 && (await prisma.prodotto.findUniqueOrThrow({ where: { id: p1.id } })).prezzoBase === 1113.6, "con ?riallinea=1 il prezzo torna a quello del fornitore", r3);

  console.log("3. Listino dell'offerta");
  const t = await tassonomiaListino(b.id);
  const ser = JSON.stringify(t);
  verifica(ser.includes("Fenix — zona climatica E · doppio vetro (Uw 1,2)") && ser.includes("Fenix — zona climatica F · triplo vetro (Uw 1,0)") && ser.includes("SERRAMENTI · PVC"), "Serramenti › Fenix con le due zone climatiche");
  verifica(ser.includes("FENIX_F1A") && ser.includes("FENIXTV_TRASLANTE_RIP") && ser.includes("FENIX_BILICO"), "tutte le aperture nel listino");

  // Alzanti scorrevoli (Ugo 9/12/2026): pulsante a sé con PVC e PVC Alluminio, voci «in arrivo» con il disegno 3D
  const { caricaAlzanti } = await import("../../src/lib/listini/alzanti-server");
  const al = await caricaAlzanti();
  verifica(al?.prodotti === 6 && al.modelli === 6, "alzanti: 6 voci create", al);
  const al2 = await caricaAlzanti();
  verifica(al2?.prodotti === 0 && al2.modelli === 0, "alzanti: rilanciato non crea doppioni", al2);
  svuotaCacheListino();
  const ind = (await tassonomiaListino(b.id)).find((f) => f.nome === "INDOOR")!;
  const gA = ind.gruppi.find((g) => g.nome === "ALZANTI SCORREVOLI");
  verifica(!!gA && (gA.sottogruppi ?? []).map((x) => x.nome).join("|") === "PVC|PVC Alluminio", "alzanti: gruppo a sé con PVC e PVC Alluminio", gA?.sottogruppi?.map((x) => x.nome));
  const vociA = (gA?.sottogruppi ?? [])[0]?.tipologie ?? [];
  verifica(vociA.map((v) => v.label).sort().join("|") === "Scorrevole|Scorrevole + fisso|Slide" && vociA.every((v) => v.disabilitato && v.immagine?.endsWith(".webp")), "alzanti: scorrevole, scorrevole + fisso, slide in arrivo e con la foto", vociA);

  console.log("4. Offerta");
  const c = await prisma.cliente.create({ data: { nome: "Rossi", brandId: b.id } });
  const pr = await prisma.preventivo.create({ data: { clienteId: c.id, brandId: b.id, commercialeId: u.id } });
  await aggiungiRigaPreventivoPerMisura(fd({ preventivoId: pr.id, brandId: b.id, tipologia: "FENIX_F1A", larghezza: "750", altezza: "1150", quantita: "2" }));
  await aggiungiRigaPreventivoPerMisura(fd({ preventivoId: pr.id, brandId: b.id, tipologia: "FENIXTV_F1A", larghezza: "750", altezza: "1150", quantita: "1" }));
  const righe = await prisma.rigaPreventivo.findMany({ where: { preventivoId: pr.id }, include: { prodotto: true }, orderBy: { id: "asc" } });
  const dd = righe.find((r) => r.prodotto?.tipologia === "FENIX_F1A")!;
  const tr = righe.find((r) => r.prodotto?.tipologia === "FENIXTV_F1A")!;
  verifica(dd.prezzoUnitario === 1113.6 && dd.prodotto?.larghezzaMm === 800 && dd.prodotto?.altezzaMm === 1200, "doppio vetro 750×1150 → fascia 800×1200 a 1.113,60 €", dd);
  verifica(tr.prezzoUnitario === 998.4, "triplo vetro 750×1150 → 998,40 €", tr);
  const est = await prisma.optional.findFirstOrThrow({ where: { listino: "FENIX_K", categoria: "Colore esterno", nome: { startsWith: "Altri colori" } } });
  await aggiungiOptionalARiga(fd({ preventivoId: pr.id, rigaId: dd.id, optionalId: est.id, quantita: "1" }));
  const sat = await prisma.optional.findFirstOrThrow({ where: { listino: "FENIX_F", nome: { startsWith: "Vetro satinato" } } });
  await aggiungiOptionalARiga(fd({ preventivoId: pr.id, rigaId: dd.id, optionalId: sat.id, quantita: "1" }));
  const ro = await prisma.rigaOptional.findMany({ where: { rigaId: dd.id }, include: { optional: true } });
  verifica(Math.abs((ro.find((x) => x.optional.id === est.id)?.prezzoUnitario ?? 0) - 779.52) < 0.01, "colore esterno speciale +35% (2 pezzi × 1.113,60)", ro.map((x) => x.prezzoUnitario));
  verifica(ro.find((x) => x.optional.id === sat.id)?.prezzoUnitario === 90, "vetro satinato +90 € ad anta");

  console.log(`\n${ok} verifiche superate, ${ko} fallite`);
  await prisma.$disconnect();
  if (ko) process.exit(1);
}
main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
