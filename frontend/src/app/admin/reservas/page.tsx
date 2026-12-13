"use client";

import { useMemo, useState } from "react";
import { ClipboardList, RefreshCw, Trash2 } from "lucide-react";
import { Filtros, normalizar } from "@/src/components/admin/Filtros";
import { PageHeader } from "@/src/components/admin/AdminShell";
import {
  Button, Card, EmptyState, ErrorState, ESTADO_UI, Input, Select, Skeleton, Tabla, Td, Th, useToast,
} from "@/src/components/ui";
import { useApi } from "@/src/hooks/useApi";
import { api, mensajeDeError } from "@/src/lib/api";
import { cn } from "@/src/lib/cn";
import { formatoDetalle, formatoFecha, formatoLitros, formatoUSD } from "@/src/lib/formato";
import { ESTADOS_RESERVA, type EstadoReserva, type Reserva } from "@/src/types";

export default function ReservasPage() {
  const { data, error, cargando, recargar, mutar } = useApi<Reserva[]>("/reservas", { intervalo: 15_000 });
  const toast = useToast();
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState<EstadoReserva | "todos">("todos");
  const [fecha, setFecha] = useState("");

  const filtradas = useMemo(() => (data ?? []).filter((r) =>
    (!busqueda || normalizar(r.cliente).includes(normalizar(busqueda))) &&
    (estado === "todos" || r.estado === estado) &&
    (!fecha || r.fecha === fecha),
  ), [data, busqueda, estado, fecha]);

  const totalLitros = filtradas.reduce((a, r) => a + (r.estado === "cancelado" ? 0 : r.litros), 0);
  const totalUSD = filtradas.reduce((a, r) => a + (r.estado === "cancelado" ? 0 : r.total ?? 0), 0);

  async function cambiarEstado(r: Reserva, nuevo: EstadoReserva) {
    mutar((lista) => lista.map((x) => (x.id === r.id ? { ...x, estado: nuevo } : x))); // optimista
    try {
      await api(`/reservas/${r.id}`, { method: "PUT", json: { estado: nuevo } });
      toast(`Reserva #${r.id} marcada como ${ESTADO_UI[nuevo].etiqueta.toLowerCase()}`);
    } catch (e) {
      mutar((lista) => lista.map((x) => (x.id === r.id ? r : x))); // revertir
      toast(mensajeDeError(e), "error");
    }
  }

  async function eliminar(r: Reserva) {
    if (!confirm(`¿Eliminar la reserva #${r.id} de ${r.cliente}? Esta acción no se puede deshacer.`)) return;
    try {
      await api(`/reservas/${r.id}`, { method: "DELETE" });
      mutar((lista) => lista.filter((x) => x.id !== r.id));
      toast(`Reserva #${r.id} eliminada`);
    } catch (e) {
      toast(mensajeDeError(e), "error");
    }
  }

  const hayFiltros = Boolean(busqueda || fecha || estado !== "todos");

  return (
    <>
      <PageHeader
        titulo="Reservas"
        descripcion="Pedidos de agua de tus clientes. Se actualiza solo cada 15 segundos."
        acciones={<Button variante="secundario" icono={<RefreshCw className="size-4" />} onClick={recargar}>Actualizar</Button>}
      />
      {error && <div className="mb-4"><ErrorState mensaje={error} onReintentar={recargar} /></div>}

      <Card>
        <Filtros busqueda={busqueda} onBusqueda={setBusqueda} activos={hayFiltros}
                 onLimpiar={() => { setBusqueda(""); setEstado("todos"); setFecha(""); }}>
          <Select value={estado} onChange={(e) => setEstado(e.target.value as EstadoReserva | "todos")} className="h-10 w-auto" aria-label="Estado">
            <option value="todos">Todos los estados</option>
            {ESTADOS_RESERVA.map((e) => <option key={e} value={e}>{ESTADO_UI[e].etiqueta}</option>)}
          </Select>
          <Input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="h-10 w-auto" aria-label="Fecha de entrega" />
        </Filtros>

        {cargando && !data ? (
          <div className="space-y-3 p-5">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-11 w-full" />)}</div>
        ) : filtradas.length === 0 ? (
          <EmptyState icono={<ClipboardList className="size-6" />}
                      titulo={hayFiltros ? "Ninguna reserva coincide con los filtros" : "Aún no hay reservas"} />
        ) : (
          <Tabla>
            <thead>
              <tr>
                <Th>#</Th><Th>Cliente</Th><Th>Entrega</Th><Th className="text-right">Litros</Th>
                <Th className="text-right">Total</Th><Th>Estado</Th><Th><span className="sr-only">Acciones</span></Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtradas.map((r) => {
                const ui = ESTADO_UI[r.estado] ?? ESTADO_UI.pendiente;
                return (
                  <tr key={r.id} className="transition-colors hover:bg-slate-50/70">
                    <Td className="text-slate-400 tabular-nums">{r.id}</Td>
                    <Td className="font-semibold text-slate-900">{r.cliente}</Td>
                    <Td className="text-slate-600">{formatoFecha(r.fecha)}</Td>
                    <Td className="text-right tabular-nums">
                      {formatoLitros(r.litros)}
                      {r.detalle && <span className="block text-[11px] text-slate-400">{formatoDetalle(r.detalle)}</span>}
                    </Td>
                    <Td className="text-right font-semibold tabular-nums">{formatoUSD(r.total)}</Td>
                    <Td>
                      <div className="relative inline-flex items-center">
                        <ui.Icono className="pointer-events-none absolute left-2.5 size-3.5" aria-hidden />
                        <select
                          value={r.estado}
                          onChange={(e) => cambiarEstado(r, e.target.value as EstadoReserva)}
                          aria-label={`Estado de la reserva ${r.id}`}
                          className={cn("cursor-pointer appearance-none rounded-full py-1 pl-7 pr-3 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-200", ui.clases)}
                        >
                          {ESTADOS_RESERVA.map((e) => <option key={e} value={e}>{ESTADO_UI[e].etiqueta}</option>)}
                        </select>
                      </div>
                    </Td>
                    <Td className="text-right">
                      <button onClick={() => eliminar(r)} aria-label={`Eliminar reserva ${r.id}`}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                        <Trash2 className="size-4" />
                      </button>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200 bg-slate-50/60 text-sm font-semibold">
                <Td colSpan={3} className="text-slate-500">{filtradas.length} reservas · totales sin canceladas</Td>
                <Td className="text-right tabular-nums">{formatoLitros(totalLitros)}</Td>
                <Td className="text-right tabular-nums">{formatoUSD(totalUSD)}</Td>
                <Td colSpan={2} />
              </tr>
            </tfoot>
          </Tabla>
        )}
      </Card>
    </>
  );
}
