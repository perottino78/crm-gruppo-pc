import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { puo } from "@/lib/permessi/catalogo";
import { numeroCommessa } from "@/lib/commesse";
import { chiaveGiorno, perInput } from "@/lib/calendario/tempo";
import { soloAttivi } from "@/lib/utenti/stato";
import { calendarioAvvisi, giorniAlla, urgenzaFiltri } from "@/lib/purafonte/filtri";
import { aggiungiCicloFiltriAction, annullaCambioFiltri, cambiaScadenzaFiltriAction, cambioFiltriFatto, fissaCambioFiltriAction } from "@/app/filtri-actions";

export const dynamic = "force-dynamic";
const inp = "border border-neutral-300 rounded px-2 py-1.5 text-sm";
const data = (k: string) => k.split("-").reverse().join("/");
const ETICHETTA = { SCADUTO: ["Scaduto", "bg-red-200 text-red-900"], DA_FISSARE: ["Da fissare ora", "bg-amber-200 text-amber-900"], IN_ARRIVO: ["In arrivo", "bg-blue-100 text-blue-900"], LONTANO: ["Lontano", "bg-neutral-200 text-neutral-800"] } as const;

export default async function FiltriPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string; tutti?: string }> }) {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  if (!puo(u, "assistenza") && !puo(u, "ordini")) redirect("/");
  const { ok, err, tutti } = await searchParams;
  const oggi = chiaveGiorno(new Date());
  const [cicli, senza, utenti] = await Promise.all([
    prisma.cambioFiltri.findMany({
      where: tutti === "1" ? {} : { stato: { in: ["IN_ATTESA", "FISSATO"] } },
      orderBy: { scadenza: "asc" },
      include: { commessa: { select: { id: true, numero: true, anno: true, cliente: { select: { id: true, nome: true, telefono: true, email: true } } } } },
      take: 300,
    }),
    prisma.commessa.findMany({
      where: { brand: { nome: { equals: "Purafonte", mode: "insensitive" } }, stato: { notIn: ["ANNULLATA"] }, cambiFiltri: { none: {} } },
      select: { id: true, numero: true, anno: true, cliente: { select: { nome: true } }, pose: { select: { completataIl: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.utente.findMany({ where: { stato: "ATTIVO" }, orderBy: { nome: "asc" }, select: { id: true, nome: true, stato: true } }),
  ]);
  return (
    <div className="max-w-5xl">
      <h1 className="text-2xl font-bold text-neutral-900 mb-1">💧 Cambio filtri Purafonte</h1>
      <p className="text-xs text-neutral-600 mb-3">Ogni depuratore Purafonte ha i filtri da cambiare una volta all&apos;anno. Il cliente riceve un&apos;email un mese prima, poi 15 giorni prima e il giorno della scadenza; un mese prima, insieme alla prima email, l&apos;avviso arriva anche a ufficio ordini e amministrazione, che chiamano il cliente e fissano il cambio (va nel calendario).</p>
      <div className="flex gap-3 mb-4 text-xs">
        <Link href="/assistenza" className="underline text-blue-800">← Interventi e assistenza</Link>
        <Link href={tutti === "1" ? "/assistenza/filtri" : "/assistenza/filtri?tutti=1"} className="underline text-blue-800">{tutti === "1" ? "solo quelli da fare" : "mostra anche i già fatti"}</Link>
      </div>
      {ok && <p className="mb-3 rounded bg-green-100 text-green-900 text-sm px-3 py-2">{ok}</p>}
      {err && <p className="mb-3 rounded bg-red-100 text-red-900 text-sm px-3 py-2">{err}</p>}
      <div className="space-y-3">
        {cicli.map((c) => {
          const scad = chiaveGiorno(c.scadenza);
          const giorni = giorniAlla(scad, oggi);
          const aperto = c.stato === "IN_ATTESA" || c.stato === "FISSATO";
          const urg = ETICHETTA[urgenzaFiltri(scad, oggi)];
          const cal = calendarioAvvisi(scad);
          const cl = c.commessa.cliente;
          return (
            <div key={c.id} className="card-fase" style={{ "--fase": "#0891b2" } as React.CSSProperties}>
              <p className="text-sm text-neutral-900">
                <b>{cl.nome}</b> · <Link href={`/commesse/${c.commessaId}`} className="underline text-blue-800">{numeroCommessa(c.commessa)}</Link> · cambio n.{c.numero} entro il <b>{data(scad)}</b>
                {aperto && <span className="ml-2 text-xs text-neutral-600">({giorni >= 0 ? `fra ${giorni} giorni` : `scaduto da ${-giorni} giorni`})</span>}
                {aperto && c.stato === "IN_ATTESA" && <span className={`ml-2 text-xs font-bold px-2 py-0.5 rounded ${urg[1]}`}>{urg[0]}</span>}
                {c.stato === "FISSATO" && <span className="ml-2 text-xs font-bold px-2 py-0.5 rounded bg-green-200 text-green-900">Fissato</span>}
                {c.stato === "FATTO" && <span className="ml-2 text-xs font-bold px-2 py-0.5 rounded bg-green-100">Fatto{c.fattoIl ? ` il ${data(chiaveGiorno(c.fattoIl))}` : ""}</span>}
                {c.stato === "ANNULLATO" && <span className="ml-2 text-xs px-2 py-0.5 rounded bg-neutral-200">Fermato</span>}
              </p>
              <p className="text-xs text-neutral-700 mt-1">
                {cl.telefono ? `📞 ${cl.telefono}` : "📞 telefono mancante"} · {cl.email ? `✉️ ${cl.email}` : "✉️ email mancante (il cliente non riceve gli avvisi)"}
              </p>
              {c.stato === "IN_ATTESA" && (
                <p className="text-xs text-neutral-600 mt-1">
                  Email al cliente: {data(cal.cliente1)} {c.avvisoCliente1Il ? "✓" : ""} · {data(cal.cliente2)} {c.avvisoCliente2Il ? "✓" : ""} · {data(cal.cliente3)} {c.avvisoCliente3Il ? "✓" : ""} — avviso all&apos;ufficio: {data(cal.ufficio)} {c.avvisoUfficioIl ? "✓" : ""}
                </p>
              )}
              {aperto && (
                <div className="flex flex-wrap items-end gap-3 mt-2">
                  <form action={fissaCambioFiltriAction} className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="id" value={c.id} />
                    <label className="text-xs text-neutral-700">Giorno e ora<br /><input type="datetime-local" name="dataIntervento" required defaultValue={c.stato === "FISSATO" ? "" : perInput(new Date(c.scadenza.getTime() + 9 * 3600_000))} className={inp} /></label>
                    <label className="text-xs text-neutral-700">Chi va<br />
                      <select name="incaricatoId" className={inp}><option value="">Scegli…</option>{soloAttivi(utenti).map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select>
                    </label>
                    <button className="btn-3d btn-3d-blue text-sm px-4 py-2">📅 {c.stato === "FISSATO" ? "Sposta" : "Fissa il cambio"} (e metti nel calendario)</button>
                  </form>
                  {c.stato === "IN_ATTESA" && (
                    <form action={cambiaScadenzaFiltriAction} className="flex items-end gap-1">
                      <input type="hidden" name="id" value={c.id} />
                      <label className="text-xs text-neutral-700">Scadenza<br /><input type="date" name="scadenza" required defaultValue={chiaveGiorno(c.scadenza)} className={inp} /></label>
                      <button className="btn-3d btn-3d-outline text-xs px-3 py-2">✏️ Cambia la data</button>
                    </form>
                  )}
                  <form action={cambioFiltriFatto}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="giorno" value={oggi} />
                    <button className="btn-3d btn-3d-green text-sm px-4 py-2">✅ Cambio fatto</button>
                  </form>
                  <form action={annullaCambioFiltri} className="flex items-end gap-1">
                    <input type="hidden" name="id" value={c.id} />
                    <input name="motivo" placeholder="Motivo (facoltativo)" className={`${inp} w-44`} />
                    <button className="btn-3d btn-3d-outline text-xs px-3 py-2">Non serve più</button>
                  </form>
                </div>
              )}
            </div>
          );
        })}
        {cicli.length === 0 && <p className="text-sm text-neutral-600">Nessun cambio filtri da fare. Parte da solo quando una posa Purafonte è finita.</p>}
      </div>

      {senza.length > 0 && (
        <details className="mt-6 card-fase" style={{ "--fase": "#64748b" } as React.CSSProperties}>
          <summary className="cursor-pointer text-sm font-bold text-neutral-900">➕ Clienti Purafonte già installati senza promemoria ({senza.length})</summary>
          <p className="text-xs text-neutral-600 my-2">Scegli da quando contare l&apos;anno (fine lavori o ultimo cambio dei filtri). Se la data è già vecchia di un anno, il primo avviso parte subito.</p>
          <div className="space-y-2">
            {senza.map((p) => {
              const fine = p.pose.map((x) => x.completataIl).filter((x): x is Date => !!x).sort((a, b) => b.getTime() - a.getTime())[0];
              return (
                <form key={p.id} action={aggiungiCicloFiltriAction} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="commessaId" value={p.id} />
                  <span className="text-sm w-72">{p.cliente.nome} · <Link href={`/commesse/${p.id}`} className="underline text-blue-800">{numeroCommessa(p)}</Link></span>
                  <input type="date" name="base" defaultValue={fine ? chiaveGiorno(fine) : oggi} className={inp} />
                  <button className="btn-3d btn-3d-teal text-xs px-3 py-2">Avvia promemoria</button>
                </form>
              );
            })}
          </div>
        </details>
      )}
    </div>
  );
}
