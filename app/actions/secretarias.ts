"use server"

import { revalidatePath } from "next/cache"
import { sql } from "@/lib/db"
import { getRole } from "@/lib/auth"
import type { Secretaria } from "@/lib/types"

async function requireAdmin() {
  const role = await getRole()
  if (role !== "admin") throw new Error("No autorizado")
}

export async function getSecretarias(): Promise<Secretaria[]> {
  const rows = await sql`
    SELECT id, nombre, created_at FROM secretarias ORDER BY nombre
  `
  return rows.map((r: Record<string, unknown>) => ({
    id: r.id as number,
    name: r.nombre as string,
    createdAt: String(r.created_at),
  }))
}

export async function addSecretaria(formData: FormData) {
  await requireAdmin()
  const name = String(formData.get("name") ?? "").trim()
  if (!name) throw new Error("El nombre es obligatorio")

  const existing = await sql`SELECT id FROM secretarias WHERE lower(nombre) = lower(${name})`
  if (existing.length > 0) throw new Error("Ya existe una secretaría con ese nombre")

  await sql`INSERT INTO secretarias (nombre) VALUES (${name})`
  revalidatePath("/")
}

export async function removeSecretaria(id: number) {
  await requireAdmin()
  await sql`DELETE FROM secretarias WHERE id = ${id}`
  revalidatePath("/")
}
