export type ProjectStatus = "Completado" | "En curso" | "No iniciado" | "Cancelado"

export const PROJECT_STATUSES: ProjectStatus[] = [
  "No iniciado",
  "En curso",
  "Completado",
  "Cancelado",
]

// Un proyecto cancelado no se terminó ni se va a terminar: no cuenta para la
// tasa de finalización ni puede estar vencido.
export const ESTADOS_CERRADOS: ProjectStatus[] = ["Completado", "Cancelado"]

export type Role = "admin" | "visitante"

export interface Attachment {
  id: number
  projectId: number
  url: string
  descripcion: string
  createdAt: string
}

export interface Project {
  id: number
  name: string
  status: ProjectStatus
  responsables: string[]
  secretarias: string[]
  notas: string
  archived: boolean
  deadline: string | null
  updatedAt: string
  createdAt: string
  attachments: Attachment[]
}

export interface ChangeHistoryEntry {
  id: number
  projectId: number
  field: string
  oldValue: string | null
  newValue: string | null
  changedBy: string
  changedAt: string
}

export interface Responsable {
  id: number
  name: string
  createdAt: string
}

// Las Secretarías se administran igual que los responsables: una lista maestra
// que el administrador edita y de la que cada proyecto toma una o varias.
export interface Secretaria {
  id: number
  name: string
  createdAt: string
}
