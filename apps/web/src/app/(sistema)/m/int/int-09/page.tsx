"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** INT-09 unificado con el centro único de notificaciones en /notificaciones. */
export default function CentroNotificacionesRedir() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/notificaciones");
  }, [router]);
  return null;
}
