import { riepilogoIvaRighe } from "@/lib/preventivi/iva";
import { percentuale } from "@/lib/numeri";
import { calcolaFinanziamento, type SceltaFinanziamento } from "@/lib/finanziamenti/tabelle";
import { leggiTabelleFinanziamento } from "@/lib/finanziamenti/server";
import { Fragment } from "react";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { leggiSchedeSolaris, rigaConSchedaSolaris } from "@/lib/solaris/schede-offerta";
import SchedeSolaris from "@/components/preventivi/SchedeSolaris";
import { urlFotoOfferta } from "@/lib/solaris/porta-in-offerta";
import type { Prisma } from "@prisma/client";
import { brandInfo } from "@/lib/brands";
import { unitaMisura, haMisura, labelBreveTipologia, sottogruppoDiTipologia } from "@/lib/prodotti";
import { vociRiepilogo } from "@/lib/preventivi/riepilogo-stampa";
import { codiceFileRiga } from "@/lib/mail/link-offerta";
import { schedaCliente, schedeDaAllegare } from "@/lib/preventivi/scheda-cliente";
import { CONDIZIONI_PAGAMENTO_DEFAULT, CONDIZIONI_CONSEGNA_DEFAULT, CONDIZIONI_CONSEGNA_FINANZIAMENTO, NOTA_FATTIBILITA, CLAUSOLA_ISTRUTTORIA, testoValidita } from "@/lib/condizioniOfferta";
import PrintButton from "@/components/PrintButton";
import {
  ARTICOLI_CONTRATTO,
  ARTICOLI_VESSATORI,
  INTRO_CONTRATTO,
  DICHIARAZIONE_VESSATORIE,
  GDPR_INFORMATIVA,
  GDPR_CONSENSO,
  CONSENSO_MARKETING,
  CONSENSO_FOTO,
} from "@/lib/condizioniGeneraliPC";
import {
  ARTICOLI_CONTRATTO_SOLARIS,
  ARTICOLI_VESSATORI_SOLARIS,
  INTRO_CONTRATTO_SOLARIS,
  DICHIARAZIONE_VESSATORIE_SOLARIS,
  CONSENSO_FOTO_SOLARIS,
} from "@/lib/condizioniGeneraliSolaris";
import {
  TITOLO_CONDIZIONI_POSA_WS,
  INTRO_CONDIZIONI_POSA_WS,
  VOCI_CONDIZIONI_POSA_WS,
} from "@/lib/condizioniPosaWS";

function RigaFirma({ label, sub }: { label: string; sub?: string }) {
  return (
    <div className="w-56">
      <div className="border-t border-neutral-400 pt-1">
        <p className="text-[10px] text-neutral-700">{label}</p>
        {sub && <p className="text-[9px] text-neutral-600">{sub}</p>}
      </div>
    </div>
  );
}

