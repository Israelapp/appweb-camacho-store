"use client";

import { useMemo, useState } from "react";
import { Plus, Wallet } from "lucide-react";
import { Filtros, normalizar } from "@/src/components/admin/Filtros";
import { PageHeader } from "@/src/components/admin/AdminShell";
import PagoForm from "@/src/components/pagos/PagoForm";
import { Badge, Button, Card, EmptyState, ErrorState, Input, Modal, Skeleton, Tabla, Td, Th, useToast } from "@/src/components/ui";
import { useApi } from "@/src/hooks/useApi";
import { formatoFecha, formatoUSD } from "@/src/lib/formato";
import type { Pago } from "@/src/types";

export default function PagosPage() {
  const { data, error, cargando, recargar, mutar } = useApi<Pago[]>("/pagos", { intervalo: 30_000 });
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [fecha, setFecha] = useState("");

  const filtrados = useMemo(() => (data ?? []).filter((p) =>
    (!busqueda || normalizar(p.cliente).includes(normalizar(busqueda)) || normalizar(p.metodo).includes(normalizar(busqueda))) &&
    (!fecha || p.fecha === fecha),
  ), [data, busqueda, fecha]);
  const total = filtrados.reduce((a, p) => a + p.monto, 0);

  return (
    <>
      <PageHeader titulo="Pagos" descripcion="Pagos reportados por clientes y registrados en el panel."
                  acciones={<Button icono={<Plus className="size-4" />} onClick={() => setModal(true)}>Registrar pago</Button>} />
      {error && <div className="mb-4"><ErrorState mensaje={error} onReintentar={recargar} /></div>}

      <Card>
        <Filtros busqueda={busqueda} onBusqueda={setBusqueda} placeholder="Buscar por cliente o método…"
                 activos={Boolean(busqueda || fecha)} onLimpiar={() => { setBusqueda(""); setFecha(""); }}>
          <Input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="h-10 w-auto" aria-label="Fecha del pago" />
        </Filtros>
        {cargando && !data ? (
          <div className="space-y-3 p-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-11 w-full" />)}</div>
        ) : filtrados.length === 0 ? (
          <EmptyState icono={<Wallet className="size-6" />} titulo="No hay pagos que mostrar" />
        ) : (
          <Tabla>
            <thead><tr><Th>#</Th><Th>Cliente</Th><Th>Fecha</Th><Th>Método</Th><Th className="text-right">Monto</Th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {filtrados.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <Td className="text-slate-400 tabular-nums">{p.id}</Td>
                  <Td className="font-semibold">{p.cliente}</Td>
                  <Td className="text-slate-600">{formatoFecha(p.fecha)}</Td>
                  <Td><Badge className="bg-slate-100 text-slate-700">{p.metodo}</Badge></Td>
                  <Td className="text-right font-semibold text-emerald-700 tabular-nums">{formatoUSD(p.monto)}</Td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200 bg-slate-50/60 font-semibold">
                <Td colSpan={4} className="text-slate-500">{filtrados.length} pagos</Td>
                <Td className="text-right tabular-nums">{formatoUSD(total)}</Td>
              </tr>
            </tfoot>
          </Tabla>
        )}
      </Card>

      <Modal abierto={modal} onCerrar={() => setModal(false)} titulo="Registrar pago">
        <PagoForm textoBoton="Guardar pago" onExito={(p) => {
          mutar((lista) => [p, ...lista]);
          setModal(false);
          toast(`Pago de ${formatoUSD(p.monto)} registrado`);
        }} />
      </Modal>
    </>
  );
}
