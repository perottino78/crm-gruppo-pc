// Collaudo: le nuove immagini dei serramenti sostituiscono i vecchi disegni di serie, mai le immagini messe a mano.
// DATABASE_URL=postgresql://t:t@localhost:5432/crmtest node --require ./tests/collaudo/registra.cjs --import tsx tests/collaudo/immagini-serramenti.collaudo.ts
import { prisma } from "../../src/lib/prisma";
import { assicuraImmaginiSerramenti } from "../../src/lib/listini/immagini-serramenti-server";

if (!process.env.DATABASE_URL?.includes("localhost")) throw new Error("Solo su database locale di prova!");
let ok = 0, ko = 0;
const verifica = (cond: unknown, nome: string, info?: unknown) => { if (cond) { ok++; console.log("  ✓", nome); } else { ko++; console.log("  ✗", nome, info ?? ""); } };

async function main() {
  await prisma.$executeRawUnsafe('TRUNCATE "Optional","Prodotto","ModelloProdotto","Configurazione","Brand" CASCADE');
  const b = await prisma.brand.create({ data: { nome: "P&C" } });
  const m = (tipologia: string, immagineUrl: string | null, gruppo = "SERRAMENTI") =>
    prisma.modelloProdotto.create({ data: { brandId: b.id, tipologia, famiglia: "INDOOR", gruppo, immagineUrl, modalitaCalcolo: "GRIGLIA" } });
  await m("OPTIMA_F1A", "/immagini/fidra/f1a.png");
  await m("FENIX_BILICO", "/immagini/fidra/w.png");
  await m("FENIXTV_TRASLANTE_RIP", "/immagini/fidra/traslante.png");
  await m("ZENITH_PF2A_SOGLIA_UKW13", "/immagini/zenith/pf2a_soglia.svg");
  await m("PF2A2", "/immagini/illumia/PF2A2.jpg");
  await m("FIDRA_FF", "/api/documenti/foto-messa-a-mano");
  await m("TAGLIOFREDDO_BATT_33", "/immagini/taglio-freddo/finestre.jpg");
  await m("SERVIZI_ALTRO", "/immagini/fidra/f1a.png", "SERVIZI"); // non è un serramento: non si tocca

  console.log("1. Aggiornamento");
  const r = await assicuraImmaginiSerramenti();
  verifica(r?.aggiornati === 5, "5 modelli aggiornati", r);
  const url = async (t: string) => (await prisma.modelloProdotto.findFirstOrThrow({ where: { tipologia: t } })).immagineUrl;
  verifica(await url("OPTIMA_F1A") === "/immagini/serramenti/f1a.webp", "Optima 1 anta");
  verifica(await url("FENIX_BILICO") === "/immagini/serramenti/bilico.webp", "Fenix bilico ha il suo disegno");
  verifica(await url("FENIXTV_TRASLANTE_RIP") === "/immagini/serramenti/traslante-rip.webp", "Fenix traslante ripartito ha il suo disegno");
  verifica(await url("ZENITH_PF2A_SOGLIA_UKW13") === "/immagini/serramenti/pf2a-soglia.webp", "Zenith portafinestra con soglia");
  verifica(await url("PF2A2") === "/immagini/serramenti/pf2a-soglia.webp", "vecchio Illumia");
  verifica(await url("FIDRA_FF") === "/api/documenti/foto-messa-a-mano", "l'immagine messa a mano resta");
  verifica(await url("TAGLIOFREDDO_BATT_33") === "/immagini/taglio-freddo/finestre.jpg", "la foto del taglio freddo resta");
  verifica(await url("SERVIZI_ALTRO") === "/immagini/fidra/f1a.png", "fuori dai Serramenti non si tocca");
  verifica((await assicuraImmaginiSerramenti()) === null, "alla riapertura non rifà nulla");

  console.log(`\n${ok} verifiche superate, ${ko} fallite`);
  await prisma.$disconnect();
  if (ko) process.exit(1);
}
main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
