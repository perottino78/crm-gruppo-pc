export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { reportEconomico, puoVedereReportEconomico } from "@/lib/commesse/report-economico";
import VistaReportEconomico from "@/components/commesse/VistaReportEconomico";

export default async function ReportEconomicoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await getCurrentUser();
  if (!puoVedereReportEconomico(u)) {
    return (
      <div className="max-w-xl p-6">
        <Link href={`/commesse/${id}`} className="btn-indietro">← Torna al progetto</Link>
        <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">Il report economico lo vedono solo l&apos;amministrazione e chi ha il permesso «Report».</p>
      </div>
    );
  }
  const r = await reportEconomico(id);
  if (!r) notFound();
  return <VistaReportEconomico r={r} indietro={`/commesse/${r.id}`} etichettaIndietro="← Torna al progetto" />;
}
