import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'

interface OpcionesConfirm {
  titulo: string
  mensaje: string
  textoConfirmar?: string
  textoCancelar?: string
  peligroso?: boolean
}

interface ConfirmContextValue {
  confirmar: (opciones: OpcionesConfirm) => Promise<boolean>
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null)

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opciones, setOpciones] = useState<OpcionesConfirm | null>(null)
  const [resolver, setResolver] = useState<((v: boolean) => void) | null>(null)

  const confirmar = useCallback((opts: OpcionesConfirm) => {
    setOpciones(opts)
    return new Promise<boolean>((resolve) => {
      setResolver(() => resolve)
    })
  }, [])

  const cerrar = (valor: boolean) => {
    resolver?.(valor)
    setOpciones(null)
    setResolver(null)
  }

  return (
    <ConfirmContext.Provider value={{ confirmar }}>
      {children}
      {opciones && (
        <div className="fixed inset-0 z-[110] flex items-end md:items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-base-800 p-5 shadow-xl">
            <div className="flex items-start gap-3">
              <div className={`shrink-0 rounded-full p-2 ${opciones.peligroso ? 'bg-red-100 text-red-600 dark:bg-red-900/40' : 'bg-accent-100 text-accent-700 dark:bg-accent-900/40'}`}>
                <AlertTriangle size={20} />
              </div>
              <div>
                <h2 className="font-display font-semibold text-base-900 dark:text-base-50">{opciones.titulo}</h2>
                <p className="text-sm text-base-500 dark:text-base-300 mt-1">{opciones.mensaje}</p>
              </div>
            </div>
            <div className="mt-5 flex gap-2 justify-end">
              <button
                onClick={() => cerrar(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-medium text-base-700 dark:text-base-200 bg-base-100 dark:bg-base-700 hover:bg-base-200 dark:hover:bg-base-600"
              >
                {opciones.textoCancelar ?? 'Cancelar'}
              </button>
              <button
                onClick={() => cerrar(true)}
                className={`px-4 py-2.5 rounded-xl text-sm font-medium text-white ${opciones.peligroso ? 'bg-red-600 hover:bg-red-700' : 'bg-accent-600 hover:bg-accent-700'}`}
              >
                {opciones.textoConfirmar ?? 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  )
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext)
  if (!ctx) throw new Error('useConfirm debe usarse dentro de ConfirmProvider')
  return ctx.confirmar
}
