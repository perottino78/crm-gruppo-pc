// Misure di un pannello del catalogo per Solaris Studio (puro, testato in tests/solaris/pannelli.test.ts).
// Lo Studio posa i pannelli sulla falda in metri: larghezza «w» e altezza «h». Si prendono da misureJson (w/h in metri)
// o, se mancano, dalla scheda («dim»: «2095 × 1039 × 30 mm», il lato lungo è l'altezza); altrimenti le misure tipiche 1,134 × 1,762 m.

export const MISURE_TIPICHE = { w: 1.134, h: 1.762 };

const metri = (v: unknown) => (typeof v === "number" && v > 0.3 && v < 4 ? v : null);

export function misurePannello(misureJson: unknown): { w: number; h: number } {
  const m = (misureJson ?? {}) as { w?: unknown; h?: unknown; specs?: { dim?: unknown } };
  const w = metri(m.w), h = metri(m.h);
  if (w && h) return { w, h };
  const dim = typeof m.specs?.dim === "string" ? m.specs.dim : "";
  const numeri = (dim.match(/\d+(?:[.,]\d+)?/g) ?? []).map((x) => Number(x.replace(",", "."))).filter((x) => x > 300 && x < 4000);
  if (numeri.length >= 2) {
    const [a, b] = numeri;
    return { w: Math.min(a, b) / 1000, h: Math.max(a, b) / 1000 };
  }
  return { ...MISURE_TIPICHE };
}
