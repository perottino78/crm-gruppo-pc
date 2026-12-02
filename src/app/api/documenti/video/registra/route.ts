// A video caricato nell'archivio, il browser lo registra nei Documenti della scheda.
import { NextRequest, NextResponse } from "next/server";
import { head } from "@vercel/blob";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { puoVedereEntita } from "@/lib/documenti/server";
import { ENTITA_DOCUMENTI, nomeFileSicuro } from "@/lib/ordini/calcoli";
import { archivioAttivo, prefissoBlob, tipoVideo } from "@/lib/documenti/video";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const u = await getCurrentUser();
  if (!u) return NextResponse.json({ ok: false, errore: "Sessione scaduta: riapri il CRM e riprova." }, { status: 401 });
  if (!archivioAttivo()) return NextResponse.json({ ok: false, errore: "Archivio dei video non attivo." }, { status: 503 });
  const b = (await req.json().catch(() => ({}))) as { entita?: string; entitaId?: string; cartella?: string; pathname?: string; nome?: string; mime?: string };
  const entita = String(b.entita ?? ""), entitaId = String(b.entitaId ?? ""), pathname = String(b.pathname ?? "");
  if (!ENTITA_DOCUMENTI.includes(entita) || !entitaId || !pathname.startsWith(prefissoBlob(entita, entitaId))) return NextResponse.json({ ok: false, errore: "Richiesta non valida." }, { status: 400 });
  if (!(await puoVedereEntita(u, entita, entitaId))) return NextResponse.json({ ok: false, errore: "Non autorizzato." }, { status: 403 });
  const info = await head(pathname).catch(() => null);
  if (!info) return NextResponse.json({ ok: false, errore: "Il video non risulta nell'archivio: riprova a caricarlo." }, { status: 404 });
  const gia = await prisma.documento.findFirst({ where: { blobPath: pathname }, select: { id: true } });
  if (gia) return NextResponse.json({ ok: true, id: gia.id });
  const nome = nomeFileSicuro(String(b.nome ?? pathname.split("/").pop() ?? "video.mp4"));
  const doc = await prisma.documento.create({
    data: {
      entita, entitaId, cartella: (String(b.cartella ?? "").trim() || "Generale").slice(0, 60), nome, mime: info.contentType || tipoVideo(nome, String(b.mime ?? "")),
      dimensione: info.size, contenuto: Buffer.alloc(0), blobPath: pathname, caricatoDaNome: u.nome,
    },
    select: { id: true },
  });
  return NextResponse.json({ ok: true, id: doc.id, mb: Math.round(info.size / 1048576) });
}
