"use client";

import { useState } from "react";
import { CalendarDays, CircleCheck, Minus, Plus } from "lucide-react";
import { Button, Field, Input } from "@/src/components/ui";
import { api, hoyLocal, mensajeDeError } from "@/src/lib/api";
import { cn } from "@/src/lib/cn";
import { formatoBs, formatoDecimal, formatoDetalle, formatoFecha, formatoLitros, formatoUSD } from "@/src/lib/formato";
import type { Envase, Precios, Reserva } from "@/src/types";

const MAX_POR_ENVASE = 50;
const ENVASE_INICIAL = 19;

/** Icono de garrafa cuya altura crece con el tamaño del envase. */
function Garrafa({ litros, maximo, activa }: { litros: number; maximo: number; activa: boolean }) {
  const alto = 18 + (litros / maximo) * 18;
  return (
    <svg viewBox="0 0 24 40" className="w-6 shrink-0" style={{ height: alto }} aria-hidden>
      <rect x="9" y="0" width="6" height="5" rx="1.5" className={activa ? "fill-brand-700" : "fill-slate-300"} />
      <rect x="2" y="5" width="20" height="35" rx="6" className={activa ? "fill-brand-400" : "fill-slate-200"} />
      <rect x="5" y="14" width="4" height="18" rx="2" className="fill-white/40" />
    </svg>
  );
}

function FilaEnvase({ envase, cantidad, maximo, onCambio }: {
  envase: Envase; cantidad: number; maximo: number; onCambio: (n: number) => void;
}) {
  const activa = cantidad > 0;
  return (
    <li className={cn("flex items-center gap-3 rounded-2xl border p-3 transition",
      activa ? "border-brand-300 bg-brand-50/60" : "border-slate-200 bg-white")}>
      <span className="grid h-10 w-8 place-items-end justify-center">
        <Garrafa litros={envase.litros} maximo={maximo} activa={activa} />
      </span>
      <div className="flex-1">
        <p className="text-sm font-bold text-slate-900">{envase.litros} litros</p>
        <p className="text-xs text-slate-500">{formatoUSD(envase.precio_usd)} por recarga</p>
      </div>
      <div className="flex items-center rounded-xl border border-slate-200 bg-white">
        <button type="button" onClick={() => onCambio(cantidad - 1)} disabled={cantidad <= 0}
                aria-label={`Quitar un envase de ${envase.litros} L`}
                className="grid size-9 place-items-center text-slate-600 hover:text-brand disabled:opacity-30"><Minus className="size-4" /></button>
        <span className="w-7 text-center font-bold tabular-nums" aria-live="polite"
              aria-label={`${cantidad} envases de ${envase.litros} L`}>{cantidad}</span>
        <button type="button" onClick={() => onCambio(cantidad + 1)} disabled={cantidad >= MAX_POR_ENVASE}
                aria-label={`Añadir un envase de ${envase.litros} L`}
                className="grid size-9 place-items-center text-slate-600 hover:text-brand disabled:opacity-30"><Plus className="size-4" /></button>
      </div>
    </li>
  );
}

