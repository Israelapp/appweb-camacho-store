import { Search, X } from "lucide-react";
import { Input } from "@/src/components/ui";

/** Barra de filtros común: búsqueda + controles extra + limpiar. */
export function Filtros({ busqueda, onBusqueda, children, activos, onLimpiar, placeholder = "Buscar por cliente…" }: {
  busqueda: string; onBusqueda: (v: string) => void; children?: React.ReactNode;
  activos: boolean; onLimpiar: () => void; placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <Input value={busqueda} onChange={(e) => onBusqueda(e.target.value)} placeholder={placeholder}
               className="h-10 pl-10" aria-label="Buscar" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {children}
        {activos && (
          <button onClick={onLimpiar} className="inline-flex h-10 items-center gap-1 rounded-xl px-3 text-xs font-semibold text-slate-500 hover:bg-slate-100">
            <X className="size-3.5" /> Limpiar
          </button>
        )}
      </div>
    </div>
  );
}

export const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
