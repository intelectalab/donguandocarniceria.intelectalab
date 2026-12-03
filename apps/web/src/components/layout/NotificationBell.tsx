"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { api } from "@/lib/api";
import { Button, buttonClass } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { moduloPorCodigo } from "@/lib/modulos";
import { haceCuanto, marcarLeida, marcarTodas, onNotificacionesCambio, type Notificacion, type ResumenNotificaciones } from "@/lib/notificaciones";

// Cada cuánto se mira si hay avisos nuevos (solo con la pestaña a la vista).
const POLL_MS = 60_000;

type Vista = "importantes" | "todas";

/**
 * Campana de la cabecera. Cuenta solo las **importantes** sin leer ("9+" desde diez): las rojas y las
 * ámbar de los módulos de tu día a día. El panel separa «Importantes» (lo rojo primero, por módulo) y
 * «Todas» (de la más nueva a la más antigua). Un clic marca la notificación como leída y abre lo que la originó.
 */
export default function NotificationBell({ className, modulosDelDia = [] }: { className: string; modulosDelDia?: string[] }) {
  const router = useRouter();
  const [resumen, setResumen] = useState<ResumenNotificaciones | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [vista, setVista] = useState<Vista>("importantes");
  const dia = modulosDelDia.join(",");

  const load = useCallback(() => {
    api<ResumenNotificaciones>(`/v1/me/notifications/summary${dia ? `?dia=${encodeURIComponent(dia)}` : ""}`).then(setResumen).catch(() => undefined);
  }, [dia]);

  useEffect(() => {
    load();
    const timer = window.setInterval(() => document.visibilityState === "visible" && load(), POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVisible);
    const off = onNotificacionesCambio(load);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      off();
    };
  }, [load]);

  // Al abrir el panel se vuelve a pedir, para mostrar lo último.
  useEffect(() => {
    if (open) load();
  }, [open, load]);

  async function openItem(n: Notificacion) {
    setOpen(false);
    if (!n.read) await marcarLeida(n.id).catch(() => undefined);
    if (n.link) router.push(n.link);
  }

  async function readAll() {
    setBusy(true);
    await marcarTodas().catch(() => undefined);
    setBusy(false);
  }

  const unread = resumen?.unread ?? 0;
  const importantes = resumen?.importantes ?? 0;
  const latest = (vista === "importantes" ? resumen?.latest_importantes : resumen?.latest) ?? [];
  // En «Importantes», agrupadas por módulo (en el orden en que llegan: lo rojo primero).
  const grupos = vista === "importantes"
    ? latest.reduce<{ modulo: string; items: Notificacion[] }[]>((acc, n) => {
      const modulo = n.module ? moduloPorCodigo(n.module)?.name ?? n.module : "General";
      const g = acc.find((x) => x.modulo === modulo);
      if (g) g.items.push(n); else acc.push({ modulo, items: [n] });
      return acc;
    }, [])
    : [{ modulo: "", items: latest }];

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}
        aria-label={importantes ? `Notificaciones: ${importantes} importantes sin leer` : "Notificaciones"} title="Notificaciones">
        <Bell size={20} />
        {importantes > 0 && (
          <span className="absolute -top-1.5 -right-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-bad px-1 text-[10.5px] leading-none font-bold text-white">
            {importantes > 9 ? "9+" : importantes}
          </span>
        )}
      </button>

      {/* Panel que entra por la derecha, como el prototipo 2.5. */}
      <Modal open={open} onClose={() => setOpen(false)} title="Notificaciones" size="md"
        description={unread > 0 ? `${unread} sin leer` : "Todo leído"}
        footer={(
          <>
            <Button icon={CheckCheck} onClick={readAll} disabled={busy || unread === 0}>Marcar todas como leídas</Button>
            <Link href="/notificaciones" onClick={() => setOpen(false)}
              className={buttonClass("primary")}>
              Ver todas
            </Link>
          </>
        )}>
        <div role="tablist" aria-label="Qué notificaciones ver" className="mb-4 flex gap-1">
          {([["importantes", "Importantes", importantes], ["todas", "Todas", unread]] as const).map(([k, label, n]) => (
            <button key={k} type="button" role="tab" aria-selected={vista === k} onClick={() => setVista(k)}
              className={`cursor-pointer rounded-full px-3 py-1 text-[12.5px] font-medium transition-colors ${vista === k ? "bg-primary text-primary-ink" : "text-muted hover:bg-surface-2 hover:text-ink"}`}>
              {label}{n > 0 ? ` (${n})` : ""}
            </button>
          ))}
        </div>

        {latest.length === 0 ? (
          <p className="py-10 text-center text-[13.5px] text-muted">
            {!resumen ? "Cargando…" : vista === "importantes" ? "Nada urgente para ti. Revisa «Todas» si quieres ver el resto." : "No tienes notificaciones."}
          </p>
        ) : (
          <div className="grid gap-5">
            {grupos.map((g) => (
              <section key={g.modulo || "todas"} className="grid gap-2">
                {g.modulo && <h3 className="text-[14px] font-semibold text-ink">{g.modulo} ({g.items.length})</h3>}
                <ul className="grid gap-2">
                  {g.items.map((n) => (
                    <li key={n.id}>
                      <button type="button" onClick={() => openItem(n)}
                        className={`flex w-full cursor-pointer gap-2.5 rounded-[10px] border px-3.5 py-3 text-left transition-colors hover:border-primary ${n.read ? "border-line bg-surface" : n.tone === "bad" ? "border-bad/30 bg-bad-soft" : n.tone === "warn" ? "border-warn/30 bg-warn-soft" : "border-primary/20 bg-primary-soft"}`}>
                        <span aria-hidden="true" className={`mt-[6px] size-2 shrink-0 rounded-full ${n.read ? "bg-transparent" : n.tone === "bad" ? "bg-bad" : n.tone === "warn" ? "bg-warn" : "bg-primary"}`} />
                        <span className="min-w-0 flex-1">
                          <strong className={`block text-[13.5px] leading-snug text-ink ${n.read ? "font-medium" : "font-semibold"}`}>{n.title}</strong>
                          <span className="block text-[12.5px] leading-snug text-muted [overflow-wrap:anywhere]">{n.body}</span>
                          <small className="mt-0.5 block text-[11px] text-muted">{haceCuanto(n.created_at)}</small>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Modal>
    </>
  );
}
