// Schede tecniche del fotovoltaico portate dallo Studio (pannello, inverter, batteria): una pagina A4 per prodotto con logo e dati Solaris,
// in fondo all'offerta stampata se spuntate, o da sole aprendo il link «apri la scheda» nella pagina dell'offerta.
import type { SchedaSolaris } from "@/lib/solaris/schede-offerta";
import { DATI_SOLARIS as D, dividiVoci, fotoScheda, tipoScheda, type TipoScheda } from "@/lib/solaris/scheda-grafica";

const ICONA: Record<TipoScheda, string> = { PANNELLO: "☀️", INVERTER: "⚡", BATTERIA: "🔋", ALTRO: "🔧" };

function Pagina({ sc, n, tot }: { sc: SchedaSolaris; n: number; tot: number }) {
  const { tipo, etichetta, nome } = tipoScheda(sc.titolo);
  const foto = fotoScheda(nome);
  const { evidenza, resto } = dividiVoci(sc, tipo);
  return (
    <section
      className="scheda-solaris bg-white mx-auto mb-8 print:mb-0 shadow-sm print:shadow-none border border-neutral-200 print:border-0 flex flex-col"
      style={{ maxWidth: 794, minHeight: 1050, breakInside: "avoid", pageBreakBefore: n > 0 ? "always" : undefined }}
    >
      <div className="h-2.5" style={{ background: `linear-gradient(90deg, ${D.blu}, ${D.giallo})` }} />
      {/* intestazione */}
      <div className="flex items-center justify-between px-10 pt-7 pb-5 border-b" style={{ borderColor: `${D.blu}33` }}>
        <img src={D.logo} alt="Solaris" className="h-14 w-auto object-contain" />
        <div className="text-right">
          <p className="text-[11px] font-bold tracking-[0.2em] uppercase" style={{ color: D.blu }}>Scheda tecnica</p>
          <p className="text-[10px] text-neutral-500 mt-0.5">{n + 1} di {tot}</p>
        </div>
      </div>

      {/* titolo e foto */}
      <div className="px-10 pt-7 grid grid-cols-[1fr_220px] gap-8 items-start">
        <div>
          <span className="inline-block text-[11px] font-semibold px-3 py-1 rounded-full" style={{ background: D.bluChiaro, color: D.blu }}>
            {ICONA[tipo]} {etichetta}
          </span>
          <h2 className="text-2xl font-bold leading-tight mt-3" style={{ color: D.bluScuro }}>{nome}</h2>
          <div className="h-1 w-16 rounded-full mt-3" style={{ background: D.giallo }} />
          {evidenza.length > 0 && (
            <div className="grid grid-cols-2 gap-3 mt-6">
              {evidenza.map(([l, v]) => (
                <div key={l} className="rounded-xl p-3 border" style={{ background: D.bluChiaro, borderColor: `${D.blu}33` }}>
                  <p className="text-[10px] uppercase tracking-wide font-semibold" style={{ color: D.blu }}>{l}</p>
                  <p className="text-base font-bold text-neutral-900 mt-0.5 leading-snug">{v}</p>
                </div>
              ))}
            </div>
          )}
        </div>
        <div
          className="aspect-square rounded-2xl border flex items-center justify-center overflow-hidden"
          style={{ borderColor: `${D.blu}33`, background: `radial-gradient(circle at 50% 40%, #fff, ${D.bluChiaro})` }}
        >
          {foto ? (
            <img src={foto} alt={nome} className="max-w-[85%] max-h-[85%] object-contain" />
          ) : (
            <span className="text-7xl" aria-hidden>{ICONA[tipo]}</span>
          )}
        </div>
      </div>

      {/* tutte le caratteristiche */}
      <div className="px-10 pt-8 flex-1">
        <p className="text-xs font-bold uppercase tracking-wide pb-1.5 mb-2 border-b-2" style={{ color: D.blu, borderColor: `${D.blu}55` }}>
          Caratteristiche tecniche
        </p>
        <table className="w-full text-[13px]">
          <tbody>
            {resto.map(([l, v], i) => (
              <tr key={l} style={{ background: i % 2 ? "transparent" : "#F8FAF9" }}>
                <td className="py-1.5 px-3 text-neutral-600 w-[42%]">{l}</td>
                <td className="py-1.5 px-3 font-semibold text-neutral-900">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-[10px] text-neutral-500 mt-4">
          Dati tecnici indicativi forniti dal produttore: possono cambiare senza preavviso. Fanno fede le schede ufficiali al momento della fornitura.
        </p>
      </div>

      {/* piè di pagina con i dati Solaris */}
      <div className="mt-8 px-10 py-4 text-white text-[10.5px] leading-relaxed flex items-center justify-between gap-6" style={{ background: D.bluScuro }}>
        <div>
          <p className="font-bold text-[12px]">{D.marchio}</p>
          <p className="opacity-90">{D.societa} — {D.indirizzo} — P.IVA {D.piva}</p>
        </div>
        <div className="text-right shrink-0">
          <p>Tel. {D.telefono}</p>
          <p>{D.email}</p>
        </div>
      </div>
    </section>
  );
}

export default function SchedeSolaris({ schede }: { schede: SchedaSolaris[] }) {
  return (
    <>
      {schede.map((sc, i) => (
        <Pagina key={sc.titolo} sc={sc} n={i} tot={schede.length} />
      ))}
    </>
  );
}
