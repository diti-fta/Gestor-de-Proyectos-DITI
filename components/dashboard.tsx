"use client"

import { useState } from "react"
import {
  LogOut, Plus, Search, Link2, ExternalLink, Archive, ArchiveRestore, Pencil, Eye, Trash2, Download,
  BarChart3, LayoutList, Settings, ArrowUp, ArrowDown, ArrowUpDown, X,
} from "lucide-react"
import { APP_NAME, ORG_NAME } from "@/lib/branding"
import type { Project, ProjectStatus, Role, Responsable, Secretaria } from "@/lib/types"
import { PROJECT_STATUSES } from "@/lib/types"
import type { ArchiveFilter, Filters, SortKey } from "@/lib/filters"
import { applyFilters, hasActiveFilters, withDefaults } from "@/lib/filters"
import { logout } from "@/app/actions/auth"
import { setArchived, deleteProject } from "@/app/actions/projects"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/status-badge"
import { ThemeToggle } from "@/components/theme-toggle"
import { ProjectDetail } from "@/components/project-detail"
import { ProjectFormModal } from "@/components/project-form-modal"
import { ListsManager } from "@/components/lists-manager"
import { MetricsDashboard } from "@/components/metrics-dashboard"
import { DeadlineBadge } from "@/components/deadline-badge"

type View = "projects" | "metrics"

const controlClass =
  "h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"

