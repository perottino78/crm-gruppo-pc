// Collaudo: invii di campagna rimasti «in corso» per un controllo interrotto ripartono da soli (server SMTP finto).
// DATABASE_URL=postgresql://t:t@localhost:5432/crmtest node --require ./tests/collaudo/registra.cjs --import tsx tests/collaudo/campagne-ripresa.collaudo.ts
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
import { eseguiCampagne } from "../../src/lib/campagne/motore";
import { collegaServizioFinto } from "./servizio-finto";

if (!process.env.DATABASE_URL?.includes("localhost")) throw new Error("Solo su database locale di prova!");
let ok = 0, ko = 0;
const verifica = (cond: unknown, nome: string, info?: unknown) => { if (cond) { ok++; console.log("  ✓", nome); } else { ko++; console.log("  ✗", nome, info ?? ""); } };

async function main() {
  await new Promise<void>((r) => smtp.listen(2534, r));
  Object.assign(process.env, { SMTP_HOST: "127.0.0.1", SMTP_PORT: "2534", SMTP_USER: "crm@gruppopec.com", SMTP_PASS: "x" });
  await prisma.$executeRawUnsafe('TRUNCATE "CampagnaInvio","Campagna","Lead","Cliente","Configurazione","Utente","Brand" CASCADE');
  await collegaServizioFinto(2534);
  const b = await prisma.brand.create({ data: { nome: "P&C" } });
  const cl = await Promise.all([1, 2, 3, 4].map((i) => prisma.cliente.create({ data: { nome: `Cliente ${i}`, email: `c${i}@esempio.it`, brandId: b.id } })));
  const c = await prisma.campagna.create({ data: { nome: "Pergole", oggetto: "Ciao {nome}", testo: "Ciao {nome},\n\nproposta.\n\nGruppo P&C", marchi: ["P&C"], stato: "IN_INVIO" } });
  const adesso = new Date();
  const fa = (min: number) => new Date(adesso.getTime() - min * 60_000);
  // 1: preso 30 minuti fa da un controllo interrotto (e prima dello schema nuovo, senza presoIl); 2: preso 20 minuti fa;
  // 3: preso ora da un controllo ancora in corso (non va toccato); 4: interrotto per la terza volta
  await prisma.campagnaInvio.create({ data: { campagnaId: c.id, clienteId: cl[0].id, email: cl[0].email!, stato: "IN_CORSO", tentativi: 1 } });
  await prisma.campagnaInvio.create({ data: { campagnaId: c.id, clienteId: cl[1].id, email: cl[1].email!, stato: "IN_CORSO", tentativi: 1, presoIl: fa(20) } });
  await prisma.campagnaInvio.create({ data: { campagnaId: c.id, clienteId: cl[2].id, email: cl[2].email!, stato: "IN_CORSO", tentativi: 1, presoIl: fa(2) } });
  await prisma.campagnaInvio.create({ data: { campagnaId: c.id, clienteId: cl[3].id, email: cl[3].email!, stato: "IN_CORSO", tentativi: 3, presoIl: fa(30) } });

  const r = await eseguiCampagne();
  const stati = Object.fromEntries((await prisma.campagnaInvio.findMany({ where: { campagnaId: c.id } })).map((x) => [x.email, x]));
  verifica(r.ripresi === 2 && r.inviate === 2, "i due bloccati da più di 10 minuti tornano in coda e partono", r);
  verifica(stati["c1@esempio.it"].stato === "INVIATA" && stati["c2@esempio.it"].stato === "INVIATA" && posta.length === 2, "arrivano le email", posta.map((p) => p.a));
  verifica(stati["c3@esempio.it"].stato === "IN_CORSO", "quello preso da un controllo ancora in corso non si tocca (niente doppioni)");
  verifica(stati["c4@esempio.it"].stato === "FALLITA" && stati["c4@esempio.it"].motivo === "invio interrotto più volte", "dopo 3 interruzioni resta «non inviato»");
  verifica(stati["c1@esempio.it"].presoIl, "quando un invio viene preso si segna l'ora");
  verifica((await prisma.campagna.findUnique({ where: { id: c.id } }))?.stato === "IN_INVIO", "la campagna resta in invio finché c'è qualcosa in corso");
  await prisma.campagnaInvio.update({ where: { id: stati["c3@esempio.it"].id }, data: { presoIl: fa(15) } });
  const r2 = await eseguiCampagne();
  verifica(r2.inviate === 1 && (await prisma.campagna.findUnique({ where: { id: c.id } }))?.stato === "INVIATA", "al controllo dopo parte anche l'ultimo e la campagna risulta inviata", r2);

  // limite giornaliero (Ugo 30/11/2026): 5 in coda, tetto di 2 al giorno → ne parte solo 2 oggi, la campagna resta in invio
  posta.length = 0;
  await prisma.$executeRawUnsafe('TRUNCATE "CampagnaInvio","Campagna" CASCADE');
  const c2 = await prisma.campagna.create({ data: { nome: "Limite", oggetto: "Ciao", testo: "Ciao", marchi: ["P&C"], stato: "IN_INVIO" } });
  for (let i = 0; i < 4; i++) await prisma.campagnaInvio.create({ data: { campagnaId: c2.id, clienteId: cl[i].id, email: cl[i].email!, stato: "IN_ATTESA" } });
  await prisma.configurazione.upsert({ where: { chiave: "campagne_limite_giorno" }, update: { valore: "2" }, create: { chiave: "campagne_limite_giorno", valore: "2" } });
  const r3 = await eseguiCampagne();
  verifica(r3.inviate === 2 && posta.length === 2, "con il limite di 2 al giorno ne partono solo 2", r3);
  verifica((await prisma.campagna.findUnique({ where: { id: c2.id } }))?.stato === "IN_INVIO", "la campagna resta in invio: riprende domani");
  const r4 = await eseguiCampagne();
  verifica(r4.inviate === 0, "un altro controllo lo stesso giorno non manda altro", r4);
  await prisma.campagnaInvio.updateMany({ where: { stato: "INVIATA" }, data: { inviataIl: new Date(Date.now() - 36 * 3600_000) } });
  const r5 = await eseguiCampagne();
  verifica(r5.inviate === 2, "il giorno dopo ne partono altri 2", r5);

  // ora di inizio 19:30 (Roma): alle 19:29 non parte nulla, alle 19:31 partono 2 (limite 2)
  await prisma.campagnaInvio.updateMany({ where: { stato: "INVIATA" }, data: { inviataIl: new Date(Date.now() - 72 * 3600_000) } });
  await prisma.configurazione.upsert({ where: { chiave: "campagne_ora_invio" }, update: { valore: "19:30" }, create: { chiave: "campagne_ora_invio", valore: "19:30" } });
  const giorno = new Date(Date.now() + 24 * 3600_000).toISOString().slice(0, 10);
  const r6 = await eseguiCampagne({ adesso: () => new Date(`${giorno}T19:29:00+01:00`) });
  verifica(r6.inviate === 0, "alle 19:29 non parte niente", r6);
  const r7 = await eseguiCampagne({ adesso: () => new Date(`${giorno}T19:31:00+01:00`) });
  verifica(r7.inviate <= 2, "alle 19:31 partono (al massimo il limite)", r7);

  // coda fra campagne (Ugo 16/12/2026): B aspetta A; quando A ha finito B si prepara da sola e manda ogni giorno fino al tetto
  posta.length = 0;
  await prisma.$executeRawUnsafe('TRUNCATE "CampagnaInvio","Campagna","Configurazione" CASCADE');
  await collegaServizioFinto(2534);
  await prisma.configurazione.create({ data: { chiave: "campagne_limite_giorno", valore: "2" } });
  const A = await prisma.campagna.create({ data: { nome: "A", oggetto: "A {nome}", testo: "Ciao {nome}", marchi: ["P&C"], stato: "IN_INVIO" } });
  const B = await prisma.campagna.create({ data: { nome: "B", oggetto: "B {nome}", testo: "Ciao {nome}", marchi: ["P&C"], stato: "IN_CODA", dopoCampagnaId: A.id } });
  const C = await prisma.campagna.create({ data: { nome: "C", oggetto: "C {nome}", testo: "Ciao {nome}", marchi: ["P&C"], stato: "IN_CODA", dopoCampagnaId: B.id } });
  for (let i = 0; i < 3; i++) await prisma.campagnaInvio.create({ data: { campagnaId: A.id, clienteId: cl[i].id, email: cl[i].email!, stato: "IN_ATTESA" } });
  const q1 = await eseguiCampagne();
  verifica(q1.inviate === 2 && (await prisma.campagna.findUnique({ where: { id: B.id } }))?.stato === "IN_CODA", "A manda 2 (tetto) e B aspetta ancora", q1);
  // giorno dopo: A manda l'ultima, finisce, B si prepara subito (parte con il limite del giorno: ne restava 1 sotto il tetto)
  await prisma.campagnaInvio.updateMany({ where: { stato: "INVIATA" }, data: { inviataIl: new Date(Date.now() - 36 * 3600_000) } });
  const q2 = await eseguiCampagne();
  const statoB = await prisma.campagna.findUnique({ where: { id: B.id } });
  verifica((await prisma.campagna.findUnique({ where: { id: A.id } }))?.stato === "INVIATA" && statoB?.stato === "IN_INVIO" && q2.partite === 1, "finita A, B parte da sola", { q2, statoB });
  verifica(statoB?.dopoCampagnaId === null && (await prisma.campagnaInvio.count({ where: { campagnaId: B.id } })) === 4, "B ha i suoi 4 destinatari in coda");
  verifica((await prisma.campagna.findUnique({ where: { id: C.id } }))?.stato === "IN_CODA", "C aspetta ancora B");
  // campagna davanti eliminata: quella in coda non resta ferma
  await prisma.campagna.delete({ where: { id: B.id } });
  const q3 = await eseguiCampagne();
  verifica((await prisma.campagna.findUnique({ where: { id: C.id } }))?.stato !== "IN_CODA" && q3.partite === 1, "se la campagna davanti non c'è più, parte", q3);

  console.log(`\n${ok} verifiche riuscite, ${ko} fallite`);
}
main().catch((e) => { console.error(e); ko++; }).finally(async () => { smtp.close(); await prisma.$disconnect(); process.exit(ko ? 1 : 0); });
