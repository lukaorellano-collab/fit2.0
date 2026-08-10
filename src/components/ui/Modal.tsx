import { type ReactNode, useEffect } from 'react'
import { X } from 'lucide-react'

export function Modal({
  abierto,
  onCerrar,
  titulo,
  children
}: {
  abierto: boolean
  onCerrar: () => void
  titulo: string
  children: ReactNode
}) {
  useEffect(() => {
    if (!abierto) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCerrar() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [abierto, onCerrar])

  if (!abierto) return null

  return (
    <div className="fixed inset-0 z-[90] flex items-end md:items-center justify-center bg-black/50" role="dialog" aria-modal="true" aria-label={titulo}>
      <div className="w-full md:max-w-lg max-h-[92vh] md:max-h-[85vh] overflow-y-auto rounded-t-3xl md:rounded-2xl bg-white dark:bg-base-800 shadow-xl animate-in slide-in-from-bottom md:zoom-in-95">
        <div className="sticky top-0 flex items-center justify-between px-5 py-4 border-b border-base-100 dark:border-base-700 bg-white dark:bg-base-800 rounded-t-3xl md:rounded-t-2xl">
          <h2 className="font-display font-semibold text-lg text-base-900 dark:text-base-50">{titulo}</h2>
          <button
            onClick={onCerrar}
            aria-label="Cerrar"
            className="p-2 rounded-full hover:bg-base-100 dark:hover:bg-base-700 text-base-500"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-5 pb-8">{children}</div>
      </div>
    </div>
  )
}
