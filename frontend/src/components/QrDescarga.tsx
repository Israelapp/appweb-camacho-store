"use client";

import { useEffect, useRef } from "react";
import QRCode from "qrcode";
import { Download, QrCode } from "lucide-react";
import { Button } from "./ui";

export default function QrDescarga() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    // La URL solo existe en el navegador; se dibuja directamente sin pasar por estado.
    if (canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, window.location.origin, { width: 132, margin: 1, color: { dark: "#063f5f" } })
        .catch((e: unknown) => console.error(e));
    }
  }, []);

  function descargar() {
    if (!canvasRef.current) return;
    Object.assign(document.createElement("a"), {
      href: canvasRef.current.toDataURL("image/png"),
      download: "camacho-store-qr.png",
    }).click();
  }

  return (
    <div className="flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200/70">
      <canvas ref={canvasRef} className="size-[132px] shrink-0 rounded-lg" aria-label="Código QR de la tienda" />
      <div className="flex flex-col gap-2">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900"><QrCode className="size-4 text-brand" /> Llévala en tu móvil</p>
        <p className="text-xs text-slate-500">Escanea el código o compártelo con tus vecinos.</p>
        <Button variante="secundario" tamano="sm" icono={<Download className="size-3.5" />} onClick={descargar} className="self-start">
          Descargar QR
        </Button>
      </div>
    </div>
  );
}
