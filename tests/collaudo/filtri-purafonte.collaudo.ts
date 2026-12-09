// Collaudo: cambio filtri periodico Purafonte (solo questo marchio): ciclo annuale, email al cliente a 1 mese / 15 giorni / scadenza, avviso a ordini e amministrazione, calendario, chiusura.
// DATABASE_URL=postgresql://t:t@localhost:5432/crmtest node --require ./tests/collaudo/registra.cjs --import tsx tests/collaudo/filtri-purafonte.collaudo.ts
import net from "node:net";

// ── server SMTP finto: raccoglie le email inviate ─────────────────────────
const posta: { a: string[]; dati: string }[] = [];
const smtp = net.createServer((s) => {
  let inData = false, buf = "", rcpt: string[] = [];
  s.write("220 finto\r\n");
  s.on("data", (d) => {
    buf += d.toString();
    if (inData) {
      const i = buf.indexOf("\r\n.\r\n");
      if (i < 0) return;
      posta.push({ a: rcpt, dati: buf.slice(0, i) });
      buf = buf.slice(i + 5); inData = false; rcpt = [];
      s.write("250 ok\r\n");
    }
    let j;
    while (!inData && (j = buf.indexOf("\r\n")) >= 0) {
      const riga = buf.slice(0, j); buf = buf.slice(j + 2);
      const c = riga.slice(0, 4).toUpperCase();
      if (c === "EHLO") s.write("250-finto\r\n250 AUTH PLAIN LOGIN\r\n");
      else if (c === "AUTH") s.write("235 ok\r\n");
      else if (c === "RCPT") { rcpt.push(riga.match(/<(.+)>/)?.[1] ?? ""); s.write("250 ok\r\n"); }
      else if (c === "DATA") { inData = true; s.write("354 vai\r\n"); }
      else if (c === "QUIT") { s.write("221 ciao\r\n"); s.end(); }
      else s.write("250 ok\r\n");
    }
  });
});


import { prisma } from "../../src/lib/prisma";
import { avviaCicloFiltri, controllaCambioFiltri, completaCambioFiltri, dopoInterventoRisolto, fissaCambioFiltri } from "../../src/lib/purafonte/filtri-server";
import { fissaCambioFiltriAction, cambiaScadenzaFiltriAction, cambioFiltriFatto, aggiungiCicloFiltriAction, annullaCambioFiltri } from "../../src/app/filtri-actions";
import { completaPosa, confermaFotoAmbiente, cambiaMarchioCommessa } from "../../src/app/commesse-actions";
import { avviaRilievoSePronto } from "../../src/app/flusso-actions";
import { chiaveGiorno } from "../../src/lib/calendario/tempo";

if (!process.env.DATABASE_URL?.includes("localhost")) throw new Error("Solo su database locale di prova!");
let ok = 0, ko = 0;
const verifica = (cond: unknown, nome: string, info?: unknown) => { if (cond) { ok++; console.log("  ✓", nome); } else { ko++; console.log("  ✗", nome, info ?? ""); } };
const g = globalThis as { __utente?: unknown };
const redirectA = async (p: Promise<unknown>) => { try { await p; return null; } catch (e) { const d = (e as { digest?: string }).digest ?? String(e); if (!d.includes("NEXT_REDIRECT")) throw e; return decodeURIComponent(d).replace(/\+/g, " "); } };
const modulo = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };
const leggibile = (s: string) => s.replace(/=\r?\n/g, "").replace(/=([0-9A-F]{2})/g, (_t, h) => String.fromCharCode(parseInt(h, 16)));
// ore di Roma d'inverno = UTC + 1
const roma = (iso: string) => new Date(iso + ":00+01:00");