/** La stampa dell'offerta: usata dalla pagina interna (con i permessi di chi guarda) e dal link per il cliente. */
export default async function StampaOfferta({ id, scope }: { id: string; scope: Prisma.PreventivoWhereInput }) {
  const preventivo = await prisma.preventivo.findFirst({
    where: { id, ...scope },
    include: {
      cliente: true,
      brand: true,
      commerciale: true,
      righe: {
        include: { prodotto: true, optionali: { include: { optional: true } } },
        orderBy: [{ ordine: "asc" }, { id: "asc" }],
      },
      sezioni: { orderBy: [{ ordine: "asc" }, { id: "asc" }] },
      solarisProgetto: {
        include: {
          fotoTetto: { where: { tipo: { notIn: ["OFFERTA", "GRAFICO"] } }, orderBy: { createdAt: "asc" }, take: 3 },
        },
      },
    },
  });
  if (!preventivo) notFound();
  // grafici del risparmio portati da Solaris Studio: solo id e titolo, le immagini arrivano da /api/solaris/foto/<id>
  const graficiSolaris = preventivo.solarisProgetto
    ? await prisma.solarisFoto.findMany({ where: { progettoId: preventivo.solarisProgetto.id, tipo: "GRAFICO" }, orderBy: { createdAt: "asc" }, select: { id: true, nome: true } })
    : [];
  // foto e PDF caricati sulle righe (es. portoncino): foto sotto il prodotto, PDF come «Scegli il modello»
  const fileRighe = await prisma.documento.findMany({
    where: { entita: "RIGA_PREVENTIVO", entitaId: { in: preventivo.righe.map((r) => r.id) } },
    select: { id: true, entitaId: true, cartella: true, nome: true, mime: true },
    orderBy: { createdAt: "asc" },
  });

  const tipologiePresenti = [
    ...new Set(preventivo.righe.filter((r) => r.prodotto).map((r) => r.prodotto!.tipologia)),
  ];
  const modelli = tipologiePresenti.length
    ? await prisma.modelloProdotto.findMany({ where: { brandId: preventivo.brandId, tipologia: { in: tipologiePresenti } } })
    : [];
  const modelloMap = new Map(modelli.map((m) => [m.tipologia, m]));

  const info = brandInfo(preventivo.brand.nome);
  const isPC = preventivo.brand.nome === "P&C";
  const isSolaris = preventivo.brand.nome === "Solaris";

  const condizioniBrand = isPC
    ? {
        titolo: "CONDIZIONI GENERALI DI VENDITA P&C",
        intro: INTRO_CONTRATTO,
        articoli: ARTICOLI_CONTRATTO,
        vessatori: ARTICOLI_VESSATORI,
        dichiarazioneVessatorie: DICHIARAZIONE_VESSATORIE,
        gdprInformativa: GDPR_INFORMATIVA,
        gdprConsenso: GDPR_CONSENSO,
        consensoMarketing: CONSENSO_MARKETING,
        consensoFoto: CONSENSO_FOTO,
        nomeArticoli: "Condizioni Generali di Vendita P&C",
        fornitoreLabel: "P&C",
      }
    : isSolaris
    ? {
        titolo: "CONDIZIONI GENERALI DI VENDITA SOLARIS",
        intro: INTRO_CONTRATTO_SOLARIS,
        articoli: ARTICOLI_CONTRATTO_SOLARIS,
        vessatori: ARTICOLI_VESSATORI_SOLARIS,
        dichiarazioneVessatorie: DICHIARAZIONE_VESSATORIE_SOLARIS,
        gdprInformativa: GDPR_INFORMATIVA,
        gdprConsenso: GDPR_CONSENSO,
        consensoMarketing: CONSENSO_MARKETING,
        consensoFoto: CONSENSO_FOTO_SOLARIS,
        nomeArticoli: "Condizioni Generali di Vendita Solaris",
        fornitoreLabel: "Solaris",
      }
    : null;

  // Vero se il preventivo contiene almeno una voce di rilievo/posa in opera
  // Work&Service (marcate dal suffisso "(Work&Service)" nella categoria
  // dell'optional, vedi condizioniPosaWS.ts), OPPURE se il preventivo stesso
  // e' stato creato sotto il brand "Work & Services" (caso di un preventivo
  // di sola posa/rilievo/smontaggio scritto a righe libere, senza alcun
  // prodotto/optional a listino a cui agganciare il marcatore) — in
  // entrambi i casi in stampa vengono aggiunte le condizioni contrattuali
  // del subappaltatore.
  const haPosaWS =
    preventivo.brand.nome === "Work & Services" ||
    preventivo.righe.some((r) =>
      r.optionali.some((ro) => ro.optional.categoria.endsWith("(Work&Service)"))
    );

  const imponibileLordo = preventivo.righe.reduce((sum, r) => {
    const subOptionali = r.optionali.reduce((s, o) => s + o.quantita * o.prezzoUnitario, 0);
    return sum + r.quantita * r.prezzoUnitario + r.optionalPrezzo + subOptionali;
  }, 0);
  const sconto = preventivo.scontoPercentuale ?? 0;
  const totaleNetto = preventivo.totaleNetto;
  const totaleIva = preventivo.totaleIva;
  const totaleFinale = totaleNetto + totaleIva;
  const tabelleFin = preventivo.finanziamento ? await leggiTabelleFinanziamento() : [];
  const finanz = preventivo.finanziamento ? calcolaFinanziamento(preventivo.finanziamento as SceltaFinanziamento, totaleFinale, tabelleFin) : null;
  // Prezzo manuale: quando attivo, la stampa non deve rivelare al cliente ne' l'imponibile
  // lordo di calcolo ne' la percentuale di sconto applicata — mostra solo un imponibile+IVA
  // "puliti" ricavati a ritroso dal totale finale scritto a mano, indistinguibili da un
  // preventivo calcolato normalmente.
  const prezzoManualeAttivo = preventivo.prezzoManualeAttivo;
  // prezzo manuale = offerta «a corpo» (richiesta di Rocco): spariscono prezzi unitari, totali di riga e di sezione
  const aCorpo = prezzoManualeAttivo;
  const colonne = aCorpo ? 2 : 4;

  const oggi = new Date().toLocaleDateString("it-IT");
  const anno = preventivo.createdAt.getFullYear();

  const subtotaleRiga = (r: (typeof preventivo.righe)[number]): number => {
    if (!r.prodotto) return r.quantita * r.prezzoUnitario;
    const subOptionali = r.optionali.reduce((s, o) => s + o.quantita * o.prezzoUnitario, 0);
    return r.quantita * r.prezzoUnitario + r.optionalPrezzo + subOptionali;
  };

  const ivaPerAliquota = riepilogoIvaRighe(preventivo.righe.map((r) => ({ importo: subtotaleRiga(r), aliquota: r.aliquotaIva })), sconto, preventivo.aliquotaIva);
  const renderRigaStampa = (r: (typeof preventivo.righe)[number]) => {
    if (!r.prodotto) {
      const subtotaleLibero = r.quantita * r.prezzoUnitario;
      return (
        <tr key={r.id} className="border-b border-neutral-100 align-top">
          <td className="py-2" colSpan={r.prezzoUnitario === 0 || aCorpo ? colonne : 1}>
            <p className="text-neutral-700 whitespace-pre-line italic">{r.testoLibero}</p>
          </td>
          {r.prezzoUnitario !== 0 && !aCorpo && (
            <>
              <td className="py-2 text-center">{r.quantita}</td>
              <td className="py-2 text-right">{eur(r.prezzoUnitario)}</td>
              <td className="py-2 text-right font-medium">{eur(subtotaleLibero)}</td>
            </>
          )}
        </tr>
      );
    }
    const subOptionali = r.optionali.reduce((s, o) => s + o.quantita * o.prezzoUnitario, 0);
    const subtotale = r.quantita * r.prezzoUnitario + r.optionalPrezzo + subOptionali;
    const modello = modelloMap.get(r.prodotto.tipologia);
    const descrizioneEffettiva = r.descrizionePersonalizzata ?? modello?.descrizioneTecnica ?? "";
    const mostraScheda = r.mostraDescrizione && modello && (modello.immagineUrl || descrizioneEffettiva);
    const unit = unitaMisura(r.prodotto.tipologia);
    const larghezzaMostrata = r.misuraLarghezza ?? r.prodotto.larghezzaMm;
    const altezzaMostrata = r.misuraAltezza ?? r.prodotto.altezzaMm;
    return (
      <tr key={r.id} className="border-b border-neutral-100 align-top">
        <td className="py-2">
          <div className="flex items-start gap-2">
            {mostraScheda && modello?.immagineUrl && (
              <img src={modello.immagineUrl} alt={r.prodotto.tipologia} className="w-16 h-16 object-cover rounded shrink-0" />
            )}
            <div>
              {/* riepilogo per il cliente a elenco puntato (richiesta di Rocco): tipo, colore, misure, optional */}
              <p className="font-semibold">{labelBreveTipologia(r.prodotto.tipologia)}</p>
              <ul className="mt-0.5 list-disc pl-4 text-xs text-neutral-700 space-y-0.5">
                {vociRiepilogo({
                  gruppo: modello?.gruppo,
                  sottogruppo: sottogruppoDiTipologia(r.prodotto.tipologia),
                  colore: r.prodotto.colore,
                  misura: r.prodotto.tipologia.startsWith("LATT_") || r.prodotto.tipologia.startsWith("COPRIF_")
                    ? (r.misuraLarghezza ? `pezzi da ${r.misuraLarghezza} cm` : null)
                    : haMisura(r.prodotto.larghezzaMm, r.prodotto.altezzaMm) || r.misuraLarghezza
                      ? `${larghezzaMostrata}${altezzaMostrata ? ` × ${altezzaMostrata}` : ""} ${unit}`.trim()
                      : null,
                  optionali: r.optionali.map((ro) => {
                    const nomeOptional = ro.optional.categoria.startsWith("Tessuto - ")
                      ? `${ro.optional.categoria.replace("Tessuto - ", "")} ${ro.optional.nome}`
                      : ro.optional.categoria.startsWith("Motore - ") && ro.optional.categoria !== "Motore - Manuale"
                      ? `${ro.optional.categoria.replace("Motore - ", "")} ${ro.optional.nome}`
                      : ro.optional.nome.includes("scrittura libera") || ro.optional.nome.includes("da definire")
                      ? ro.optional.categoria.replace(/^Pannello( Interno - (STD|A pagamento))?$/, (_m, _g1, tipo) =>
                          tipo === "STD" ? "Pannello interno STD" : tipo === "A pagamento" ? "Pannello interno a pagamento" : "Pannello esterno"
                        )
                      : ro.optional.nome;
                    // il prezzo di ogni optional accanto al suo nome (richiesta di Debora 18/11/2026); con l'offerta «a corpo» niente prezzi
                    const prezzoOpt = ro.quantita * ro.prezzoUnitario;
                    return `${nomeOptional}${ro.nota ? ` («${ro.nota}»)` : ""}${ro.quantita > 1 ? ` ×${ro.quantita}` : ""}${!aCorpo && prezzoOpt !== 0 ? ` + ${eur(prezzoOpt)}` : ""}`;
                  }),
                }).map((v) => (
                  <li key={v.etichetta}><span className="text-neutral-500">{v.etichetta}:</span> {v.valore}</li>
                ))}
              </ul>
              {!aCorpo && subOptionali + r.optionalPrezzo !== 0 && (
                <p className="mt-1 text-xs text-neutral-700">
                  Prodotto {eur(r.quantita * r.prezzoUnitario)} + optional {eur(subOptionali + r.optionalPrezzo)} = <b>{eur(subtotale)}</b>
                </p>
              )}
              {(() => {
                const mie = fileRighe.filter((f) => f.entitaId === r.id);
                const foto = mie.filter((f) => f.mime.startsWith("image/"));
                const pdf = mie.filter((f) => f.mime === "application/pdf");
                if (!foto.length && !pdf.length) return null;
                return (
                  <div className="mt-1.5">
                    {foto.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {foto.map((f) => <img key={f.id} src={`/api/offerta/file/${codiceFileRiga(f.id)}`} alt={f.nome} className="max-h-56 max-w-[14rem] rounded border border-neutral-200 object-contain" />)}
                      </div>
                    )}
                    {pdf.length > 0 && (
                      <p className="mt-1 text-xs">
                        <span className="text-neutral-600">Scegli il modello: </span>
                        {pdf.map((f) => <a key={f.id} href={`/api/offerta/file/${codiceFileRiga(f.id)}`} target="_blank" rel="noopener" className="text-blue-700 underline mr-2">📄 {f.nome.replace(/\.pdf$/i, "")}</a>)}
                      </p>
                    )}
                  </div>
                );
              })()}
              {/* la scheda tecnica completa resta per noi: in stampa solo il testo scritto apposta per questa riga */}
              {r.mostraDescrizione && r.descrizionePersonalizzata && (
                <p className="text-xs text-neutral-700 mt-1 max-w-md whitespace-pre-line">{r.descrizionePersonalizzata}</p>
              )}
              {/* descrizione tecnica breve del listino (es. Optima 70) e collegamento alla scheda tecnica: sempre, anche con il testo
                  personalizzato o con foto e testo nascosti (richiesta di Ugo) */}
              {(() => {
                const scheda = schedaCliente(r.prodotto.tipologia);
                if (!scheda) {
                  // nessun PDF del fornitore: scheda leggera in HTML dai dati del modello (foto, caratteristiche, colori)
                  if (!modello?.descrizioneTecnica && !modello?.immagineUrl) return null;
                  return (
                    <p className="text-xs mt-1 print:hidden">
                      <a href={`/schede/${encodeURIComponent(r.prodotto.tipologia)}`} target="_blank" rel="noopener" className="text-blue-700 underline whitespace-nowrap">📄 Scheda del prodotto</a>
                    </p>
                  );
                }
                return (
                  <p className="text-xs text-neutral-600 mt-1 max-w-md">
                    {scheda.descrizione}{" "}
                    <a href={scheda.pdf} target="_blank" rel="noopener" className="text-blue-700 underline whitespace-nowrap">
                      📄 {scheda.nome}
                    </a>
                  </p>
                );
              })()}
            </div>
          </div>
        </td>
        <td className="py-2 text-center">{r.quantita}</td>
        {!aCorpo && (
          <>
            <td className="py-2 text-right">{eur(r.prezzoUnitario)}</td>
            <td className="py-2 text-right font-medium">{eur(subtotale)}</td>
          </>
        )}
      </tr>
    );
  };

  const righeSenzaSezione = preventivo.righe.filter((r) => !r.sezioneId);
  const sezioniConRighe = preventivo.sezioni.map((sezione) => ({
    sezione,
    righe: preventivo.righe.filter((r) => r.sezioneId === sezione.id),
  }));
  const mostraIntestazioniSezione = sezioniConRighe.some((s) => s.righe.length > 0);
  const numero = preventivo.numeroOfferta != null
    ? `${preventivo.numeroOfferta}/${anno}`
    : `${preventivo.id.slice(-6).toUpperCase()}/${anno}`; // fallback per preventivi creati prima della numerazione progressiva

  const eur = (v: number) => v.toLocaleString("it-IT", { style: "currency", currency: "EUR", useGrouping: "always" as unknown as boolean });

  return (
    <div className="max-w-3xl mx-auto bg-white text-neutral-900 print:max-w-none">
      <style>{`@page { size: A4; margin: 10mm; } @media print { * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; } tr, .no-spezza { break-inside: avoid; page-break-inside: avoid; } }`}</style>
      <PrintButton />

      {/* ===== PAGINA 1 — COPERTINA / OFFERTA ===== */}
      <section className="p-6 print:p-4 print:break-after-page">
        <div className="relative rounded-2xl border border-neutral-200 shadow-sm print:shadow-none overflow-hidden print:overflow-visible print:border-0 print:rounded-none">
        <div className="h-2.5" style={{ background: `linear-gradient(90deg, ${info.primary}, ${info.accent})` }} />
        <div className="p-6 print:p-6">
        <div className="flex items-center justify-between pb-4 mb-6 border-b" style={{ borderColor: `${info.primary}33` }}>
          <div className="flex items-center gap-3">
            {info.logoUrl ? (
              <img src={info.logoUrl} alt={preventivo.brand.nome} className="h-14 w-auto object-contain" />
            ) : (
              <span
                className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-lg font-bold shadow-sm"
                style={{ background: `linear-gradient(135deg, ${info.primary}, ${info.accent})` }}
              >
                {preventivo.brand.nome.replace(/[^A-Z&]/g, "").slice(0, 2) || preventivo.brand.nome.slice(0, 2).toUpperCase()}
              </span>
            )}
            <div>
              <p className="text-lg font-bold">{preventivo.brand.nome}</p>
              {isPC ? (
                <p className="text-xs text-neutral-600">P&amp;C S.r.l. Unipersonale — Corso Moncenisio, 28 — 10090 Rosta (TO) — P.IVA 10741080013 — Tel. 011 19887497</p>
              ) : isSolaris ? (
                <p className="text-xs text-neutral-600">P&amp;C S.r.l. Unipersonale (marchio Solaris) — Corso Moncenisio, 28 — 10090 Rosta (TO) — P.IVA 10741080013 — Tel. 011 19887497</p>
              ) : (
                <p className="text-xs text-neutral-600">Gruppo P&amp;C</p>
              )}
            </div>
          </div>
          <div className="text-right">
            <span
              className="inline-block text-sm font-semibold px-3 py-1 rounded-full"
              style={{ background: info.primarySoft, color: info.primary }}
            >
              Offerta n° {numero}
            </span>
            <p className="text-xs text-neutral-500 mt-1.5">{oggi}</p>
          </div>
        </div>

        {/* immagine o render dell'offerta: sotto l'intestazione */}
        {preventivo.immagineCopertinaUrl && (
          <div className="w-full mb-5 rounded-lg border border-neutral-200 bg-neutral-50 flex items-center justify-center overflow-hidden" style={{ maxHeight: 420 }}>
            <img
              src={preventivo.immagineCopertinaUrl}
              alt="Copertina offerta"
              className="max-w-full object-contain"
              style={{ maxHeight: 420 }}
            />
          </div>
        )}
        {preventivo.oggetto && (
          <div className="mb-4">
            <span
              className="inline-block text-sm font-semibold px-3 py-1.5 rounded-full"
              style={{ background: info.primarySoft, color: info.primary }}
            >
              {preventivo.oggetto}
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 mb-8 text-sm">
          <div className="rounded-lg p-3 border" style={{ background: info.primarySoft, borderColor: `${info.primary}33` }}>
            <p className="text-[10px] font-bold uppercase tracking-wide mb-1" style={{ color: info.primary }}>Spett.le</p>
            <p className="font-semibold">{preventivo.cliente.nome}</p>
            <p className="text-neutral-700">{preventivo.cliente.indirizzo ?? ""}</p>
            {(preventivo.cliente.cap || preventivo.cliente.comune || preventivo.cliente.provincia) && (
              <p className="text-neutral-700">
                {[preventivo.cliente.cap, preventivo.cliente.comune].filter(Boolean).join(" ")}
                {preventivo.cliente.provincia && ` (${preventivo.cliente.provincia})`}
              </p>
            )}
            <p className="text-neutral-700">{preventivo.cliente.telefono ?? "—"} · {preventivo.cliente.email ?? "—"}</p>
          </div>
          <div className="rounded-lg p-3 border" style={{ background: info.primarySoft, borderColor: `${info.primary}33` }}>
            <p className="text-[10px] font-bold uppercase tracking-wide mb-1" style={{ color: info.primary }}>Riferimento commerciale</p>
            <p className="font-semibold">{preventivo.commerciale.nome}</p>
            <p className="text-neutral-700">{preventivo.commerciale.telefono ?? "—"}</p>
            <p className="text-neutral-700">{preventivo.commerciale.email}</p>
          </div>
        </div>

        <table className="w-full text-sm mb-8 border-separate" style={{ borderSpacing: 0 }}>
          <thead>
            <tr className="text-left text-xs" style={{ background: info.primarySoft }}>
              <th className="py-2 px-2 rounded-l-lg" style={{ color: info.primary }}>Descrizione</th>
              <th className={`py-2 px-2 text-center ${aCorpo ? "rounded-r-lg" : ""}`} style={{ color: info.primary }}>Qtà</th>
              {!aCorpo && <th className="py-2 px-2 text-right" style={{ color: info.primary }}>Prezzo unit.</th>}
              {!aCorpo && <th className="py-2 px-2 text-right rounded-r-lg" style={{ color: info.primary }}>Totale</th>}
            </tr>
          </thead>
          <tbody className="[&>tr:nth-child(even)]:bg-neutral-50">
            {mostraIntestazioniSezione && righeSenzaSezione.length > 0 && (
              <tr>
                <td colSpan={colonne} className="pt-3 pb-1 px-2 text-[10px] font-bold uppercase tracking-wide text-neutral-400">
                  Senza sezione
                </td>
              </tr>
            )}
            {righeSenzaSezione.map((r) => renderRigaStampa(r))}
            {mostraIntestazioniSezione &&
              sezioniConRighe.map(({ sezione, righe }) => {
                if (righe.length === 0) return null;
                const totaleSezione = righe.reduce((s, r) => s + subtotaleRiga(r), 0);
                return (
                  <Fragment key={sezione.id}>
                    <tr>
                      <td colSpan={aCorpo ? colonne : 3} className="pt-4 pb-1.5 px-2">
                        <span
                          className="inline-block text-xs font-bold uppercase tracking-wide text-white px-3 py-1 rounded-full"
                          style={{ background: info.accent }}
                        >
                          🏠 {sezione.nome}
                        </span>
                      </td>
                      {!aCorpo && (
                        <td className="pt-4 pb-1.5 px-2 text-right text-xs font-bold" style={{ color: info.accent }}>
                          {eur(totaleSezione)}
                        </td>
                      )}
                    </tr>
                    {righe.map((r) => renderRigaStampa(r))}
                  </Fragment>
                );
              })}
          </tbody>
        </table>

        <div className="no-spezza">
        <div className="flex flex-col-reverse sm:flex-row sm:items-end sm:justify-between gap-4 mb-2 print:block print:overflow-visible no-spezza">
          {/* accanto al prezzo finale: fattibilità e validità (richiesta di Rocco) */}
          <div className="text-sm">
            <p className="font-semibold" style={{ color: info.primary }}>{NOTA_FATTIBILITA}</p>
            {testoValidita(preventivo.scadenza) && <p className="text-neutral-700 mt-0.5">{testoValidita(preventivo.scadenza)}</p>}
          </div>
          <div className="w-72 max-w-full rounded-xl border overflow-hidden print:overflow-visible no-spezza print:ml-auto print:mt-2" style={{ borderColor: `${info.primary}33` }}>
            <div className="p-3 text-sm" style={{ background: info.primarySoft }}>
              {!prezzoManualeAttivo && (
                <div className="flex justify-between py-1">
                  <span className="text-neutral-700">Imponibile</span>
                  <span>{eur(imponibileLordo)}</span>
                </div>
              )}
              {!prezzoManualeAttivo && sconto > 0 && (
                <div className="flex justify-between py-1">
                  <span className="text-neutral-700">Sconto ({percentuale(sconto)}%)</span>
                  <span>-{eur(imponibileLordo - totaleNetto)}</span>
                </div>
              )}
              {(prezzoManualeAttivo || sconto > 0) && (
                <div className="flex justify-between py-1">
                  <span className="text-neutral-700">Imponibile {!prezzoManualeAttivo && sconto > 0 ? "scontato" : ""}</span>
                  <span>{eur(totaleNetto)}</span>
                </div>
              )}
              {!prezzoManualeAttivo && ivaPerAliquota.length > 1 ? ivaPerAliquota.map((x) => (
                <div key={x.aliquota} className="flex justify-between py-1">
                  <span className="text-neutral-700">IVA {x.aliquota}% su {eur(x.imponibile)}</span>
                  <span>{eur(x.iva)}</span>
                </div>
              )) : (
              <div className="flex justify-between py-1">
                <span className="text-neutral-700">IVA ({!prezzoManualeAttivo && ivaPerAliquota.length === 1 ? ivaPerAliquota[0].aliquota : preventivo.aliquotaIva}%)</span>
                <span>{eur(totaleIva)}</span>
              </div>
              )}
            </div>
            <div className="flex justify-between py-2.5 px-3 font-semibold text-white" style={{ background: info.primary }}>
              <span>Totale a pagare</span>
              <span>{eur(totaleFinale)}</span>
            </div>
          </div>
        </div>
        <p className="text-[10px] text-neutral-600 text-right mb-8">{CLAUSOLA_ISTRUTTORIA}</p>

        <div className="grid grid-cols-2 gap-6 mb-8 text-xs">
          <div className="rounded-lg p-3 bg-neutral-50 border-l-4" style={{ borderColor: info.primary }}>
            <p className="mb-1 font-semibold" style={{ color: info.primary }}>Condizioni di pagamento</p>
            {finanz && finanz.ok ? (
              <p className="text-neutral-700">
                <span className="font-semibold">Pagamento con finanziamento.</span>{" "}
                {finanz.anticipoDiretto > 0.005 ? <>{eur(finanz.anticipoDiretto)} alla firma; </> : null}
                {eur(finanz.importoFinanziato)} in {finanz.rate} rate mensili da {eur(finanz.rata)} (TAN {finanz.tabella.tan.toLocaleString("it-IT")}% · TAEG {finanz.taeg.toLocaleString("it-IT")}%), prima rata a {finanz.tabella.giorniPrimaRata} giorni. Salvo approvazione della finanziaria.
              </p>
            ) : (
              <p className="text-neutral-700 whitespace-pre-line">{preventivo.condizioniPagamento ?? CONDIZIONI_PAGAMENTO_DEFAULT}</p>
            )}
          </div>
          <div className="rounded-lg p-3 bg-neutral-50 border-l-4" style={{ borderColor: info.accent }}>
            <p className="mb-1 font-semibold" style={{ color: info.accent }}>Condizioni di consegna</p>
            <p className="text-neutral-700 whitespace-pre-line">{finanz && finanz.ok ? CONDIZIONI_CONSEGNA_FINANZIAMENTO : (preventivo.condizioniConsegna ?? CONDIZIONI_CONSEGNA_DEFAULT)}</p>
          </div>
        </div>

        {condizioniBrand ? (
          <p className="text-[10px] text-neutral-600 mb-6">
            L'Acquirente dichiara di aver ricevuto, letto e accettato, sottoscrivendo la presente offerta, le
            "{condizioniBrand.nomeArticoli}" riportate nelle pagine seguenti, che formano parte integrante
            e sostanziale del presente Contratto.
          </p>
        ) : (
          <p className="text-xs text-neutral-500 border-t border-neutral-100 pt-4 mb-6">
            {testoValidita(preventivo.scadenza) ?? "Offerta valida 30 giorni dalla data di emissione salvo diversa indicazione"}. Prezzi espressi in Euro.
            {" "}{preventivo.brand.nome} — Gruppo P&amp;C — documento generato dal CRM interno.
          </p>
        )}

        <div className="flex justify-between mt-10">
          <RigaFirma label="Luogo e data" />
          <RigaFirma label="Il Cliente (per accettazione)" sub={preventivo.cliente.nome} />
          <RigaFirma label="Il Fornitore" sub={isPC ? "P&C S.r.l. Unipersonale" : isSolaris ? "P&C S.r.l. Unipersonale — Solaris" : preventivo.brand.nome} />
        </div>
        </div>
        </div>
        </div>
      </section>

      {/* ===== PAGINA SOLARIS — ANALISI IMPIANTO FOTOVOLTAICO ===== */}
      {isSolaris && preventivo.solarisProgetto && preventivo.solarisProgetto.kwp && (
        <section className="p-6 print:p-4 print:break-after-page">
          <div className="border-2 rounded-md p-6" style={{ borderColor: "#16A34A" }}>
            <div className="flex items-center gap-2 mb-5 border-b-2 pb-3" style={{ borderColor: "#16A34A" }}>
              <span className="text-xl">☀️</span>
              <h2 className="text-base font-bold" style={{ color: "#16A34A" }}>Analisi Impianto Fotovoltaico — Solaris</h2>
            </div>

            {/* KPI grid */}
            {(() => {
              const sp = preventivo.solarisProgetto!;
              const fmt = (n: number, d = 0) =>
                new Intl.NumberFormat("it-IT", { maximumFractionDigits: d, minimumFractionDigits: d }).format(n);
              const eur2 = (n: number) => "€ " + fmt(Math.round(n));
              const oriLabel = (o: number | null) =>
                o == null ? "—" : o === 0 ? "Sud" : Math.abs(o) >= 80 ? (o < 0 ? "Est" : "Ovest") : (o < 0 ? "Sud-Est " : "Sud-Ovest ") + Math.abs(o) + "°";

              // Stima risparmio per anni 1/10/20/25 da risparmioAnno1 con +2% inflazione
              const r1 = sp.risparmioAnno1 ?? 0;
              const cumSavings = (years: number) => {
                let cum = 0;
                for (let t = 1; t <= years; t++) cum += r1 * Math.pow(1.02, t - 1);
                return cum;
              };
              const bars: [string, number][] = [
                ["Anno 1", r1],
                ["Anno 10", cumSavings(10)],
                ["Anno 20", cumSavings(20)],
                ["Anno 25", sp.risparmio25anni ?? cumSavings(25)],
              ];
              const maxBar = Math.max(...bars.map(([, v]) => v));

              return (
                <>
                  <div className="grid grid-cols-4 gap-3 mb-5 text-center text-sm">
                    {[
                      ["Impianto", `${fmt(sp.kwp!, 2)} kWp`],
                      ["Pannelli", `${sp.numeroPannelli ?? "—"} moduli`],
                      ["Produzione stimata", `${fmt(sp.produzioneStimaKwh ?? 0)} kWh/anno`],
                      ["Autonomia", `${sp.autonomiaPercent ?? "—"}%`],
                    ].map(([label, value]) => (
                      <div key={label} className="border border-neutral-200 rounded-md p-2">
                        <p className="text-[10px] text-neutral-500 uppercase tracking-wide mb-1">{label}</p>
                        <p className="font-bold text-base">{value}</p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-3 mb-5 text-center text-sm">
                    {[
                      ["Risparmio anno 1", eur2(r1)],
                      ["Rientro investimento", sp.rientroAnni != null ? `${fmt(sp.rientroAnni, 1)} anni` : "—"],
                      ["Risparmio totale 25 anni", eur2(sp.risparmio25anni ?? 0)],
                    ].map(([label, value]) => (
                      <div key={label} className="border rounded-md p-2" style={{ borderColor: "#16A34A", background: "#EEFBF2" }}>
                        <p className="text-[10px] text-neutral-500 uppercase tracking-wide mb-1">{label}</p>
                        <p className="font-bold text-base" style={{ color: "#15803D" }}>{value}</p>
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-4 mb-4" style={{ gridTemplateColumns: sp.fotoTetto.length > 0 ? "1fr 1fr" : "1fr" }}>
                    {/* Foto tetto */}
                    {sp.fotoTetto.length > 0 && (
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wide text-neutral-500 mb-2">Foto tetto</p>
                        <div className="grid gap-2" style={{ gridTemplateColumns: sp.fotoTetto.length > 1 ? "1fr 1fr" : "1fr" }}>
                          {sp.fotoTetto.map((f) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              key={f.id}
                              src={f.dataUri}
                              alt={f.nome ?? "Foto tetto"}
                              className="w-full object-cover rounded border border-neutral-200"
                              style={{ maxHeight: "160px" }}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Grafico risparmio */}
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wide text-neutral-500 mb-2">Risparmio stimato cumulativo</p>
                      <div className="space-y-2">
                        {bars.map(([label, value]) => (
                          <div key={label} className="flex items-center gap-2 text-xs">
                            <span className="w-14 text-right text-neutral-600 shrink-0">{label}</span>
                            <div className="flex-1 bg-neutral-100 rounded-full h-4 overflow-hidden">
                              <div
                                className="h-full rounded-full flex items-center justify-end pr-2"
                                style={{ width: `${maxBar > 0 ? (value / maxBar) * 100 : 0}%`, background: "#16A34A" }}
                              >
                                {value >= maxBar * 0.25 && (
                                  <span className="text-white text-[9px] font-bold whitespace-nowrap">{eur2(value)}</span>
                                )}
                              </div>
                            </div>
                            {value < maxBar * 0.25 && (
                              <span className="text-[9px] text-neutral-600 whitespace-nowrap">{eur2(value)}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-xs text-neutral-600 border-t border-neutral-200 pt-3">
                    <span>Orientamento falda: <strong>{oriLabel(sp.orientamento)}</strong></span>
                    <span>Inclinazione: <strong>{sp.inclinazione != null ? `${sp.inclinazione}°` : "—"}</strong></span>
                    {sp.batteria ? <span>Batteria: <strong>{sp.batteria} kWh</strong></span> : <span />}
                  </div>

                  <p className="text-[9px] text-neutral-400 mt-3">
                    Stime indicative calcolate con irraggiamento medio della zona, consumo dichiarato e tariffe vigenti.
                    I risparmi cumulativi includono un&apos;inflazione energetica stimata del 2% annuo.
                    Valori effettivi soggetti a variazione in base alle condizioni reali di installazione.
                  </p>
                </>
              );
            })()}
          </div>
        </section>
      )}

      {haPosaWS && (
        <section className="p-10 print:p-8 print:break-after-page text-[9.5px] leading-snug border-l-4" style={{ borderColor: info.accent }}>
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-sm font-bold pb-1 border-b-2" style={{ color: info.primary, borderColor: `${info.primary}55` }}>{TITOLO_CONDIZIONI_POSA_WS}</h2>
            <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full shrink-0 ml-3" style={{ background: info.primarySoft, color: info.primary }}>{preventivo.brand.nome}</span>
          </div>
          <p className="text-[9px] text-neutral-700 mb-4 mt-2">{INTRO_CONDIZIONI_POSA_WS}</p>
          {VOCI_CONDIZIONI_POSA_WS.map((v) => (
            <div key={v.titolo} className="mb-2.5 print:break-inside-avoid">
              <p className="font-semibold" style={{ color: info.accent }}>{v.titolo}</p>
              <p className="text-justify text-neutral-700">{v.testo}</p>
            </div>
          ))}
          <p className="text-neutral-700 mt-4 mb-8 print:break-inside-avoid">
            Il Cliente dichiara di aver ricevuto, letto e accettato integralmente, sottoscrivendo la presente
            offerta, il presente capitolato e le condizioni generali di posa in opera Work &amp; Service sopra
            riportate, che formano parte integrante e sostanziale del presente Contratto.
          </p>
          <div className="flex justify-between mt-10 print:break-inside-avoid">
            <RigaFirma label="Luogo e data" />
            <RigaFirma label="Il Cliente (per accettazione capitolato posa)" sub={preventivo.cliente.nome} />
            <RigaFirma label="Il Posatore" sub="Work & Service S.r.l." />
          </div>
        </section>
      )}

      {condizioniBrand && (
        <>
          {/* ===== CONDIZIONI GENERALI DI VENDITA — ARTICOLI ===== */}
          <section className="p-10 print:p-8 print:break-after-page text-[9.5px] leading-snug border-l-4" style={{ borderColor: info.primary }}>
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-sm font-bold pb-1 border-b-2" style={{ color: info.primary, borderColor: `${info.primary}55` }}>{condizioniBrand.titolo}</h2>
              <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full shrink-0 ml-3" style={{ background: info.primarySoft, color: info.primary }}>{preventivo.brand.nome}</span>
            </div>
            <p className="text-[9px] text-neutral-700 mb-4 mt-2">{condizioniBrand.intro}</p>
            {condizioniBrand.articoli.map((a) => (
              <div key={a.numero} className="mb-2.5 print:break-inside-avoid">
                <p className="font-semibold" style={{ color: info.accent }}>Art. {a.numero} — {a.titolo}</p>
                <p className="text-justify text-neutral-700">{a.testo}</p>
              </div>
            ))}
          </section>

          {/* ===== ACCETTAZIONE CLAUSOLE VESSATORIE (art. 1341-1342 c.c.) ===== */}
          <section className="p-10 print:p-8 print:break-after-page text-xs border-l-4" style={{ borderColor: info.primary }}>
            <h2 className="text-sm font-bold mb-3 pb-1 border-b-2" style={{ color: info.primary, borderColor: `${info.primary}55` }}>
              Approvazione specifica delle clausole ai sensi degli artt. 1341 e 1342 c.c.
            </h2>
            <p className="text-neutral-700 mb-2">{condizioniBrand.dichiarazioneVessatorie}</p>
            <p className="font-medium mb-6">
              Artt. {condizioniBrand.vessatori.join(", ")} delle {condizioniBrand.nomeArticoli} sopra riportate.
            </p>
            <div className="flex justify-end mb-10">
              <RigaFirma label="Il Cliente (firma per approvazione specifica)" sub={preventivo.cliente.nome} />
            </div>

            <h2 className="text-sm font-bold mb-2 pb-1 border-b-2" style={{ color: info.primary, borderColor: `${info.primary}55` }}>
              Informativa privacy (art. 13 e ss. Regolamento UE 2016/679 — GDPR)
            </h2>
            <p className="text-neutral-700 whitespace-pre-line mb-2">{condizioniBrand.gdprInformativa}</p>
            <p className="text-neutral-600 mb-4 text-xs">L'informativa completa e aggiornata è sempre consultabile su {(process.env.APP_URL || "https://crm-gruppo-pc.vercel.app")}/privacy</p>

            <p className="font-medium mb-1">Dichiarazione di consenso</p>
            <p className="text-neutral-700 mb-4">{condizioniBrand.gdprConsenso}</p>
            <div className="flex justify-end mb-6">
              <RigaFirma label="Il Cliente" sub={preventivo.cliente.nome} />
            </div>

            <p className="font-medium mb-1">Consenso comunicazioni promozionali</p>
            <p className="text-neutral-700 mb-1">{condizioniBrand.consensoMarketing}</p>
            <p className="text-neutral-600 mb-4">☐ Acconsento &nbsp;&nbsp;&nbsp; ☐ Non acconsento</p>

            <p className="font-medium mb-1">Consenso utilizzo fotografico</p>
            <p className="text-neutral-700 mb-1">{condizioniBrand.consensoFoto}</p>
            <p className="text-neutral-600 mb-8">☐ Acconsento &nbsp;&nbsp;&nbsp; ☐ Non acconsento</p>

            <div className="flex justify-between mt-10">
              <RigaFirma label="Luogo e data" />
              <RigaFirma label="Il Cliente" sub={preventivo.cliente.nome} />
              <RigaFirma label="Il Fornitore" sub={`${condizioniBrand.fornitoreLabel} — ${preventivo.commerciale.nome}`} />
            </div>
          </section>
        </>
      )}

      {/* ===== GRAFICI DEL RISPARMIO (da Solaris Studio, «← Torna al preventivo») ===== */}
      {graficiSolaris.length > 0 && (
        <section className="print:break-before-page px-10 pt-6 pb-4 print:p-6">
          <h2 className="text-base font-bold mb-4" style={{ color: "#16A34A" }}>☀️ Il risparmio del tuo impianto</h2>
          <div className="grid gap-5">
            {graficiSolaris.map((g) => (
              <figure key={g.id} className="no-spezza print:break-inside-avoid border border-neutral-200 rounded-md p-3">
                <figcaption className="text-xs font-semibold text-neutral-700 mb-2">{g.nome}</figcaption>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={urlFotoOfferta(g.id)} alt={g.nome ?? "Grafico"} className="max-w-full mx-auto" style={{ maxHeight: "300px" }} />
              </figure>
            ))}
          </div>
          <p className="text-[10px] text-neutral-500 mt-3">Stime calcolate con i consumi indicati, la posizione e l&apos;orientamento del tetto: non sono una garanzia di produzione.</p>
        </section>
      )}

      {/* ===== SCHEDE TECNICHE DEL FOTOVOLTAICO (dallo Studio, righe ☀️ con la spunta «allega la scheda») ===== */}
      {(() => {
        if (!preventivo.solarisProgetto || !preventivo.righe.some((r) => !r.prodotto && r.allegaScheda && rigaConSchedaSolaris(r.testoLibero))) return null;
        const schede = leggiSchedeSolaris(preventivo.solarisProgetto.statoJson);
        if (!schede.length) return null;
        return (
          <section className="print:break-before-page px-10 pt-6 pb-4 print:p-6">
            <SchedeSolaris schede={schede} />
          </section>
        );
      })()}

      {/* ===== SCHEDE TECNICHE ALLEGATE (spunta «allega la scheda» sui prodotti dell'offerta) ===== */}
      {schedeDaAllegare(preventivo.righe.map((r) => ({ tipologia: r.prodotto?.tipologia, allegaScheda: r.allegaScheda }))).map((scheda) =>
        scheda.pagine.map((src, i) => (
          <section key={src} className="print:break-before-page print:break-inside-avoid px-10 pt-6 pb-4 print:p-0">
            {i === 0 && (
              <p className="text-xs font-bold text-neutral-700 mb-2 print:hidden">Allegato: {scheda.nome}</p>
            )}
            <img src={src} alt={`${scheda.nome} — pagina ${i + 1}`} className="w-full border border-neutral-200 print:border-0 print:w-auto print:max-w-full print:max-h-[265mm] print:mx-auto" />
          </section>
        ))
      )}
    </div>
  );
}
