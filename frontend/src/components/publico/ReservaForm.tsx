"use client";

import { useState } from "react";
import { CalendarDays, CircleCheck, Minus, Plus } from "lucide-react";
import { Button, Field, Input } from "@/src/components/ui";
import { api, hoyLocal, mensajeDeError } from "@/src/lib/api";
import { formatoBs, formatoDecimal, formatoFecha, formatoLitros, formatoUSD } from "@/src/lib/formato";
import type { Precios, Reserva } from "@/src/types";

const RAPIDOS = [1, 2, 3, 5];
const MAX_BOTELLONES = 50;

export function ReservaForm({ precios, tasaBCV }: { precios: Precios | null; tasaBCV: number }) {
  const litrosPorBotellon = precios?.litros_por_botellon ?? 19;
  const [cliente, setCliente] = useState("");
  const [botellones, setBotellones] = useState(1);
  const [fecha, setFecha] = useState(hoyLocal);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [creada, setCreada] = useState<Reserva | null>(null);

  const litros = botellones * litrosPorBotellon;
  const estimadoUSD = litros * (precios?.precio_por_litro_usd ?? 0);
  const cambiar = (n: number) => setBotellones(Math.min(MAX_BOTELLONES, Math.max(1, n)));

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setCargando(true);
    setError("");
    try {
      setCreada(await api<Reserva>("/reservas", { method: "POST", json: { cliente, litros, fecha } }));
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
        <p className="flex items-center gap-1.5 text-sm text-slate-600">
          <CalendarDays className="size-4 text-slate-400" /> Entrega: {formatoFecha(creada.fecha, { weekday: "long", day: "numeric", month: "long" })}
        </p>
        <Button variante="secundario" onClick={() => { setCreada(null); setCliente(""); setBotellones(1); }}>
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

      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-slate-600">Botellones de {litrosPorBotellon} L</span>
        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-xl border border-slate-200 bg-white">
            <button type="button" onClick={() => cambiar(botellones - 1)} disabled={botellones <= 1} aria-label="Quitar un botellón"
                    className="grid size-11 place-items-center text-slate-600 hover:text-brand disabled:opacity-30"><Minus className="size-4" /></button>
            <span className="w-10 text-center text-lg font-bold tabular-nums" aria-live="polite">{botellones}</span>
            <button type="button" onClick={() => cambiar(botellones + 1)} disabled={botellones >= MAX_BOTELLONES} aria-label="Añadir un botellón"
                    className="grid size-11 place-items-center text-slate-600 hover:text-brand disabled:opacity-30"><Plus className="size-4" /></button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {RAPIDOS.map((n) => (
              <button key={n} type="button" onClick={() => setBotellones(n)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${botellones === n ? "border-brand bg-brand text-white shadow-sm" : "border-slate-200 text-slate-600 hover:border-slate-300"}`}>
                {n}
              </button>
            ))}
          </div>
        </div>
        <span className="text-xs text-slate-500">{formatoLitros(litros)} en total</span>
      </div>

      <Field label="Fecha de entrega">
        {(id) => <Input id={id} type="date" value={fecha} min={hoyLocal()} onChange={(e) => setFecha(e.target.value)} required />}
      </Field>

      <div className="flex items-end justify-between rounded-2xl bg-gradient-to-br from-brand-50 to-cyan-50 p-4 ring-1 ring-brand-100">
        <div>
          <p className="text-xs font-semibold text-brand-700">Total estimado</p>
          {tasaBCV > 0 && <p className="text-[11px] text-slate-500">Tasa BCV: {formatoDecimal(tasaBCV)} Bs/$</p>}
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold tracking-tight text-brand tabular-nums">{precios ? formatoUSD(estimadoUSD) : "—"}</p>
          {tasaBCV > 0 && precios && <p className="text-xs font-semibold text-emerald-700 tabular-nums">{formatoBs(estimadoUSD * tasaBCV)}</p>}
        </div>
      </div>

      {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      <Button type="submit" tamano="lg" cargando={cargando}>Confirmar reserva</Button>
    </form>
  );
}
