import type { Project, ProjectStatus } from "@/lib/types"
import { PROJECT_STATUSES } from "@/lib/types"

// Los filtros viven en la dirección de la página (?q=...&responsable=...), no
// solo en la memoria del navegador. Así la lista ya llega filtrada desde el
// servidor, el botón "Buscar" funciona aunque el JavaScript no haya cargado, y
// el enlace se puede guardar o compartir tal como quedó.

export type ArchiveFilter = "activos" | "archivados" | "todos"
export type SortKey =
  | "name"
  | "status"
  | "deadline"
  | "responsables"
  | "secretarias"
  | "updatedAt"
  | "notas"
  | "enlaces"
export type SortDir = "asc" | "desc"

export interface Filters {
  q: string
  estado: ProjectStatus | "todos"
  responsable: string
  secretaria: string
  archivo: ArchiveFilter
  orden: SortKey
  dir: SortDir
}

// Alfabético por nombre: el orden no cambia al editar un proyecto, que es lo
// que se espera de una lista de seguimiento.
export const DEFAULT_FILTERS: Filters = {
  q: "",
  estado: "todos",
  responsable: "todos",
  secretaria: "todos",
  archivo: "activos",
  orden: "name",
  dir: "asc",
}

const SORT_KEYS: SortKey[] = [
  "name",
  "status",
  "deadline",
  "responsables",
  "secretarias",
  "updatedAt",
  "notas",
  "enlaces",
]

type RawParams = Record<string, string | string[] | undefined>

function one(params: RawParams, key: string): string {
  const value = params[key]
  return (Array.isArray(value) ? value[0] : value) ?? ""
}

export function parseFilters(params: RawParams): Filters {
  const estado = one(params, "estado")
  const archivo = one(params, "archivo")
  const orden = one(params, "orden")
  const dir = one(params, "dir")

  return {
    q: one(params, "q"),
    estado: PROJECT_STATUSES.includes(estado as ProjectStatus)
      ? (estado as ProjectStatus)
      : "todos",
    responsable: one(params, "responsable") || "todos",
    secretaria: one(params, "secretaria") || "todos",
    archivo: (["activos", "archivados", "todos"] as const).includes(archivo as ArchiveFilter)
      ? (archivo as ArchiveFilter)
      : "activos",
    orden: SORT_KEYS.includes(orden as SortKey) ? (orden as SortKey) : DEFAULT_FILTERS.orden,
    dir: dir === "desc" ? "desc" : "asc",
  }
}

// Durante un despliegue puede quedar un navegador con el código viejo y el
// servidor ya mandando el nuevo. Completar lo que falte evita que la página se
// rompa en silencio: se vería dibujada pero no respondería a nada.
export function withDefaults(f?: Partial<Filters> | null): Filters {
  return { ...DEFAULT_FILTERS, ...(f ?? {}) }
}

export function hasActiveFilters(f: Filters): boolean {
  return (
    f.q.trim() !== "" ||
    f.estado !== "todos" ||
    f.responsable !== "todos" ||
    f.secretaria !== "todos" ||
    f.archivo !== "activos"
  )
}

export function applyFilters(projects: Project[], raw: Partial<Filters>): Project[] {
  const f = withDefaults(raw)
  const q = f.q.trim().toLowerCase()

  const list = projects.filter((p) => {
    if (f.archivo === "activos" && p.archived) return false
    if (f.archivo === "archivados" && !p.archived) return false
    if (f.estado !== "todos" && p.status !== f.estado) return false
    if (f.responsable !== "todos" && !p.responsables.includes(f.responsable)) return false
    if (f.secretaria !== "todos" && !p.secretarias.includes(f.secretaria)) return false
    if (q) {
      // La búsqueda mira todo lo que se ve en la fila, no solo el nombre.
      const haystack = [p.name, p.notas, ...p.responsables, ...p.secretarias]
        .join(" ")
        .toLowerCase()
      if (!haystack.includes(q)) return false
    }
    return true
  })

  const dir = f.dir === "asc" ? 1 : -1
  return [...list].sort((a, b) => {
    let cmp = 0
    switch (f.orden) {
      case "name":
        cmp = a.name.localeCompare(b.name, "es")
        break
      case "status":
        cmp = a.status.localeCompare(b.status, "es")
        break
      case "responsables":
        cmp = (a.responsables[0] ?? "").localeCompare(b.responsables[0] ?? "", "es")
        break
      case "secretarias":
        cmp = (a.secretarias[0] ?? "").localeCompare(b.secretarias[0] ?? "", "es")
        break
      case "updatedAt":
        cmp = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()
        break
      case "notas":
        cmp = (a.notas || "").localeCompare(b.notas || "", "es")
        break
      case "deadline":
        cmp = (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999")
        break
      case "enlaces":
        cmp = a.attachments.length - b.attachments.length
        break
    }
    // Ante un empate, el nombre decide: dos recargas seguidas dan el mismo orden.
    if (cmp === 0 && f.orden !== "name") return a.name.localeCompare(b.name, "es")
    return cmp * dir
  })
}
