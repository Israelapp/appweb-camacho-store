import { forwardRef, useId } from "react";
import { cn } from "@/src/lib/cn";

const BASE =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-xs transition " +
  "placeholder:text-slate-400 focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-100 " +
  "disabled:bg-slate-50 disabled:text-slate-500";

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(BASE, "h-11", className)} {...props} />;
  },
);

export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, ...props }, ref) {
    return <select ref={ref} className={cn(BASE, "h-11 pr-8", className)} {...props} />;
  },
);

/** Etiqueta + control + ayuda. El control recibe el id automáticamente vía render prop. */
export function Field({ label, ayuda, children }: {
  label: string; ayuda?: React.ReactNode; children: (id: string) => React.ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold text-slate-600">{label}</label>
      {children(id)}
      {ayuda && <p className="text-xs text-slate-500">{ayuda}</p>}
    </div>
  );
}
