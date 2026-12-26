import Link from "next/link";
import { fechaLarga, type ArticuloResumen } from "@/modulos/blog/publico";

/** Un artículo en la lista del blog o en «relacionados»: portada, tema, título y resumen, sin caja alrededor. */
export function TarjetaArticulo({ a, grande = false }: { a: ArticuloResumen; grande?: boolean }) {
  const alto = grande ? "h-[260px] sm:h-[420px]" : "h-[230px]";
  const Titulo = grande ? "h2" : "h3";
  return (
    <article className={grande ? "grid items-center gap-x-14 gap-y-7 lg:grid-cols-[1.4fr_1fr]" : ""}>
      {a.cover
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={a.cover} alt={a.cover_alt ?? ""} loading={grande ? "eager" : "lazy"} className={`block w-full rounded-lg object-cover ${alto}`} />
        : <div aria-hidden="true" className={`flex items-end rounded-lg bg-[var(--cabecera-web)] p-5 font-display leading-none font-extrabold text-gold ${grande ? "text-[56px]" : "text-[36px]"} ${alto}`}>{a.category ?? "Blog"}</div>}
      <div className={grande ? "" : "mt-3.5"}>
        <p className="text-[17px] text-muted">{a.category ? `${a.category}, ` : ""}{a.reading_minutes} {a.reading_minutes === 1 ? "minuto" : "minutos"} de lectura</p>
        <Titulo className={`mt-1.5 font-display ${grande ? "text-[clamp(34px,3.6vw,50px)] leading-[1.04] font-extrabold" : "text-[27px] leading-[1.12] font-bold"}`}>
          <Link href={`/blog/${a.slug}`} className="underline-offset-4 hover:underline">{a.title}</Link>
        </Titulo>
        <p className={`mt-2.5 text-muted ${grande ? "text-[20px]" : ""}`}>{a.excerpt}</p>
        <p className="mt-2 text-[16px] text-muted">{fechaLarga(a.published_at)}{a.author ? `, por ${a.author}` : ""}</p>
      </div>
    </article>
  );
}
