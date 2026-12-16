import { NextResponse, after, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { eseguiInviiScaduti } from "@/lib/automazioni/motore";
import { eseguiCampagne } from "@/lib/campagne/motore";
import { inviaEmailObiettivi } from "@/lib/provvigioni/obiettivi-server";
import { inviaPromemoriaEsiti } from "@/lib/appuntamenti/esiti-server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Tutti i controlli, uno dopo l'altro (un errore in uno non ferma gli altri). */
async function eseguiTutto() {
  const avvio = Date.now();
  const lead = await eseguiInviiScaduti().catch((e) => ({ errore: String(e).slice(0, 200) }));
  // il punto della settimana sugli obiettivi dei commerciali (una volta a settimana, dal lunedì)
  const obiettivi = await inviaEmailObiettivi().catch((e) => ({ errore: String(e).slice(0, 200) }));
  // report dei lead per email (giornaliero dalle 8, mensile il primo del mese): una volta sola ciascuno
  const reportLead = await import("@/lib/marketing/lead-report-server").then((m) => m.inviaReportLead()).catch((e) => ({ errore: String(e).slice(0, 200) }));
  const esiti = await inviaPromemoriaEsiti().catch((e) => ({ errore: String(e).slice(0, 200) }));
  // cambio filtri Purafonte: avvisi al cliente (1 mese, 15 giorni, scadenza) e a ufficio ordini + amministrazione (1 mese prima)
  const filtri = await import("@/lib/purafonte/filtri-server").then((m) => m.controllaCambioFiltri()).catch((e) => ({ errore: String(e).slice(0, 200) }));
  const nextcloud = await import("@/lib/calendario/nextcloud").then((m) => m.sincronizzaNextcloud()).catch((e) => ({ errore: String(e).slice(0, 200) }));
  const google = await import("@/lib/calendario/google").then((m) => m.sincronizzaGoogle()).catch((e) => ({ errore: String(e).slice(0, 200) }));
  // consumi del database (Neon): una lettura all'ora, email se ci si avvicina al budget o a un limite
  const consumi = await import("@/lib/database/consumi-server").then((m) => m.controllaConsumi()).catch((e) => ({ errore: String(e).slice(0, 200) }));
  // backup sul NAS: email agli amministratori se da 36 ore non ne arriva uno riuscito (una volta al giorno)
  const backup = await import("@/lib/backup/server").then((m) => m.controllaBackup()).catch((e) => ({ errore: String(e).slice(0, 200) }));
  // esiti dello SDI delle fatture inviate tramite l'intermediario (max ogni 2 minuti)
  const sdi = await import("@/lib/sdi/server").then((m) => m.aggiornaStatiSdi()).catch((e) => ({ errore: String(e).slice(0, 200) }));
  // fatture dei fornitori arrivate all'intermediario → fatture d'acquisto da verificare (max ogni 10 minuti)
  const sdiRicevute = await import("@/lib/sdi/server").then((m) => m.scaricaRicevute()).catch((e) => ({ errore: String(e).slice(0, 200) }));
  const cestino = await import("@/lib/cestino").then((m) => m.svuotaScaduti()).catch((e) => ({ errore: String(e).slice(0, 200) }));
  // le campagne per ultime, con il tempo che resta: il blocco di email si ferma prima che Vercel chiuda il controllo (60 s)
  const campagne = await eseguiCampagne({ entro: avvio + 55_000 }).catch((e) => ({ errore: String(e).slice(0, 200) }));
  return { ...lead, campagne, obiettivi, reportLead, esiti, filtri, nextcloud, google, consumi, backup, sdi, sdiRicevute, cestinoSvuotati: cestino };
}

// Controllo periodico degli invii programmati dei lead e delle campagne (coda e avvisi di scadenza) (Vercel Cron o un servizio esterno ogni 5 minuti,
// es. cron-job.org). Non serve una chiave: esegue soltanto ciò che è già scaduto, senza doppioni, ed è sicuro da chiamare più volte.
// Risponde subito e lavora dopo la risposta (`after`): i servizi esterni aspettano al massimo 30 secondi, un blocco di email può metterci di più.
// Con `?attendi=1` aspetta la fine e mostra il resoconto (per controlli a mano).
export async function GET(req: NextRequest) {
  // database irraggiungibile (es. limite del piano superato): 503, così cron-job.org lo segnala come errore e manda l'email
  try { await prisma.$queryRawUnsafe("SELECT 1"); } catch (e) {
    return NextResponse.json({ errore: "database non raggiungibile", dettaglio: String(e).slice(0, 300) }, { status: 503 });
  }
  if (req.nextUrl.searchParams.get("attendi") === "1") return NextResponse.json(await eseguiTutto());
  after(() => eseguiTutto().then(() => undefined));
  return NextResponse.json({ avviato: true, il: new Date().toISOString() });
}
export const POST = GET;
