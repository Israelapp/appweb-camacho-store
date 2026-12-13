"use client";

import { useState } from "react";
import { CircleCheck, Send } from "lucide-react";
import { Button, Field, Input, Select } from "@/src/components/ui";
import { api, hoyLocal, mensajeDeError } from "@/src/lib/api";
import { formatoUSD } from "@/src/lib/formato";
import type { Pago } from "@/src/types";

const METODOS = ["Pago móvil", "Transferencia", "Efectivo (USD)", "Efectivo (Bs)", "Zelle", "Otro"];

/** Formulario de pago. En la web pública el cliente reporta su pago; en el panel lo registra el admin. */
export default function PagoForm({ onExito, textoBoton = "Reportar pago" }: {
  onExito?: (pago: Pago) => void; textoBoton?: string;
}) {
  const [cliente, setCliente] = useState("");
  const [monto, setMonto] = useState("");
  const [metodo, setMetodo] = useState(METODOS[0]);
  const [fecha, setFecha] = useState(hoyLocal);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [registrado, setRegistrado] = useState<Pago | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setCargando(true);
    setError("");
    try {
      const pago = await api<Pago>("/pagos", {
        method: "POST",
        json: { cliente, monto: Number(monto), metodo, fecha },
      });
      setRegistrado(pago);
      setCliente("");
      setMonto("");
      onExito?.(pago);
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setCargando(false);
    }
  }

  if (registrado && !onExito) {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center animate-entrada">
        <CircleCheck className="size-12 text-emerald-500" />
        <div>
          <p className="font-bold text-slate-900">¡Pago reportado!</p>
          <p className="text-sm text-slate-500">
            {formatoUSD(registrado.monto)} vía {registrado.metodo}. Lo verificaremos en breve.
          </p>
        </div>
        <Button variante="secundario" onClick={() => setRegistrado(null)}>Reportar otro pago</Button>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-4">
      <Field label="Nombre del cliente">
        {(id) => <Input id={id} value={cliente} onChange={(e) => setCliente(e.target.value)} placeholder="Ej. María Pérez" required maxLength={80} autoComplete="name" />}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Monto (USD)">
          {(id) => <Input id={id} type="number" inputMode="decimal" step="0.01" min="0.01" value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="0,00" required />}
        </Field>
        <Field label="Fecha">
          {(id) => <Input id={id} type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} required />}
        </Field>
      </div>
      <Field label="Método de pago">
        {(id) => (
          <Select id={id} value={metodo} onChange={(e) => setMetodo(e.target.value)}>
            {METODOS.map((m) => <option key={m}>{m}</option>)}
          </Select>
        )}
      </Field>
      {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      <Button type="submit" tamano="lg" cargando={cargando} icono={<Send className="size-4" />}>{textoBoton}</Button>
    </form>
  );
}
