// Invio delle fatture emesse allo SDI tramite Invoicetronic, con ambiente di prova e simulatore interno.
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getConfig, setConfig } from "@/lib/leadIngest";
import { cifra, decifra } from "@/lib/mail/caselle";
import { registra } from "@/lib/amministrazione/server";
import { nomeFileXml } from "@/lib/fatturazione/xml";
import { ambienteDaChiave, infoStato, motivoNoInvio, statoSimulato, xmlPerProva, type AmbienteSdi, type EsitoProva } from "./regole";
import { aggiornamentiInvio, fattureRicevute, inviaXml, leggiInvio, statoAccount, ErroreSdi } from "./invoicetronic";

const CHIAVE = "sdi_chiave";
const ULTIMO_CONTROLLO = "sdi_ultimo_controllo";

export async function chiaveSdi(): Promise<string | null> {
  return decifra(await getConfig(CHIAVE));
}

export async function ambienteSdi(): Promise<AmbienteSdi> {
  return ambienteDaChiave(await chiaveSdi());
}

/** Prova la chiave (crediti rimasti) e, se va, la salva cifrata. */
export async function salvaChiave(chiave: string): Promise<{ crediti: number | null }> {
  const s = await statoAccount(chiave);
  await setConfig(CHIAVE, cifra(chiave));
  return { crediti: typeof s.operation_left === "number" ? s.operation_left : null };
}

export async function togliChiave() {
  await setConfig(CHIAVE, "");
}

export async function creditiRimasti(): Promise<{ crediti: number | null; errore: string | null }> {
  const k = await chiaveSdi();
  if (!k) return { crediti: null, errore: null };
  try {
    const s = await statoAccount(k);
    return { crediti: typeof s.operation_left === "number" ? s.operation_left : null, errore: null };
  } catch (e) {
    return { crediti: null, errore: (e as Error).message };
  }
}

/** 5 caratteri a caso (id del simulatore). */
function progressivoACaso(): string {
  const alfabeto = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  return Array.from(randomBytes(5), (b) => alfabeto[b % 36]).join("");
}

/**
 * Manda la fattura allo SDI nell'ambiente attuale. In REALE solo fatture emesse (mai quelle di prova) e mai due volte salvo dopo uno scarto.
 * In prova si può scegliere l'esito (codici destinatario riservati della sandbox).
 */
export async function inviaFatturaSdi(id: string, esito: EsitoProva, chi: string): Promise<{ ambiente: AmbienteSdi; stato: string }> {
  const f = await prisma.fatturaEmessa.findUnique({
    where: { id },
    select: { id: true, stato: true, xml: true, numero: true, sezionale: true, anno: true, progressivo: true, sdiAmbiente: true, sdiStato: true, sdiInvioId: true, inviataSdiIl: true },
  });
  if (!f) throw new Error("Fattura non trovata.");
  const chiave = await chiaveSdi();
  const ambiente = ambienteDaChiave(chiave);
  const no = motivoNoInvio(f, ambiente);
  if (no) throw new Error(no);
  const ora = new Date();
  const primaVolta = !(f.sdiAmbiente === ambiente && f.sdiInvioId);
  // primo invio vero: il nome del file del CRM (coerente con il ProgressivoInvio dell'XML); prove e reinvii: lo assegna l'intermediario
  const nomeFile = ambiente === "REALE" && primaVolta && f.progressivo ? nomeFileXml(f.sezionale, f.anno, f.progressivo) : null;

  let invioId: string;
  let nomeUsato: string | null = nomeFile;
  let stato = "Inviato";
  let identificativo: string | null = null;
  if (ambiente === "SIMULATO") {
    invioId = `SIM-${progressivoACaso()}`;
  } else {
    const xml = ambiente === "PROVA" ? xmlPerProva(f.xml!, esito) : f.xml!;
    const r = await inviaXml(chiave!, nomeFile, xml, `one-${f.id}-${ambiente}-${ora.getTime()}`);
    invioId = String(r.id);
    nomeUsato = r.file_name ?? nomeFile;
    stato = r.latest_state || "InAttesa";
    identificativo = r.identifier ?? null;
  }
  await prisma.fatturaEmessa.update({
    where: { id: f.id },
    data: {
      sdiAmbiente: ambiente, sdiInvioId: invioId, sdiStato: stato, sdiIdentificativo: identificativo, sdiDescrizione: null,
      sdiEsitoProva: ambiente === "REALE" ? null : esito, sdiInviataIl: ora, sdiAggiornataIl: ora, sdiInviataDaNome: chi,
      // solo l'invio vero conta come «inviata allo SDI» (12 giorni, niente riapertura)
      ...(ambiente === "REALE" ? { inviataSdiIl: f.inviataSdiIl ?? ora } : {}),
    },
  });
  await registra("FATTURA_SDI", f.id, ambiente === "REALE" ? "INVIO_SDI" : "INVIO_SDI_PROVA", `${f.numero ?? "bozza"} mandata allo SDI (${ambiente.toLowerCase()}${ambiente === "REALE" ? "" : `, esito chiesto: ${esito.toLowerCase()}`}) · file ${nomeUsato ?? "assegnato dall'intermediario"}`, chi);
  return { ambiente, stato };
}

