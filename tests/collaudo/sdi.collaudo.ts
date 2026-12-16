// Collaudo: invio allo SDI con simulatore del CRM e con un Invoicetronic simulato (prova e reale).
// DATABASE_URL=postgresql://t:t@localhost:5432/crmtest node --require ./tests/collaudo/registra.cjs --import tsx tests/collaudo/sdi.collaudo.ts
import http from "node:http";

// ── Invoicetronic simulato ─────────────────────────────────────────────
type Invio = { id: number; file_name: string; payload: string; latest_state: string; identifier: string | null; chiave: string };
const invii: Invio[] = [];
const idempotenze = new Map<string, number>();
const chiaviBuone = ["ik_test_provaprova123", "ik_live_veraverav123"];
const api = http.createServer((req, res) => {
  const auth = Buffer.from((req.headers.authorization ?? "").replace(/^Basic /, ""), "base64").toString();
  const chiave = auth.replace(/:$/, "");
  const json = (code: number, o: unknown) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  if (!chiaviBuone.includes(chiave)) return json(401, { title: "Unauthorized" });
  let corpo = "";
  req.on("data", (d) => (corpo += d));
  req.on("end", () => {
    const u = new URL(req.url ?? "/", "http://x");
    if (u.pathname === "/status") return json(200, { operation_left: chiave.startsWith("ik_test") ? 9999 : 1000, signature_left: 0 });
    if (u.pathname === "/send" && req.method === "POST") {
      const k = String(req.headers["idempotency-key"] ?? "");
      if (idempotenze.has(k)) return json(201, invii.find((i) => i.id === idempotenze.get(k)));
      const b = JSON.parse(corpo) as { file_name?: string; payload: string; encoding: string };
      if (!b.file_name) b.file_name = `IT01180680397_${String(invii.length + 1).padStart(5, "0")}.xml`; // nome assegnato dall'intermediario
      if (b.encoding !== "Xml" || !b.payload.includes("<CodiceDestinatario>")) return json(422, { title: "Validation failed", errors: { payload: ["XML non valido"] } });
      if (invii.some((i) => i.file_name === b.file_name && i.chiave === chiave)) return json(409, { title: "Validation failed", errors: { file_name: ["00002 Nome file duplicato"] } });
      const nuovo: Invio = { id: invii.length + 100, file_name: b.file_name!, payload: b.payload, latest_state: "Inviato", identifier: null, chiave };
      invii.push(nuovo); idempotenze.set(k, nuovo.id);
      return json(201, nuovo);
    }
    const m = u.pathname.match(/^\/send\/(\d+)$/);
    if (m) { const i = invii.find((x) => x.id === Number(m[1])); return i ? json(200, i) : json(404, {}); }
    if (u.pathname === "/update") {
      const i = invii.find((x) => x.id === Number(u.searchParams.get("send_id")));
      if (!i || i.latest_state !== "Scartato") return json(200, []);
      return json(200, [{ id: 1, send_id: i.id, state: "Scartato", description: "Notifica di scarto", errors: [{ code: "00404", description: "Fattura duplicata" }] }]);
    }
    if (u.pathname === "/receive") {
      const lista = ricevute.filter((x) => x.chiave === chiave).sort((a, b) => (u.searchParams.get("sort") === "created" ? a.id - b.id : b.id - a.id));
      const pag = Number(u.searchParams.get("page") ?? 1), per = Number(u.searchParams.get("page_size") ?? 50);
      return json(200, lista.slice((pag - 1) * per, pag * per).map(({ payload: _p, ...m }) => m));
    }
    const mr = u.pathname.match(/^\/receive\/(\d+)\/payload$/);
    if (mr) {
      const x = ricevute.find((y) => y.id === Number(mr[1]) && y.chiave === chiave);
      if (!x) return json(404, {});
      if (x.guasta) { x.guasta = false; res.writeHead(500); return res.end("errore temporaneo"); }
      x.is_read = true; res.writeHead(200, { "content-type": "text/plain" }); return res.end(x.payload);
    }
    json(404, {});
  });
});
// fatture dei fornitori arrivate all'intermediario
type Ricevuta = { id: number; chiave: string; file_name: string; nome_prestatore: string; encoding: string; payload: string; is_read?: boolean; guasta?: boolean };
const ricevute: Ricevuta[] = [];
const xmlAcquisto = (numero: string, piva: string, nome: string, imponibile: number) => `<?xml version="1.0" encoding="UTF-8"?>
<p:FatturaElettronica versione="FPR12" xmlns:p="http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.2"><FatturaElettronicaHeader>
<CedentePrestatore><DatiAnagrafici><IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>${piva}</IdCodice></IdFiscaleIVA><Anagrafica><Denominazione>${nome}</Denominazione></Anagrafica></DatiAnagrafici><Sede><Indirizzo>Via Po 1</Indirizzo><CAP>10100</CAP><Comune>Torino</Comune><Provincia>TO</Provincia></Sede></CedentePrestatore>
<CessionarioCommittente><DatiAnagrafici><IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>10741080013</IdCodice></IdFiscaleIVA><Anagrafica><Denominazione>P&amp;C S.R.L.</Denominazione></Anagrafica></DatiAnagrafici><Sede><Indirizzo>Corso Moncenisio 28</Indirizzo><Comune>Rosta</Comune></Sede></CessionarioCommittente>
</FatturaElettronicaHeader><FatturaElettronicaBody><DatiGenerali><DatiGeneraliDocumento><TipoDocumento>TD01</TipoDocumento><Divisa>EUR</Divisa><Data>2026-12-15</Data><Numero>${numero}</Numero><ImportoTotaleDocumento>${(imponibile * 1.22).toFixed(2)}</ImportoTotaleDocumento></DatiGeneraliDocumento></DatiGenerali>
<DatiBeniServizi><DettaglioLinee><NumeroLinea>1</NumeroLinea><Descrizione>Profili in alluminio</Descrizione><Quantita>1.00</Quantita><PrezzoUnitario>${imponibile.toFixed(2)}</PrezzoUnitario><PrezzoTotale>${imponibile.toFixed(2)}</PrezzoTotale><AliquotaIVA>22.00</AliquotaIVA></DettaglioLinee>
<DatiRiepilogo><AliquotaIVA>22.00</AliquotaIVA><ImponibileImporto>${imponibile.toFixed(2)}</ImponibileImporto><Imposta>${(imponibile * 0.22).toFixed(2)}</Imposta></DatiRiepilogo></DatiBeniServizi>
<DatiPagamento><CondizioniPagamento>TP02</CondizioniPagamento><DettaglioPagamento><ModalitaPagamento>MP05</ModalitaPagamento><DataScadenzaPagamento>2027-01-31</DataScadenzaPagamento><ImportoPagamento>${(imponibile * 1.22).toFixed(2)}</ImportoPagamento></DettaglioPagamento></DatiPagamento></FatturaElettronicaBody></p:FatturaElettronica>`;
const riceve = (chiave: string, numero: string, piva: string, nome: string, imp: number, base64 = false) => {
  const xml = xmlAcquisto(numero, piva, nome, imp);
  ricevute.push({ id: ricevute.length + 500, chiave, file_name: `IT${piva}_${numero}.xml`, nome_prestatore: nome, encoding: base64 ? "Base64" : "Xml", payload: base64 ? Buffer.from(xml).toString("base64") : xml });
};

