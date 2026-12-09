"use server";
// Cambio filtri Purafonte: fissare il cambio (va nel calendario), segnarlo fatto, aggiungere o togliere un giro. Solo marchio Purafonte.
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { puo } from "@/lib/permessi/catalogo";
import { daOraRoma } from "@/lib/calendario/tempo";
import { avviaCicloFiltri, cambiaScadenzaFiltri, completaCambioFiltri, fissaCambioFiltri, praticaPurafonte } from "@/lib/purafonte/filtri-server";

const s = (f: FormData, k: string) => { const v = f.get(k); return typeof v === "string" && v.trim() ? v.trim() : null; };
const torna = (m: { ok?: string; err?: string }) => redirect(`/assistenza/filtri?${new URLSearchParams({ ...(m.ok ? { ok: m.ok } : {}), ...(m.err ? { err: m.err } : {}) })}`);

async function utenteAutorizzato() {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  if (!puo(u, "assistenza") && !puo(u, "ordini")) torna({ err: "Non hai il permesso per gestire il cambio filtri." });
  return u!;
}

function aggiorna() {
  revalidatePath("/assistenza/filtri");
  revalidatePath("/assistenza");
  revalidatePath("/calendario");
}

/** «📅 Fissa il cambio»: giorno e ora, chi va; nasce l'intervento di manutenzione nel calendario e smettono gli avvisi al cliente. */
export async function fissaCambioFiltriAction(formData: FormData) {
  const u = await utenteAutorizzato();
  const id = s(formData, "id");
  const quando = daOraRoma(s(formData, "dataIntervento"));
  if (!id) return;
  if (!quando) torna({ err: "Scegli il giorno e l'ora del cambio." });
  const r = await fissaCambioFiltri(id, { dataIntervento: quando!, incaricatoId: s(formData, "incaricatoId"), utenteNome: u.nome });
  aggiorna();
  torna(r.ok ? { ok: "Cambio fissato: è nel calendario." } : { err: r.motivo ?? "Non sono riuscito a fissare il cambio." });
}

/** «✅ Cambio fatto»: si chiude e parte il giro dell'anno dopo. */
export async function cambioFiltriFatto(formData: FormData) {
  const u = await utenteAutorizzato();
  const id = s(formData, "id");
  if (!id) return;
  const g = s(formData, "giorno");
  const ok = await completaCambioFiltri(id, u.nome, g ?? undefined);
  aggiorna();
  torna(ok ? { ok: "Cambio segnato come fatto: il prossimo è fra un anno." } : { err: "Questo cambio era già chiuso." });
}

/** Per un cliente Purafonte già esistente: parte il giro dei filtri da una data (di partenza: fine lavori o ultimo cambio). */
export async function aggiungiCicloFiltriAction(formData: FormData) {
  const u = await utenteAutorizzato();
  const commessaId = s(formData, "commessaId");
  const base = s(formData, "base");
  if (!commessaId) return;
  if (!(await praticaPurafonte(commessaId))) torna({ err: "Il cambio filtri vale solo per le pratiche Purafonte." });
  const ok = await avviaCicloFiltri(commessaId, { base: base ?? undefined, utenteNome: u.nome });
  aggiorna();
  torna(ok ? { ok: "Promemoria avviato per questo cliente." } : { err: "Questa pratica ha già un giro dei filtri." });
}

/** «Non serve più» (cliente che non vuole il servizio, depuratore tolto…): si ferma il giro. */
export async function annullaCambioFiltri(formData: FormData) {
  const u = await utenteAutorizzato();
  const id = s(formData, "id");
  if (!id) return;
  const c = await prisma.cambioFiltri.findUnique({ where: { id }, select: { commessaId: true, stato: true } });
  if (!c || (c.stato !== "IN_ATTESA" && c.stato !== "FISSATO")) return;
  await prisma.cambioFiltri.update({ where: { id }, data: { stato: "ANNULLATO", note: s(formData, "motivo") } });
  await prisma.commessaEvento.create({ data: { commessaId: c.commessaId, utenteNome: u.nome, testo: `💧 Cambio filtri Purafonte annullato${s(formData, "motivo") ? `: ${s(formData, "motivo")}` : ""}.` } });
  aggiorna();
  torna({ ok: "Promemoria fermato per questo cliente." });
}

/** «✏️ Cambia la data»: sposta la scadenza di un cambio ancora da fare (anche a una data già passata). */
export async function cambiaScadenzaFiltriAction(formData: FormData) {
  const u = await utenteAutorizzato();
  const id = s(formData, "id");
  const scadenza = s(formData, "scadenza");
  if (!id || !scadenza) torna({ err: "Scegli la nuova data." });
  const r = await cambiaScadenzaFiltri(id!, scadenza!, u.nome);
  aggiorna();
  torna(r.ok ? { ok: "Scadenza spostata." } : { err: r.motivo ?? "Non sono riuscito a spostare la scadenza." });
}
