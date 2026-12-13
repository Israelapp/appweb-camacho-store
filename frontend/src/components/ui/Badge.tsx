import { CircleCheck, CircleX, Clock } from "lucide-react";
import { cn } from "@/src/lib/cn";
import type { EstadoReserva } from "@/src/types";

export function Badge({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", className)}
      {...props}
    />
  );
}

// Colores de estado reservados: siempre van con icono + texto, nunca solo color.
export const ESTADO_UI: Record<EstadoReserva, { etiqueta: string; clases: string; Icono: typeof Clock }> = {
  pendiente: { etiqueta: "Pendiente", clases: "bg-amber-50 text-amber-800 ring-1 ring-amber-200", Icono: Clock },
  entregado: { etiqueta: "Entregado", clases: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200", Icono: CircleCheck },
  cancelado: { etiqueta: "Cancelado", clases: "bg-rose-50 text-rose-800 ring-1 ring-rose-200", Icono: CircleX },
};

export function EstadoBadge({ estado }: { estado: EstadoReserva }) {
  const { etiqueta, clases, Icono } = ESTADO_UI[estado] ?? ESTADO_UI.pendiente;
  return (
    <Badge className={clases}>
      <Icono className="size-3.5" aria-hidden /> {etiqueta}
    </Badge>
  );
}
