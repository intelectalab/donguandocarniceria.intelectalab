/** Pasos para dejar funcionando un conector: se ven al crearlo y en la ficha del conector. */
export function PasosConector({ pasos }: { pasos: string[] }) {
  if (!pasos.length) return null;
  return (
    <ol className="grid gap-2 text-[13px] text-ink">
      {pasos.map((p, i) => (
        <li key={i} className="flex items-start gap-2.5">
          <span className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-primary-soft text-[13px] font-bold text-primary">{i + 1}</span>
          <span className="leading-relaxed">{p}</span>
        </li>
      ))}
    </ol>
  );
}

export type AntesDeEmpezar = { tiempo: string; items: string[] } | null;

/** «Antes de empezar»: lo que se tramita con el proveedor (cuentas, verificaciones, números, pagos) antes de los pasos. */
export function AntesConector({ antes }: { antes: AntesDeEmpezar }) {
  if (!antes?.items.length) return null;
  return (
    <div className="grid gap-2">
      <ul className="grid gap-1.5 text-[13px] text-ink">
        {antes.items.map((x, i) => (
          <li key={i} className="flex items-start gap-2.5">
            <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-primary" />
            <span className="leading-relaxed">{x}</span>
          </li>
        ))}
      </ul>
      <p className="text-[13.5px] text-muted"><span className="font-semibold">Cuánto suele tardar:</span> {antes.tiempo}</p>
    </div>
  );
}
