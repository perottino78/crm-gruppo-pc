"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { registra } from "@/lib/amministrazione/server";
import { puoFatturazione } from "@/lib/fatturazione/server";
import { aggiornaStatiSdi, inviaFatturaSdi, salvaChiave, scaricaRicevute, togliChiave } from "@/lib/sdi/server";
import { ambienteDaChiave, chiaveValida, ESITI_PROVA, type EsitoProva } from "@/lib/sdi/regole";

const str = (fd: FormData, k: string) => { const v = fd.get(k); return typeof v === "string" && v.trim() ? v.trim() : null; };
const vai = (dove: string, chiave: "errore" | "ok", msg: string): never => redirect(`${dove}${dove.includes("?") ? "&" : "?"}${chiave}=${encodeURIComponent(msg)}`);

async function utente() {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  if (!puoFatturazione(u)) redirect("/");
  return u;
}

/** La chiave dell'intermediario la imposta solo l'amministratore (la REALE fa partire fatture vere). */
export async function salvaChiaveSdi(fd: FormData) {
  const u = await utente();
  if (u.ruolo !== "AMMINISTRATORE") vai("/fatturazione/sdi", "errore", "Solo l'amministratore può collegare l'intermediario.");
  const k = str(fd, "chiave") ?? "";
  if (!chiaveValida(k)) vai("/fatturazione/sdi", "errore", "La chiave non sembra di Invoicetronic: deve iniziare con «ik_test_» (prova) o «ik_live_» (reale).");
  let crediti: number | null = null;
  try { ({ crediti } = await salvaChiave(k)); } catch (e) { vai("/fatturazione/sdi", "errore", `Invoicetronic ha rifiutato la chiave: ${(e as Error).message}`); }
  const amb = ambienteDaChiave(k);
  await registra("FATTURAZIONE", null, "SDI_CHIAVE", `Collegato Invoicetronic, ambiente ${amb === "REALE" ? "REALE" : "di prova"}`, u.nome);
  revalidatePath("/fatturazione/sdi");
  vai("/fatturazione/sdi", "ok", `Collegamento riuscito (${amb === "REALE" ? "REALE: le fatture andranno allo SDI" : "prova"})${crediti !== null ? ` · crediti: ${crediti}` : ""}.`);
}

export async function togliChiaveSdi() {
  const u = await utente();
  if (u.ruolo !== "AMMINISTRATORE") vai("/fatturazione/sdi", "errore", "Solo l'amministratore può scollegare l'intermediario.");
  await togliChiave();
  await registra("FATTURAZIONE", null, "SDI_CHIAVE", "Scollegato Invoicetronic: torna il simulatore del CRM", u.nome);
  revalidatePath("/fatturazione/sdi");
  vai("/fatturazione/sdi", "ok", "Chiave tolta: ora si usa il simulatore del CRM.");
}

export async function inviaAlloSdi(fd: FormData) {
  const u = await utente();
  const id = str(fd, "id") ?? "";
  const esito = (ESITI_PROVA.find((e) => e.valore === str(fd, "esito"))?.valore ?? "CONSEGNATA") as EsitoProva;
  const dove = `/fatturazione/fatture/${id}`;
  let msg = "";
  try {
    const r = await inviaFatturaSdi(id, esito, u.nome);
    msg = r.ambiente === "REALE" ? "Fattura mandata allo SDI. L'esito arriva di solito entro qualche ora." : r.ambiente === "PROVA" ? "Fattura mandata alla prova di Invoicetronic: l'esito arriva entro circa 2 ore." : "Fattura mandata al simulatore: l'esito arriva tra un minuto (premi «Aggiorna stato»).";
  } catch (e) { vai(dove, "errore", (e as Error).message); }
  revalidatePath(dove);
  vai(dove, "ok", msg);
}

export async function aggiornaStatoSdi(fd: FormData) {
  await utente();
  const torna = str(fd, "torna") ?? "/fatturazione/sdi";
  const r = await aggiornaStatiSdi({ forza: true });
  revalidatePath(torna);
  if (r.errori.length) vai(torna, "errore", `Non riuscito per: ${r.errori.slice(0, 3).join(" · ")}`);
  vai(torna, "ok", r.controllate ? `Controllate ${r.controllate} fatture, ${r.cambiate} con un esito nuovo.` : "Nessuna fattura in attesa di esito.");
}

/** Scarica subito le fatture dei fornitori arrivate all'intermediario (in prova: le legge soltanto). */
export async function scaricaRicevuteOra() {
  await utente();
  let msg = "";
  try {
    const r = await scaricaRicevute({ forza: true });
    if (r.motivo) vai("/fatturazione/sdi", "errore", `Niente da scaricare: ${r.motivo}.`);
    msg = r.lette === 0 ? "Nessuna fattura nuova dai fornitori."
      : r.ambiente === "REALE" ? `${r.nuove} fatture nuove tra quelle da verificare${r.doppie ? `, ${r.doppie} erano già nel CRM` : ""}${r.errori ? `, ${r.errori} da guardare a mano` : ""}.`
      : `Prova: ${r.nuove} fatture finte lette correttamente${r.errori ? `, ${r.errori} non lette` : ""} (in prova non entrano nel CRM).`;
  } catch (e) { vai("/fatturazione/sdi", "errore", (e as Error).message); }
  revalidatePath("/fatturazione/sdi");
  revalidatePath("/amministrazione/fatture-acquisto");
  vai("/fatturazione/sdi", "ok", msg);
}
