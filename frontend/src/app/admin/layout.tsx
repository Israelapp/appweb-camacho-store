"use client";

import { usePathname } from "next/navigation";
import { AdminShell } from "@/src/components/admin/AdminShell";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  // El login se muestra sin barra lateral
  if (usePathname() === "/admin/login") return <>{children}</>;
  return <AdminShell>{children}</AdminShell>;
}
