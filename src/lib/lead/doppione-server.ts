// Lead doppione: nel cestino (30 giorni) invece di tornare alla telefonista da richiamare.
import { prisma } from "@/lib/prisma";
import { mettiNelCestino } from "@/lib/cestino";
import { cosaFareDelLead, STATI_ATTIVI } from "./doppione";

type Chi = { id?: string | null; nome?: string | null };

/** Mette il lead nel cestino e lo toglie (il cliente nato dal lead resta, perde solo il collegamento). Invii in coda e cronologia vanno con lui. */
export async function leadNelCestino(leadId: string, chi: Chi, motivo: string) {
  await prisma.leadEvento.create({ data: { leadId, tipo: "lead.doppione", testo: `🗑 Doppione, nel cestino: ${motivo}`, utenteNome: chi.nome ?? null } }).catch(() => null);
  const c = await mettiNelCestino("LEAD", leadId, chi);
  if (!c) return false;
  await prisma.$transaction(async (tx) => {
    await tx.cliente.updateMany({ where: { leadOrigineId: leadId }, data: { leadOrigineId: null } });
    await tx.lead.delete({ where: { id: leadId } });
  });
  return true;
}

/**
 * Annulla un appuntamento doppione SENZA rimandare il lead al centralino. Il lead va nel cestino se esiste solo per questo
 * appuntamento; se lo stesso cliente ha un altro appuntamento in calendario, il lead resta e passa a quello.
 */
export async function annullaAppuntamentoDoppione(appuntamentoId: string, chi: Chi, nota: string | null) {
  const a = await prisma.appuntamento.findUnique({ where: { id: appuntamentoId }, include: { cliente: { select: { id: true, leadOrigineId: true } } } });
  if (!a) return { esito: "NON_TROVATO" as const };
  const lead = (await prisma.lead.findFirst({ where: { appuntamentoId: a.id }, select: { id: true, nome: true, appuntamentoId: true } }))
    ?? (a.cliente.leadOrigineId ? await prisma.lead.findUnique({ where: { id: a.cliente.leadOrigineId }, select: { id: true, nome: true, appuntamentoId: true } }) : null);
  const altri = await prisma.appuntamento.findMany({ where: { clienteId: a.clienteId, id: { not: a.id }, stato: { in: STATI_ATTIVI } }, select: { id: true, stato: true }, orderBy: { dataOra: "asc" } });
  const motivo = `appuntamento doppione del ${a.dataOra.toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}${nota ? ` (${nota})` : ""}`;
  await prisma.appuntamento.update({ where: { id: a.id }, data: { stato: "ANNULLATO", esito: `🗑 Doppione (${chi.nome ?? "—"})${nota ? `: ${nota}` : ""}` } });
  const decisione = cosaFareDelLead(lead, a.id, altri);
  if (decisione.azione === "CESTINO") await leadNelCestino(lead!.id, chi, motivo);
  if (decisione.azione === "TIENI" && lead!.appuntamentoId === a.id) {
    await prisma.lead.update({ where: { id: lead!.id }, data: { appuntamentoId: decisione.riaggancia } });
    await prisma.leadEvento.create({ data: { leadId: lead!.id, tipo: "lead.doppione", testo: `Annullato il ${motivo}: resta valido l'altro appuntamento in calendario`, utenteNome: chi.nome ?? null } }).catch(() => null);
  }
  return { esito: decisione.azione, leadNome: lead?.nome ?? null, utenteId: a.utenteId, clienteId: a.clienteId };
}
