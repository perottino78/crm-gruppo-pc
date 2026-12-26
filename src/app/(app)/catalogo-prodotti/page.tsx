export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { puo } from "@/lib/permessi/catalogo";
import { elencoCataloghi } from "@/lib/cataloghi/elenco";
import { opzioniElenco } from "@/lib/cataloghi/server";
import CopiaLinkCatalogo from "@/components/CopiaLinkCatalogo";

export default async function CatalogoProdotti({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  if (!puo(u, "cataloghi")) redirect("/");
  const { q = "" } = await searchParams;
  const gruppi = elencoCataloghi(q, await opzioniElenco());
  const gestisce = puo(u, "cataloghi.gestisci");
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">📚 Cataloghi e schede tecniche</h1>
          <p className="mt-1 text-sm text-neutral-600">Tutti con il logo e i dati di P&amp;C. Si aprono, si scaricano e si mandano al cliente con il link.</p>
        </div>
        {gestisce && <a href="/catalogo-prodotti/gestisci" className="btn-3d btn-3d-purple text-sm">⚙️ Gestisci cataloghi</a>}
      </div>
      <form className="flex gap-2" action="/catalogo-prodotti">
        <input name="q" defaultValue={q} placeholder="Cerca un prodotto (es. pergola, Lupin, vetrata…)" className="w-full max-w-md rounded border border-neutral-300 px-3 py-2 text-sm" />
        <button className="btn-3d btn-3d-blue text-sm">Cerca</button>
        {q && <a href="/catalogo-prodotti" className="btn-3d btn-3d-outline text-sm">Tutti</a>}
      </form>
      {gruppi.length === 0 && <p className="text-sm text-neutral-600">Nessun catalogo trovato per «{q}».</p>}
      {(["INDOOR", "OUTDOOR"] as const).map((f) => {
        const dellaFamiglia = gruppi.filter((g) => g.famiglia === f);
        if (!dellaFamiglia.length) return null;
        return (
      <div key={f} className="space-y-4">
        <h2 className="rounded-lg bg-neutral-900 px-4 py-2 text-lg font-extrabold tracking-wide text-white">{f === "INDOOR" ? "🏠 INDOOR" : "🌳 OUTDOOR"}</h2>
      {dellaFamiglia.map((g) => (
        <section key={g.gruppo} className="card-fase rounded-lg border border-neutral-200 bg-white p-4 shadow-sm">
          <h3 className="mb-3 text-lg font-bold text-neutral-900">{g.icona} {g.gruppo} <span className="text-sm font-normal text-neutral-500">({g.voci.length})</span></h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.voci.map((v) => (
              <div key={v.chiave} className={`flex gap-3 rounded-lg border p-3 ${v.completo ? "border-amber-300 bg-amber-50 sm:col-span-2 lg:col-span-3" : "border-neutral-200"}`}>
                {v.copertina && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={v.copertina} alt="" loading="lazy" className="h-28 w-20 flex-none rounded border border-neutral-200 bg-white object-cover object-top" />
                )}
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="font-semibold text-neutral-900">{v.completo && "⭐ "}{v.titolo}</div>
                  <div className="mt-0.5 line-clamp-3 text-xs text-neutral-600">{v.descrizione}</div>
                  <div className="mt-1 text-[11px] text-neutral-500">{v.pagine} {v.pagine === 1 ? "pagina" : "pagine"} · PDF</div>
                  <div className="mt-auto flex flex-wrap gap-2 pt-2">
                    <a href={v.pdf} target="_blank" rel="noreferrer" className="btn-3d btn-3d-blue text-xs">📖 Apri</a>
                    <a href={v.pdf} download className="btn-3d btn-3d-outline text-xs">⬇️ Scarica</a>
                    <CopiaLinkCatalogo percorso={v.pdf} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
      </div>
        );
      })}
    </div>
  );
}