async function main() {
  await new Promise<void>((r) => smtp.listen(2534, r));
  Object.assign(process.env, { SMTP_HOST: "127.0.0.1", SMTP_PORT: "2534", SMTP_USER: "crm@gruppopec.com", SMTP_PASS: "x" });
  await prisma.$executeRawUnsafe('TRUNCATE "CambioFiltri","Assistenza","PosaFoto","Posa","FaseCommessa","TaskPratica","CommessaEvento","Commessa","RigaPreventivo","Preventivo","Cliente","Brand","Configurazione","FlussoFase","Utente" CASCADE');
  const ugo = await prisma.utente.create({ data: { nome: "Ugo Perottino", email: "ugo@x.it", username: "ugo", ruolo: "AMMINISTRATORE" } });
  const laura = await prisma.utente.create({ data: { nome: "Laura Pinto", email: "laura@x.it", username: "laura", ruolo: "TECNICO", ufficio: "ORDINI" } });
  const debora = await prisma.utente.create({ data: { nome: "Debora Rossi", email: "debora@x.it", username: "debora", ruolo: "AMMINISTRATIVO", ufficio: "AMMINISTRAZIONE" } });
  const tecnico = await prisma.utente.create({ data: { nome: "Luca Posatore", email: "luca@x.it", username: "luca", ruolo: "POSATORE" } });
  const pc = await prisma.brand.create({ data: { nome: "P&C" } });
  const pura = await prisma.brand.create({ data: { nome: "Purafonte" } });
  let n = 0;
  const pratica = async (brandId: string, nome: string, email: string | null, stato = "POSA") => {
    const c = await prisma.cliente.create({ data: { nome, brandId, email, telefono: "333 1112233" } });
    const p = await prisma.preventivo.create({ data: { clienteId: c.id, brandId, commercialeId: ugo.id, stato: "ACCETTATO" } });
    return prisma.commessa.create({ data: { numero: ++n, anno: 2026, preventivoId: p.id, clienteId: c.id, brandId, stato } });
  };
  const testi = () => posta.map((m) => ({ a: m.a, t: leggibile(m.dati) }));
  const mailA = (indirizzo: string) => testi().filter((m) => m.a.includes(indirizzo));

  console.log("1. Solo Purafonte");
  const rossi = await pratica(pura.id, "Mario Rossi", "mario@cliente.it");
  const serr = await pratica(pc.id, "Anna Serramenti", "anna@cliente.it");
  verifica(!(await avviaCicloFiltri(serr.id)), "una pratica P&C non ha il cambio filtri");
  verifica((await prisma.cambioFiltri.count({ where: { commessaId: serr.id } })) === 0, "nessun giro creato per P&C");
  verifica(await avviaCicloFiltri(rossi.id, { base: "2026-12-05" }), "una pratica Purafonte parte");
  verifica(!(await avviaCicloFiltri(rossi.id, { base: "2026-12-05" })), "una sola volta per pratica");
  const c1 = await prisma.cambioFiltri.findFirst({ where: { commessaId: rossi.id } });
  verifica(c1 && chiaveGiorno(c1.scadenza) === "2027-12-05" && c1.numero === 1 && c1.stato === "IN_ATTESA", "scadenza dopo 12 mesi", c1);

  console.log("2. Gli avvisi, giorno per giorno");
  let e = await controllaCambioFiltri(roma("2026-12-06T10:00"));
  verifica(e.cicliControllati === 0 && posta.length === 0, "troppo presto: niente");
  e = await controllaCambioFiltri(roma("2027-11-04T10:00"));
  verifica(posta.length === 0, "il 4 novembre 2027 niente");
  e = await controllaCambioFiltri(roma("2027-11-05T07:00"));
  verifica(posta.length === 0, "prima delle 8 di Roma non parte nulla");
  e = await controllaCambioFiltri(roma("2027-11-05T10:00"));
  verifica(e.mailCliente === 1 && e.avvisiUfficio === 1 && mailA("mario@cliente.it").length === 1, "5 novembre: primo avviso al cliente e, insieme, a ufficio ordini e amministrazione", e);
  const m1 = mailA("mario@cliente.it")[0]?.t ?? "";
  verifica(/Gentile Mario Rossi/.test(m1) && /tra circa un mese/.test(m1) && /5 dicembre 2027/.test(m1) && /011 016 3002/.test(m1) && /^From: .*info@purafonte\.com/m.test(mailA("mario@cliente.it")[0]?.t ?? "") && /Purafonte/.test(m1), "testo: cliente, un mese, data e numero ufficio", m1.slice(0, 400));
  await controllaCambioFiltri(roma("2027-11-05T11:00"));
  verifica(mailA("mario@cliente.it").length === 1, "lo stesso giorno non si manda due volte");
  await controllaCambioFiltri(roma("2027-11-19T10:00"));
  verifica(mailA("mario@cliente.it").length === 1 && (await prisma.taskPratica.count()) === 2, "il 19 novembre niente di nuovo");
  e = await controllaCambioFiltri(roma("2027-11-20T10:00"));
  verifica(e.mailCliente === 1 && e.avvisiUfficio === 0 && mailA("mario@cliente.it").length === 2, "20 novembre: secondo avviso al cliente (l'ufficio è già stato avvisato)", e);
  verifica(/15 giorni/.test(mailA("mario@cliente.it")[1]?.t ?? ""), "il secondo parla di 15 giorni");
  const tasks = await prisma.taskPratica.findMany({ where: { commessaId: rossi.id } });
  verifica(tasks.length === 2 && tasks.some((t) => t.ufficio === "ORDINI" && t.assegnatoNome === "Laura Pinto") && tasks.some((t) => t.ufficio === "AMMINISTRAZIONE" && t.assegnatoNome === "Debora Rossi"), "task a Laura (ordini) e a Debora (amministrazione)", tasks.map((t) => [t.ufficio, t.assegnatoNome]));
  verifica(tasks.every((t) => t.titolo.includes("Mario Rossi") && (t.descrizione ?? "").includes("333 1112233") && (t.descrizione ?? "").includes("/assistenza/filtri")), "il task ha cliente, telefono e link");
  verifica(mailA("laura@x.it").length === 1 && mailA("debora@x.it").length === 1, "email interna a Laura e a Debora");
  await controllaCambioFiltri(roma("2027-11-20T15:00"));
  verifica((await prisma.taskPratica.count()) === 2 && posta.length === 4, "avviso interno una volta sola");
  e = await controllaCambioFiltri(roma("2027-12-05T09:00"));
  verifica(e.mailCliente === 1 && /oggi/.test(mailA("mario@cliente.it")[2]?.t ?? ""), "giorno della scadenza: terzo avviso");
  await controllaCambioFiltri(roma("2027-12-06T09:00"));
  verifica(mailA("mario@cliente.it").length === 3, "dopo la scadenza nessun altro avviso");

  console.log("3. Cliente senza email, controllo fermo");
  const verdi = await pratica(pura.id, "Gino Verdi", null);
  await avviaCicloFiltri(verdi.id, { base: "2026-12-10" });
  const prima = posta.length;
  e = await controllaCambioFiltri(roma("2027-11-25T10:00"));
  verifica(e.saltati === 1 && e.mailCliente === 1 && e.avvisiUfficio === 1, "ciclo nato tardi: parte solo l'ultimo avviso dovuto", e);
  verifica(posta.slice(prima).every((m) => !m.a.includes("gino")), "senza email del cliente non parte nulla (ma il lavoro non si ferma)");
  verifica((await prisma.commessaEvento.count({ where: { commessaId: verdi.id, testo: { contains: "non inviata" } } })) === 1, "nella pratica resta scritto che la mail non è partita");

  console.log("4. Fissare il cambio: nel calendario, stop alle mail");
  const bianchi = await pratica(pura.id, "Rita Bianchi", "rita@cliente.it");
  await avviaCicloFiltri(bianchi.id, { base: "2026-12-12" });
  const cb = (await prisma.cambioFiltri.findFirst({ where: { commessaId: bianchi.id } }))!;
  await controllaCambioFiltri(roma("2027-11-12T10:00"));
  verifica(mailA("rita@cliente.it").length === 1, "primo avviso a Rita");
  g.__utente = laura;
  const r = await redirectA(fissaCambioFiltriAction(modulo({ id: cb.id, dataIntervento: "2027-12-03T09:30", incaricatoId: tecnico.id })));
  const dopo = await prisma.cambioFiltri.findUnique({ where: { id: cb.id } });
  const ass = dopo?.assistenzaId ? await prisma.assistenza.findUnique({ where: { id: dopo.assistenzaId } }) : null;
  verifica(r?.includes("ok=") && dopo?.stato === "FISSATO" && ass?.tipo === "MANUTENZIONE" && ass.assegnatoNome === "Luca Posatore" && ass.stato === "PROGRAMMATA", "fissato: intervento di manutenzione con il tecnico", { r, dopo, ass });
  verifica(ass?.dataIntervento?.toISOString() === "2027-12-03T08:30:00.000Z", "alle 9:30 di Roma", ass?.dataIntervento);
  verifica(mailA("luca@x.it").length >= 1, "l'invito del calendario arriva al tecnico", posta.map((m) => m.a));
  await controllaCambioFiltri(roma("2027-11-27T10:00"));
  await controllaCambioFiltri(roma("2027-12-12T10:00"));
  verifica(mailA("rita@cliente.it").length === 1, "fissato: il cliente non riceve altri avvisi");
  console.log("5. Intervento risolto = cambio fatto, riparte l'anno dopo");
  await dopoInterventoRisolto(ass!.id, "Luca Posatore");
  const cicliB = await prisma.cambioFiltri.findMany({ where: { commessaId: bianchi.id }, orderBy: { numero: "asc" } });
  verifica(cicliB.length === 2 && cicliB[0].stato === "FATTO" && cicliB[1].numero === 2 && cicliB[1].stato === "IN_ATTESA" && chiaveGiorno(cicliB[1].scadenza) === chiaveGiorno(new Date(new Date().getFullYear() + 1 + "-" + chiaveGiorno(new Date()).slice(5) + "T12:00:00Z")), "il cambio 1 è fatto, il 2 è fra un anno da oggi", cicliB.map((x) => [x.numero, x.stato, x.scadenza]));
  verifica(!(await completaCambioFiltri(cb.id, "x")), "un cambio già fatto non si rifà");

  console.log("6. Cambio fatto a mano, aggiungere un cliente esistente, fermare");
  g.__utente = ugo;
  await redirectA(cambioFiltriFatto(modulo({ id: cicliB[1].id, giorno: "2028-01-10" })));
  const c3 = await prisma.cambioFiltri.findFirst({ where: { commessaId: bianchi.id, numero: 3 } });
  verifica(c3 && chiaveGiorno(c3.scadenza) === "2029-01-10", "«Cambio fatto» il 10/1/2028 → prossimo 10/1/2029", c3);
  const vecchio = await pratica(pura.id, "Pino Vecchio", "pino@cliente.it", "CHIUSA");
  const r2 = await redirectA(aggiungiCicloFiltriAction(modulo({ commessaId: vecchio.id, base: "2026-03-01" })));
  verifica(r2?.includes("ok=") && chiaveGiorno((await prisma.cambioFiltri.findFirst({ where: { commessaId: vecchio.id } }))!.scadenza) === "2027-03-01", "cliente già installato: avvio da una data");
  const r3 = await redirectA(aggiungiCicloFiltriAction(modulo({ commessaId: serr.id, base: "2026-03-01" })));
  verifica(r3?.includes("err=") && (await prisma.cambioFiltri.count({ where: { commessaId: serr.id } })) === 0, "per P&C il pulsante rifiuta", r3);
  const cv = (await prisma.cambioFiltri.findFirst({ where: { commessaId: vecchio.id } }))!;
  await redirectA(annullaCambioFiltri(modulo({ id: cv.id, motivo: "depuratore rimosso" })));
  verifica((await prisma.cambioFiltri.findUnique({ where: { id: cv.id } }))?.stato === "ANNULLATO", "«Non serve più» ferma il giro");
  const pr = posta.length;
  await controllaCambioFiltri(roma("2027-02-25T10:00"));
  verifica(posta.length === pr, "e non partono più avvisi");

  console.log("7. Fine posa Purafonte avvia il giro da solo");
  const nuovo = await pratica(pura.id, "Elena Nuova", "elena@cliente.it", "POSA");
  const posa = await prisma.posa.create({ data: { commessaId: nuovo.id, stato: "IN_CORSO", dataInizio: new Date() } as never });
  g.__utente = ugo;
  await redirectA(completaPosa(modulo({ posaId: posa.id, esitoPosa: "COMPLETA" })));
  const cn = await prisma.cambioFiltri.findFirst({ where: { commessaId: nuovo.id } });
  verifica(cn && cn.numero === 1 && chiaveGiorno(cn.scadenza) === chiaveGiorno(new Date(new Date().getFullYear() + 1 + "-" + chiaveGiorno(new Date()).slice(5) + "T12:00:00Z")), "a posa finita parte il giro con scadenza fra un anno", cn);
  const nuovoPc = await pratica(pc.id, "Carlo Serramenti", "carlo@cliente.it", "POSA");
  const posa2 = await prisma.posa.create({ data: { commessaId: nuovoPc.id, stato: "IN_CORSO", dataInizio: new Date() } as never });
  await redirectA(completaPosa(modulo({ posaId: posa2.id, esitoPosa: "COMPLETA" })));
  verifica((await prisma.cambioFiltri.count({ where: { commessaId: nuovoPc.id } })) === 0, "a posa finita di P&C non parte niente");

  console.log("8. Purafonte senza rilievo: foto dell'ambiente al posto del rilievo");
  g.__utente = ugo;
  const pf = await pratica(pura.id, "Sara Acqua", "sara@cliente.it", "IN_ATTESA_ACCONTO");
  const pcx = await pratica(pc.id, "Tina Infissi", "tina@cliente.it", "IN_ATTESA_ACCONTO");
  for (const x of [pf, pcx]) await prisma.commessa.update({ where: { id: x.id }, data: { progettoCreatoIl: new Date(), accontoIncassato: true, accontoIncassatoIl: new Date(), totaleVendita: 1000, accontoImporto: 500 } });
  const sogliaOk = await avviaRilievoSePronto(pf.id);
  const tf = await prisma.taskPratica.findMany({ where: { commessaId: pf.id } });
  verifica(sogliaOk && tf.length === 1 && tf[0].faseChiave === "FOTO_AMBIENTE" && tf[0].ufficio === "COMMERCIALE", "Purafonte: parte il task «foto dell'ambiente» al commerciale, non il rilievo", tf.map((t) => [t.faseChiave, t.ufficio]));
  await avviaRilievoSePronto(pcx.id);
  const tp = await prisma.taskPratica.findMany({ where: { commessaId: pcx.id } });
  verifica(tp.length === 1 && tp[0].faseChiave === "RILIEVO_APP", "P&C: parte il rilievo come prima", tp.map((t) => t.faseChiave));
  let r8 = await redirectA(confermaFotoAmbiente(modulo({ commessaId: pf.id })));
  verifica(r8?.includes("avvisoRilievo") && !(await prisma.commessa.findUnique({ where: { id: pf.id } }))?.fotoAmbienteIl, "senza foto non si conferma", r8);
  await prisma.documento.create({ data: { entita: "COMMESSA", entitaId: pf.id, cartella: "Foto ambiente", nome: "cucina.jpg", mime: "image/jpeg", dimensione: 4, contenuto: Buffer.from("foto") } });
  r8 = await redirectA(confermaFotoAmbiente(modulo({ commessaId: pf.id })));
  const dopoFoto = await prisma.commessa.findUnique({ where: { id: pf.id } });
  const task8 = await prisma.taskPratica.findMany({ where: { commessaId: pf.id }, orderBy: { createdAt: "asc" } });
  verifica(r8?.includes("fatto") && dopoFoto?.fotoAmbienteIl && dopoFoto.stato === "ORDINI", "con le foto si conferma e la pratica passa agli ordini", { r8, stato: dopoFoto?.stato });
  verifica(task8.find((t) => t.faseChiave === "FOTO_AMBIENTE")?.completatoIl && task8.some((t) => t.faseChiave === "ORDINI" && t.ufficio === "ORDINI"), "il task foto si chiude e parte quello dell'ufficio ordini", task8.map((t) => [t.faseChiave, !!t.completatoIl]));
  await prisma.documento.create({ data: { entita: "COMMESSA", entitaId: pcx.id, cartella: "Foto ambiente", nome: "x.jpg", mime: "image/jpeg", dimensione: 1, contenuto: Buffer.from("x") } });
  r8 = await redirectA(confermaFotoAmbiente(modulo({ commessaId: pcx.id })));
  verifica(r8?.includes("avvisoRilievo") && !(await prisma.commessa.findUnique({ where: { id: pcx.id } }))?.fotoAmbienteIl, "per P&C il pulsante foto è rifiutato", r8);

  // 9. pratica importata come P&C con posa già chiusa: cambiando il marchio in Purafonte parte da sola la scadenza dei filtri
  const gio = await pratica(pc.id, "Stefano Giorgini", "giorgini@cliente.it", "LAVORI_ESEGUITI");
  const fine = new Date(Date.now() - 3 * 86400000);
  await prisma.posa.create({ data: { commessaId: gio.id, dataInizio: fine, stato: "COMPLETATA", completataIl: fine } as never });
  await cambiaMarchioCommessa(modulo({ id: gio.id, brandId: pura.id }));
  const dopoMarchio = await prisma.commessa.findUnique({ where: { id: gio.id }, include: { brand: true, cambiFiltri: true } });
  verifica(dopoMarchio?.brand.nome === "Purafonte" && dopoMarchio.cambiFiltri.length === 1 && chiaveGiorno(dopoMarchio.cambiFiltri[0].dataBase) === chiaveGiorno(fine), "cambiando il marchio in Purafonte a posa chiusa parte il giro dei filtri dalla data del fine lavori", dopoMarchio?.cambiFiltri);
  await cambiaMarchioCommessa(modulo({ id: gio.id, brandId: pura.id }));
  verifica((await prisma.cambioFiltri.count({ where: { commessaId: gio.id } })) === 1, "ripetendo il cambio non si crea un secondo giro");

  console.log("10. Fine lavori nel passato (pratica importata): data scelta e scadenza modificabile");
  const imp = await pratica(pura.id, "Flavia Corsaro", "flavia@cliente.it", "POSA");
  const posaImp = await prisma.posa.create({ data: { commessaId: imp.id, stato: "IN_CORSO", dataInizio: new Date() } as never });
  await redirectA(completaPosa(modulo({ posaId: posaImp.id, esitoPosa: "COMPLETA", dataFineLavori: "2026-07-10", scadenzaFiltri: "2027-07-10" })));
  const ci = await prisma.cambioFiltri.findFirst({ where: { commessaId: imp.id } });
  const pi = await prisma.posa.findUnique({ where: { id: posaImp.id } });
  verifica(pi?.completataIl && chiaveGiorno(pi.completataIl) === "2026-07-10", "la fine lavori è quella scelta, non oggi", pi?.completataIl);
  verifica(ci && chiaveGiorno(ci.dataBase) === "2026-07-10" && chiaveGiorno(ci.scadenza) === "2027-07-10", "il giro parte dalla data scelta con scadenza a un anno", ci);
  const imp2 = await pratica(pura.id, "Rodrigo De Camargo", "rod@cliente.it", "POSA");
  const posaImp2 = await prisma.posa.create({ data: { commessaId: imp2.id, stato: "IN_CORSO", dataInizio: new Date() } as never });
  await redirectA(completaPosa(modulo({ posaId: posaImp2.id, esitoPosa: "COMPLETA", dataFineLavori: "2026-08-31", scadenzaFiltri: "2027-06-30" })));
  const ci2 = await prisma.cambioFiltri.findFirst({ where: { commessaId: imp2.id } });
  verifica(ci2 && chiaveGiorno(ci2.scadenza) === "2027-06-30", "la scadenza si può spostare a una data precedente", ci2);
  const posaFut = await prisma.posa.create({ data: { commessaId: (await pratica(pura.id, "Data Futura", "f@cliente.it", "POSA")).id, stato: "IN_CORSO", dataInizio: new Date() } as never });
  await redirectA(completaPosa(modulo({ posaId: posaFut.id, esitoPosa: "COMPLETA", dataFineLavori: "2099-01-01" })));
  const pf2 = await prisma.posa.findUnique({ where: { id: posaFut.id } });
  verifica(pf2?.completataIl && chiaveGiorno(pf2.completataIl) === chiaveGiorno(new Date()), "una data di fine lavori nel futuro è ignorata");
  await redirectA(cambiaScadenzaFiltriAction(modulo({ id: ci!.id, scadenza: "2027-05-15" })));
  const ci3 = await prisma.cambioFiltri.findUnique({ where: { id: ci!.id } });
  verifica(ci3 && chiaveGiorno(ci3.scadenza) === "2027-05-15", "«Cambia la data» sposta la scadenza di un cambio già avviato", ci3);

  console.log(`\n${ok} verifiche riuscite, ${ko} fallite`);
}
main().catch((e) => { console.error(e); ko++; }).finally(async () => { smtp.close(); await prisma.$disconnect(); process.exit(ko ? 1 : 0); });
