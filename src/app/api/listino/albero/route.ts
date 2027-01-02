// Albero leggero del listino di un marchio (Indoor/Outdoor → categoria → sottogruppo → prodotto) per «Sfoglia il listino»
// nel materiale del rilievo. Solo per chi è collegato; usa l'albero già in memoria dell'offerta.
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { assicuraCoprifili } from "@/lib/listini/coprifili-server";
import { assicuraVeranda, assicuraNomePanarea } from "@/lib/listini/veranda-server";
import { assicuraCambiTeli } from "@/lib/listini/cambi-teli-server";
import { assicuraStealth2027 } from "@/lib/solaris/stealth-2027-server";
import { assicuraEclypserFoxGarden } from "@/lib/listini/eclypser-foxgarden-server";
import { assicuraCelini } from "@/lib/listini/celini-server";
import { assicuraPorteEco } from "@/lib/listini/porte-eco-server";
import { assicuraPracal } from "@/lib/listini/pracal-server";
import { assicuraRetra } from "@/lib/listini/retra-server";
import { assicuraFenix } from "@/lib/listini/fenix-server";
import { assicuraLumen } from "@/lib/listini/lumen-server";
import { assicuraPlasma30Wood } from "@/lib/listini/plasma30wood-server";
import { assicuraPlasma30Slim } from "@/lib/listini/plasma30slim-server";
import { assicuraAlzanti } from "@/lib/listini/alzanti-server";
import { assicuraScuretti } from "@/lib/listini/scuretti-server";
import { assicuraImmaginiSerramenti } from "@/lib/listini/immagini-serramenti-server";
import { assicuraImmaginiPersiane } from "@/lib/listini/immagini-persiane-server";
import { assicuraImmaginiTapparelle } from "@/lib/listini/immagini-tapparelle-server";
import { assicuraPurafonte } from "@/lib/listini/purafonte-server";
import { tassonomiaListino } from "@/lib/listini/tassonomia";
import { prisma } from "@/lib/prisma";
import { puoVedereListino } from "@/lib/permessi/listini";

export const dynamic = "force-dynamic";

type Asse = { valore: string; label: string };
export type VoceLeggera = { value: string; label: string; /** le due tendine (Ugo 22/11/2026: «anche i serramenti stessa cosa») */ assi?: [Asse, Asse] };
export type AlberoLeggero = { nome: string; gruppi: { nome: string; voci: VoceLeggera[]; sottogruppi: { nome: string; voci: VoceLeggera[] }[] }[] }[];

export async function GET(req: NextRequest) {
  const utente = await getCurrentUser();
  if (!utente) return NextResponse.json({ errore: "Non autorizzato" }, { status: 401 });
  const brandId = req.nextUrl.searchParams.get("brandId");
  if (!brandId) return NextResponse.json({ albero: [] });
  const marchio = await prisma.brand.findUnique({ where: { id: brandId }, select: { nome: true } });
  if (marchio && !puoVedereListino(utente, marchio.nome)) return NextResponse.json({ albero: [] });
  await assicuraCoprifili();
  await assicuraVeranda();
  await Promise.all([assicuraCambiTeli(), assicuraEclypserFoxGarden(), assicuraCelini(), assicuraPorteEco(), assicuraRetra(), assicuraFenix(), assicuraLumen(), assicuraPlasma30Wood(), assicuraPlasma30Slim(), assicuraAlzanti(), assicuraScuretti(), assicuraPurafonte(), assicuraPracal()]);
  await assicuraImmaginiSerramenti();
  await assicuraImmaginiPersiane();
  await assicuraImmaginiTapparelle();
  await assicuraNomePanarea();
  const t = await tassonomiaListino(brandId);
  const voci = (l: { value: string; label: string; disabilitato?: string; assiZenith?: { categoria: Asse; modello: Asse }; assiIsomax?: { modello: Asse; apertura: Asse } }[]): VoceLeggera[] =>
    l.filter((x) => !x.disabilitato && !/PLACEHOLDER/.test(x.value)).map((x) => ({
      value: x.value, label: x.label,
      ...(x.assiZenith ? { assi: [x.assiZenith.categoria, x.assiZenith.modello] as [Asse, Asse] } : x.assiIsomax ? { assi: [x.assiIsomax.modello, x.assiIsomax.apertura] as [Asse, Asse] } : {}),
    }));
  const albero: AlberoLeggero = t.map((f) => ({
    nome: f.nome,
    gruppi: f.gruppi.map((g) => ({ nome: g.nome, voci: voci(g.tipologie), sottogruppi: (g.sottogruppi ?? []).map((s) => ({ nome: s.nome, voci: voci(s.tipologie) })) })),
  }));
  return NextResponse.json({ albero });
}
