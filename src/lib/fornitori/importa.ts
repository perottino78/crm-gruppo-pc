import { prisma } from "@/lib/prisma";
import type { FornitoreBConsole } from "./bconsole";
import { pianoFornitori } from "./piano";

/** Fornitori di BConsole → Soggetto. Con prova=true conta soltanto. */
export async function importaFornitoriBC(elenco: FornitoreBConsole[], prova: boolean) {
  const esistenti = await prisma.soggetto.findMany();
  const p = pianoFornitori(esistenti, elenco);
  if (!prova) {
    for (const a of p.aggiornare) await prisma.soggetto.update({ where: { id: a.scheda.id }, data: a.dati });
    if (p.creare.length) await prisma.soggetto.createMany({ data: p.creare });
  }
  return { ricevuti: elenco.length, creati: p.creare.length, completati: p.aggiornare.length, invariati: p.invariati, doppioniUniti: p.doppioniUniti, scartati: p.scartati };
}