export function ReservaForm({ precios, tasaBCV }: { precios: Precios | null; tasaBCV: number }) {
  const envases = precios?.envases ?? [];
  const [cliente, setCliente] = useState("");
  const [cantidades, setCantidades] = useState<Record<number, number>>({ [ENVASE_INICIAL]: 1 });
  const [fecha, setFecha] = useState(hoyLocal);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [creada, setCreada] = useState<Reserva | null>(null);

  const items = envases
    .map((e) => ({ envase: e.litros, cantidad: cantidades[e.litros] ?? 0, precio: e.precio_usd }))
    .filter((i) => i.cantidad > 0);
  const litros = items.reduce((a, i) => a + i.envase * i.cantidad, 0);
  const estimadoUSD = items.reduce((a, i) => a + i.precio * i.cantidad, 0);
  const maximo = Math.max(1, ...envases.map((e) => e.litros));

  const cambiar = (litrosEnvase: number, n: number) =>
    setCantidades((c) => ({ ...c, [litrosEnvase]: Math.min(MAX_POR_ENVASE, Math.max(0, n)) }));

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!items.length) {
      setError("Elige al menos un envase para recargar");
      return;
    }
    setCargando(true);
    setError("");
    try {
      const reserva = await api<Reserva>("/reservas", {
        method: "POST",
        json: { cliente, fecha, items: items.map(({ envase, cantidad }) => ({ envase, cantidad })) },
      });
      setCreada(reserva);
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setCargando(false);
    }
  }

  if (creada) {
    return (
      <div className="flex flex-col items-center gap-4 py-4 text-center animate-entrada">
        <span className="grid size-14 place-items-center rounded-full bg-emerald-50">
          <CircleCheck className="size-8 text-emerald-500" />
        </span>
        <div>
          <p className="text-lg font-bold text-slate-900">¡Reserva confirmada!</p>
          <p className="text-sm text-slate-500">Te esperamos, {creada.cliente.split(" ")[0]}.</p>
        </div>
        <dl className="grid w-full grid-cols-3 divide-x divide-slate-200 rounded-2xl bg-slate-50 py-3 text-sm">
          <div><dt className="text-xs text-slate-500">Pedido</dt><dd className="font-bold">#{creada.id}</dd></div>
          <div><dt className="text-xs text-slate-500">Cantidad</dt><dd className="font-bold">{formatoLitros(creada.litros)}</dd></div>
          <div><dt className="text-xs text-slate-500">Total</dt><dd className="font-bold text-brand">{formatoUSD(creada.total)}</dd></div>
        </dl>
        {creada.detalle && <p className="text-sm font-medium text-slate-700">{formatoDetalle(creada.detalle)}</p>}
        <p className="flex items-center gap-1.5 text-sm text-slate-600">
          <CalendarDays className="size-4 text-slate-400" /> Entrega: {formatoFecha(creada.fecha, { weekday: "long", day: "numeric", month: "long" })}
        </p>
        <Button variante="secundario" onClick={() => { setCreada(null); setCliente(""); setCantidades({ [ENVASE_INICIAL]: 1 }); }}>
          Hacer otra reserva
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-5">
      <Field label="Tu nombre">
        {(id) => <Input id={id} value={cliente} onChange={(e) => setCliente(e.target.value)} placeholder="Ej. María Pérez" required maxLength={80} autoComplete="name" />}
      </Field>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-xs font-semibold text-slate-600">¿Qué envases recargamos?</legend>
        {envases.length === 0 ? (
          <div className="h-48 animate-pulse rounded-2xl bg-slate-100" />
        ) : (
          <ul className="flex flex-col gap-2">
            {envases.map((e) => (
              <FilaEnvase key={e.litros} envase={e} cantidad={cantidades[e.litros] ?? 0} maximo={maximo}
                          onCambio={(n) => cambiar(e.litros, n)} />
            ))}
          </ul>
        )}
      </fieldset>

      <Field label="Fecha de entrega">
        {(id) => <Input id={id} type="date" value={fecha} min={hoyLocal()} onChange={(e) => setFecha(e.target.value)} required />}
      </Field>

      <div className="flex items-end justify-between gap-3 rounded-2xl bg-gradient-to-br from-brand-50 to-cyan-50 p-4 ring-1 ring-brand-100">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-brand-700">Total estimado · {formatoLitros(litros)}</p>
          <p className="truncate text-[11px] text-slate-500">{formatoDetalle([...items].reverse()) || "Sin envases"}</p>
          {tasaBCV > 0 && <p className="text-[11px] text-slate-500">Tasa BCV: {formatoDecimal(tasaBCV)} Bs/$</p>}
        </div>
        <div className="shrink-0 text-right">
          <p className="text-2xl font-bold tracking-tight text-brand tabular-nums">{precios ? formatoUSD(estimadoUSD) : "—"}</p>
          {tasaBCV > 0 && precios && <p className="text-xs font-semibold text-emerald-700 tabular-nums">{formatoBs(estimadoUSD * tasaBCV)}</p>}
        </div>
      </div>

      {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      <Button type="submit" tamano="lg" cargando={cargando} disabled={!items.length}>Confirmar reserva</Button>
    </form>
  );
}
