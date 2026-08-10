import { useRegisterSW } from 'virtual:pwa-register/react'

export function PWAUpdatePrompt() {
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW()
  if (!needRefresh) return null
  return <div role="status" className="fixed z-[70] left-3 right-3 top-3 md:left-auto md:right-5 md:w-96 rounded-2xl bg-base-900 text-white shadow-xl p-4">
    <p className="font-semibold">Nueva versión disponible</p>
    <p className="text-sm text-white/70 mt-1">Actualizá cuando no estés registrando una serie.</p>
    <div className="flex gap-2 mt-3"><button onClick={() => setNeedRefresh(false)} className="flex-1 rounded-xl bg-white/10 px-3 text-sm">Después</button><button onClick={() => updateServiceWorker(true)} className="flex-1 rounded-xl bg-accent-500 px-3 text-sm font-semibold">Actualizar</button></div>
  </div>
}
