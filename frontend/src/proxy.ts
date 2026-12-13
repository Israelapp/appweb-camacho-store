import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Next 16: "middleware" pasó a llamarse "proxy".
// Esto es solo una comprobación optimista para no mostrar el panel vacío:
// la autorización REAL la hace Flask (@require_admin) en cada petición a /api.
const COOKIE_SESION = "cs_session";

export function proxy(request: NextRequest) {
  const tieneSesion = Boolean(request.cookies.get(COOKIE_SESION)?.value);
  const { pathname } = request.nextUrl;
  const esLogin = pathname === "/admin/login";

  if (!esLogin && !tieneSesion) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  if (esLogin && tieneSesion) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
