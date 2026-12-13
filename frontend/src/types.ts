// Tipos compartidos: deben coincidir con los to_dict() del backend.

export type EstadoReserva = "pendiente" | "entregado" | "cancelado";
export const ESTADOS_RESERVA: EstadoReserva[] = ["pendiente", "entregado", "cancelado"];

export interface DetalleEnvase {
  envase: number;   // litros del envase
  cantidad: number;
  subtotal: number;
}

export interface Reserva {
  id: number;
  cliente: string;
  litros: number;
  total: number | null;
  detalle: DetalleEnvase[] | null;
  estado: EstadoReserva;
  fecha: string | null;
}

export interface Pago {
  id: number;
  cliente: string;
  monto: number;
  metodo: string;
  fecha: string | null;
}

export interface Recarga {
  id: number;
  litros: number;
  fecha: string;
  notas: string | null;
  created_at: string | null;
}

export interface Producto {
  id: number;
  nombre: string;
  cantidad: number;
  precio: number;
}

export interface Cliente {
  id: number;
  nombre: string;
  telefono: string;
  direccion: string;
}

export interface Resumen {
  total_clientes: number;
  reservas_pendientes: number;
  reservas_entregadas: number;
  reservas_canceladas: number;
  total_ingresos: number;
  total_stock: number;
}

export interface Tanque {
  capacidad: number;
  disponible: number;
  reservado_pendiente: number;
  porcentaje: number;
  tanques: { nombre: string; capacidad: number }[];
}

export interface Dashboard {
  reservas_hoy: number;
  litros_hoy: number;
  ingresos_mes: number;
  facturado_mes: number;
  litros_ultimos_7_dias: { fecha: string; litros: number }[];
  resumen: Resumen;
  tanque: Tanque;
}

export interface Tanque {
  capacidad: number;
  disponible: number;
  reservado_pendiente: number;
  porcentaje: number;
  tanques: { nombre: string; capacidad: number }[];
}

export interface Dashboard {
  reservas_hoy: number;
  litros_hoy: number;
  ingresos_mes: number;
  facturado_mes: number;
  litros_ultimos_7_dias: { fecha: string; litros: number }[];
  resumen: Resumen;
  tanque: Tanque;
}

export interface Envase {
  litros: number;
  precio_usd: number;
}

export interface Precios {
  envases: Envase[];
  precio_botellon_usd: number;
  litros_por_botellon: number;
  precio_por_litro_usd: number;
}

// --- Generador de fichas con IA ---
export interface SEOMetadata {
  meta_title: string;
  meta_description: string;
  keywords: string[];
}

export interface SocialMediaCopy {
  caption: string;
  hashtags: string[];
}

export interface ProductoAIGenerado {
  title: string;
  description: string;
  seo: SEOMetadata;
  social_copy: SocialMediaCopy;
}

export interface GenerarProductoPayload {
  name: string;
  category: string;
  key_features: string;
}
