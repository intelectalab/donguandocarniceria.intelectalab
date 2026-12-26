/** Los números del menú (GET /consola/pendientes). «reclamos» llega en null si el rol no los atiende. */
export type Pendientes = {
  reclamos: { n: number; vencidos: number; vence: string | null } | null;
  tickets: { n: number; vencidos: number; desde: string | null };
  demos: { n: number; desde: string | null };
};

/** Todo el inicio de la consola (GET /consola/inicio). */
export type ResumenInicio = Pendientes & {
  pagos: { n: number; deuda: number };
  negocio: { activas: number; total: number; prueba: number; pruebas_por_terminar: number; mrr: number };
  sistema: { caidos: number; degradados: number; operativos: number; incidentes: number };
};
