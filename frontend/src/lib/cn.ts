/** Une clases CSS ignorando valores falsos: cn("a", cond && "b"). */
export function cn(...clases: (string | false | null | undefined)[]) {
  return clases.filter(Boolean).join(" ");
}
