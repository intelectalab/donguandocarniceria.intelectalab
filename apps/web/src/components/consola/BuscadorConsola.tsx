"use client";

import GlobalSearch, { sinTildes, type RespuestaBusqueda, type SearchScreen } from "@/components/layout/GlobalSearch";
import type { Empresa } from "@/components/consola/empresas";
import { TODAS } from "@/components/consola/menu";
import { apiConsola } from "@/lib/consola";

const PANTALLAS: SearchScreen[] = TODAS.map((i) => ({ label: i.label, href: i.href, group: i.grupo || undefined }));

const TEXTOS = { boton: "Buscar empresa…", campo: "Busca una empresa por nombre o RUC, o una pantalla…", titulo: "Buscar en la consola" };

/** Empresas por nombre, nombre corto o RUC: el mismo listado de la pantalla Empresas. */
async function buscarEmpresas(q: string): Promise<RespuestaBusqueda> {
  const { data } = await apiConsola<{ data: Empresa[] }>("/empresas");
  const texto = sinTildes(q);
  const halladas = data.filter((e) => sinTildes(`${e.short} ${e.name} ${e.ruc ?? ""}`).includes(texto));
  return {
    q, corta: false, total: halladas.length, tipos: { EMPRESA: "Empresas" },
    resultados: halladas.slice(0, 8).map((e) => ({ tipo: "EMPRESA", modulo: "", id: e.id, titulo: e.short, detalle: e.ruc ? `${e.name} · RUC ${e.ruc}` : e.name, url: `/consola/empresas/ficha?id=${e.id}` })),
  };
}

export function BuscadorConsola() {
  return <GlobalSearch screens={PANTALLAS} buscar={buscarEmpresas} textos={TEXTOS} />;
}
