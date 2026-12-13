"use client";

import { useCallback, useEffect, useState } from "react";
import { api, mensajeDeError } from "@/src/lib/api";

interface Estado<T> {
  data?: T;
  error?: string;
  cargando: boolean;
}

/**
 * Carga `ruta` del backend y, si se indica `intervalo`, la refresca periódicamente
 * solo mientras la pestaña está visible (y al volver a ella).
 * Si una recarga falla, se conservan los últimos datos buenos.
 */
export function useApi<T>(ruta: string, { intervalo }: { intervalo?: number } = {}) {
  const [estado, setEstado] = useState<Estado<T>>({ cargando: true });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let vivo = true;

    const cargar = async () => {
      try {
        const data = await api<T>(ruta);
        if (vivo) setEstado({ data, cargando: false });
      } catch (e) {
        if (vivo) setEstado((s) => ({ ...s, error: mensajeDeError(e), cargando: false }));
      }
    };
    const siVisible = () => {
      if (document.visibilityState === "visible") void cargar();
    };

    void cargar();
    const id = intervalo ? setInterval(siVisible, intervalo) : undefined;
    document.addEventListener("visibilitychange", siVisible);
    return () => {
      vivo = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", siVisible);
    };
  }, [ruta, intervalo, version]);

  const recargar = useCallback(() => setVersion((v) => v + 1), []);

  /** Actualización optimista local (p. ej. tras cambiar un estado). */
  const mutar = useCallback((fn: (actual: T) => T) => {
    setEstado((s) => (s.data === undefined ? s : { ...s, data: fn(s.data) }));
  }, []);

  return { ...estado, recargar, mutar };
}