// la sandbox decide l'esito dal codice destinatario riservato
const processaSandbox = () => {
  for (const i of invii) {
    if (i.latest_state !== "Inviato") continue;
    const cod = i.payload.match(/<CodiceDestinatario>([^<]+)</)?.[1];
    i.latest_state = cod === "SBXNS00" ? "Scartato" : cod === "SBXMC00" ? "ImpossibilitaDiRecapito" : "Consegnato";
    i.identifier = `SDI${i.id}`;
  }
};

import { prisma } from "../../src/lib/prisma";
import { aggiornaStatiSdi, esitiRicevute, scaricaRicevute } from "../../src/lib/sdi/server";
import { aggiornaStatoSdi, inviaAlloSdi, salvaChiaveSdi, scaricaRicevuteOra, togliChiaveSdi } from "../../src/app/sdi-actions";

if (!process.env.DATABASE_URL?.includes("localhost")) throw new Error("Solo su database locale di prova!");
let ok = 0, ko = 0;
const verifica = (cond: unknown, nome: string, info?: unknown) => { if (cond) { ok++; console.log("  ✓", nome); } else { ko++; console.log("  ✗", nome, info ?? ""); } };
const g = globalThis as { __utente?: unknown };
const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };
const dove = async (p: Promise<unknown>) => { try { await p; return null; } catch (e) { const x = (e as { digest?: string }).digest ?? ""; if (!x.startsWith("NEXT_REDIRECT")) throw e; return decodeURIComponent(x.split(";")[2] ?? ""); } };
const XML = "<FatturaElettronica><CodiceDestinatario>0000000</CodiceDestinatario><PECDestinatario>cliente@pec.it</PECDestinatario></FatturaElettronica>";
const leggi = (id: string) => prisma.fatturaEmessa.findUniqueOrThrow({ where: { id } });

