import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { puoVedereEntita } from "@/lib/documenti/server";
import { pdfDaScheda } from "@/lib/ordini/pdf-moduli";
import { get } from "@vercel/blob";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await getCurrentUser();
  if (!u) return new Response("Accesso richiesto", { status: 401 });
  const { id } = await params;
  const d = await prisma.documento.findUnique({ where: { id } });
  if (!d || !(await puoVedereEntita(u, d.entita, d.entitaId))) return new Response("Documento non trovato", { status: 404 });
  // video nell'archivio Vercel Blob: si passa il flusso (anche a pezzi, «Range», così il video si può far scorrere)
  if (d.blobPath) {
    const range = req.headers.get("range");
    const r = await get(d.blobPath, { access: "private", ...(range ? { headers: { range } } : {}) }).catch(() => null);
    if (!r || r.statusCode !== 200) return new Response("Video non trovato nell'archivio", { status: 404 });
    const scar = new URL(req.url).searchParams.has("scarica");
    const h = new Headers({
      "Content-Type": d.mime, "Content-Disposition": `${scar ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(d.nome)}`,
      "Accept-Ranges": "bytes", "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store",
    });
    for (const k of ["content-length", "content-range"]) { const v = r.headers.get(k); if (v) h.set(k, v); }
    return new Response(r.stream, { status: r.headers.get("content-range") ? 206 : 200, headers: h });
  }
  // scheda compilata con un PDF in verticale (porte interne): l'anteprima mostra il PDF
  if (d.mime === "text/html" && !new URL(req.url).searchParams.has("html")) {
    try {
      const pdf = pdfDaScheda(d.nome, d.dati, Buffer.from(d.contenuto).toString("utf8"));
      if (pdf) {
        const scar = new URL(req.url).searchParams.has("scarica");
        return new Response(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `${scar ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(d.nome.replace(/\.html?$/i, "") + ".pdf")}`, "Cache-Control": "private, no-store" } });
      }
    } catch { /* si serve l'HTML */ }
  }
  const scarica = new URL(req.url).searchParams.has("scarica");
  // in linea solo PDF e immagini; tutto il resto si scarica
  const inLinea = !scarica && /^(application\/pdf|text\/html|image\/(jpeg|png|webp|gif))$/.test(d.mime);
  // il visualizzatore PDF e le immagini del browser non funzionano con «sandbox» (Chrome mostrava un errore al posto del PDF):
  // la protezione resta per HTML e tutto il resto
  const sicuroInLinea = inLinea && /^(application\/pdf|image\/(jpeg|png|webp|gif))$/.test(d.mime);
  return new Response(new Uint8Array(d.contenuto), {
    headers: {
      "Content-Type": d.mime,
      "Content-Disposition": `${inLinea ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(d.nome)}`,
      "Content-Length": String(d.dimensione),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
      ...(sicuroInLinea ? {} : { "Content-Security-Policy": "default-src 'none'; img-src 'self' https: data:; style-src 'unsafe-inline'; sandbox" }),
    },
  });
}
