// Collaudo: «Gestisci cataloghi» (Ugo 24/12/2026): carico un PDF a pezzi, lo apro dal link pubblico, lo sposto, lo nascondo, lo cancello.
// DATABASE_URL=postgresql://t:t@localhost:5432/crmtest node --require ./tests/collaudo/registra.cjs --import tsx tests/collaudo/cataloghi-gestione.collaudo.ts
import { prisma } from "../../src/lib/prisma";
import { POST } from "../../src/app/api/cataloghi/carica/route";
import { GET as GET_FILE } from "../../src/app/api/cataloghi/file/[id]/route";
import { GET as GET_COP } from "../../src/app/api/cataloghi/copertina/[id]/route";
import { salvaCatalogo, eliminaCatalogo, rimettiCatalogo } from "../../src/app/cataloghi-actions";
import { elencoCataloghi } from "../../src/lib/cataloghi/elenco";
import { opzioniElenco, PEZZO_PDF } from "../../src/lib/cataloghi/server";
import { NextRequest } from "next/server";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { randomBytes } from "node:crypto";

if (!process.env.DATABASE_URL?.includes("localhost")) throw new Error("Solo su database locale di prova!");
let ok = 0, ko = 0;
const verifica = (cond: unknown, nome: string, info?: unknown) => { if (cond) { ok++; console.log("  ✓", nome); } else { ko++; console.log("  ✗", nome, info ?? ""); } };
const g = globalThis as { __utente?: unknown };

type R = { ok: boolean; errore?: string; id?: string; pagine?: number; ripetuto?: boolean };
const chiama = async (campi: Record<string, string | Blob>): Promise<{ status: number; j: R }> => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(campi)) { if (v instanceof Blob) fd.append(k, v, "file"); else fd.append(k, v); }
  const res = await POST(new NextRequest("http://localhost/api/cataloghi/carica", { method: "POST", body: fd }));
  return { status: res.status, j: (await res.json()) as R };
};
/** Esegue un'azione del server: redirect() lancia un errore speciale con l'indirizzo, che qui leggo come esito. */
const azione = async (f: (fd: FormData) => Promise<unknown>, campi: Record<string, string>) => {
  const fd = new FormData(); for (const [k, v] of Object.entries(campi)) fd.append(k, v);
  try { await f(fd); return "nessun esito"; } catch (e) {
    const d = (e as { digest?: string }).digest ?? "";
    if (d.startsWith("NEXT_REDIRECT")) return decodeURIComponent(d.split(";")[2] ?? "");
    return `ERRORE: ${(e as Error).message}`;
  }
};
const caricaPdf = async (pdf: Buffer, titolo: string, gruppo: string, famiglia = "OUTDOOR", copertina?: Buffer) => {
  const a = await chiama({ azione: "inizia", titolo, descrizione: "Prova", famiglia, gruppo });
  if (!a.j.ok) return { a };
  const id = a.j.id!;
  const pezzi = Math.ceil(pdf.length / PEZZO_PDF);
  for (let i = 0; i < pezzi; i++) {
    const r = await chiama({ azione: "parte", id, indice: String(i), file: new Blob([new Uint8Array(pdf.subarray(i * PEZZO_PDF, (i + 1) * PEZZO_PDF))]) });
    if (!r.j.ok) return { a, r, id };
  }
  const f = await chiama({ azione: "fine", id, ...(copertina ? { copertina: new Blob([new Uint8Array(copertina)]) } : {}) });
  return { a, f, id, pezzi };
};

