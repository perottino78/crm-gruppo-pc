// Copertina (prima pagina) di un catalogo caricato dalla gestione.
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await prisma.catalogoCaricato.findFirst({ where: { id, pronto: true }, select: { copertina: true, copertinaMime: true } });
  if (!c?.copertina) return new Response("Nessuna copertina", { status: 404 });
  return new Response(new Uint8Array(c.copertina), { headers: { "Content-Type": c.copertinaMime || "image/webp", "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=300" } });
}
