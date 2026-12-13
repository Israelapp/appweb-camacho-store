import { Droplets } from "lucide-react";
import { Card, CardHeader, Skeleton } from "@/src/components/ui";
import { cn } from "@/src/lib/cn";
import { formatoLitros } from "@/src/lib/formato";
import type { Tanque } from "@/src/types";

function nivel(p: number) {
  if (p > 50) return { agua: "from-cyan-400 to-brand-500", texto: "Nivel óptimo", badge: "bg-emerald-50 text-emerald-700" };
  if (p > 20) return { agua: "from-amber-300 to-amber-500", texto: "Nivel medio", badge: "bg-amber-50 text-amber-800" };
  return { agua: "from-rose-300 to-rose-500", texto: "Recargar pronto", badge: "bg-rose-50 text-rose-700" };
}

export function TanqueCard({ tanque }: { tanque?: Tanque }) {
  if (!tanque) {
    return <Card className="p-5"><Skeleton className="h-56 w-full" /></Card>;
  }
  const n = nivel(tanque.porcentaje);
  return (
    <Card>
      <CardHeader
        titulo="Nivel de los tanques"
        descripcion={`Capacidad instalada: ${formatoLitros(tanque.capacidad)}`}
        icono={<Droplets className="size-5" />}
        accion={<span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", n.badge)}>{n.texto}</span>}
      />
      <div className="grid gap-6 p-5 sm:grid-cols-[auto_1fr] sm:items-center">
        <div className="relative mx-auto h-44 w-28 overflow-hidden rounded-[1.75rem] border-4 border-white bg-slate-100 shadow-inner ring-1 ring-slate-200"
             role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={tanque.porcentaje} aria-label="Porcentaje de agua disponible">
          <div className={cn("absolute inset-x-0 bottom-0 bg-gradient-to-t transition-[height] duration-700", n.agua)}
               style={{ height: `${tanque.porcentaje}%` }}>
            <div className="absolute inset-x-0 top-0 h-1.5 bg-white/40" />
          </div>
          <div className="absolute inset-0 grid place-items-center">
            <span className="rounded-lg bg-white/85 px-2 py-0.5 text-lg font-bold tabular-nums backdrop-blur">
              {tanque.porcentaje.toFixed(0)}%
            </span>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-slate-50 p-3">
            <dt className="text-xs text-slate-500">En los tanques</dt>
            <dd className="text-lg font-bold tabular-nums">{formatoLitros(tanque.disponible)}</dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <dt className="text-xs text-slate-500">Por entregar</dt>
            <dd className="text-lg font-bold text-amber-700 tabular-nums">{formatoLitros(tanque.reservado_pendiente)}</dd>
          </div>
          <div className="col-span-2 flex items-center justify-between rounded-xl bg-brand-50 px-3 py-2">
            <dt className="text-xs font-medium text-brand-800">Libre para nuevas reservas</dt>
            <dd className="text-sm font-bold text-brand tabular-nums">{formatoLitros(tanque.libre_para_vender)}</dd>
          </div>
          <div className="col-span-2 flex flex-wrap gap-1.5 pt-1">
            {tanque.tanques.map((t) => (
              <span key={t.nombre} className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] text-slate-600">
                {t.nombre} · {formatoLitros(t.capacidad)}
              </span>
            ))}
          </div>
        </dl>
      </div>
    </Card>
  );
}
