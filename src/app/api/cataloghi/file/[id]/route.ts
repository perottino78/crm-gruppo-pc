// PDF di un catalogo caricato dalla gestione: pubblico, come i cataloghi integrati (il cliente lo apre dal link che gli manda il commerciale).
// Il codice lungo del link non si indovina. Il file si passa a pezzi: oltre 4,5 MB una risposta normale verrebbe rifiutata da Vercel.
import { prisma } from "@/lib/prisma";
import { nomePdf } from "@/lib/cataloghi/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await prisma.catalogoCaricato.findFirst({ where: { id: id.replace(/\.pdf$/i, ""), pronto: true }, select: { pdf: true, titolo: true } });
  if (!c) return new Response("Catalogo non trovato", { status: 404 });
  const dati = new Uint8Array(c.pdf);
  const PEZZO = 512 * 1024;
  let da = 0;
  const flusso = new ReadableStream<Uint8Array>({
    pull(ctrl) {
      if (da >= dati.length) return ctrl.close();
      ctrl.enqueue(dati.subarray(da, da + PEZZO));
      da += PEZZO;
    },
  });
  const scarica = new URL(req.url).searchParams.has("scarica");
  return new Response(flusso, {
    headers: {
      "Content-Type": "application/pdf", "Content-Length": String(dati.length), "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `${scarica ? "attachment" : "inline"}; filename="${nomePdf(c.titolo)}"`, "Cache-Control": "public, max-age=300",
    },
  });
}
