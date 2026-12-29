export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { puo } from "@/lib/permessi/catalogo";
import { elencoCataloghi, vociPosizionate, type VocePosizionata } from "@/lib/cataloghi/elenco";
import { opzioniElenco } from "@/lib/cataloghi/server";
import { salvaCatalogo, eliminaCatalogo, rimettiCatalogo } from "@/app/cataloghi-actions";
import CaricaCatalogo from "@/components/cataloghi/CaricaCatalogo";
import BottoneConferma from "@/components/cataloghi/BottoneConferma";

function Riga({ v, gruppi }: { v: VocePosizionata; gruppi: string[] }) {
  const caricato = v.origine === "CARICATO";
  return (
    <div className={`rounded-lg border p-3 ${v.nascosto ? "border-neutral-300 bg-neutral-100" : "border-neutral-200 bg-white"}`}>
      <div className="flex gap-3">
        {v.copertina && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={v.copertina} alt="" loading="lazy" className="h-24 w-[68px] flex-none rounded border border-neutral-200 bg-white object-cover object-top" />
        )}
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-neutral-900">{v.completo && "⭐ "}{v.titolo}</div>
          <div className="text-[11px] text-neutral-500">{v.pagine} {v.pagine === 1 ? "pagina" : "pagine"} · {caricato ? "caricato da voi" : "integrato nel CRM"} · <a href={v.pdf} target="_blank" rel="noreferrer" className="text-blue-700 underline">apri</a></div>
          {v.nascosto ? (
            <form action={rimettiCatalogo} className="mt-2"><input type="hidden" name="chiave" value={v.chiave} /><button className="btn-3d btn-3d-green text-xs">↩️ Rimetti tra i Cataloghi</button></form>
          ) : (
            <form action={salvaCatalogo} className="mt-2 space-y-2">
              <input type="hidden" name="chiave" value={v.chiave} />
              {caricato && (
                <div className="grid gap-2 sm:grid-cols-2">
                  <input name="titolo" defaultValue={v.titolo} required maxLength={120} aria-label="Titolo" className="rounded border border-neutral-300 px-2 py-1 text-sm" />
                  <input name="descrizione" defaultValue={v.descrizione} maxLength={600} aria-label="Descrizione" placeholder="Descrizione breve" className="rounded border border-neutral-300 px-2 py-1 text-sm" />
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <select name="famiglia" defaultValue={v.famiglia} aria-label="Indoor o Outdoor" className="rounded border border-neutral-300 px-2 py-1 text-sm">
                  <option value="INDOOR">🏠 Indoor</option><option value="OUTDOOR">🌳 Outdoor</option>
                </select>
                <input name="gruppo" defaultValue={v.gruppo} required maxLength={40} list="tutti-i-gruppi" aria-label="Gruppo" className="w-48 rounded border border-neutral-300 px-2 py-1 text-sm" />
                <button className="btn-3d btn-3d-blue text-xs">💾 Salva / sposta</button>
              </div>
              <datalist id="tutti-i-gruppi">{gruppi.map((g) => <option key={g} value={g} />)}</datalist>
            </form>
          )}
        </div>
        {!v.nascosto && (
          <form action={eliminaCatalogo} className="flex-none self-start">
            <input type="hidden" name="chiave" value={v.chiave} />
            <BottoneConferma className="btn-3d btn-3d-red text-xs" domanda={caricato ? `Cancellare «${v.titolo}»? Il PDF caricato si perde per sempre.` : `Togliere «${v.titolo}» dai Cataloghi? Si può rimettere dalla lista dei nascosti.`}>
              {caricato ? "🗑 Cancella" : "🙈 Togli"}
            </BottoneConferma>
          </form>
        )}
      </div>
    </div>
  );
}

export default async function GestisciCataloghi({ searchParams }: { searchParams: Promise<{ ok?: string; errore?: string }> }) {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  if (!puo(u, "cataloghi.gestisci")) redirect("/catalogo-prodotti");
  const { ok, errore } = await searchParams;
  const opz = await opzioniElenco();
  const tutti = vociPosizionate(opz);
  const visibili = elencoCataloghi("", { ...opz, marchio: "TUTTI" });
  const nascosti = tutti.filter((v) => v.nascosto);
  const gruppi = [...new Set(tutti.map((v) => v.gruppo))].sort((a, b) => a.localeCompare(b, "it"));
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">⚙️ Gestisci cataloghi</h1>
          <p className="mt-1 text-sm text-neutral-600">Carica nuovi cataloghi, spostali in un altro gruppo o cancellali. Lo vedono solo amministratore e marketing.</p>
        </div>
        <a href="/catalogo-prodotti" className="btn-3d btn-3d-outline text-sm">← Torna ai Cataloghi</a>
      </div>
      {ok && <div className="rounded border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-800">✅ {ok}</div>}
      {errore && <div className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">⚠️ {errore}</div>}
      <CaricaCatalogo gruppi={[...new Map(tutti.map((v) => [`${v.famiglia}|${v.gruppo}`, { famiglia: v.famiglia, gruppo: v.gruppo }])).values()]} />
      {(["INDOOR", "OUTDOOR"] as const).map((f) => {
        const dellaFamiglia = visibili.filter((g) => g.famiglia === f);
        if (!dellaFamiglia.length) return null;
        return (
          <div key={f} className="space-y-3">
            <h2 className="rounded-lg bg-neutral-900 px-4 py-2 text-lg font-extrabold tracking-wide text-white">{f === "INDOOR" ? "🏠 INDOOR" : "🌳 OUTDOOR"}</h2>
            {dellaFamiglia.map((g) => (
              <section key={g.gruppo} className="space-y-2">
                <h3 className="text-base font-bold text-neutral-900">{g.icona} {g.gruppo} <span className="text-sm font-normal text-neutral-500">({g.voci.length})</span></h3>
                <div className="grid gap-2 lg:grid-cols-2">
                  {g.voci.map((v) => <Riga key={v.chiave} v={{ ...v, famiglia: g.famiglia, gruppo: g.gruppo, nascosto: false, marchio: v.marchio ?? "PEC" }} gruppi={gruppi} />)}
                </div>
              </section>
            ))}
          </div>
        );
      })}
      {nascosti.length > 0 && (
        <details className="rounded-lg border border-neutral-300 bg-white p-3">
          <summary className="cursor-pointer text-sm font-semibold text-neutral-700">🙈 Tolti dai Cataloghi ({nascosti.length})</summary>
          <div className="mt-3 grid gap-2 lg:grid-cols-2">{nascosti.map((v) => <Riga key={v.chiave} v={v} gruppi={gruppi} />)}</div>
        </details>
      )}
    </div>
  );
}
