import { cn } from "@/src/lib/cn";
import { Card } from "./Card";
import { Skeleton } from "./Feedback";

export function StatCard({ etiqueta, valor, detalle, icono, tono = "brand", cargando }: {
  etiqueta: string;
  valor: React.ReactNode;
  detalle?: React.ReactNode;
  icono: React.ReactNode;
  tono?: "brand" | "emerald" | "amber" | "violet";
  cargando?: boolean;
}) {
  const tonos = {
    brand: "bg-brand-50 text-brand",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    violet: "bg-violet-50 text-violet-700",
  };
  return (
    <Card className="flex items-start gap-4 p-5">
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", tonos[tono])}>{icono}</span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{etiqueta}</p>
        {cargando ? <Skeleton className="mt-1.5 h-7 w-24" /> : (
          <p className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">{valor}</p>
        )}
        {detalle && !cargando && <p className="mt-0.5 text-xs text-slate-500">{detalle}</p>}
      </div>
    </Card>
  );
}
