import { cn } from "@/src/lib/cn";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-2xl border border-slate-200/80 bg-white shadow-card", className)} {...props} />;
}

export function CardHeader({ titulo, descripcion, accion, icono }: {
  titulo: string; descripcion?: string; accion?: React.ReactNode; icono?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
      <div className="flex items-center gap-3">
        {icono && <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand">{icono}</span>}
        <div>
          <h2 className="text-sm font-bold text-slate-900">{titulo}</h2>
          {descripcion && <p className="text-xs text-slate-500">{descripcion}</p>}
        </div>
      </div>
      {accion}
    </div>
  );
}
