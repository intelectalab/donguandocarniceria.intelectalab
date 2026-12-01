import Link from "next/link";
import { Clock, Newspaper } from "lucide-react";
import { fechaLarga, type ArticuloResumen } from "@/modulos/blog/publico";

/** Un artículo en la lista del blog o en «relacionados»: portada, categoría, título, resumen, fecha y lectura. */
export function TarjetaArticulo({ a, grande = false }: { a: ArticuloResumen; grande?: boolean }) {
  return (
    <Link href={`/blog/${a.slug}`}
      className={`group grid overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-shadow hover:shadow-[0_18px_40px_rgba(40,8,18,.12)] ${grande ? "md:grid-cols-[1.15fr_1fr]" : ""}`}>
      {/* La portada se recorta al tamaño de la tarjeta (una imagen alta no la estira). */}
      <div className={`relative overflow-hidden bg-gradient-to-br from-primary-soft to-surface-2 ${grande ? "aspect-[16/10] md:aspect-auto md:min-h-[340px]" : "aspect-[16/9]"}`}>
        {a.cover
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={a.cover} alt={a.cover_alt ?? ""} loading="lazy" className="absolute inset-0 size-full object-cover" />
          : <span className="absolute inset-0 grid place-items-center text-primary"><Newspaper size={36} aria-hidden="true" /></span>}
      </div>
      <div className={`grid content-start gap-2.5 ${grande ? "p-6 md:p-8" : "p-5"}`}>
        {a.category && <span className="w-fit rounded-full bg-primary-soft px-2.5 py-1 text-[12px] font-semibold text-primary">{a.category}</span>}
        <h3 className={`font-display font-bold leading-snug text-ink group-hover:text-primary ${grande ? "text-[26px] md:text-[30px]" : "text-[18px]"}`}>{a.title}</h3>
        <p className={`text-muted ${grande ? "text-[16px]" : "line-clamp-3 text-[14px]"}`}>{a.excerpt}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-muted">
          <span>{fechaLarga(a.published_at)}</span>
          <span className="inline-flex items-center gap-1"><Clock size={13} aria-hidden="true" /> {a.reading_minutes} min de lectura</span>
          {a.author && <span>{a.author}</span>}
        </p>
      </div>
    </Link>
  );
}
