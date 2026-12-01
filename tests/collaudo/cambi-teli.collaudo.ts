// Collaudo: listino «Cambi teli e tessuti» (Ugo 1/12/2026) caricato da solo, nell'albero dell'offerta sotto TENDE e usato in un'offerta.
// DATABASE_URL=postgresql://t:t@localhost:5432/crmtest node --require ./tests/collaudo/registra.cjs --import tsx tests/collaudo/cambi-teli.collaudo.ts
import { prisma } from "../../src/lib/prisma";
import { aggiungiRigaPreventivoPerMisura, aggiungiRigaPreventivo, aggiungiOptionalARiga } from "../../src/app/actions";
import { assicuraCambiTeli } from "../../src/lib/listini/cambi-teli-server";
import { tassonomiaListino } from "../../src/lib/listini/tassonomia";
import { vociCambiTeli, optionalCambiTeli } from "../../src/lib/listini/cambi-teli";

if (!process.env.DATABASE_URL?.includes("localhost")) throw new Error("Solo su database locale di prova!");
let ok = 0, ko = 0;
const verifica = (cond: unknown, nome: string, info?: unknown) => { if (cond) { ok++; console.log("  ✓", nome); } else { ko++; console.log("  ✗", nome, info ?? ""); } };
const g = globalThis as { __utente?: unknown };
const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };
const dove = async (p: Promise<unknown>) => { try { return await p; } catch (e) { const d = (e as { digest?: string }).digest ?? String(e); if (!d.includes("NEXT_REDIRECT")) throw e; return decodeURIComponent(d); } };

