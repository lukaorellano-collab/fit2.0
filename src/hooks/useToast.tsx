import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { CheckCircle2, XCircle, Info } from 'lucide-react'

type TipoToast = 'exito' | 'error' | 'info'
interface ToastItem { id: string; mensaje: string; tipo: TipoToast }

interface ToastContextValue {
  mostrar: (mensaje: string, tipo?: TipoToast) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])

  const mostrar = useCallback((mensaje: string, tipo: TipoToast = 'exito') => {
    const id = Math.random().toString(36).slice(2)
    setItems((prev) => [...prev, { id, mensaje, tipo }])
    setTimeout(() => {
      setItems((prev) => prev.filter((i) => i.id !== id))
    }, 3200)
  }, [])

  return (
    <ToastContext.Provider value={{ mostrar }}>
      {children}
      <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 w-[92%] max-w-sm">
        {items.map((item) => (
          <div
            key={item.id}
            role="status"
            className={`flex items-center gap-2 rounded-xl px-4 py-3 shadow-lg text-sm font-medium text-white animate-in fade-in slide-in-from-bottom-2 ${
              item.tipo === 'exito' ? 'bg-accent-600' : item.tipo === 'error' ? 'bg-red-600' : 'bg-base-700'
            }`}
          >
            {item.tipo === 'exito' && <CheckCircle2 size={18} />}
            {item.tipo === 'error' && <XCircle size={18} />}
            {item.tipo === 'info' && <Info size={18} />}
            <span>{item.mensaje}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast debe usarse dentro de ToastProvider')
  return ctx
}
