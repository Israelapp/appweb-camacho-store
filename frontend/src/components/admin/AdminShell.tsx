"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ClipboardList, Droplets, FileText, LayoutDashboard, LogOut, Menu, Store, Wallet, X,
} from "lucide-react";
import { api } from "@/src/lib/api";
import { cn } from "@/src/lib/cn";
import { formatoDetalle } from "@/src/lib/formato";
import { useApi } from "@/src/hooks/useApi";
import { useToast } from "@/src/components/ui";
import type { Reserva } from "@/src/types";

const NAV = [
  { href: "/admin", etiqueta: "Resumen", Icono: LayoutDashboard },
  { href: "/admin/reservas", etiqueta: "Reservas", Icono: ClipboardList },
  { href: "/admin/pagos", etiqueta: "Pagos", Icono: Wallet },
  { href: "/admin/recargas", etiqueta: "Recargas", Icono: Droplets },
  { href: "/admin/reportes", etiqueta: "Reportes", Icono: FileText },
];

/** Avisa con un toast cuando entra una reserva nueva mientras el panel está abierto. */
function useAvisoReservasNuevas() {
  const { data } = useApi<Reserva[]>("/reservas", { intervalo: 15_000 });
  const vistos = useRef<Set<number> | null>(null);
  const toast = useToast();

  useEffect(() => {
    if (!data) return;
    if (vistos.current) {
      for (const r of data) {
        if (!vistos.current.has(r.id)) toast(`Nueva reserva: ${r.cliente} · ${formatoDetalle(r.detalle) || `${r.litros} L`}`);
      }
    }
    vistos.current = new Set(data.map((r) => r.id));
  }, [data, toast]);

  return data?.filter((r) => r.estado === "pendiente").length ?? 0;
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const pendientes = useAvisoReservasNuevas();

  const salir = async () => {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/admin/login");
    router.refresh();
  };

  const navegacion = (
    <nav className="flex flex-col gap-1" aria-label="Panel de administración">
      {NAV.map(({ href, etiqueta, Icono }) => {
        const activo = href === "/admin" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setMenuAbierto(false)}
            aria-current={activo ? "page" : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
              activo ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/5 hover:text-white",
            )}
          >
            <Icono className={cn("size-[18px]", activo ? "text-brand-300" : "text-slate-500 group-hover:text-slate-300")} />
            <span className="flex-1">{etiqueta}</span>
            {href === "/admin/reservas" && pendientes > 0 && (
              <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[11px] font-bold text-amber-300 tabular-nums">
                {pendientes}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  const lateral = (
    <div className="flex h-full flex-col gap-8 p-4">
      <Link href="/admin" className="flex items-center gap-3 px-2 pt-2">
        <span className="grid size-9 place-items-center rounded-xl bg-brand-500 text-white shadow-lg shadow-brand-900/50">
          <Droplets className="size-5" />
        </span>
        <span>
          <span className="block text-sm font-bold text-white">Camacho Store</span>
          <span className="block text-xs text-slate-400">Panel de gestión</span>
        </span>
      </Link>
      <div className="flex-1">{navegacion}</div>
      <div className="flex flex-col gap-1 border-t border-white/10 pt-4">
        <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-400 hover:bg-white/5 hover:text-white">
          <Store className="size-[18px]" /> Ver tienda pública
        </Link>
        <button onClick={salir} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-400 hover:bg-rose-500/10 hover:text-rose-300">
          <LogOut className="size-[18px]" /> Cerrar sesión
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-slate-50 lg:pl-64">
      {/* Escritorio */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 bg-slate-950 lg:block print:hidden">{lateral}</aside>

      {/* Móvil */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur lg:hidden print:hidden">
        <span className="flex items-center gap-2 text-sm font-bold">
          <Droplets className="size-5 text-brand" /> Camacho Store
        </span>
        <button onClick={() => setMenuAbierto(true)} aria-label="Abrir menú" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100">
          <Menu className="size-5" />
        </button>
      </header>
      {menuAbierto && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setMenuAbierto(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-slate-950 animate-entrada">
            <button onClick={() => setMenuAbierto(false)} aria-label="Cerrar menú" className="absolute right-3 top-4 rounded-lg p-2 text-slate-400 hover:bg-white/10">
              <X className="size-5" />
            </button>
            {lateral}
          </aside>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}

export function PageHeader({ titulo, descripcion, acciones }: {
  titulo: string; descripcion?: string; acciones?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{titulo}</h1>
        {descripcion && <p className="mt-1 text-sm text-slate-500">{descripcion}</p>}
      </div>
      {acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}
    </div>
  );
}
