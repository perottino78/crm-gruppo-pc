import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { importaVenditaBC, importaAcquistoBC, esitoVuoto } from "@/lib/amministrazione/bconsole";
import { importaDocumentiBC } from "@/lib/clienti/documenti-bconsole";
import { importaProgettiBC } from "@/lib/report/progetti";
import { registra } from "@/lib/amministrazione/server";
import { importaPrimaNotaBC } from "@/lib/amministrazione/primanota-bconsole";
import { importaFornitoriBC } from "@/lib/fornitori/importa";
import type { FornitoreBConsole } from "@/lib/fornitori/bconsole";
import { importaAnagraficheBC } from "@/lib/clienti/importa-anagrafiche";
import { CATEGORIE, anagrafica, movimento, documento, fatturaAcquisto, fatturaVendita, progetto, type Categoria, type RigaBC } from "@/lib/chiusura/converti";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Un blocco del file di chiusura annuale BConsole. Solo l'amministratore; con prova=true conta e non scrive.
export async function POST(req: NextRequest) {
  const u = await getCurrentUser();
  if (u?.ruolo !== "AMMINISTRATORE") return NextResponse.json({ error: "Solo l'amministratore può caricare la chiusura annuale." }, { status: 403 });
  const corpo = (await req.json().catch(() => null)) as { categoria?: Categoria; prova?: boolean; righe?: RigaBC[] } | null;
  const { categoria, righe } = corpo ?? {};
  const nome = CATEGORIE.find(([c]) => c === categoria)?.[1];
  if (!categoria || !nome || !Array.isArray(righe)) return NextResponse.json({ error: "richiesta non valida" }, { status: 400 });
  const prova = corpo?.prova !== false; // si scrive solo se richiesto in modo esplicito

  let esito: Record<string, unknown>;
  if (categoria === "fatture" || categoria === "acquisti") {
    const e = esitoVuoto();
    for (const x of righe) {
      const d = categoria === "fatture" ? fatturaVendita(x) : fatturaAcquisto(x);
      try {
        if (!d.numero || !d.data || !d.controparte) { e.scartate++; e.avvisi.push(`Senza numero, data o nome: ${d.numero} ${d.controparte}`); continue; }
        if (d.tipo === "VENDITA") await importaVenditaBC(d, e, prova);
        else await importaAcquistoBC(d, e, prova);
      } catch (err) {
        e.scartate++;
        e.avvisi.push(`${d.numero} ${d.controparte}: ${(err as Error).message.slice(0, 200)}`);
      }
    }
    esito = e;
  } else if (categoria === "fornitori") esito = await importaFornitoriBC(righe as unknown as FornitoreBConsole[], prova);
  else if (categoria === "anagrafiche") esito = await importaAnagraficheBC(righe.map(anagrafica), prova);
  else if (categoria === "primanota") esito = { ...(await importaPrimaNotaBC(righe.map(movimento), prova)) };
  else if (categoria === "progetti") esito = await importaProgettiBC(righe.map(progetto), prova);
  else esito = await importaDocumentiBC(righe.map((x) => documento(categoria, x)), prova);

  if (!prova) await registra("Importazione", null, "Chiusura annuale BConsole", `${nome}: ${righe.length} righe`, u.nome);
  return NextResponse.json(esito);
}
