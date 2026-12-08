"use client"

import { useRef, useState, useTransition } from "react"
import { Building2, Check, Pencil, Plus, Trash2, Users, X } from "lucide-react"
import type { Responsable, Secretaria } from "@/lib/types"
import { addResponsable, removeResponsable, renameResponsable } from "@/app/actions/responsables"
import { addSecretaria, removeSecretaria, renameSecretaria } from "@/app/actions/secretarias"
import { Modal } from "@/components/ui/modal"
import { Button } from "@/components/ui/button"

const fieldClass =
  "h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"

type Tab = "responsables" | "secretarias"

export function ListsManager({
  responsables,
  secretarias,
  onClose,
}: {
  responsables: Responsable[]
  secretarias: Secretaria[]
  onClose: () => void
}) {
  const [tab, setTab] = useState<Tab>("responsables")
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState("")
  const formRef = useRef<HTMLFormElement>(null)
  const [editId, setEditId] = useState<number | null>(null)
  const [editValue, setEditValue] = useState("")

  const isResp = tab === "responsables"
  const items = isResp ? responsables : secretarias
  const add = isResp ? addResponsable : addSecretaria
  const remove = isResp ? removeResponsable : removeSecretaria
  const rename = isResp ? renameResponsable : renameSecretaria

  // Ni agregar ni borrar cierran la ventana: la lista se refresca sola, así se
  // pueden cargar varios nombres seguidos sin volver a abrir el engranaje.
  const handleAdd = (formData: FormData) => {
    setError("")
    startTransition(async () => {
      try {
        await add(formData)
        formRef.current?.reset()
      } catch (e) {
        setError(e instanceof Error ? e.message : "Error al agregar")
      }
    })
  }

  const empezarEdicion = (id: number, nombre: string) => {
    setError("")
    setEditId(id)
    setEditValue(nombre)
  }

  // Renombrar arrastra el cambio a los proyectos que ya usaban ese nombre, así
  // que puede tardar un instante más que agregar.
  const handleRename = () => {
    if (editId === null) return
    setError("")
    startTransition(async () => {
      try {
        await rename(editId, editValue)
        setEditId(null)
      } catch (e) {
        setError(e instanceof Error ? e.message : "Error al renombrar")
      }
    })
  }

  const handleRemove = (id: number) => {
    setError("")
    startTransition(async () => {
      try {
        await remove(id)
      } catch (e) {
        setError(e instanceof Error ? e.message : "Error al eliminar")
      }
    })
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Listas de la facultad"
      description="Las personas y las Secretarías que después se eligen en cada proyecto."
    >
      <div className="flex flex-col gap-4">
        <div className="flex rounded-lg border border-border bg-muted p-0.5">
          {([
            ["responsables", "Responsables", Users],
            ["secretarias", "Secretarías", Building2],
          ] as [Tab, string, React.ElementType][]).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setTab(key)
                setError("")
                setEditId(null)
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                tab === key
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="size-3.5" />
              {label}
            </button>
          ))}
        </div>

        <form ref={formRef} action={handleAdd} className="flex items-end gap-2">
          <div className="flex-1">
            <label htmlFor="item-name" className="mb-1 block text-xs text-muted-foreground">
              Nombre
            </label>
            <input
              id="item-name"
              name="name"
              required
              placeholder={isResp ? "Ej. Ana García" : "Ej. Secretaría Académica"}
              className={fieldClass}
            />
          </div>
          <Button type="submit" disabled={isPending}>
            <Plus />
            Agregar
          </Button>
        </form>

        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </p>
        ) : null}

        <div className="flex flex-col gap-1">
          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
              {isResp ? <Users className="size-8" /> : <Building2 className="size-8" />}
              <p className="text-sm">
                {isResp
                  ? "No hay responsables registrados."
                  : "No hay Secretarías registradas."}
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2"
              >
                {editId === item.id ? (
                  <>
                    <input
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault()
                          handleRename()
                        }
                        if (e.key === "Escape") setEditId(null)
                      }}
                      autoFocus
                      aria-label={`Nuevo nombre para ${item.name}`}
                      className="h-8 flex-1 rounded-md border border-input bg-background px-2 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
                    />
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={handleRename}
                      disabled={isPending || !editValue.trim()}
                      aria-label="Guardar el nombre"
                    >
                      <Check />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setEditId(null)}
                      disabled={isPending}
                      aria-label="Cancelar"
                    >
                      <X />
                    </Button>
                  </>
                ) : (
                  <>
                    <span className="min-w-0 flex-1 truncate text-sm text-foreground">{item.name}</span>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => empezarEdicion(item.id, item.name)}
                      disabled={isPending}
                      aria-label={`Renombrar ${item.name}`}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => handleRemove(item.id)}
                      disabled={isPending}
                      aria-label={`Eliminar ${item.name}`}
                    >
                      <Trash2 />
                    </Button>
                  </>
                )}
              </div>
            ))
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          Renombrar actualiza también los proyectos que ya tenían ese nombre
          asignado. Borrar, en cambio, no lo saca de esos proyectos: solo deja de
          ofrecerse para los nuevos.
        </p>
      </div>
    </Modal>
  )
}
