// Cliente único para hablar con el backend.
// Todas las rutas son relativas (/api/...): next.config.ts las reenvía a Flask.

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public detalles: { campo: string; mensaje: string }[] = [],
  ) {
    super(message);
  }
}

type Opciones = Omit<RequestInit, "body"> & { json?: unknown };

export async function api<T>(ruta: string, { json, headers, ...resto }: Opciones = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${ruta}`, {
      ...resto,
      credentials: "same-origin",
      headers: json !== undefined ? { "Content-Type": "application/json", ...headers } : headers,
      body: json !== undefined ? JSON.stringify(json) : undefined,
    });
  } catch {
    throw new ApiError("No hay conexión con el servidor", 0);
  }

  const datos = await res.json().catch(() => null);
  if (!res.ok) {
    // Sesión caducada dentro del panel: volver al login.
    // Recarga completa a propósito: descarta todo el estado en memoria del panel.
    if (res.status === 401 && esPanelAdmin()) {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/admin/login";
    }
    throw new ApiError(datos?.error ?? `Error ${res.status}`, res.status, datos?.detalles ?? []);
  }
  return datos as T;
}

function esPanelAdmin() {
  return typeof window !== "undefined"
    && window.location.pathname.startsWith("/admin")
    && window.location.pathname !== "/admin/login";
}

/** Texto legible para mostrar al usuario a partir de cualquier error. */
export function mensajeDeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.detalles.length) {
      return error.detalles.map((d) => `${d.campo}: ${d.mensaje}`).join(" · ");
    }
    return error.message;
  }
  return "Ocurrió un error inesperado";
}

/** Fecha de hoy en la zona horaria del navegador, formato YYYY-MM-DD.
 *  (toISOString() usa UTC: en Venezuela, después de las 8 p. m. daba el día siguiente). */
export function hoyLocal(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}
