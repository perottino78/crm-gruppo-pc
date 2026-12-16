// Righe degli ordini BConsole di una pratica (Ugo 16/12/2026: pratica C2026-046 «ho importato da BConsole ma non ho tutte le vetrate»:
// la pratica era nata dal progetto BConsole e aveva una riga sola, mentre l'ordine 338/2026 ne ha una decina).

export type RigaBC = { dsc?: string; qta?: number | null; imponibile?: number | null };
export type OrdineBCRighe = { numero: string; imponibile: number; totale: number; righe: unknown };

const num = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? n : 0);

/** Le righe di uno o più ordini, in ordine di numero; scarta righe senza testo e senza importo. */
export function righeDaOrdiniBC(ordini: OrdineBCRighe[]): RigaBC[] {
  const out: RigaBC[] = [];
  for (const o of [...ordini].sort((a, b) => a.numero.localeCompare(b.numero, "it", { numeric: true }))) {
    for (const r of Array.isArray(o.righe) ? (o.righe as RigaBC[]) : []) {
      if (!r || (!(r.dsc ?? "").trim() && !num(r.imponibile))) continue;
      out.push({ dsc: (r.dsc ?? "").trim() || "—", qta: r.qta ?? 1, imponibile: num(r.imponibile) });
    }
  }
  return out;
}

/** Totali di più ordini: imponibile e totale con IVA. */
export function totaliOrdiniBC(ordini: OrdineBCRighe[]): { imponibile: number; totale: number } {
  const imp = ordini.reduce((t, o) => t + (o.imponibile || righeDaOrdiniBC([o]).reduce((s, r) => s + num(r.imponibile), 0)), 0);
  const tot = ordini.reduce((t, o) => t + (o.totale || o.imponibile), 0);
  return { imponibile: Math.round(imp * 100) / 100, totale: Math.round(Math.max(tot, imp) * 100) / 100 };
}
