"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/** Diálogo accesible basado en <dialog> nativo: foco atrapado, Esc para cerrar, fondo inerte. */
export function Modal({ abierto, onCerrar, titulo, descripcion, children }: {
  abierto: boolean; onCerrar: () => void; titulo: string; descripcion?: string; children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (abierto && !dialogo.open) dialogo.showModal();
    if (!abierto && dialogo.open) dialogo.close();
  }, [abierto]);

  return (
    <dialog
      ref={ref}
      onClose={onCerrar}
      onClick={(e) => e.target === ref.current && onCerrar()}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-0 shadow-pop backdrop:bg-slate-900/40 backdrop:backdrop-blur-sm open:animate-entrada"
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">{titulo}</h2>
          {descripcion && <p className="text-xs text-slate-500">{descripcion}</p>}
        </div>
        <button onClick={onCerrar} aria-label="Cerrar" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
          <X className="size-5" />
        </button>
      </div>
      <div className="p-5">{abierto && children}</div>
    </dialog>
  );
}
