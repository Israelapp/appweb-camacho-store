"use client";

import { useState } from "react";
import { Droplets } from "lucide-react";
import { Button, Field, Input } from "@/src/components/ui";
import { api, hoyLocal, mensajeDeError } from "@/src/lib/api";
import type { Recarga } from "@/src/types";

export function RecargaForm({ capacidad = 12000, onExito }: { capacidad?: number; onExito: (r: Recarga) => void }) {
  const [litros, setLitros] = useState(String(capacidad));
  const [fecha, setFecha] = useState(hoyLocal);
  const [notas, setNotas] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setCargando(true);
    setError("");
    try {
      onExito(await api<Recarga>("/recargas", { method: "POST", json: { litros: Number(litros), fecha, notas } }));
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setCargando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Litros recibidos" ayuda={`Capacidad: ${capacidad.toLocaleString("es-VE")} L`}>
          {(id) => <Input id={id} type="number" min="1" max={capacidad} value={litros} onChange={(e) => setLitros(e.target.value)} required />}
        </Field>
        <Field label="Fecha">
          {(id) => <Input id={id} type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} required />}
        </Field>
      </div>
      <Field label="Notas (opcional)">
        {(id) => <Input id={id} value={notas} onChange={(e) => setNotas(e.target.value)} maxLength={255} placeholder="Ej. Llegó a media presión" />}
      </Field>
      {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      <Button type="submit" cargando={cargando} icono={<Droplets className="size-4" />}>Guardar recarga</Button>
    </form>
  );
}
