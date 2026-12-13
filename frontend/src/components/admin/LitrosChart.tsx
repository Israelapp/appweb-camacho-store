"use client";

import { useState } from "react";
import { formatoFecha, formatoLitros } from "@/src/lib/formato";

/** Columnas de litros reservados por día (una sola serie: sin leyenda, color de marca). */
export function LitrosChart({ datos }: { datos: { fecha: string; litros: number }[] }) {
  const [tabla, setTabla] = useState(false);
  const maximo = Math.max(1, ...datos.map((d) => d.litros));
  const total = datos.reduce((a, d) => a + d.litros, 0);

  return (
    <div>
      <div className="mb-4 flex items-baseline justify-between">
        <p className="text-2xl font-bold tracking-tight tabular-nums">{formatoLitros(total)}</p>
        <button onClick={() => setTabla((t) => !t)} className="text-xs font-semibold text-brand hover:underline">
          {tabla ? "Ver gráfica" : "Ver tabla"}
        </button>
      </div>

      {tabla ? (
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs text-slate-500"><th className="py-1 font-medium">Día</th><th className="py-1 text-right font-medium">Litros</th></tr></thead>
          <tbody>
            {datos.map((d) => (
              <tr key={d.fecha} className="border-t border-slate-100">
                <td className="py-1.5">{formatoFecha(d.fecha, { weekday: "long", day: "numeric", month: "short" })}</td>
                <td className="py-1.5 text-right tabular-nums">{formatoLitros(d.litros)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="relative">
          {/* Línea de referencia del máximo (recesiva) */}
          <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-slate-200" />
          <span className="pointer-events-none absolute -top-2.5 right-0 bg-white pl-1 text-[10px] text-slate-400 tabular-nums">
            {formatoLitros(maximo)}
          </span>
          <ul className="flex h-40 items-end gap-0.5 border-b border-slate-300" aria-label="Litros reservados por día">
            {datos.map((d, i) => {
              const esHoy = i === datos.length - 1;
              return (
                <li key={d.fecha} className="group relative flex h-full flex-1 items-end justify-center" tabIndex={0}
                    aria-label={`${formatoFecha(d.fecha, { weekday: "long" })}: ${formatoLitros(d.litros)}`}>
                  <div
                    className={`w-full max-w-6 rounded-t transition-[height] duration-500 ${esHoy ? "bg-brand" : "bg-brand-300 group-hover:bg-brand-400"}`}
                    style={{ height: `${(d.litros / maximo) * 100}%`, minHeight: d.litros ? 2 : 0 }}
                  />
                  <div className="pointer-events-none absolute bottom-full z-10 mb-2 hidden whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs text-white shadow-pop group-hover:block group-focus:block">
                    <span className="block text-slate-300">{formatoFecha(d.fecha, { weekday: "short", day: "numeric", month: "short" })}</span>
                    <span className="font-semibold tabular-nums">{formatoLitros(d.litros)}</span>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mt-2 flex gap-0.5">
            {datos.map((d, i) => (
              <span key={d.fecha} className={`flex-1 text-center text-[11px] capitalize ${i === datos.length - 1 ? "font-semibold text-slate-700" : "text-slate-400"}`}>
                {i === datos.length - 1 ? "Hoy" : formatoFecha(d.fecha, { weekday: "short" }).replace(".", "")}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
