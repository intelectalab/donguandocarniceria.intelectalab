import Link from "next/link";
import { PackagePlus } from "lucide-react";
import { buttonClass } from "@/components/ui";

export type PrimerPasoInicio = { titulo: string; detalle: string; acciones: { label: string; url: string }[] } | null;

/** Aviso del Inicio mientras un local no registre stock ni elija trabajar sin inventario. */
export function PrimerPaso({ paso }: { paso: PrimerPasoInicio }) {
  if (!paso) return null;
  return (
    <section aria-label={paso.titulo} className="rounded-2xl border border-warn/40 bg-warn-soft p-4">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface text-warn"><PackagePlus size={18} aria-hidden="true" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold text-ink">{paso.titulo}</p>
          <p className="mt-0.5 text-[13.5px] leading-snug text-ink/80">{paso.detalle}</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            {paso.acciones.map((a, i) => (
              <Link key={a.label} href={a.url}
                className={buttonClass(i === 0 ? "primary" : "secondary", "md", "min-h-11")}>
                {a.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
