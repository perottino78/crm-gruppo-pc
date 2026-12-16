"use server";
// Impostazioni e prova del report dei lead (email giornaliera e mensile).
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { puoMarketing } from "@/lib/utenti/stato";
import { CHIAVI_REPORT_LEAD, inviaReportLead } from "@/lib/marketing/lead-report-server";

async function permesso() {
  const u = await getCurrentUser();
  if (!u || !puoMarketing(u)) redirect("/marketing/lead");
}
const imposta = (chiave: string, valore: string) => prisma.configurazione.upsert({ where: { chiave }, update: { valore }, create: { chiave, valore } });

export async function salvaReportLead(fd: FormData) {
  await permesso();
  const indirizzi = String(fd.get("destinatari") ?? "").split(/[,;\s]+/).map((x) => x.trim().toLowerCase()).filter((x) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(x));
  await imposta(CHIAVI_REPORT_LEAD.giornaliero, fd.get("giornaliero") ? "1" : "0");
  await imposta(CHIAVI_REPORT_LEAD.mensile, fd.get("mensile") ? "1" : "0");
  await imposta(CHIAVI_REPORT_LEAD.destinatari, indirizzi.join(", "));
  revalidatePath("/marketing/lead");
  redirect("/marketing/lead?salvato=1#email");
}

export async function mandaReportLeadAdesso(fd: FormData) {
  await permesso();
  const tipo = fd.get("tipo") === "MENSILE" ? "MENSILE" : "GIORNALIERO";
  const r = await inviaReportLead({ forza: tipo });
  const esito = Object.values(r)[0] ?? "non inviata";
  redirect(`/marketing/lead?prova=${encodeURIComponent(`${tipo === "MENSILE" ? "Mensile" : "Giornaliero"}: ${esito}`)}#email`);
}
