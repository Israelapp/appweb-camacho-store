"use client";

import Link from "next/link";
import { ArrowRight, CalendarCheck, ClipboardList, Droplet, Inbox, TrendingUp, Wallet } from "lucide-react";
import { PageHeader } from "@/src/components/admin/AdminShell";
import { LitrosChart } from "@/src/components/admin/LitrosChart";
import { TanqueCard } from "@/src/components/admin/TanqueCard";
import { Card, CardHeader, EmptyState, ErrorState, EstadoBadge, Skeleton, StatCard } from "@/src/components/ui";
import { useApi } from "@/src/hooks/useApi";
import { hoyLocal } from "@/src/lib/api";
import { formatoDetalle, formatoFecha, formatoLitros, formatoUSD } from "@/src/lib/formato";
import type { Dashboard, Reserva } from "@/src/types";

export default function ResumenPage() {
  const dash = useApi<Dashboard>("/reportes/dashboard", { intervalo: 30_000 });
  const reservas = useApi<Reserva[]>("/reservas", { intervalo: 30_000 });
  const d = dash.data;

  const proximas = (reservas.data ?? [])
    .filter((r) => r.estado === "pendiente")
    .sort((a, b) => (a.fecha ?? "").localeCompare(b.fecha ?? ""))
    .slice(0, 6);

  return (
    <>
      <PageHeader
        titulo="Resumen"
        descripcion={formatoFecha(hoyLocal(), { weekday: "long", day: "numeric", month: "long" })}
      />

      {dash.error && !d && <div className="mb-6"><ErrorState mensaje={dash.error} onReintentar={dash.recargar} /></div>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard etiqueta="Reservas para hoy" valor={d?.reservas_hoy} cargando={!d}
                  detalle={d && formatoLitros(d.litros_hoy)} icono={<CalendarCheck className="size-5" />} />
        <StatCard etiqueta="Pendientes de entrega" valor={d?.resumen.reservas_pendientes} cargando={!d} tono="amber"
                  detalle={d && `${formatoLitros(d.tanque.reservado_pendiente)} por entregar`} icono={<ClipboardList className="size-5" />} />
        <StatCard etiqueta="Cobrado este mes" valor={d && formatoUSD(d.ingresos_mes)} cargando={!d} tono="emerald"
                  detalle={d && `Facturado: ${formatoUSD(d.facturado_mes)}`} icono={<Wallet className="size-5" />} />
        <StatCard etiqueta="Entregas completadas" valor={d?.resumen.reservas_entregadas} cargando={!d} tono="violet"
                  detalle={d && `${d.resumen.total_clientes} clientes registrados`} icono={<TrendingUp className="size-5" />} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-5">
        <div className="xl:col-span-3"><TanqueCard tanque={d?.tanque} /></div>
        <Card className="xl:col-span-2">
          <CardHeader titulo="Litros reservados" descripcion="Últimos 7 días, sin cancelaciones" icono={<Droplet className="size-5" />} />
          <div className="p-5">
            {d ? <LitrosChart datos={d.litros_ultimos_7_dias} /> : <Skeleton className="h-52 w-full" />}
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader
          titulo="Próximas entregas"
          descripcion="Reservas pendientes ordenadas por fecha"
          icono={<ClipboardList className="size-5" />}
          accion={
            <Link href="/admin/reservas" className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
              Ver todas <ArrowRight className="size-3.5" />
            </Link>
          }
        />
        {reservas.cargando && !reservas.data ? (
          <div className="space-y-3 p-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
        ) : proximas.length === 0 ? (
          <EmptyState icono={<Inbox className="size-6" />} titulo="No hay entregas pendientes" descripcion="Las reservas nuevas aparecerán aquí automáticamente." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {proximas.map((r) => (
              <li key={r.id} className="flex items-center gap-4 px-5 py-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-xs font-bold text-slate-600">
                  {r.cliente.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{r.cliente}</p>
                  <p className="truncate text-xs text-slate-500">
                    {formatoFecha(r.fecha)} · {formatoDetalle(r.detalle) || formatoLitros(r.litros)}
                  </p>
                </div>
                <span className="hidden text-sm font-semibold tabular-nums sm:block">{formatoUSD(r.total)}</span>
                <EstadoBadge estado={r.estado} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
