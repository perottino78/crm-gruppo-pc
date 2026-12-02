export const dynamic = "force-dynamic";

// Report economico di un progetto BConsole senza pratica nel CRM (sola lettura).
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { reportProgettoBC, puoVedereReportEconomico } from "@/lib/commesse/report-economico";
import VistaReportEconomico from "@/components/commesse/VistaReportEconomico";

export default async function ReportProgettoBCPage({ params }: { params: Promise<{ id: string; pid: string }> }) {
  const { id, pid } = await params;
  const u = await getCurrentUser();
  const indietro = `/clienti/${id}?sez=progetti`;
  if (!puoVedereReportEconomico(u)) {
    return (
      <div className="max-w-xl p-6">
        <Link href={indietro} className="btn-indietro">← Torna al cliente</Link>
        <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">Il report economico lo vedono solo l&apos;amministrazione e chi ha il permesso «Report».</p>
      </div>
    );
  }
  const r = await reportProgettoBC(pid);
  if (!r) notFound();
  return <VistaReportEconomico r={r} indietro={indietro} etichettaIndietro="← Torna al cliente" />;
}
