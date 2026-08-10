import type { ReactNode } from 'react'

export function EmptyState({
  icono,
  titulo,
  descripcion,
  accion
}: {
  icono?: ReactNode
  titulo: string
  descripcion?: string
  accion?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center text-center gap-2 py-10 px-4 text-base-400">
      {icono && <div className="text-base-300 dark:text-base-600 mb-1">{icono}</div>}
      <p className="font-display font-semibold text-base-700 dark:text-base-200">{titulo}</p>
      {descripcion && <p className="text-sm max-w-xs">{descripcion}</p>}
      {accion && <div className="mt-2">{accion}</div>}
    </div>
  )
}
