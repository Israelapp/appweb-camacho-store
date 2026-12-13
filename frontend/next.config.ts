import type { NextConfig } from "next";

// URL del backend Flask. Solo la conoce el servidor de Next (no lleva NEXT_PUBLIC_),
// así que no aparece en el JavaScript que descarga el navegador.
const BACKEND_URL =
  process.env.BACKEND_URL ??
  (process.env.NODE_ENV === "development" ? "http://127.0.0.1:5000" : "https://api.camacho-store.com");

const nextConfig: NextConfig = {
  // El navegador llama a /api/* en el mismo dominio de Vercel y Next lo reenvía a Flask.
  // Así la cookie de sesión es "de primera parte" y no hace falta CORS.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }];
  },
};

export default nextConfig;
