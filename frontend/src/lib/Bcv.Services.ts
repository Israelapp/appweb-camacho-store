import { api } from "./api";

export interface BCVResponse {
  success: boolean;
  moneda: string;
  tasa: number;
  fuente: string;
  cached?: boolean;
}

/** Tasa oficial Bs/USD. Devuelve 0 si no está disponible (la UI oculta el monto en Bs). */
export async function obtenerTasaBCV(): Promise<number> {
  try {
    const data = await api<BCVResponse>("/bcv/tasa", { cache: "no-store" });
    return data.tasa;
  } catch (error) {
    console.error("No se pudo obtener la tasa BCV:", error);
    return 0;
  }
}