async function main() {
  await prisma.$executeRawUnsafe('TRUNCATE "CatalogoCaricato","Configurazione","RegistroAmministrazione","Utente" CASCADE');
  const ugo = await prisma.utente.create({ data: { nome: "Ugo Perottino", email: "ugo@x.it", ruolo: "AMMINISTRATORE" } });
  const rocco = await prisma.utente.create({ data: { nome: "Rocco", email: "rocco@x.it", ruolo: "MARKETING" } });
  const marco = await prisma.utente.create({ data: { nome: "Marco", email: "marco@x.it", ruolo: "COMMERCIALE" } });

  // un PDF vero di 5 pagine con una grossa immagine dentro (più di 3 pezzi da 3 MB)
  const doc = await PDFDocument.create();
  const rumore = await sharp(randomBytes(2000 * 2000 * 3), { raw: { width: 2000, height: 2000, channels: 3 } }).png({ compressionLevel: 0 }).toBuffer();
  const img = await doc.embedPng(rumore);
  for (let i = 0; i < 5; i++) { const p = doc.addPage([595, 842]); if (i === 0) p.drawImage(img, { x: 20, y: 20, width: 500, height: 500 }); }
  const pdf = Buffer.from(await doc.save());
  console.log(`PDF di prova: ${(pdf.length / 1024 / 1024).toFixed(1)} MB`);

  console.log("Chi non gestisce i cataloghi non carica");
  g.__utente = marco;
  verifica((await chiama({ azione: "inizia", titolo: "x", famiglia: "INDOOR", gruppo: "Y" })).status === 403, "il commerciale è rifiutato");
  verifica((await azione(eliminaCatalogo, { chiave: "CATALOGO_PERSIANE" })).startsWith("ERRORE"), "il commerciale non può nascondere un catalogo");
  g.__utente = undefined;
  verifica((await chiama({ azione: "inizia", titolo: "x", famiglia: "INDOOR", gruppo: "Y" })).status === 401, "senza accesso: rifiutato");

  console.log("Caricamento a pezzi (marketing)");
  g.__utente = rocco;
  const cop = await sharp({ create: { width: 900, height: 1200, channels: 3, background: "#cc6633" } }).jpeg().toBuffer();
  const c1 = await caricaPdf(pdf, "Catalogo piscine P&C", "Piscine", "OUTDOOR", cop);
  verifica(c1.pezzi! >= 3, `il file parte in ${c1.pezzi} pezzi`);
  verifica(c1.f?.j.ok && c1.f.j.pagine === 5, "il server legge le 5 pagine", c1.f);
  const salvato = await prisma.catalogoCaricato.findUniqueOrThrow({ where: { id: c1.id! } });
  verifica(Buffer.compare(Buffer.from(salvato.pdf), pdf) === 0 && salvato.pronto && salvato.dimensione === pdf.length, "il PDF salvato è identico all'originale");
  verifica(salvato.copertinaMime === "image/webp" && (salvato.copertina?.length ?? 0) > 100, "copertina ridotta a WebP");
  verifica(salvato.caricatoDaNome === "Rocco", "scritto chi l'ha caricato");

  console.log("Link pubblici (senza essere collegati)");
  g.__utente = undefined;
  const rf = await GET_FILE(new Request(`http://localhost/api/cataloghi/file/${c1.id}`), { params: Promise.resolve({ id: c1.id! }) });
  const corpo = Buffer.from(await rf.arrayBuffer());
  verifica(rf.status === 200 && rf.headers.get("content-type") === "application/pdf" && Buffer.compare(corpo, pdf) === 0, "il PDF si apre dal link e arriva intero");
  verifica(/inline; filename="Catalogo-piscine-P-C.pdf"/.test(rf.headers.get("content-disposition") ?? ""), "nome del file pulito", rf.headers.get("content-disposition"));
  const rs = await GET_FILE(new Request(`http://localhost/api/cataloghi/file/${c1.id}.pdf?scarica=1`), { params: Promise.resolve({ id: `${c1.id}.pdf` }) });
  verifica(rs.status === 200 && /attachment/.test(rs.headers.get("content-disposition") ?? ""), "con «.pdf» e «scarica» il file si scarica");
  const rc = await GET_COP(new Request("http://x"), { params: Promise.resolve({ id: c1.id! }) });
  verifica(rc.status === 200 && rc.headers.get("content-type") === "image/webp", "la copertina si vede");
  verifica((await GET_FILE(new Request("http://x"), { params: Promise.resolve({ id: "inesistente" }) })).status === 404, "un codice sbagliato dà 404");

  console.log("Errori di caricamento");
  g.__utente = rocco;
  const brutto = await caricaPdf(Buffer.from("non sono un pdf"), "Falso", "Prova");
  verifica(brutto.r && !brutto.r.j.ok && /non è un PDF/.test(brutto.r.j.errore ?? ""), "un file che non è un PDF è rifiutato", brutto.r);
  const rotto = await caricaPdf(Buffer.from("%PDF-1.4 rovinato senza struttura"), "Rotto", "Prova");
  verifica(rotto.f && !rotto.f.j.ok && /non si riesce a leggere/.test(rotto.f.j.errore ?? ""), "un PDF rovinato è rifiutato e tolto", rotto.f);
  verifica((await chiama({ azione: "inizia", titolo: "", famiglia: "INDOOR", gruppo: "Y" })).j.ok === false, "serve il titolo");
  verifica((await chiama({ azione: "inizia", titolo: "T", famiglia: "INDOOR", gruppo: "" })).j.ok === false, "serve il gruppo");
  verifica((await chiama({ azione: "inizia", titolo: "T", famiglia: "ALTRO", gruppo: "G" })).j.ok === false, "Indoor o Outdoor");
  const mezzo = (await chiama({ azione: "inizia", titolo: "A metà", famiglia: "INDOOR", gruppo: "G" })).j.id!;
  const salto = await chiama({ azione: "parte", id: mezzo, indice: "1", file: new Blob([new Uint8Array(pdf.subarray(0, 100))]) });
  verifica(!salto.j.ok && /perso/.test(salto.j.errore ?? ""), "pezzo saltato: errore chiaro");
  await chiama({ azione: "parte", id: mezzo, indice: "0", file: new Blob([new Uint8Array(pdf.subarray(0, 100))]) });
  const doppio = await chiama({ azione: "parte", id: mezzo, indice: "0", file: new Blob([new Uint8Array(pdf.subarray(0, 100))]) });
  verifica(doppio.j.ok && doppio.j.ripetuto && (await prisma.catalogoCaricato.findUniqueOrThrow({ where: { id: mezzo } })).dimensione === 100, "pezzo ripetuto (rete lenta): non si aggiunge due volte");
  verifica((await opzioniElenco()).caricati?.length === 1, "i caricamenti a metà non compaiono nei Cataloghi");
  await prisma.catalogoCaricato.update({ where: { id: mezzo }, data: { createdAt: new Date(Date.now() - 2 * 24 * 3600 * 1000) } });
  await opzioniElenco();
  verifica((await prisma.catalogoCaricato.count({ where: { id: mezzo } })) === 0, "i caricamenti lasciati a metà da un giorno si buttano via");

  console.log("Nei Cataloghi");
  let o = await opzioniElenco();
  let el = elencoCataloghi("", o);
  const piscine = el.find((x) => x.gruppo === "Piscine");
  verifica(piscine?.famiglia === "OUTDOOR" && piscine.voci[0]?.pdf === `/api/cataloghi/file/${c1.id}` && piscine.voci[0].pagine === 5, "il nuovo gruppo «Piscine» compare in Outdoor");
  verifica(el.find((x) => x.gruppo === "Inferriate")?.famiglia === "INDOOR", "le Inferriate sono in Indoor");

  console.log("Sposta, rinomina, nascondi, cancella");
  verifica((await azione(salvaCatalogo, { chiave: `CARICATO:${c1.id}`, titolo: "Catalogo piscine e spa", descrizione: "Nuova", famiglia: "INDOOR", gruppo: "Benessere" })).includes("ok="), "catalogo caricato: spostato e rinominato");
  const s2 = await prisma.catalogoCaricato.findUniqueOrThrow({ where: { id: c1.id! }, select: { titolo: true, famiglia: true, gruppo: true } });
  verifica(s2.titolo === "Catalogo piscine e spa" && s2.famiglia === "INDOOR" && s2.gruppo === "Benessere", "salvato nel database", s2);
  verifica((await azione(salvaCatalogo, { chiave: `CARICATO:${c1.id}`, titolo: "", famiglia: "INDOOR", gruppo: "X" })).includes("errore="), "titolo vuoto rifiutato");
  verifica((await azione(salvaCatalogo, { chiave: "CATALOGO_PERGOLE", famiglia: "INDOOR", gruppo: "Giardino" })).includes("ok="), "catalogo integrato: spostato");
  o = await opzioniElenco(); el = elencoCataloghi("", o);
  verifica(el.find((x) => x.gruppo === "Giardino")?.voci.some((v) => v.chiave === "CATALOGO_PERGOLE") && el.find((x) => x.gruppo === "Benessere")?.famiglia === "INDOOR", "gli spostamenti restano dopo il salvataggio");
  verifica((await azione(salvaCatalogo, { chiave: "CATALOGO_PERGOLE", famiglia: "INDOOR", gruppo: "" })).includes("errore="), "gruppo vuoto rifiutato");
  verifica((await azione(eliminaCatalogo, { chiave: "CATALOGO_PERSIANE" })).includes("ok="), "catalogo integrato: tolto");
  el = elencoCataloghi("", await opzioniElenco());
  verifica(!el.some((x) => x.voci.some((v) => v.chiave === "CATALOGO_PERSIANE")), "non compare più nei Cataloghi");
  verifica((await azione(rimettiCatalogo, { chiave: "CATALOGO_PERSIANE" })).includes("ok="), "rimesso");
  verifica(elencoCataloghi("", await opzioniElenco()).some((x) => x.voci.some((v) => v.chiave === "CATALOGO_PERSIANE")), "ricompare");
  verifica((await azione(eliminaCatalogo, { chiave: `CARICATO:${c1.id}` })).includes("ok="), "catalogo caricato: cancellato");
  verifica((await prisma.catalogoCaricato.count({ where: { pronto: true } })) === 0, "il PDF non c'è più nel database");
  verifica((await GET_FILE(new Request("http://x"), { params: Promise.resolve({ id: c1.id! }) })).status === 404, "il link del PDF cancellato dà 404");
  verifica((await prisma.registroAmministrazione.count({ where: { entita: "CATALOGO" } })) >= 6, "tutto è nel registro «chi ha fatto cosa»");

  console.log(`\n${ok} ok, ${ko} falliti`);
  await prisma.$disconnect();
  process.exit(ko ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
