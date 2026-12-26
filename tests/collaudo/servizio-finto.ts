// Le campagne partono solo dal servizio di invio (Brevo): nei collaudi il «servizio» è lo stesso server SMTP finto della posta.
import { salvaServizio } from "../../src/lib/mail/servizio";

export async function collegaServizioFinto(porta: number) {
  await salvaServizio("crm@gruppopec.com", "chiave-di-prova", "127.0.0.1", porta);
}
