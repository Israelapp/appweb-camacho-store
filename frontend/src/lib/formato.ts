// narrowSymbol: "$0,80" en vez de "USD 0,80"
const usd = new Intl.NumberFormat("es-VE", { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol" });
const decimal = new Intl.NumberFormat("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = new Intl.NumberFormat("es-VE");

export const formatoUSD = (n: number | null | undefined) => usd.format(n ?? 0);
export const formatoBs = (n: number) => `Bs. ${decimal.format(n)}`;
export const formatoDecimal = (n: number) => decimal.format(n);
export const formatoNumero = (n: number | null | undefined) => num.format(n ?? 0);
export const formatoLitros = (n: number | null | undefined) => `${num.format(n ?? 0)} L`;

/** [{envase: 19, cantidad: 2}, {envase: 5, cantidad: 1}] -> "2 × 19 L + 1 × 5 L" */
export function formatoDetalle(detalle: { envase: number; cantidad: number }[] | null | undefined) {
  return detalle?.length ? detalle.map((d) => `${d.cantidad} × ${d.envase} L`).join(" + ") : "";
}

/** "2026-12-13" -> "13 dic 2026" sin desfase de zona horaria. */
export function formatoFecha(iso: string | null | undefined, opciones?: Intl.DateTimeFormatOptions) {
  if (!iso) return "—";
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(a, m - 1, d).toLocaleDateString("es-VE", opciones ?? { day: "numeric", month: "short", year: "numeric" });
}
