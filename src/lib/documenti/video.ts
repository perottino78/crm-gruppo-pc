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

// Video convertiti in HEVC (H.265) nel browser prima del caricamento (Ugo 2/12/2026: «tutti i video devono essere trasformati
// per essere leggeri in HEVC»): pesano circa la metà e il lato lungo si riduce a 1920 px (Full HD), che basta per vederli.
// Se il dispositivo non sa codificare in HEVC o la conversione non riesce, parte il video originale.
export const LATO_MAX_VIDEO = 1920;

/** Misure in uscita: lato lungo al massimo 1920 px, proporzioni uguali, numeri pari (l'HEVC li vuole pari). */
export function misuraHevc(larghezza: number, altezza: number): { larghezza: number; altezza: number } {
  const k = Math.min(1, LATO_MAX_VIDEO / Math.max(larghezza, altezza, 1));
  const pari = (n: number) => Math.max(2, Math.round((n * k) / 2) * 2);
  return { larghezza: pari(larghezza), altezza: pari(altezza) };
}

/** Un video già in HEVC e non più grande del Full HD (es. quelli dell'iPhone in 1080p) parte così com'è. */
export function daConvertire(codec: string | null, larghezza: number, altezza: number): boolean {
  return !(codec === "hevc" && Math.max(larghezza, altezza) <= LATO_MAX_VIDEO);
}

/** Si tiene il convertito solo se pesa almeno il 5% in meno dell'originale. */
export function convieneConvertito(byteOriginale: number, byteConvertito: number): boolean {
  return byteConvertito > 0 && byteConvertito < byteOriginale * 0.95;
}

/** Nome del file convertito: stessa base, estensione .mp4. */
export function nomeHevc(nome: string): string {
  return (nome.replace(/\.[^.]+$/, "") || "video") + ".mp4";
}
