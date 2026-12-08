import { redirect } from "next/navigation"
import { getRole } from "@/lib/auth"
import { getProjects } from "@/app/actions/projects"
import { getResponsables } from "@/app/actions/responsables"
import { getSecretarias } from "@/app/actions/secretarias"
import { parseFilters } from "@/lib/filters"
import { Dashboard } from "@/components/dashboard"

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const role = await getRole()
  if (!role) redirect("/login")

  const [projects, responsables, secretarias, params] = await Promise.all([
    getProjects(),
    getResponsables(),
    getSecretarias(),
    searchParams,
  ])

  // Los filtros se leen de la dirección, así la tabla ya llega filtrada desde
  // el servidor y no depende de que el navegador ejecute nada.
  return (
    <Dashboard
      projects={projects}
      role={role}
      responsables={responsables}
      secretarias={secretarias}
      initialFilters={parseFilters(params)}
    />
  )
}
