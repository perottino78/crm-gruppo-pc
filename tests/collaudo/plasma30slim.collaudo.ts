// Collaudo: serramenti Plasma 30 Slim (PVC e PVC-alluminio) e alzante legno-alluminio caricati da soli, Lumen K tolto dal listino,
// righe d'offerta con prezzo di griglia e cambio vetro al m² (Ugo 17/12/2026).
// DATABASE_URL=postgresql://t:t@localhost:5432/crmtest node --require ./tests/collaudo/registra.cjs --import tsx tests/collaudo/plasma30slim.collaudo.ts
import { prisma } from "../../src/lib/prisma";
import { aggiungiRigaPreventivoPerMisura, aggiungiOptionalARiga } from "../../src/app/actions";
import { assicuraPlasma30Slim } from "../../src/lib/listini/plasma30slim-server";
import { assicuraLumen } from "../../src/lib/listini/lumen-server";
import { assicuraAlzanti } from "../../src/lib/listini/alzanti-server";
import { tassonomiaListino } from "../../src/lib/listini/tassonomia";
import { svuotaCacheListino } from "../../src/lib/listini/cache";

if (!process.env.DATABASE_URL?.includes("localhost")) throw new Error("Solo su database locale di prova!");
let ok = 0, ko = 0;
const verifica = (cond: unknown, nome: string, info?: unknown) => { if (cond) { ok++; console.log("  ✓", nome); } else { ko++; console.log("  ✗", nome, info ?? ""); } };
const g = globalThis as { __utente?: unknown };
const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };

async function main() {
  await prisma.$executeRawUnsafe('TRUNCATE "RigaOptional","RigaPreventivo","Preventivo","Optional","Prodotto","ModelloProdotto","Configurazione","Cliente","Utente","Brand" CASCADE');
  const b = await prisma.brand.create({ data: { nome: "P&C" } });
  const u = await prisma.utente.create({ data: { nome: "Ugo Perottino", email: "u@x.it", username: "ugo", ruolo: "AMMINISTRATORE" } });
  g.__utente = u;

  console.log("1. Caricamento automatico");
  const r1 = await assicuraPlasma30Slim();
  verifica(r1 && r1.prodottiCreati === 2006 && r1.modelliCreati === 18 && r1.optCreati > 60, "2.006 prezzi, 18 modelli e optional creati", r1);
  verifica((await assicuraPlasma30Slim()) === null, "alla riapertura non rifà nulla");
  const ra = await assicuraAlzanti();
  verifica(ra && (await prisma.prodotto.count({ where: { tipologia: "ALZLEGNO_MIN_2A_FISSA_SOGLIA" } })) === 774, "alzante legno-alluminio: 774 prezzi", ra);
  await assicuraLumen();
  verifica((await prisma.prodotto.count({ where: { tipologia: { startsWith: "LUMENK_" } } })) > 0, "Lumen K resta nel database (per le offerte già fatte)");

  console.log("2. Listino dell'offerta");
  svuotaCacheListino();
  const ser = JSON.stringify(await tassonomiaListino(b.id));
  verifica(ser.includes("PLASMASLIM_F1A") && ser.includes("PLASMASLIMK_PF2A_SOGLIA") && ser.includes("Plasma 30 Slim") && ser.includes("Plasma 30 K"), "Plasma 30 Slim (PVC) e Plasma 30 K (PVC-alluminio) nel listino");
  verifica(ser.includes("ALZLEGNO_MIN_2A_FISSA_SOGLIA") && ser.includes("SERRAMENTI · Legno-Alluminio"), "alzante legno-alluminio nei Serramenti legno-alluminio");
  verifica(!ser.includes("LUMENK_"), "Lumen K non compare più nel listino");

  console.log("3. Offerta");
  const c = await prisma.cliente.create({ data: { nome: "Rossi", brandId: b.id } });
  const pr = await prisma.preventivo.create({ data: { clienteId: c.id, brandId: b.id, commercialeId: u.id } });
  await aggiungiRigaPreventivoPerMisura(fd({ preventivoId: pr.id, brandId: b.id, tipologia: "PLASMASLIMK_F2A", larghezza: "1150", altezza: "1380", quantita: "1" }));
  await aggiungiRigaPreventivoPerMisura(fd({ preventivoId: pr.id, brandId: b.id, tipologia: "PLASMASLIM_F2A", larghezza: "1200", altezza: "1400", quantita: "1" }));
  const righe = await prisma.rigaPreventivo.findMany({ where: { preventivoId: pr.id }, include: { prodotto: true } });
  const k = righe.find((r) => r.prodotto?.tipologia === "PLASMASLIMK_F2A")!;
  const p = righe.find((r) => r.prodotto?.tipologia === "PLASMASLIM_F2A")!;
  const atteso = (t: number, cover: boolean) => Math.round((t * (cover ? 1.1 : 1) + 17.28) * 1.6 * 100) / 100;
  verifica(Math.abs(k.prezzoUnitario - atteso(1234.76, true)) < 0.02 && k.prodotto?.larghezzaMm === 1200 && k.prodotto?.altezzaMm === 1400, "PVC-alluminio 1150×1380 → fascia 1200×1400 come il configurator", k.prezzoUnitario);
  verifica(Math.abs(p.prezzoUnitario - atteso(1234.76, false)) < 0.02, "PVC 1200×1400 come il configurator", p.prezzoUnitario);
  const vetro = await prisma.optional.findFirstOrThrow({ where: { listino: "PLASMASLIMK_F", categoria: "Vetri", nome: { startsWith: "Satinato" } } });
  await aggiungiOptionalARiga(fd({ preventivoId: pr.id, rigaId: k.id, optionalId: vetro.id, quantita: "1" }));
  const ro = await prisma.rigaOptional.findFirst({ where: { rigaId: k.id, optionalId: vetro.id } });
  verifica(ro && Math.abs(ro.prezzoUnitario - Math.round(vetro.valore * 1.229 * 100) / 100) < 0.02, "cambio vetro al m² sulle lastre della misura vera (1150×1380 → 1,229 m²)", ro?.prezzoUnitario);
  await aggiungiRigaPreventivoPerMisura(fd({ preventivoId: pr.id, brandId: b.id, tipologia: "ALZLEGNO_MIN_2A_FISSA_SOGLIA", larghezza: "2000", altezza: "2200", quantita: "1" }));
  const alz = await prisma.rigaPreventivo.findFirst({ where: { preventivoId: pr.id, prodotto: { tipologia: "ALZLEGNO_MIN_2A_FISSA_SOGLIA" } } });
  verifica(alz && Math.abs(alz.prezzoUnitario - 9676.09 * 1.6) < 0.1, "alzante legno-alluminio 2000×2200 come il configurator", alz?.prezzoUnitario);

  console.log(`\n${ok} verifiche superate, ${ko} fallite`);
  await prisma.$disconnect();
  if (ko) process.exit(1);
}
main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
