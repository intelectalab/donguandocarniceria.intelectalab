/** Pasos para dejar funcionando un conector: los ve la consola al crearlo y la empresa en la ficha del conector. */
export function PasosConector({ pasos }: { pasos: string[] }) {
  if (!pasos.length) return null;
  return (
    <ol className="grid gap-2 text-[13px] text-ink">
      {pasos.map((p, i) => (
        <li key={i} className="flex items-start gap-2.5">
          <span className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-primary-soft text-[11px] font-bold text-primary">{i + 1}</span>
          <span className="leading-relaxed">{p}</span>
        </li>
      ))}
    </ol>
  );
}
