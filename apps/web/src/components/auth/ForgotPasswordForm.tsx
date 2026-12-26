"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import AuthShell, { authButton, authError, authGhostButton, authInput, authInputIcon, authLabel } from "./AuthShell";
import { mensajeDe } from "./LoginForm";
import { api } from "@/lib/api";
import { useEmpresa } from "@/lib/empresa";

export default function ForgotPasswordForm() {
  const router = useRouter();
  const { empresa, listo } = useEmpresa();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api("/v1/auth/forgot", { method: "POST", body: { email } });
      // Siguiente paso: el código recibido y la nueva contraseña.
      router.push(`/reset-password?email=${encodeURIComponent(email)}&enviado=1`);
    } catch (err) {
      setError(mensajeDe(err, "No se pudo enviar el código."));
      setLoading(false);
    }
  }

  return (
    <AuthShell empresa={empresa} pending={!listo} title="Recuperar contraseña" subtitle="Escribe tu correo y te enviaremos un código para crear una nueva.">
      <form onSubmit={handleSubmit} noValidate className="grid gap-5">
        <div>
          <label htmlFor="email" className={authLabel}>Correo electrónico</label>
          <div className="relative">
            <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={authInput} />
            <Send size={17} className={authInputIcon} />
          </div>
        </div>

        {error && (
          <div role="alert" className={authError}>{error}</div>
        )}

        <button type="submit" disabled={loading} aria-busy={loading} className={authButton}>
          {loading ? (<><Loader2 size={16} className="animate-spin" />Enviando…</>) : "Enviar código"}
        </button>
        <div>
          <Link href={email ? `/reset-password?email=${encodeURIComponent(email)}` : "/reset-password"} className={authGhostButton}>
            Ya tengo un código
          </Link>
        </div>
        <p className="text-center text-[16px] text-muted">
          ¿Te invitaron? Usa «Ya tengo un código» con el código de tu invitación: si pides uno nuevo, el de la invitación deja de servir.
        </p>
        <div className="text-center">
          <Link href="/login" className="text-[16px] font-medium text-primary hover:underline">Volver al inicio de sesión</Link>
        </div>
      </form>
    </AuthShell>
  );
}
