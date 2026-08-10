import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { useDarkMode } from '@/hooks/useDarkMode'
import Dashboard from '@/pages/Dashboard'
import Workouts from '@/pages/Workouts'
import WorkoutSession from '@/pages/WorkoutSession'
import Meals from '@/pages/Meals'
import Habits from '@/pages/Habits'
import NotFound from '@/pages/NotFound'
import { PWAUpdatePrompt } from '@/components/PWAUpdatePrompt'

const WeightMeasures = lazy(() => import('@/pages/WeightMeasures'))
const Progress = lazy(() => import('@/pages/Progress'))
const Photos = lazy(() => import('@/pages/Photos'))
const Settings = lazy(() => import('@/pages/Settings'))

export default function App() {
  useDarkMode() // aplica la clase "dark" al <html> según el perfil guardado

  return (
    <AppShell>
      <PWAUpdatePrompt />
      <Suspense fallback={<p className="py-10 text-center text-sm text-base-400">Cargando…</p>}><Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/entrenamientos" element={<Workouts />} />
        <Route path="/entrenamientos/:id" element={<WorkoutSession />} />
        <Route path="/comidas" element={<Meals />} />
        <Route path="/peso" element={<WeightMeasures />} />
        <Route path="/progreso" element={<Progress />} />
        <Route path="/habitos" element={<Habits />} />
        <Route path="/fotos" element={<Photos />} />
        <Route path="/ajustes" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Routes></Suspense>
    </AppShell>
  )
}