async function main() {
  await prisma.$executeRawUnsafe('TRUNCATE "RigaOptional","RigaPreventivo","Preventivo","Optional","Prodotto","ModelloProdotto","Cliente","Utente","Brand","Configurazione" CASCADE');
  const b = await prisma.brand.create({ data: { nome: "P&C" } });
  const u = await prisma.utente.create({ data: { nome: "Ugo Perottino", email: "u@x.it", username: "ugo", ruolo: "AMMINISTRATORE" } });
  g.__utente = u;

  const r1 = await assicuraCambiTeli();
  const n = vociCambiTeli().length;
  verifica(r1 && r1.modelli === n && r1.prodotti === n && r1.optional === optionalCambiTeli().length, "listino caricato da solo (modelli, tariffe, optional)", r1);
  verifica((await assicuraCambiTeli()) === null, "seconda volta: niente (versione già caricata)");
  await prisma.configurazione.deleteMany({ where: { chiave: "cambi_teli_versione" } });
  const r2 = await assicuraCambiTeli();
  verifica(r2 && r2.modelli === 0 && r2.prodotti === 0 && r2.optional === 0, "ricaricando non si crea nessun doppione", r2);
  const m = await prisma.modelloProdotto.findFirstOrThrow({ where: { tipologia: "CAMBIOTELO_TEMPOTEST_TSUN" } });
  verifica(m.famiglia === "OUTDOOR" && m.modalitaCalcolo === "TELO_PEZZATURA" && m.scontoAcquisto === 37.5, "telo: OUTDOOR, calcolo a pezzatura, costo = prezzo ÷ 1,6", m);

  const albero = await tassonomiaListino(b.id);
  const tende = albero.find((f) => f.nome === "OUTDOOR")?.gruppi.find((gr) => gr.nome === "TENDE");
  const sg = tende?.sottogruppi?.find((s) => s.nome === "Cambi teli e tessuti");
  verifica(sg && sg.tipologie.length === n && sg.tipologie.every((t) => t.assiIsomax), "nell'offerta: OUTDOOR › TENDE › Cambi teli e tessuti, con le 2 tendine", sg?.tipologie.length);
  const telo = sg?.tipologie.find((t) => t.value === "CAMBIOTELO_TEMPOTEST_TSUN");
  const tessuto = sg?.tipologie.find((t) => t.value === "CAMBIOTELO_TEMPOTEST_TAGLIO");
  verifica(telo?.haMisura && !tessuto?.haMisura, "il telo chiede le misure, il tessuto al taglio no (quantità = m²)");

  const c = await prisma.cliente.create({ data: { nome: "Rossi", brandId: b.id } });
  const pr = await prisma.preventivo.create({ data: { clienteId: c.id, brandId: b.id, commercialeId: u.id } });
  // esempio del listino: 430 × 320 Tempotest cucito Sunstop → 4 teli → 480 × 320 = 15,36 m² × 43,73 = 671,69 €
  await aggiungiRigaPreventivoPerMisura(fd({ preventivoId: pr.id, brandId: b.id, tipologia: "CAMBIOTELO_TEMPOTEST_TSUN", larghezza: "430", altezza: "320", quantita: "1" }));
  const riga = await prisma.rigaPreventivo.findFirstOrThrow({ where: { preventivoId: pr.id } });
  verifica(Math.abs(riga.prezzoUnitario - 671.69) < 0.01, "430×320 Tempotest → 4 teli, 15,36 m² = 671,69 €", riga.prezzoUnitario);
  // altezza sotto il minimo: 200 × 100 Precontraint 302 saldato → 2 teli da 180 = 360 × 150 = 5,4 m² × 72,24 = 390,10
  await aggiungiRigaPreventivoPerMisura(fd({ preventivoId: pr.id, brandId: b.id, tipologia: "CAMBIOTELO_PREC302U_TSAL", larghezza: "200", altezza: "100", quantita: "1" }));
  const riga2 = await prisma.rigaPreventivo.findFirstOrThrow({ where: { preventivoId: pr.id, misuraLarghezza: 200 } });
  verifica(Math.abs(riga2.prezzoUnitario - 390.1) < 0.01, "200×100 Precontraint: 2 teli da 180, altezza minima 150 = 390,10 €", riga2.prezzoUnitario);
  // troppo largo per la tabella: rifiutato con il messaggio
  const x = await dove(aggiungiRigaPreventivoPerMisura(fd({ preventivoId: pr.id, brandId: b.id, tipologia: "CAMBIOTELO_TEMPOTEST_TSUN", larghezza: "3000", altezza: "200", quantita: "1" })));
  verifica(String(x).includes("Tariffa non disponibile"), "larghezza oltre la tabella: avviso, nessuna riga", String(x).slice(0, 80));
  // tessuto al taglio: 12 m² di Tempotest
  const pTaglio = await prisma.prodotto.findFirstOrThrow({ where: { tipologia: "CAMBIOTELO_TEMPOTEST_TAGLIO" } });
  await dove(aggiungiRigaPreventivo(fd({ preventivoId: pr.id, prodottoId: pTaglio.id, quantita: "12" })));
  const rT = await prisma.rigaPreventivo.findFirst({ where: { preventivoId: pr.id, prodottoId: pTaglio.id } });
  verifica(rT?.quantita === 12 && rT.prezzoUnitario === 33.66, "tessuto al taglio: 12 m² a 33,66 €", rT);

  const opt = async (nome: string, quantita = "1") => {
    const o = await prisma.optional.findFirstOrThrow({ where: { nome: { startsWith: nome }, listino: "CAMBITELI" } });
    await aggiungiOptionalARiga(fd({ preventivoId: pr.id, rigaId: riga.id, optionalId: o.id, quantita }));
    return prisma.rigaOptional.findFirstOrThrow({ where: { rigaId: riga.id, optionalId: o.id } });
  };
  verifica((await opt("Rullo Ø 70 (10/10) — telo fino a 500")).prezzoUnitario === 207.09, "telo montato su rullo Ø 70 fino a 500 cm = 207,09 €");
  verifica((await opt("Applicazione velcro")).prezzoUnitario === 134.34, "velcro +20% del telo = 134,34 €");
  const z = await opt("Zip sui laterali", "6");
  verifica(z.quantita === 6 && z.prezzoUnitario === 42, "zip laterali: 6 m a 42 €", z);

  // anche volant e tessuto al taglio hanno gli optional (Ugo: «mancano borchie, velcro…»)
  const { listinoDiTipologia } = await import("../../src/lib/prodotti");
  verifica(["CAMBIOTELO_TEMPOTEST_VSUN", "CAMBIOTELO_TEMPOTEST_TAGLIO", "CAMBIOTELO_PREC302R_PEZZE"].every((t) => listinoDiTipologia(t) === "CAMBITELI"), "optional anche su volant, tessuto al taglio e pezze");
  const bTaglio = await prisma.optional.findFirstOrThrow({ where: { nome: { startsWith: "Borchie" }, listino: "CAMBITELI" } });
  await aggiungiOptionalARiga(fd({ preventivoId: pr.id, rigaId: rT!.id, optionalId: bTaglio.id, quantita: "1" }));
  verifica(await prisma.rigaOptional.findFirst({ where: { rigaId: rT!.id, optionalId: bTaglio.id } }), "borchie aggiunte al tessuto al taglio");

  console.log(`\n${ok} verifiche superate, ${ko} fallite`);
  await prisma.$disconnect();
  if (ko) process.exit(1);
}
main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
