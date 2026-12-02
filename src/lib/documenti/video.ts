// Video nei Documenti (Ugo 2/12/2026: «Alessia deve caricare i video del funzionamento delle vetrate ma il sistema non li fa caricare»).
// I video pesano decine o centinaia di MB: non vanno nel database (limite 4 MB, e il traffico del database costa) ma nell'archivio
// Vercel Blob privato. Il browser li manda direttamente all'archivio; nel CRM resta il `Documento` con il percorso (`blobPath`).
export const MAX_VIDEO = 500 * 1024 * 1024; // 500 MB
export const TIPI_VIDEO = ["video/mp4", "video/quicktime", "video/webm", "video/x-m4v", "video/3gpp", "video/x-msvideo", "video/mpeg"];

/** Il video si riconosce dal tipo o, se il browser non lo dice (capita su Windows), dall'estensione. */
export function eVideo(nome: string, tipo: string): boolean {
  return /^video\//i.test(tipo) || /\.(mp4|mov|m4v|webm|3gp|avi|mpe?g)$/i.test(nome);
}

/** Tipo del video dall'estensione quando il browser non lo indica. */
export function tipoVideo(nome: string, tipo: string): string {
  if (/^video\//i.test(tipo)) return tipo.toLowerCase();
  const est = nome.toLowerCase().split(".").pop() ?? "";
  return ({ mov: "video/quicktime", m4v: "video/x-m4v", webm: "video/webm", "3gp": "video/3gpp", avi: "video/x-msvideo", mpg: "video/mpeg", mpeg: "video/mpeg" } as Record<string, string>)[est] ?? "video/mp4";
}

/** Cartella dell'archivio per i file di una scheda: il percorso caricato deve stare qui dentro. */
export function prefissoBlob(entita: string, entitaId: string): string {
  return `documenti/${entita.toLowerCase()}/${entitaId.replace(/[^\w-]/g, "")}/`;
}

/** L'archivio è attivo quando Vercel ha messo la chiave nel progetto (succede da solo collegando lo store). */
export function archivioAttivo(): boolean {
  return !!process.env.BLOB_READ_WRITE_TOKEN;
}
