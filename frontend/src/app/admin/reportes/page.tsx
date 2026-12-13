"use client";

import { useState } from "react";
import { Download, FileText } from "lucide-react";
import { PageHeader } from "@/src/components/admin/AdminShell";
import { Button, Card, CardHeader, Field, Input, StatCard, useToast } from "@/src/components/ui";
import { useApi } from "@/src/hooks/useApi";
import { hoyLocal } from "@/src/lib/api";
import { cn } from "@/src/lib/cn";
import { formatoUSD } from "@/src/lib/formato";
import type { Resumen } from "@/src/types";

function restarDias(iso: string, dias: number) {
  const [a, m, d] = iso.split("-").map(Number);
  const f = new Date(a, m - 1, d - dias);
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;
}

export default function ReportesPage() {
  const hoy = hoyLocal();
  const PRESETS = [
    { etiqueta: "Últimos 7 días", desde: restarDias(hoy, 6), hasta: hoy },
    { etiqueta: "Últimos 30 días", desde: restarDias(hoy, 29), hasta: hoy },
    { etiqueta: "Este mes", desde: `${hoy.slice(0, 7)}-01`, hasta: hoy },
  ];
  const [desde, setDesde] = useState(PRESETS[1].desde);
  const [hasta, setHasta] = useState(hoy);
  const [descargando, setDescargando] = useState(false);
  const resumen = useApi<Resumen>("/reportes/resumen");
  const toast = useToast();

  async function descargar() {
    setDescargando(true);
    try {
      const res = await fetch(`/api/reportes/pdf?desde=${desde}&hasta=${hasta}`, { credentials: "same-origin" });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "No se pudo generar el PDF");
      const url = URL.createObjectURL(await res.blob());
      const enlace = Object.assign(document.createElement("a"), { href: url, download: `camacho-store_${desde}_${hasta}.pdf` });
      enlace.click();
      URL.revokeObjectURL(url);
      toast("Reporte descargado");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Error al descargar", "error");
    } finally {
      setDescargando(false);
    }
  }

  const r = resumen.data;
  return (
    <>
      <PageHeader titulo="Reportes" descripcion="Genera un PDF con reservas, pagos y recargas del periodo que elijas." />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard etiqueta="Ingresos históricos" valor={r && formatoUSD(r.total_ingresos)} cargando={!r} tono="emerald" icono={<FileText className="size-5" />} />
        <StatCard etiqueta="Reservas entregadas" valor={r?.reservas_entregadas} cargando={!r} icono={<FileText className="size-5" />} />
        <StatCard etiqueta="Reservas canceladas" valor={r?.reservas_canceladas} cargando={!r} tono="amber" icono={<FileText className="size-5" />} />
      </div>

      <Card className="max-w-2xl">
        <CardHeader titulo="Reporte en PDF" descripcion="Tablas detalladas con totales del periodo" icono={<FileText className="size-5" />} />
        <div className="flex flex-col gap-5 p-5">
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => {
              const activo = p.desde === desde && p.hasta === hasta;
              return (
                <button key={p.etiqueta} onClick={() => { setDesde(p.desde); setHasta(p.hasta); }}
                        className={cn("rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                          activo ? "border-brand bg-brand text-white" : "border-slate-200 text-slate-600 hover:border-slate-300")}>
                  {p.etiqueta}
                </button>
              );
            })}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Desde">{(id) => <Input id={id} type="date" value={desde} max={hasta} onChange={(e) => setDesde(e.target.value)} />}</Field>
            <Field label="Hasta">{(id) => <Input id={id} type="date" value={hasta} min={desde} onChange={(e) => setHasta(e.target.value)} />}</Field>
          </div>
          <Button tamano="lg" onClick={descargar} cargando={descargando} icono={<Download className="size-4" />} className="sm:self-start">
            Descargar PDF
          </Button>
        </div>
      </Card>
    </>
  );
}
