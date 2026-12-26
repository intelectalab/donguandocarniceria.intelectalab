import Link from "next/link";
import { buttonClass } from "@/components/ui";

export type PrimerPasoInicio = { titulo: string; detalle: string; acciones: { label: string; url: string }[] } | null;

/** Aviso del Inicio mientras un local no registre stock ni elija trabajar sin inventario. */
export function PrimerPaso({ paso }: { paso: PrimerPasoInicio }) {
  if (!paso) return null;
  return (
    <section aria-label={paso.titulo} className="border-l-4 border-warn bg-warn-soft px-4 py-3.5">
      <div>
        <div>
          <p className="text-[18px] font-semibold text-ink">{paso.titulo}</p>
          <p className="mt-0.5 text-[16px] leading-snug text-ink/80">{paso.detalle}</p>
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