/** Applica un nuovo stato alla fattura; in REALE uno scarto toglie «inviata allo SDI» e annota il motivo, come il pulsante a mano. */
async function applicaStato(f: { id: string; numero: string | null; sdiAmbiente: string | null; sdiStato: string | null; noteInterne: string | null }, stato: string, descrizione: string | null, identificativo: string | null) {
  if (stato === f.sdiStato && !descrizione && !identificativo) {
    await prisma.fatturaEmessa.update({ where: { id: f.id }, data: { sdiAggiornataIl: new Date() } });
    return false;
  }
  const scarto = infoStato(stato).scartata && f.sdiAmbiente === "REALE" && f.sdiStato !== stato;
  const quando = new Date().toLocaleDateString("it-IT", { timeZone: "Europe/Rome" });
  await prisma.fatturaEmessa.update({
    where: { id: f.id },
    data: {
      sdiStato: stato, sdiDescrizione: descrizione, sdiAggiornataIl: new Date(),
      ...(identificativo ? { sdiIdentificativo: identificativo } : {}),
      ...(scarto ? { inviataSdiIl: null, noteInterne: [f.noteInterne, `⚠️ Scartata dallo SDI il ${quando}: ${descrizione ?? "motivo non indicato"}`].filter(Boolean).join("\n") } : {}),
    },
  });
  if (f.sdiStato !== stato) {
    await registra("FATTURA_SDI", f.id, `SDI_${stato.toUpperCase()}`, `${f.numero ?? "bozza"}: ${infoStato(stato).etichetta}${descrizione ? ` — ${descrizione}` : ""}${f.sdiAmbiente === "REALE" ? "" : " (prova)"}`, "SDI");
  }
  return true;
}

/** Descrizione leggibile dello scarto dalle notifiche dello SDI. */
async function motivoScarto(chiave: string, invioId: string): Promise<string | null> {
  try {
    const agg = await aggiornamentiInvio(chiave, invioId);
    const ultimo = agg.find((a) => a.state === "Scartato") ?? agg[0];
    if (!ultimo) return null;
    const errori = (ultimo.errors ?? []).map((e) => [e.code, e.description].filter(Boolean).join(" - ")).filter(Boolean);
    return (errori.length ? errori.join("; ") : ultimo.description ?? null)?.slice(0, 500) ?? null;
  } catch { return null; }
}

/**
 * Chiede gli stati delle fatture inviate e non ancora concluse. Dal controllo periodico al massimo ogni 2 minuti; `forza` dal pulsante.
 * Le fatture inviate in un altro ambiente (es. in prova, ora con la chiave reale) restano come sono.
 */
export async function aggiornaStatiSdi(opz: { forza?: boolean } = {}): Promise<{ controllate: number; cambiate: number; errori: string[] }> {
  if (!opz.forza) {
    const ultimo = Number((await getConfig(ULTIMO_CONTROLLO)) ?? 0);
    if (Date.now() - ultimo < 2 * 60_000) return { controllate: 0, cambiate: 0, errori: [] };
  }
  await setConfig(ULTIMO_CONTROLLO, String(Date.now()));
  const chiave = await chiaveSdi();
  const ambiente = ambienteDaChiave(chiave);
  const aperte = await prisma.fatturaEmessa.findMany({
    where: { sdiInvioId: { not: null }, OR: [{ sdiStato: null }, { sdiStato: { in: ["InAttesa", "Inviato"] } }] },
    select: { id: true, numero: true, sdiAmbiente: true, sdiStato: true, sdiInvioId: true, sdiEsitoProva: true, sdiInviataIl: true, noteInterne: true },
    orderBy: { sdiInviataIl: "asc" }, take: 50,
  });
  let cambiate = 0;
  const errori: string[] = [];
  for (const f of aperte) {
    try {
      if (f.sdiAmbiente === "SIMULATO") {
        const secondi = (Date.now() - (f.sdiInviataIl?.getTime() ?? Date.now())) / 1000;
        const s = statoSimulato((f.sdiEsitoProva as EsitoProva) ?? "CONSEGNATA", secondi, f.sdiInvioId!);
        if (await applicaStato(f, s.stato, s.descrizione, s.stato === "Inviato" ? null : `SIM${f.sdiInvioId!.slice(4)}`)) cambiate++;
        continue;
      }
      if (f.sdiAmbiente !== ambiente || !chiave) continue;
      const r = await leggiInvio(chiave, f.sdiInvioId!);
      const stato = r.latest_state || "InAttesa";
      const descrizione = infoStato(stato).scartata ? await motivoScarto(chiave, f.sdiInvioId!) : null;
      if (await applicaStato(f, stato, descrizione, r.identifier ?? null)) cambiate++;
    } catch (e) {
      errori.push(`${f.numero ?? f.id}: ${e instanceof ErroreSdi ? e.message : String(e).slice(0, 200)}`);
    }
  }
  return { controllate: aperte.length, cambiate, errori };
}

/** Fatture dei fornitori arrivate all'intermediario (solo elenco: in prova sono finte e non entrano nel CRM). */
export async function elencoRicevute() {
  const chiave = await chiaveSdi();
  if (!chiave) return { ricevute: [], errore: null as string | null };
  try {
    return { ricevute: await fattureRicevute(chiave), errore: null };
  } catch (e) {
    return { ricevute: [], errore: (e as Error).message };
  }
}

/** Ultimi invii allo SDI, per la pagina dell'intermediario. */
export async function ultimiInvii(n = 40) {
  return prisma.fatturaEmessa.findMany({
    where: { sdiInvioId: { not: null } },
    orderBy: { sdiInviataIl: "desc" }, take: n,
    select: { id: true, numero: true, stato: true, clienteNome: true, totale: true, sdiAmbiente: true, sdiStato: true, sdiDescrizione: true, sdiEsitoProva: true, sdiInviataIl: true, sdiAggiornataIl: true, sdiInviataDaNome: true, sdiIdentificativo: true },
  });
}
