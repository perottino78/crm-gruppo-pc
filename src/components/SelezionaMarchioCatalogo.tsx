"use client";
// Tendina dei cataloghi per marchio (P&C, Purafonte, Solaris): cambia marchio e riapre la pagina con la ricerca di prima.
import { useRouter } from "next/navigation";

export default function SelezionaMarchioCatalogo({ marchi, corrente, q }: { marchi: { chiave: string; nome: string; icona: string }[]; corrente: string; q: string }) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-sm font-semibold text-neutral-800">
      Catalogo di
      <select
        value={corrente}
        aria-label="Scegli il marchio"
        onChange={(e) => router.push(`/catalogo-prodotti?m=${e.target.value}${q ? `&q=${encodeURIComponent(q)}` : ""}`)}
        className="rounded border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold"
      >
        {marchi.map((m) => <option key={m.chiave} value={m.chiave}>{m.icona} {m.nome}</option>)}
      </select>
    </label>
  );
}