export function Dashboard({
  projects,
  role,
  responsables,
  secretarias,
  initialFilters,
}: {
  projects: Project[]
  role: Role
  responsables?: Responsable[]
  secretarias?: Secretaria[]
  initialFilters?: Filters
}) {
  const isAdmin = role === "admin"
  const listaResponsables = responsables ?? []
  const listaSecretarias = secretarias ?? []

  const [view, setView] = useState<View>("projects")

  // Los filtros arrancan con lo que trae la dirección de la página. Como este
  // componente también se dibuja en el servidor, la tabla ya sale filtrada en
  // el HTML: el botón "Buscar" funciona aunque el navegador no ejecute nada.
  const [filters, setFilters] = useState<Filters>(() => withDefaults(initialFilters))
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters((f) => ({ ...f, [key]: value }))

  const [detailProject, setDetailProject] = useState<Project | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editProject, setEditProject] = useState<Project | null>(null)
  const [listsOpen, setListsOpen] = useState(false)

  const toggleSort = (key: SortKey) => {
    setFilters((f) =>
      f.orden === key
        ? { ...f, dir: f.dir === "asc" ? "desc" : "asc" }
        : { ...f, orden: key, dir: "asc" },
    )
  }

  const filtered = applyFilters(projects, filters)
  const filtrosActivos = hasActiveFilters(filters)

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("es-AR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "America/Argentina/Buenos_Aires",
    })

  const exportCsv = () => {
    const escape = (v: string) => `"${v.replace(/"/g, '""')}"`
    const header = ["Proyecto", "Estado", "Archivado", "Responsables", "Secretarías", "Fecha límite", "Notas", "Enlaces", "Última actualización", "Creado"]
    const rows = filtered.map((p) => [
      escape(p.name),
      escape(p.status),
      p.archived ? "Sí" : "No",
      escape(p.responsables.join(", ")),
      escape(p.secretarias.join(", ")),
      p.deadline ?? "",
      escape(p.notas),
      escape(p.attachments.map((a) => a.url).join(" | ")),
      formatDate(p.updatedAt),
      formatDate(p.createdAt),
    ])
    const bom = "﻿"
    const csv = bom + [header.join(","), ...rows.map((r) => r.join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `proyectos-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const chips: { label: string; clear: () => void }[] = []
  if (filters.q.trim()) chips.push({ label: `Texto: "${filters.q.trim()}"`, clear: () => set("q", "") })
  if (filters.estado !== "todos") chips.push({ label: `Estado: ${filters.estado}`, clear: () => set("estado", "todos") })
  if (filters.responsable !== "todos") chips.push({ label: `Responsable: ${filters.responsable}`, clear: () => set("responsable", "todos") })
  if (filters.secretaria !== "todos") chips.push({ label: `Secretaría: ${filters.secretaria}`, clear: () => set("secretaria", "todos") })
  if (filters.archivo !== "activos") chips.push({ label: filters.archivo === "archivados" ? "Solo archivados" : "Activos y archivados", clear: () => set("archivo", "activos") })

  return (
    <div className="min-h-dvh bg-background">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-card/80 backdrop-blur">
        <div className="mx-auto flex max-w-[90rem] flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5"
                aria-hidden="true"
              >
                <path d="M12 2 2 7l10 5 10-5-10-5Z" />
                <path d="m2 17 10 5 10-5" />
                <path d="m2 12 10 5 10-5" />
              </svg>
            </div>
            <div>
              <h1 className="text-sm font-semibold leading-tight text-foreground sm:text-base">
                {APP_NAME}
              </h1>
              <p className="text-xs text-muted-foreground">{ORG_NAME}</p>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {/* View toggle */}
            <div className="flex rounded-lg border border-border bg-muted p-0.5">
              <button
                type="button"
                onClick={() => setView("projects")}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors sm:flex-none sm:py-1 ${
                  view === "projects" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <LayoutList className="size-3.5" />
                Proyectos
              </button>
              <button
                type="button"
                onClick={() => setView("metrics")}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors sm:flex-none sm:py-1 ${
                  view === "metrics" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <BarChart3 className="size-3.5" />
                Métricas
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
                {isAdmin ? "Administrador" : "Visitante"}
              </span>

              <div className="flex items-center gap-1">
                {isAdmin ? (
                  <Button variant="outline" size="icon" onClick={() => setListsOpen(true)} aria-label="Gestionar responsables y Secretarías">
                    <Settings />
                  </Button>
                ) : null}

                <ThemeToggle />
                <form action={logout}>
                  <Button variant="outline" size="icon" type="submit" aria-label="Cerrar sesión">
                    <LogOut />
                  </Button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[90rem] px-4 py-6 sm:px-6">
        {view === "metrics" ? (
          <MetricsDashboard projects={projects} />
        ) : (
          <>
            {/* Barra de filtros: es un formulario GET de verdad, con su botón Buscar. */}
            <div className="mb-5 flex flex-col gap-3">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <form method="get" className="flex flex-1 flex-wrap items-center gap-2">
                  {/* El orden elegido viaja con la búsqueda. */}
                  <input type="hidden" name="orden" value={filters.orden} />
                  <input type="hidden" name="dir" value={filters.dir} />

                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="search"
                      name="q"
                      value={filters.q}
                      onChange={(e) => set("q", e.target.value)}
                      placeholder="Buscar proyecto, nota, responsable..."
                      aria-label="Buscar"
                      className="h-9 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
                    />
                  </div>

                  <select
                    name="estado"
                    value={filters.estado}
                    onChange={(e) => set("estado", e.target.value as ProjectStatus | "todos")}
                    aria-label="Filtrar por estado"
                    className={controlClass}
                  >
                    <option value="todos">Todos los estados</option>
                    {PROJECT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>

                  <select
                    name="responsable"
                    value={filters.responsable}
                    onChange={(e) => set("responsable", e.target.value)}
                    aria-label="Filtrar por responsable"
                    className={controlClass}
                  >
                    <option value="todos">Todos los responsables</option>
                    {listaResponsables.map((r) => (
                      <option key={r.id} value={r.name}>
                        {r.name}
                      </option>
                    ))}
                  </select>

                  <select
                    name="secretaria"
                    value={filters.secretaria}
                    onChange={(e) => set("secretaria", e.target.value)}
                    aria-label="Filtrar por Secretaría"
                    className={controlClass}
                  >
                    <option value="todos">Todas las Secretarías</option>
                    {listaSecretarias.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>

                  <select
                    name="archivo"
                    value={filters.archivo}
                    onChange={(e) => set("archivo", e.target.value as ArchiveFilter)}
                    aria-label="Filtrar por estado de archivo"
                    className={controlClass}
                  >
                    <option value="activos">Activos</option>
                    <option value="archivados">Archivados</option>
                    <option value="todos">Todos</option>
                  </select>

                  <Button type="submit">
                    <Search />
                    Buscar
                  </Button>

                  {filtrosActivos ? (
                    <a
                      href="?"
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-input bg-background px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      <X className="size-4" />
                      Limpiar
                    </a>
                  ) : null}
                </form>

                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="outline" onClick={exportCsv}>
                    <Download />
                    Exportar CSV
                  </Button>

                  {isAdmin ? (
                    <Button
                      onClick={() => {
                        setEditProject(null)
                        setFormOpen(true)
                      }}
                    >
                      <Plus />
                      Nuevo proyecto
                    </Button>
                  ) : null}
                </div>
              </div>

              {chips.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">Filtros:</span>
                  {chips.map((c) => (
                    <button
                      key={c.label}
                      type="button"
                      onClick={c.clear}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary px-2.5 py-1 text-xs text-secondary-foreground hover:bg-muted"
                      aria-label={`Quitar filtro ${c.label}`}
                    >
                      {c.label}
                      <X className="size-3" />
                    </button>
                  ))}
                </div>
              ) : null}

              <p className="text-xs text-muted-foreground">
                {filtered.length} {filtered.length === 1 ? "proyecto" : "proyectos"}
                {filtrosActivos ? ` de ${projects.length} en total` : ""}
              </p>
            </div>

            {/* Sort bar (mobile) */}
            <div className="mb-3 flex items-center gap-2 lg:hidden">
              <span className="text-xs text-muted-foreground">Ordenar:</span>
              <select
                value={filters.orden}
                onChange={(e) => set("orden", e.target.value as SortKey)}
                aria-label="Ordenar por"
                className="h-8 rounded-lg border border-input bg-background px-2 text-xs text-foreground outline-none"
              >
                <option value="name">Proyecto</option>
                <option value="status">Estado</option>
                <option value="deadline">Fecha límite</option>
                <option value="secretarias">Secretaría</option>
                <option value="responsables">Responsables</option>
                <option value="updatedAt">Última actualización</option>
                <option value="notas">Notas</option>
                <option value="enlaces">Enlaces</option>
              </select>
              <button
                type="button"
                onClick={() => set("dir", filters.dir === "asc" ? "desc" : "asc")}
                aria-label="Invertir el orden"
                className="flex size-8 items-center justify-center rounded-lg border border-input bg-background text-foreground"
              >
                {filters.dir === "asc" ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" />}
              </button>
            </div>

            {/* Mobile cards */}
            <div className="flex flex-col gap-3 lg:hidden">
              {filtered.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  No se encontraron proyectos con los filtros aplicados.
                </p>
              ) : (
                filtered.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-border bg-card p-4"
                  >
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailProject(p)}
                        className="text-left text-sm font-semibold text-foreground hover:text-primary hover:underline"
                      >
                        {p.name}
                      </button>
                      <StatusBadge status={p.status} />
                    </div>
                    {p.deadline ? (
                      <div className="mb-2">
                        <DeadlineBadge deadline={p.deadline} status={p.status} />
                      </div>
                    ) : null}
                    {p.secretarias.length > 0 ? (
                      <div className="mb-2 flex flex-wrap gap-1">
                        {p.secretarias.map((s) => (
                          <span key={s} className="rounded-md border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-xs text-foreground">
                            {s}
                          </span>
                        ))}
                      </div>
                    ) : null}
                    <div className="mb-2 flex flex-wrap gap-1">
                      {p.responsables.map((r) => (
                        <span key={r} className="rounded-md bg-secondary px-1.5 py-0.5 text-xs text-secondary-foreground">
                          {r}
                        </span>
                      ))}
                    </div>
                    {p.notas ? (
                      <p className="mb-2 text-xs text-muted-foreground line-clamp-2">{p.notas}</p>
                    ) : null}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>{formatDate(p.updatedAt)}</span>
                        {p.attachments.length > 0 ? (
                          <span className="inline-flex items-center gap-1">
                            <Link2 className="size-3" />
                            {p.attachments.length}
                          </span>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon-sm" onClick={() => setDetailProject(p)} aria-label={`Ver ${p.name}`}>
                          <Eye />
                        </Button>
                        {isAdmin ? (
                          <>
                            <Button variant="ghost" size="icon-sm" onClick={() => { setEditProject(p); setFormOpen(true) }} aria-label={`Editar ${p.name}`}>
                              <Pencil />
                            </Button>
                            <Button variant="ghost" size="icon-sm" onClick={() => setArchived(p.id, !p.archived)} aria-label={p.archived ? `Restaurar ${p.name}` : `Archivar ${p.name}`}>
                              {p.archived ? <ArchiveRestore /> : <Archive />}
                            </Button>
                            <Button variant="ghost" size="icon-sm" onClick={() => { if (confirm(`¿Eliminar "${p.name}" permanentemente?`)) deleteProject(p.id) }} aria-label={`Eliminar ${p.name}`} className="text-destructive hover:text-destructive">
                              <Trash2 />
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop table */}
            <div className="hidden lg:block overflow-hidden rounded-xl border border-border bg-card">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1140px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/50 text-left">
                      {([
                        ["name", "Proyecto", ""],
                        ["status", "Estado", ""],
                        ["deadline", "Fecha límite", ""],
                        ["secretarias", "Secretaría", ""],
                        ["responsables", "Responsables", ""],
                        ["updatedAt", "Última actualización", ""],
                        ["notas", "Notas", ""],
                        ["enlaces", "Enlaces", "text-center"],
                      ] as [SortKey, string, string][]).map(([key, label, extra]) => {
                        const active = filters.orden === key
                        const Icon = active ? (filters.dir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown
                        return (
                          <th key={key} className={`px-4 py-3 font-medium text-muted-foreground ${extra}`}>
                            <button
                              type="button"
                              onClick={() => toggleSort(key)}
                              className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
                            >
                              {label}
                              <Icon className={`size-3 ${active ? "text-foreground" : "text-muted-foreground/50"}`} />
                            </button>
                          </th>
                        )
                      })}
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-4 py-12 text-center text-muted-foreground">
                          No se encontraron proyectos con los filtros aplicados.
                        </td>
                      </tr>
                    ) : (
                      filtered.map((p) => (
                        <tr
                          key={p.id}
                          className="border-b border-border last:border-0 transition-colors hover:bg-muted/40"
                        >
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => setDetailProject(p)}
                              className="text-left font-medium text-foreground hover:text-primary hover:underline"
                            >
                              {p.name}
                            </button>
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={p.status} />
                          </td>
                          <td className="px-4 py-3">
                            <DeadlineBadge deadline={p.deadline} status={p.status} />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1">
                              {p.secretarias.length === 0 ? (
                                <span className="text-muted-foreground">—</span>
                              ) : (
                                p.secretarias.map((s) => (
                                  <span
                                    key={s}
                                    className="rounded-md border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-xs text-foreground"
                                  >
                                    {s}
                                  </span>
                                ))
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1">
                              {p.responsables.length === 0 ? (
                                <span className="text-muted-foreground">—</span>
                              ) : (
                                p.responsables.map((r) => (
                                  <span
                                    key={r}
                                    className="rounded-md bg-secondary px-1.5 py-0.5 text-xs text-secondary-foreground"
                                  >
                                    {r}
                                  </span>
                                ))
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                            {formatDate(p.updatedAt)}
                          </td>
                          <td className="max-w-[220px] px-4 py-3">
                            <p className="truncate text-muted-foreground" title={p.notas}>
                              {p.notas || "—"}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-center">
                            {p.attachments.length > 0 ? (
                              <div className="group relative inline-flex items-center gap-1 text-muted-foreground cursor-default">
                                <Link2 className="size-3.5" />
                                {p.attachments.length}
                                <div className="invisible absolute bottom-full left-1/2 z-50 mb-2 w-max max-w-xs -translate-x-1/2 rounded-lg border border-border bg-popover p-2 text-left text-xs opacity-0 shadow-lg transition-all duration-150 group-hover:visible group-hover:opacity-100">
                                  <ul className="flex flex-col gap-1">
                                    {p.attachments.map((a) => (
                                      <li key={a.id}>
                                        <a
                                          href={a.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="flex items-center gap-1.5 text-primary hover:underline"
                                        >
                                          <ExternalLink className="size-3 shrink-0" />
                                          <span className="truncate">{a.descripcion || a.url}</span>
                                        </a>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-muted-foreground">
                                <Link2 className="size-3.5" />
                                0
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => setDetailProject(p)}
                                aria-label={`Ver detalle de ${p.name}`}
                              >
                                <Eye />
                              </Button>
                              {isAdmin ? (
                                <>
                                  <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    onClick={() => {
                                      setEditProject(p)
                                      setFormOpen(true)
                                    }}
                                    aria-label={`Editar ${p.name}`}
                                  >
                                    <Pencil />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    onClick={() => setArchived(p.id, !p.archived)}
                                    aria-label={p.archived ? `Restaurar ${p.name}` : `Archivar ${p.name}`}
                                  >
                                    {p.archived ? <ArchiveRestore /> : <Archive />}
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    onClick={() => { if (confirm(`¿Eliminar "${p.name}" permanentemente?`)) deleteProject(p.id) }}
                                    aria-label={`Eliminar ${p.name}`}
                                    className="text-destructive hover:text-destructive"
                                  >
                                    <Trash2 />
                                  </Button>
                                </>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>

      {detailProject ? (
        <ProjectDetail
          project={detailProject}
          isAdmin={isAdmin}
          onClose={() => setDetailProject(null)}
        />
      ) : null}

      {formOpen ? (
        <ProjectFormModal
          project={editProject}
          responsables={listaResponsables}
          secretarias={listaSecretarias}
          onClose={() => setFormOpen(false)}
        />
      ) : null}

      {listsOpen ? (
        <ListsManager
          responsables={listaResponsables}
          secretarias={listaSecretarias}
          onClose={() => setListsOpen(false)}
        />
      ) : null}
    </div>
  )
}
