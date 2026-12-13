"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarClock, ClipboardList, Droplets, ShieldCheck, Smartphone, Wallet } from "lucide-react";
import PagoForm from "../components/pagos/PagoForm";
import PublicAssistant from "../components/PublicAssistant";
import QrDescarga from "../components/QrDescarga";
import { ReservaForm } from "../components/publico/ReservaForm";
import { Card } from "../components/ui";
import { obtenerTasaBCV } from "../lib/Bcv.Services";
import { api } from "../lib/api";
import { cn } from "../lib/cn";
import { formatoDecimal, formatoUSD } from "../lib/formato";
import type { Precios } from "../types";

const VENTAJAS = [
  { Icono: ShieldCheck, titulo: "Agua purificada", texto: "Proceso de purificación certificado en cada recarga." },
  { Icono: CalendarClock, titulo: "Entrega programada", texto: "Elige el día y nosotros nos encargamos." },
  { Icono: Smartphone, titulo: "Paga como prefieras", texto: "Pago móvil, transferencia, efectivo o Zelle." },
];

export default function HomePage() {
  const [opcion, setOpcion] = useState<"reserva" | "pago">("reserva");
  const [tasaBCV, setTasaBCV] = useState(0);
  const [precios, setPrecios] = useState<Precios | null>(null);

  useEffect(() => {
    obtenerTasaBCV().then(setTasaBCV);
    api<Precios>("/precios").then(setPrecios).catch(() => setPrecios(null));
  }, []);

  return (
    <div className="min-h-dvh bg-slate-50">
      {/* Cabecera con degradado de marca */}
      <header className="relative overflow-hidden bg-gradient-to-br from-brand-800 via-brand to-brand-500 pb-28 text-white">
        <div className="pointer-events-none absolute -right-20 -top-20 size-80 rounded-full bg-cyan-300/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 size-96 rounded-full bg-brand-300/20 blur-3xl" />
        <nav className="relative mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
          <span className="flex items-center gap-2.5 font-bold">
            <span className="grid size-9 place-items-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur"><Droplets className="size-5" /></span>
            Camacho Store
          </span>
          {tasaBCV > 0 && (
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium ring-1 ring-white/20 backdrop-blur">
              BCV {formatoDecimal(tasaBCV)} Bs/$
            </span>
          )}
        </nav>
        <div className="relative mx-auto max-w-5xl px-5 pt-8 sm:pt-12">
          <h1 className="max-w-xl text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
            Agua purificada, lista cuando la necesitas.
          </h1>
          <p className="mt-4 max-w-lg text-base text-brand-100 sm:text-lg">
            Reserva tus botellones en segundos y reporta tu pago sin salir de casa.
            {precios?.envases.length ? (
              <> Envases de {precios.envases.map((e) => e.litros).join(", ").replace(/, (\d+)$/, " y $1")} L desde{" "}
                <strong className="text-white">{formatoUSD(Math.min(...precios.envases.map((e) => e.precio_usd)))}</strong>.</>
            ) : null}
          </p>
        </div>
      </header>

      <main className="relative mx-auto -mt-20 grid max-w-5xl gap-6 px-5 pb-16 lg:grid-cols-[minmax(0,28rem)_1fr]">
        <Card className="p-5 shadow-pop sm:p-6">
          <div role="tablist" aria-label="¿Qué quieres hacer?" className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            {([["reserva", "Reservar", ClipboardList], ["pago", "Reportar pago", Wallet]] as const).map(([id, etiqueta, Icono]) => (
              <button key={id} role="tab" aria-selected={opcion === id} onClick={() => setOpcion(id)}
                      className={cn("flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition",
                        opcion === id ? "bg-white text-brand shadow-sm" : "text-slate-500 hover:text-slate-700")}>
                <Icono className="size-4" /> {etiqueta}
              </button>
            ))}
          </div>
          {opcion === "reserva" ? <ReservaForm precios={precios} tasaBCV={tasaBCV} /> : <PagoForm />}
        </Card>

        <div className="flex flex-col gap-6 lg:pt-24">
          <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            {VENTAJAS.map(({ Icono, titulo, texto }) => (
              <li key={titulo} className="flex gap-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200/70">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand"><Icono className="size-5" /></span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{titulo}</p>
                  <p className="text-xs text-slate-500">{texto}</p>
                </div>
              </li>
            ))}
          </ul>
          <QrDescarga />
        </div>
      </main>

      <footer className="border-t border-slate-200 pb-24 pt-6 text-center text-xs text-slate-400 sm:pb-6">
        © {new Date().getFullYear()} Camacho Store · <Link href="/admin" className="hover:text-slate-600">Acceso administrador</Link>
      </footer>

      <PublicAssistant />
    </div>
  );
}
