import { cn } from "@/src/lib/cn";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-slate-200/70", className)} aria-hidden />;
}

export function EmptyState({ icono, titulo, descripcion, accion }: {
  icono: React.ReactNode; titulo: string; descripcion?: string; accion?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">{icono}</span>
      <div>
        <p className="text-sm font-semibold text-slate-800">{titulo}</p>
        {descripcion && <p className="mt-1 text-xs text-slate-500">{descripcion}</p>}
      </div>
      {accion}
    </div>
  );
}

export function ErrorState({ mensaje, onReintentar }: { mensaje: string; onReintentar?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
      <span>{mensaje}</span>
      {onReintentar && (
        <button onClick={onReintentar} className="font-semibold underline underline-offset-2 hover:no-underline">
          Reintentar
        </button>
      )}
    </div>
  );
}
