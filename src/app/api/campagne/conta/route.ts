// Conteggio dei destinatari mentre si scelgono i filtri di una campagna, senza dover salvare (Ugo 16/12/2026:
// «inserisco tutto ma il numero rimane identico»). Sola lettura: non cambia nulla.
import { getCurrentUser } from "@/lib/auth";
import { puoFareCampagne } from "@/app/campagne-actions";
import { contaDestinatari, contaPerConsenso, filtriCampagna } from "@/lib/campagne/motore";
import { SITUAZIONI } from "@/lib/campagne/regole";
import { PROVINCE } from "@/lib/geo/province";
import { daOraRoma } from "@/lib/calendario/tempo";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const u = await getCurrentUser();
  if (!u || !(await puoFareCampagne(u))) return Response.json({ errore: "non autorizzato" }, { status: 403 });
  const url = new URL(req.url);
  const fd = await req.formData();
  const str = (k: string) => { const v = fd.get(k); return typeof v === "string" && v.trim() ? v.trim() : null; };
  const lista = (k: string) => fd.getAll(k).filter((x): x is string => typeof x === "string" && !!x.trim());
  const situazione = str("situazione");
  const consenso = str("consenso");
  const f = await filtriCampagna({
    id: url.searchParams.get("id") ?? undefined,
    marchi: lista("marchi"), stati: lista("stati"), categorie: lista("categorie"),
    provenienza: str("provenienza"), commercialeId: str("commercialeId"), provincia: str("provincia"),
    province: [...new Set(lista("province").map((x) => x.toUpperCase()).filter((x) => PROVINCE.some((p) => p.sigla === x)))],
    comuni: [...new Set(lista("comuni"))].slice(0, 500),
    situazione: SITUAZIONI.some((x) => x.codice === situazione) ? situazione : null,
    consenso: consenso === "CON" || consenso === "SENZA" ? consenso : null,
    offerteDal: str("offerteDal") ? daOraRoma(`${str("offerteDal")}T00:00`) : null,
    offerteAl: str("offerteAl") ? daOraRoma(`${str("offerteAl")}T23:59`) : null,
    escludiCampagne: lista("escludiCampagne").slice(0, 50),
  });
  const [conti, perConsenso] = await Promise.all([contaDestinatari(f), contaPerConsenso(f)]);
  return Response.json({ ...conti, perConsenso });
}
