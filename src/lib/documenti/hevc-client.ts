// Sul browser: converte un video in HEVC (H.265, MP4) prima di caricarlo nell'archivio, con le funzioni video del dispositivo
// (WebCodecs, tramite mediabunny). Ritorna `null` quando conviene caricare l'originale: dispositivo che non sa codificare in HEVC,
// video già leggero in HEVC, conversione non riuscita o risultato non più piccolo. Non lancia mai errori.
import { convieneConvertito, daConvertire, misuraHevc, nomeHevc } from "./video";

export async function convertiInHevc(file: File, onPct?: (pct: number) => void): Promise<File | null> {
  if (typeof window === "undefined" || typeof VideoEncoder === "undefined") return null;
  try {
    const { ALL_FORMATS, BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output, QUALITY_MEDIUM, canEncodeVideo } = await import("mediabunny");
    const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
    const traccia = await input.getPrimaryVideoTrack();
    if (!traccia) return null;
    const [codec, w, h] = await Promise.all([traccia.getCodec(), traccia.getDisplayWidth(), traccia.getDisplayHeight()]);
    if (!daConvertire(codec, w, h)) return null;
    const m = misuraHevc(w, h);
    if (!(await canEncodeVideo("hevc", { width: m.larghezza, height: m.altezza, quality: QUALITY_MEDIUM }))) return null;
    const target = new BufferTarget();
    // fastStart: l'indice del video va all'inizio del file, così si può guardare in streaming e far scorrere
    const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target });
    const conv = await Conversion.init({
      input, output,
      video: { codec: "hevc", width: m.larghezza, height: m.altezza, fit: "contain", quality: QUALITY_MEDIUM, forceTranscode: true },
      audio: { codec: "aac" },
    });
    if (!conv.isValid) return null;
    conv.onProgress = (p) => onPct?.(Math.round(p * 100));
    await conv.execute();
    if (!target.buffer || !convieneConvertito(file.size, target.buffer.byteLength)) return null;
    return new File([target.buffer], nomeHevc(file.name), { type: "video/mp4" });
  } catch (e) {
    console.error("convertiInHevc", e);
    return null;
  }
}
