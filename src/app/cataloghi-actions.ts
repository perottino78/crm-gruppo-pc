"use server";

// Gestione dei cataloghi (solo chi ha il permesso «cataloghi.gestisci»: amministratore e marketing): spostare un catalogo in un altro gruppo,
// cambiare titolo e descrizione di quelli caricati, cancellarli (quelli integrati nel CRM si nascondono e si possono rimettere).
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { puo } from "@/lib/permessi/catalogo";
import { eFamiglia } from "@/lib/cataloghi/elenco";
import { leggiModifiche, salvaModifiche } from "@/lib/cataloghi/server";

const PAGINA = "/catalogo-prodotti/gestisci";
const str = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);

async function chi() {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  if (!puo(u, "cataloghi.gestisci")) throw new Error("Non hai il permesso di gestire i cataloghi.");
  return u;
}
function fine(messaggio: string, errore = false): never {
  revalidatePath("/catalogo-prodotti");
  revalidatePath(PAGINA);
  redirect(`${PAGINA}?${errore ? "errore" : "ok"}=${encodeURIComponent(messaggio)}`);
}
const registra = (utenteNome: string, entitaId: string, azione: string, dettaglio: string) =>
  prisma.registroAmministrazione.create({ data: { entita: "CATALOGO", entitaId, azione, dettaglio, utenteNome } }).catch(() => undefined);

/** Sposta un catalogo in un altro gruppo (e, per quelli caricati, ne cambia titolo e descrizione). */
export async function salvaCatalogo(fd: FormData) {
  const u = await chi();
  const chiave = str(fd, "chiave"), famiglia = str(fd, "famiglia"), gruppo = str(fd, "gruppo", 40);
  if (!chiave) return;
  if (!eFamiglia(famiglia)) fine("Scegli Indoor o Outdoor.", true);
  if (!gruppo) fine("Il gruppo non può restare vuoto.", true);
  if (chiave.startsWith("CARICATO:")) {
    const id = chiave.slice(9), titolo = str(fd, "titolo", 120);
    if (!titolo) fine("Il titolo non può restare vuoto.", true);
    const n = await prisma.catalogoCaricato.updateMany({ where: { id }, data: { titolo, descrizione: str(fd, "descrizione", 600), famiglia, gruppo } });
    if (!n.count) fine("Catalogo non trovato (forse è già stato cancellato).", true);
    await registra(u.nome, id, "MODIFICATO", `«${titolo}» → ${famiglia} › ${gruppo}`);
    fine(`«${titolo}» salvato in ${famiglia === "INDOOR" ? "Indoor" : "Outdoor"} › ${gruppo}.`);
  }
  const m = await leggiModifiche();
  m[chiave] = { ...m[chiave], famiglia, gruppo };
  await salvaModifiche(m);
  await registra(u.nome, chiave, "SPOSTATO", `${chiave} → ${famiglia} › ${gruppo}`);
  fine(`Spostato in ${famiglia === "INDOOR" ? "Indoor" : "Outdoor"} › ${gruppo}.`);
}

/** Cancella un catalogo caricato; uno integrato nel CRM viene nascosto (resta recuperabile con «Rimetti»). */
export async function eliminaCatalogo(fd: FormData) {
  const u = await chi();
  const chiave = str(fd, "chiave");
  if (!chiave) return;
  if (chiave.startsWith("CARICATO:")) {
    const id = chiave.slice(9);
    const c = await prisma.catalogoCaricato.findUnique({ where: { id }, select: { titolo: true } });
    if (!c) fine("Catalogo già cancellato.", true);
    await prisma.catalogoCaricato.delete({ where: { id } });
    await registra(u.nome, id, "CANCELLATO", `«${c.titolo}» cancellato`);
    fine(`«${c.titolo}» cancellato.`);
  }
  const m = await leggiModifiche();
  m[chiave] = { ...m[chiave], nascosto: true };
  await salvaModifiche(m);
  await registra(u.nome, chiave, "NASCOSTO", `${chiave} tolto dai Cataloghi`);
  fine("Tolto dai Cataloghi. Lo trovi in fondo alla pagina, tra i nascosti, e lo puoi rimettere.");
}

/** Rimette tra i Cataloghi uno nascosto. */
export async function rimettiCatalogo(fd: FormData) {
  const u = await chi();
  const chiave = str(fd, "chiave");
  if (!chiave) return;
  const m = await leggiModifiche();
  if (m[chiave]) m[chiave] = { ...m[chiave], nascosto: false };
  await salvaModifiche(m);
  await registra(u.nome, chiave, "RIMESSO", `${chiave} rimesso nei Cataloghi`);
  fine("Rimesso tra i Cataloghi.");
}
