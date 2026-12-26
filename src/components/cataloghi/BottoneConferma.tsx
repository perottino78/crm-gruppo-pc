"use client";

/** Pulsante di un modulo che chiede conferma prima di inviare (cancellare un catalogo). */
export default function BottoneConferma({ domanda, className, children }: { domanda: string; className?: string; children: React.ReactNode }) {
  return <button className={className} onClick={(e) => { if (!window.confirm(domanda)) e.preventDefault(); }}>{children}</button>;
}
