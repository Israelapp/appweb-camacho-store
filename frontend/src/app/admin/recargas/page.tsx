"use client";

import { useState } from "react";
import { Droplets, Plus } from "lucide-react";
import { PageHeader } from "@/src/components/admin/AdminShell";
import { RecargaForm } from "@/src/components/admin/RecargaForm";
import { Button, Card, EmptyState, ErrorState, Modal, Skeleton, StatCard, Tabla, Td, Th, useToast } from "@/src/components/ui";
import { useApi } from "@/src/hooks/useApi";
import { hoyLocal } from "@/src/lib/api";
import { formatoFecha, formatoLitros } from "@/src/lib/formato";
import type { Recarga, Tanque } from "@/src/types";

export default function RecargasPage() {
  const { data, error, cargando, recargar, mutar } = useApi<Recarga[]>("/recargas");
  const tanque = useApi<Tanque>("/reportes/tanque");
  const toast = useToast();
  const [modal, setModal] = useState(false);

  const mes = hoyLocal().slice(0, 7);
  const litrosMes = (data ?? []).filter((r) => r.fecha.startsWith(mes)).reduce((a, r) => a + r.litros, 0);

  return (
    <>
      <PageHeader titulo="Recargas de tanque" descripcion="Entradas de agua al sistema de almacenamiento."
                  acciones={<Button variante="exito" icono={<Plus className="size-4" />} onClick={() => setModal(true)}>Registrar recarga</Button>} />
      {error && <div className="mb-4"><ErrorState mensaje={error} onReintentar={recargar} /></div>}

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard etiqueta="Recargado este mes" valor={formatoLitros(litrosMes)} cargando={!data} icono={<Droplets className="size-5" />} />
        <StatCard etiqueta="Última recarga" valor={data?.[0] ? formatoFecha(data[0].fecha) : "—"} cargando={!data}
                  detalle={data?.[0] && formatoLitros(data[0].litros)} tono="emerald" icono={<Droplets className="size-5" />} />
        <StatCard etiqueta="Nivel actual estimado" valor={tanque.data && `${tanque.data.porcentaje.toFixed(0)}%`} cargando={!tanque.data}
                  detalle={tanque.data && `${formatoLitros(tanque.data.disponible)} disponibles`} tono="violet" icono={<Droplets className="size-5" />} />
      </div>

      <Card>
        {cargando && !data ? (
          <div className="space-y-3 p-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-11 w-full" />)}</div>
        ) : !data?.length ? (
          <EmptyState icono={<Droplets className="size-6" />} titulo="Aún no hay recargas registradas"
                      accion={<Button tamano="sm" onClick={() => setModal(true)}>Registrar la primera</Button>} />
        ) : (
          <Tabla>
            <thead><tr><Th>#</Th><Th>Fecha</Th><Th className="text-right">Litros</Th><Th>Notas</Th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <Td className="text-slate-400 tabular-nums">{r.id}</Td>
                  <Td className="font-medium">{formatoFecha(r.fecha)}</Td>
                  <Td className="text-right font-semibold text-brand tabular-nums">{formatoLitros(r.litros)}</Td>
                  <Td className="whitespace-normal text-slate-500">{r.notas || "—"}</Td>
                </tr>
              ))}
            </tbody>
          </Tabla>
        )}
      </Card>

      <Modal abierto={modal} onCerrar={() => setModal(false)} titulo="Registrar recarga" descripcion="Agua que entró a los tanques">
        <RecargaForm capacidad={tanque.data?.capacidad} onExito={(r) => {
          mutar((lista) => [r, ...lista]);
          tanque.recargar();
          setModal(false);
          toast(`Recarga de ${formatoLitros(r.litros)} registrada`);
        }} />
      </Modal>
    </>
  );
}
