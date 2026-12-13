import { forwardRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/src/lib/cn";

type Variante = "primario" | "secundario" | "fantasma" | "peligro" | "exito";
type Tamano = "sm" | "md" | "lg";

const VARIANTES: Record<Variante, string> = {
  primario: "bg-brand text-white hover:bg-brand-dark shadow-sm",
  secundario: "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:border-slate-300",
  fantasma: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
  peligro: "bg-rose-600 text-white hover:bg-rose-700 shadow-sm",
  exito: "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm",
};
const TAMANOS: Record<Tamano, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-5 text-base gap-2",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  tamano?: Tamano;
  cargando?: boolean;
  icono?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variante = "primario", tamano = "md", cargando, icono, className, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || cargando}
      className={cn(
        "inline-flex items-center justify-center rounded-xl font-semibold transition-all",
        "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
        VARIANTES[variante], TAMANOS[tamano], className,
      )}
      {...props}
    >
      {cargando ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icono}
      {children}
    </button>
  );
});
