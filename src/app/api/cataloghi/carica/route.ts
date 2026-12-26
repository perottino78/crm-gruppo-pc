// Caricamento di un catalogo PDF a pezzi (solo chi gestisce i cataloghi: amministratore e marketing).
// Il browser manda: 1) «inizia» con titolo, gruppo… 2) «parte» una volta per ogni pezzo da 3 MB 3) «fine» (con la copertina facoltativa).
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import sharp from "sharp";
import { PDFDocument } from "pdf-lib";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { puo } from "@/lib/permessi/catalogo";
import { eFamiglia } from "@/lib/cataloghi/elenco";
import { MAX_PDF_CATALOGO, PEZZO_PDF } from "@/lib/cataloghi/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const ko = (errore: string, status = 400) => NextResponse.json({ ok: false, errore }, { status });
const testo = (fd: FormData, k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max);

export async function POST(req: NextRequest) {
  const u = await getCurrentUser();
  if (!u) return ko("Sessione scaduta: riapri il CRM e riprova.", 401);
  if (!puo(u, "cataloghi.gestisci")) return ko("Non hai il permesso di gestire i cataloghi.", 403);
  let fd: FormData;
  try { fd = await req.formData(); } catch { return ko("Dati non ricevuti (connessione interrotta?)."); }
  const azione = String(fd.get("azione") ?? "");

  if (azione === "inizia") {
    const titolo = testo(fd, "titolo", 120), gruppo = testo(fd, "gruppo", 40), famiglia = String(fd.get("famiglia") ?? "");
    if (!titolo) return ko("Scrivi il titolo del catalogo.");
    if (!gruppo) return ko("Scegli o scrivi il gruppo (la categoria di prodotto).");
    if (!eFamiglia(famiglia)) return ko("Scegli Indoor o Outdoor.");
    const c = await prisma.catalogoCaricato.create({
      data: { titolo, descrizione: testo(fd, "descrizione", 600), famiglia, gruppo, pdf: Buffer.alloc(0), caricatoDaNome: u.nome }, select: { id: true },
    });
    return NextResponse.json({ ok: true, id: c.id });
  }

  const id = String(fd.get("id") ?? "");
  const c = await prisma.catalogoCaricato.findUnique({ where: { id }, select: { id: true, parti: true, dimensione: true, pronto: true } });
  if (!c || c.pronto) return ko("Caricamento non trovato: ricomincia.", 404);

  if (azione === "parte") {
    const indice = Number(fd.get("indice")), f = fd.get("file");
    if (!(f instanceof Blob) || !f.size) return ko("Pezzo vuoto.");
    if (f.size > PEZZO_PDF + 1024) return ko("Pezzo troppo grande.");
    if (!Number.isInteger(indice) || indice < 0) return ko("Pezzo non valido.");
    if (indice < c.parti) return NextResponse.json({ ok: true, ripetuto: true }); // già ricevuto (rete lenta e secondo invio)
    if (indice > c.parti) return ko("Un pezzo è andato perso: ricomincia il caricamento.");
    if (c.dimensione + f.size > MAX_PDF_CATALOGO) return ko("Il PDF supera i 40 MB.", 413);
    const buf = Buffer.from(await f.arrayBuffer());
    if (indice === 0 && buf.subarray(0, 5).toString("latin1") !== "%PDF-") return ko("Il file non è un PDF.");
    // il pezzo si aggiunge in coda nel database (bytea concatenato): niente file temporanei, funziona anche su Vercel
    const n = await prisma.$executeRaw`UPDATE "CatalogoCaricato" SET pdf = pdf || ${buf}, parti = parti + 1, dimensione = dimensione + ${buf.length} WHERE id = ${id} AND parti = ${indice} AND pronto = false`;
    if (!n) return ko("Pezzo fuori ordine: ricomincia il caricamento.");
    return NextResponse.json({ ok: true });
  }

  if (azione === "fine") {
    const r = await prisma.catalogoCaricato.findUnique({ where: { id }, select: { pdf: true } });
    let pagine = 0;
    try { pagine = (await PDFDocument.load(r!.pdf, { ignoreEncryption: true, updateMetadata: false })).getPageCount(); } catch { /* sotto */ }
    if (!pagine) { await prisma.catalogoCaricato.delete({ where: { id } }); return ko("Il PDF non si riesce a leggere (rovinato o protetto da password)."); }
    let copertina: Buffer | null = null, copertinaMime: string | null = null;
    const img = fd.get("copertina");
    if (img instanceof Blob && img.size) {
      try {
        copertina = await sharp(Buffer.from(await img.arrayBuffer())).rotate().resize({ width: 600, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
        copertinaMime = "image/webp";
      } catch { /* una copertina illeggibile non blocca il catalogo */ }
    }
    await prisma.catalogoCaricato.update({ where: { id }, data: { pronto: true, pagine, ...(copertina ? { copertina, copertinaMime } : {}) } });
    await prisma.registroAmministrazione.create({ data: { entita: "CATALOGO", entitaId: id, azione: "CARICATO", dettaglio: `Catalogo caricato (${pagine} pagine)`, utenteNome: u.nome } }).catch(() => undefined);
    revalidatePath("/catalogo-prodotti");
    return NextResponse.json({ ok: true, pagine });
  }

  if (azione === "annulla") { await prisma.catalogoCaricato.delete({ where: { id } }).catch(() => undefined); return NextResponse.json({ ok: true }); }
  return ko("Richiesta non valida.");
}
