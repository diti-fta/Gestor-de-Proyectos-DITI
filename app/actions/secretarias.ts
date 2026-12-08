"use server"

import { revalidatePath } from "next/cache"
import { sql } from "@/lib/db"
import { getRole } from "@/lib/auth"
import type { Secretaria } from "@/lib/types"

async function requireAdmin() {
  const role = await getRole()
  if (role !== "admin") throw new Error("No autorizado")
}

async function actorLabel() {
  const role = await getRole()
  return role === "admin" ? "Administrador" : "Visitante"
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

export async function renameSecretaria(id: number, nuevoNombre: string) {
  await requireAdmin()
  const actor = await actorLabel()
  const nombre = nuevoNombre.trim()
  if (!nombre) throw new Error("El nombre es obligatorio")

  const actual = await sql`SELECT nombre FROM secretarias WHERE id = ${id}`
  if (actual.length === 0) throw new Error("Secretaría no encontrada")
  const anterior = actual[0].nombre as string
  if (anterior === nombre) return

  const choque = await sql`
    SELECT id FROM secretarias WHERE lower(nombre) = lower(${nombre}) AND id <> ${id}
  `
  if (choque.length > 0) throw new Error("Ya existe otro nombre igual en la lista")

  await sql`UPDATE secretarias SET nombre = ${nombre} WHERE id = ${id}`

  // El nombre viejo también está guardado dentro de cada proyecto: si no se
  // arrastra el cambio, esos proyectos quedan colgados de un nombre que ya no
  // existe en la lista y el filtro deja de encontrarlos.
  const todos = await sql`SELECT id, secretarias FROM projects`
  for (const fila of todos) {
    const previos = (fila.secretarias as string[]) ?? []
    if (!previos.includes(anterior)) continue
    const nuevos = previos.map((n) => (n === anterior ? nombre : n))
    await sql`UPDATE projects SET secretarias = ${nuevos} WHERE id = ${fila.id}`
    await sql`
      INSERT INTO change_history (project_id, field, old_value, new_value, changed_by)
      VALUES (${fila.id as number}, 'Secretarías', ${previos.join(", ")}, ${nuevos.join(", ")}, ${actor})
    `
  }

  revalidatePath("/")
}