async function main() {
  await new Promise<void>((r) => api.listen(2541, r));
  process.env.SDI_API_BASE = "http://127.0.0.1:2541";
  await prisma.$executeRawUnsafe('TRUNCATE "Configurazione","Utente","FatturaEmessa","RegistroAmministrazione","RigaFatturaAcquisto","FatturaAcquisto","Soggetto" CASCADE');
  const ugo = await prisma.utente.create({ data: { nome: "Ugo Perottino", email: "ugo@x.it", username: "ugo", ruolo: "AMMINISTRATORE" } });
  const giorgia = await prisma.utente.create({ data: { nome: "Giorgia", email: "gio@x.it", username: "gio", ruolo: "AMMINISTRATIVO", ufficio: "FATTURAZIONE" } });
  const prova = await prisma.fatturaEmessa.create({ data: { stato: "PROVA", numero: "PROVA 1/FE/2026", anno: 2026, data: new Date(), clienteNome: "Mario Rossi", totale: 122, xml: XML } });
  const vera = await prisma.fatturaEmessa.create({ data: { stato: "EMESSA", numero: "600/FE/2026", sezionale: "PC", anno: 2026, progressivo: 600, data: new Date(), clienteNome: "Anna Bianchi", totale: 244, xml: XML } });

  console.log("1. Simulatore del CRM (nessuna chiave)");
  g.__utente = giorgia;
  let r = await dove(inviaAlloSdi(fd({ id: prova.id, esito: "SCARTATA" })));
  let f = await leggi(prova.id);
  verifica(r?.includes("ok=") && f.sdiAmbiente === "SIMULATO" && f.sdiStato === "Inviato" && f.sdiInvioId?.startsWith("SIM-") && !f.inviataSdiIl, "fattura di prova mandata al simulatore, non segnata «inviata»", { r, f: f.sdiStato });
  await prisma.fatturaEmessa.update({ where: { id: prova.id }, data: { sdiInviataIl: new Date(Date.now() - 90_000) } });
  await aggiornaStatiSdi({ forza: true });
  f = await leggi(prova.id);
  verifica(f.sdiStato === "Scartato" && f.sdiDescrizione?.includes("00404") && !f.noteInterne, "dopo un minuto: scartata col motivo, senza toccare le note (è una prova)", f);
  r = await dove(inviaAlloSdi(fd({ id: prova.id, esito: "CONSEGNATA" })));
  verifica(r?.includes("ok="), "in prova si può rimandare quante volte si vuole");

  console.log("2. Chiave: solo l'amministratore, provata prima di salvarla");
  r = await dove(salvaChiaveSdi(fd({ chiave: "ik_test_provaprova123" })));
  verifica(r?.includes("errore=") && r.includes("amministratore"), "Giorgia non può collegare", r);
  g.__utente = ugo;
  r = await dove(salvaChiaveSdi(fd({ chiave: "ik_test_sbagliatasbagliata" })));
  verifica(r?.includes("rifiutato") && !(await prisma.configurazione.findUnique({ where: { chiave: "sdi_chiave" } }))?.valore, "chiave sbagliata non salvata", r);
  r = await dove(salvaChiaveSdi(fd({ chiave: "ik_test_provaprova123" })));
  const cif = (await prisma.configurazione.findUnique({ where: { chiave: "sdi_chiave" } }))?.valore ?? "";
  verifica(r?.includes("prova") && r.includes("9999") && cif && !cif.includes("ik_test"), "chiave di prova salvata cifrata, crediti letti", r);

  console.log("3. Prova Invoicetronic (sandbox)");
  g.__utente = giorgia;
  r = await dove(inviaAlloSdi(fd({ id: vera.id, esito: "SCARTATA" })));
  f = await leggi(vera.id);
  const mandato = invii.at(-1)!;
  verifica(r?.includes("ok=") && f.sdiAmbiente === "PROVA" && f.sdiInvioId === String(mandato.id) && !f.inviataSdiIl, "fattura mandata alla sandbox, non segnata «inviata»", { r, f: f.sdiAmbiente });
  verifica(mandato.payload.includes("SBXNS00") && !mandato.payload.includes("PECDestinatario") && !mandato.payload.includes("0000000"), "nell'XML di prova il codice che forza lo scarto");
  processaSandbox();
  await aggiornaStatiSdi({ forza: true });
  f = await leggi(vera.id);
  verifica(f.sdiStato === "Scartato" && f.sdiDescrizione?.includes("Fattura duplicata") && f.noteInterne === null, "esito scarto letto con il motivo, note intatte", f);
  r = await dove(inviaAlloSdi(fd({ id: vera.id, esito: "CONSEGNATA" })));
  processaSandbox();
  r = await dove(aggiornaStatoSdi(fd({ torna: `/fatturazione/fatture/${vera.id}` })));
  f = await leggi(vera.id);
  verifica(f.sdiStato === "Consegnato" && f.sdiIdentificativo?.startsWith("SDI") && r?.includes("1 con un esito nuovo"), "rimandata: consegnata, con l'identificativo SDI", { r, s: f.sdiStato });
  verifica(invii.at(-1)!.file_name !== invii.at(-2)!.file_name, "nome del file nuovo a ogni reinvio (lo SDI rifiuta i doppioni)");

  console.log("3b. Fatture dei fornitori in prova: lette, non salvate");
  riceve("ik_test_provaprova123", "F-1", "01234567890", "Sandbox Fornitore Srl", 100);
  riceve("ik_test_provaprova123", "F-2", "01234567890", "Sandbox Fornitore Srl", 50, true);
  r = await dove(scaricaRicevuteOra());
  verifica(r?.includes("2 fatture finte lette") && (await prisma.fatturaAcquisto.count()) === 0, "in prova lette 2 (anche in Base64), nessuna fattura d'acquisto creata", r);
  const es = await esitiRicevute();
  verifica(es.length === 2 && es.every((e) => e.stato === "PROVA") && es[0].titolo.includes("F-2"), "esiti mostrati, il più recente per primo", es.map((e) => e.titolo));

  console.log("4. Reale");
  g.__utente = ugo;
  await dove(salvaChiaveSdi(fd({ chiave: "ik_live_veraverav123" })));
  g.__utente = giorgia;
  r = await dove(inviaAlloSdi(fd({ id: prova.id })));
  verifica(r?.includes("errore=") && r.includes("prova"), "una fattura di prova non va allo SDI vero", r);
  r = await dove(inviaAlloSdi(fd({ id: vera.id })));
  f = await leggi(vera.id);
  const vero = invii.at(-1)!;
  verifica(r?.includes("ok=") && f.sdiAmbiente === "REALE" && f.inviataSdiIl && vero.payload === XML, "fattura vera mandata con l'XML com'è, segnata inviata", { r, amb: f.sdiAmbiente });
  verifica(/^IT10741080013_[0-9A-Z]{5}\.xml$/.test(vero.file_name), "nome del file con P.IVA e progressivo", vero.file_name);
  r = await dove(inviaAlloSdi(fd({ id: vera.id })));
  verifica(r?.includes("già stata inviata"), "non si manda due volte", r);
  vero.latest_state = "Scartato";
  await aggiornaStatiSdi({ forza: true });
  f = await leggi(vera.id);
  verifica(f.sdiStato === "Scartato" && f.inviataSdiIl === null && f.noteInterne?.includes("Scartata dallo SDI"), "scarto vero: tolto «inviata», motivo nelle note (si può riaprire)", f);
  r = await dove(inviaAlloSdi(fd({ id: vera.id })));
  f = await leggi(vera.id);
  verifica(r?.includes("ok=") && invii.at(-1)!.file_name !== vero.file_name && f.sdiStato === "Inviato", "dopo lo scarto si rimanda con un nome di file nuovo", r);
  const manuale = await prisma.fatturaEmessa.create({ data: { stato: "EMESSA", numero: "601/FE/2026", anno: 2026, progressivo: 601, data: new Date(), clienteNome: "X", xml: XML, inviataSdiIl: new Date() } });
  r = await dove(inviaAlloSdi(fd({ id: manuale.id })));
  verifica(r?.includes("a mano"), "segnata inviata a mano: non riparte in automatico", r);
  const reg = await prisma.registroAmministrazione.count({ where: { entita: "FATTURA_SDI" } });
  verifica(reg >= 6, "invii ed esiti nel registro", reg);

  console.log("4b. Fatture dei fornitori in reale: entrano tra le fatture d'acquisto");
  const ferr = await prisma.soggetto.create({ data: { ragioneSociale: "FERRAMENTA ROSSI SRL", ruoli: ["FORNITORE"], partitaIva: "09876543210", giorniPagamento: 30 } });
  riceve("ik_live_veraverav123", "A-77", "09876543210", "Ferramenta Rossi S.r.l.", 1000);
  riceve("ik_live_veraverav123", "B-5", "05556667778", "Fornitore Nuovo Spa", 200, true);
  riceve("ik_live_veraverav123", "C-9", "01112223334", "Fornitore Guasto Srl", 10);
  ricevute.at(-1)!.guasta = true;
  let sc = await scaricaRicevute({ forza: true });
  const fa = await prisma.fatturaAcquisto.findMany({ include: { righe: true }, orderBy: { numero: "asc" } });
  verifica(sc.nuove === 2 && fa.length === 2 && fa[0].fornitoreId === ferr.id && fa[0].totale === 1220 && fa[0].righe.length === 1 && fa[0].xml?.includes("A-77"), "2 fatture entrate, la prima agganciata al fornitore esistente per P.IVA", { sc, n: fa.length });
  verifica(fa[1].fornitoreId && (await prisma.soggetto.count({ where: { partitaIva: "05556667778" } })) === 1, "fornitore nuovo creato dalla fattura (arrivata in Base64)");
  verifica(fa.every((f) => f.creatoDaNome === "SDI (Invoicetronic)"), "segnate come arrivate dallo SDI");
  const esitiDopo = await esitiRicevute();
  verifica(esitiDopo[0].stato === "ERRORE" && esitiDopo[0].messaggio?.includes("riprova"), "una non scaricabile: segnata, si riprova dopo", esitiDopo[0]);
  sc = await scaricaRicevute({ forza: true });
  verifica(sc.nuove === 1 && (await prisma.fatturaAcquisto.count()) === 3 && (await esitiRicevute())[0].stato === "NUOVA", "al giro dopo entra anche quella, senza riprendere le altre", sc);
  sc = await scaricaRicevute();
  verifica(sc.motivo === "controllato da poco", "dal controllo automatico al massimo ogni 10 minuti", sc);
  // stessa fattura già caricata a mano (es. dagli XML del cassetto fiscale): non si doppia
  riceve("ik_live_veraverav123", "A-77", "09876543210", "Ferramenta Rossi S.r.l.", 1000);
  sc = await scaricaRicevute({ forza: true });
  verifica(sc.doppie === 1 && (await prisma.fatturaAcquisto.count()) === 3, "fattura già presente: niente doppione", sc);
  verifica((await prisma.registroAmministrazione.count({ where: { azione: "RICEVUTE_SDI" } })) >= 2, "arrivi nel registro");

  console.log("5. Scollegare");
  g.__utente = ugo;
  r = await dove(togliChiaveSdi());
  verifica(r?.includes("simulatore"), "tolta la chiave: torna il simulatore", r);

  console.log(`\n${ok} verifiche superate, ${ko} fallite`);
  api.close();
  await prisma.$disconnect();
  if (ko) process.exit(1);
}
main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
