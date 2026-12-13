"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import { cn } from "@/src/lib/cn";

type Tipo = "exito" | "error";
interface Aviso { id: number; mensaje: string; tipo: Tipo }

const ToastContext = createContext<(mensaje: string, tipo?: Tipo) => void>(() => {});

/** Avisos flotantes accesibles (role=status) disponibles en toda la app vía useToast(). */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);

  const quitar = useCallback((id: number) => setAvisos((a) => a.filter((x) => x.id !== id)), []);
  const mostrar = useCallback((mensaje: string, tipo: Tipo = "exito") => {
    const id = Date.now() + Math.random();
    setAvisos((a) => [...a.slice(-2), { id, mensaje, tipo }]);
    setTimeout(() => quitar(id), 4000);
  }, [quitar]);

  return (
    <ToastContext.Provider value={mostrar}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4 sm:items-end sm:pr-6">
        {avisos.map((a) => (
          <div
            key={a.id}
            role="status"
            className={cn(
              "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-white px-4 py-3 text-sm shadow-pop animate-entrada",
              a.tipo === "exito" ? "border-emerald-200" : "border-rose-200",
            )}
          >
            {a.tipo === "exito"
              ? <CircleCheck className="mt-0.5 size-5 shrink-0 text-emerald-600" aria-hidden />
              : <CircleAlert className="mt-0.5 size-5 shrink-0 text-rose-600" aria-hidden />}
            <p className="flex-1 text-slate-700">{a.mensaje}</p>
            <button onClick={() => quitar(a.id)} aria-label="Cerrar aviso" className="text-slate-400 hover:text-slate-600">
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
