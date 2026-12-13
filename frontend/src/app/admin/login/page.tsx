"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Droplets, Lock } from "lucide-react";
import { Button, Field, Input } from "@/src/components/ui";
import { api, mensajeDeError } from "@/src/lib/api";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCargando(true);
    try {
      // El backend verifica la contraseña (hash) y responde con una cookie httpOnly firmada.
      await api("/auth/login", { method: "POST", json: { password } });
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(mensajeDeError(err));
      setPassword("");
      setCargando(false);
    }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 top-1/3 size-96 rounded-full bg-cyan-300/20 blur-3xl" />
        <span className="flex items-center gap-2.5 font-bold"><Droplets className="size-6" /> Camacho Store</span>
        <div className="relative">
          <p className="text-3xl font-bold leading-snug">Gestiona reservas, pagos y tanques desde un solo lugar.</p>
          <p className="mt-3 text-brand-100">Panel de administración</p>
        </div>
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <Link href="/" className="mb-10 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800">
            <ArrowLeft className="size-4" /> Volver a la tienda
          </Link>
          <span className="mb-5 grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand"><Lock className="size-6" /></span>
          <h1 className="text-2xl font-bold tracking-tight">Acceso de administrador</h1>
          <p className="mt-1 text-sm text-slate-500">Introduce tu contraseña para continuar.</p>

          <form onSubmit={entrar} className="mt-8 flex flex-col gap-4">
            <Field label="Contraseña">
              {(id) => (
                <Input id={id} type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                       required autoFocus autoComplete="current-password" placeholder="••••••••••" />
              )}
            </Field>
            {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
            <Button type="submit" tamano="lg" cargando={cargando}>Entrar al panel</Button>
          </form>
        </div>
      </div>
    </div>
  );
}
