import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  Home, Dumbbell, Utensils, LineChart, MoreHorizontal,
  Scale, Droplets, Camera, Settings, WifiOff, X, Activity
} from 'lucide-react'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { db } from '@/db/database'

const navPrincipal = [
  { to: '/', etiqueta: 'Inicio', icono: Home },
  { to: '/entrenamientos', etiqueta: 'Entrenar', icono: Dumbbell },
  { to: '/comidas', etiqueta: 'Comidas', icono: Utensils },
  { to: '/progreso', etiqueta: 'Progreso', icono: LineChart }
]

const navSecundaria = [
  { to: '/peso', etiqueta: 'Peso y medidas', icono: Scale },
  { to: '/habitos', etiqueta: 'Hábitos', icono: Droplets },
  { to: '/fotos', etiqueta: 'Fotos de progreso', icono: Camera },
  { to: '/ajustes', etiqueta: 'Configuración', icono: Settings }
]

export function AppShell({ children }: { children: ReactNode }) {
  const enLinea = useOnlineStatus()
  const [masAbierto, setMasAbierto] = useState(false)
  const [ahora, setAhora] = useState(Date.now())
  const location = useLocation()
  const activo = useLiveQuery(() => db.entrenamientos.orderBy('fecha').reverse().filter((e) => !e.finalizado).first(), [])

  useEffect(() => {
    if (!activo) return
    const timer = window.setInterval(() => setAhora(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [activo])

  const completadas = activo?.ejercicios.reduce((n, e) => n + e.series.filter((s) => s.completada).length, 0) ?? 0
  const totalSeries = activo?.ejercicios.reduce((n, e) => n + e.series.length, 0) ?? 0
  const transcurrido = activo ? Math.max(0, Math.floor((ahora - new Date(activo.creadoEn).getTime()) / 1000)) : 0
  const tiempo = `${String(Math.floor(transcurrido / 60)).padStart(2, '0')}:${String(transcurrido % 60).padStart(2, '0')}`

  const linkClases = (activo: boolean) =>
    `flex flex-col items-center justify-center gap-1 flex-1 py-2 text-[11px] font-medium rounded-xl transition ${
      activo ? 'text-accent-600 dark:text-accent-400' : 'text-base-400 dark:text-base-500'
    }`

  const sidebarLinkClases = (activo: boolean) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
      activo
        ? 'bg-accent-50 text-accent-700 dark:bg-accent-900/30 dark:text-accent-300'
        : 'text-base-600 dark:text-base-300 hover:bg-base-100 dark:hover:bg-base-800'
    }`

  return (
    <div className="min-h-dvh bg-base-50 dark:bg-base-950 text-base-900 dark:text-base-50 font-body">
      {!enLinea && (
        <div className="flex items-center justify-center gap-2 bg-energy-500 text-white text-xs font-medium py-1.5 px-3">
          <WifiOff size={14} />
          Sin conexión — estás viendo tus datos guardados en este dispositivo
        </div>
      )}

      <div className="md:flex">
        {/* Sidebar desktop */}
        <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:h-dvh md:sticky md:top-0 border-r border-base-100 dark:border-base-800 p-4">
          <div className="flex items-center gap-2 px-2 py-3 mb-2">
            <div className="w-9 h-9 rounded-xl bg-accent-500 flex items-center justify-center text-white">
              <Activity size={20} />
            </div>
            <span className="font-display font-bold text-lg">FitTrack</span>
          </div>
          <nav className="flex flex-col gap-1">
            {[...navPrincipal, ...navSecundaria].map((item) => (
              <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => sidebarLinkClases(isActive)}>
                <item.icono size={18} />
                {item.etiqueta}
              </NavLink>
            ))}
          </nav>
          <div className="mt-auto px-3 py-3 text-xs text-base-400">
            Tus datos se guardan solo en este dispositivo.
          </div>
        </aside>

        {/* Contenido */}
        <main className="flex-1 min-w-0 pb-24 md:pb-8">
          <div className="max-w-3xl mx-auto px-4 pt-5 md:px-8 md:pt-8">{children}</div>
        </main>
      </div>

      {activo && location.pathname !== `/entrenamientos/${activo.id}` && (
        <Link to={`/entrenamientos/${activo.id}`} className="fixed z-40 left-3 right-3 bottom-[76px] md:left-auto md:right-5 md:bottom-5 md:w-80 rounded-2xl bg-base-900 dark:bg-accent-700 text-white shadow-xl px-4 py-3 flex items-center justify-between gap-3" aria-label="Volver al entrenamiento activo">
          <span className="min-w-0"><strong className="block text-sm truncate">{activo.nombreRutina}</strong><small className="text-white/70">{tiempo} · {completadas}/{totalSeries} series</small></span>
          <span className="text-sm font-semibold text-accent-300 dark:text-white">Volver →</span>
        </Link>
      )}

      {/* Bottom nav mobile */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-base-900/95 backdrop-blur border-t border-base-100 dark:border-base-800 px-1 pt-1 pb-[max(0.4rem,env(safe-area-inset-bottom))]">
        <div className="flex">
          {navPrincipal.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => linkClases(isActive)}>
              <item.icono size={22} />
              {item.etiqueta}
            </NavLink>
          ))}
          <button onClick={() => setMasAbierto(true)} className={linkClases(masAbierto)} aria-haspopup="true">
            <MoreHorizontal size={22} />
            Más
          </button>
        </div>
      </nav>

      {/* Menú "Más" mobile */}
      {masAbierto && (
        <div className="md:hidden fixed inset-0 z-50 flex items-end bg-black/50" onClick={() => setMasAbierto(false)}>
          <div
            className="w-full bg-white dark:bg-base-900 rounded-t-3xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3 px-1">
              <span className="font-display font-semibold">Más</span>
              <button onClick={() => setMasAbierto(false)} aria-label="Cerrar" className="p-2 rounded-full hover:bg-base-100 dark:hover:bg-base-800">
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {navSecundaria.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMasAbierto(false)}
                  className="flex flex-col items-center gap-2 rounded-2xl border border-base-100 dark:border-base-700 p-4 text-sm font-medium text-base-700 dark:text-base-200"
                >
                  <item.icono size={22} className="text-accent-600" />
                  {item.etiqueta}
                </NavLink>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
