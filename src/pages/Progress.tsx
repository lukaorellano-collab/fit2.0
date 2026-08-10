import { useMemo, useState, type ReactElement } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { Trophy } from 'lucide-react'
import { db } from '@/db/database'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatoCorto, sumarDias, isoDeFecha } from '@/utils/date'
import { volumenEntrenamiento, totalesComidasDelDia } from '@/utils/calc'
import { useProfile } from '@/hooks/useProfile'
import { medidaDesdeCm, pesoDesdeKg, unidadMedida, unidadPeso, volumenDesdeKg } from '@/utils/units'

type Periodo = 7 | 30 | 90 | 0 // 0 = todo el historial

const PERIODOS: { value: Periodo; label: string }[] = [
  { value: 7, label: '7 días' }, { value: 30, label: '30 días' }, { value: 90, label: '90 días' }, { value: 0, label: 'Todo' }
]

export default function Progress() {
  const [periodo, setPeriodo] = useState<Periodo>(30)
  const { perfil } = useProfile()
  const unidad = perfil?.unidad ?? 'metrico'
  const desdeISO = periodo === 0 ? '0000-01-01' : sumarDias(isoDeFecha(new Date()), -periodo)

  const pesos = useLiveQuery(() => db.pesoMedidas.where('fecha').aboveOrEqual(desdeISO).sortBy('fecha'), [desdeISO]) ?? []
  const entrenamientos = useLiveQuery(() => db.entrenamientos.where('fecha').aboveOrEqual(desdeISO).sortBy('fecha'), [desdeISO]) ?? []
  const comidas = useLiveQuery(() => db.comidas.where('fecha').aboveOrEqual(desdeISO).sortBy('fecha'), [desdeISO]) ?? []
  const habitos = useLiveQuery(() => db.habitos.where('fecha').aboveOrEqual(desdeISO).sortBy('fecha'), [desdeISO]) ?? []
  const sesionesPR = useLiveQuery(() => db.entrenamientos.where('fecha').aboveOrEqual('0000-01-01').toArray(), []) ?? []

  const pesosF = useMemo(() => pesos.map((p) => ({ fecha: formatoCorto(p.fecha), peso: pesoDesdeKg(p.pesoKg, unidad), cintura: p.cinturaCm == null ? null : medidaDesdeCm(p.cinturaCm, unidad) })), [pesos, unidad])
  const entrenamientosF = entrenamientos
  const volumenData = useMemo(
    () => entrenamientosF.map((e) => ({ fecha: formatoCorto(e.fecha), volumen: volumenDesdeKg(volumenEntrenamiento(e), unidad) })),
    [entrenamientosF, unidad]
  )

  const caloriasProteinaData = useMemo(() => {
    const porDia = new Map<string, { calorias: number; proteinaG: number }>()
    comidas.forEach((c) => {
      const actual = porDia.get(c.fecha) ?? { calorias: 0, proteinaG: 0 }
      actual.calorias += c.calorias
      actual.proteinaG += c.proteinaG
      porDia.set(c.fecha, actual)
    })
    return [...porDia.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([fecha, v]) => ({ fecha: formatoCorto(fecha), ...v }))
  }, [comidas])

  const habitosF = habitos
  const cumplimientoHabitos = habitosF.length

  const diasEnPeriodo = periodo === 0
    ? (habitosF.length > 0 ? Math.max(1, Math.round((Date.now() - new Date(habitosF[0].fecha).getTime()) / 86400000)) : 1)
    : periodo
  const pctCumplimiento = Math.min(100, Math.round((cumplimientoHabitos / diasEnPeriodo) * 100))

  const records = useMemo(() => {
    const mapa = new Map<string, { id: string; nombre: string; mejorPesoKg: number; mejorVolumenKg: number }>()
    sesionesPR.forEach((sesion) => sesion.ejercicios.forEach((ej) => {
      const series = ej.series.filter((s) => s.completada)
      if (!series.length) return
      const peso = Math.max(...series.map((s) => s.pesoKg))
      const volumen = series.reduce((sum, s) => sum + s.pesoKg * s.reps, 0)
      const actual = mapa.get(ej.ejercicioId)
      mapa.set(ej.ejercicioId, { id: ej.ejercicioId, nombre: ej.nombreEjercicio, mejorPesoKg: Math.max(actual?.mejorPesoKg ?? 0, peso), mejorVolumenKg: Math.max(actual?.mejorVolumenKg ?? 0, volumen) })
    }))
    return [...mapa.values()].sort((a, b) => b.mejorPesoKg - a.mejorPesoKg)
  }, [sesionesPR])

  const hayDatos = pesos.length > 0 || entrenamientos.length > 0 || comidas.length > 0 || habitos.length > 0

  return (
    <div className="pb-4">
      <header className="mb-4">
        <h1 className="font-display text-2xl font-bold mb-3">Progreso</h1>
        <div className="flex gap-1 bg-base-100 dark:bg-base-800 rounded-xl p-1">
          {PERIODOS.map((p) => (
            <button
              key={p.value}
              onClick={() => setPeriodo(p.value)}
              className={`flex-1 py-2 rounded-lg text-xs font-medium transition ${periodo === p.value ? 'bg-white dark:bg-base-700 shadow-sm' : 'text-base-500'}`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </header>

      {!hayDatos ? (
        <EmptyState titulo="Todavía no hay datos" descripcion="Registra entrenamientos, comidas, peso y hábitos para ver tu evolución aquí." />
      ) : (
        <div className="flex flex-col gap-4">
          <GraficoCard titulo={`Peso corporal (${unidadPeso(unidad)})`} vacio={pesosF.length < 2} textoVacio="Registra al menos dos pesos en este período">
            <LineChart data={pesosF} margin={{ left: -20, right: 10, top: 5, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis dataKey="fecha" fontSize={11} stroke="#8babA6" />
              <YAxis fontSize={11} stroke="#8babA6" domain={['dataMin - 2', 'dataMax + 2']} />
              <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12, border: 'none' }} />
              <Line type="monotone" dataKey="peso" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </GraficoCard>

          <GraficoCard titulo={`Volumen de entrenamiento (${unidadPeso(unidad)})`} vacio={volumenData.length === 0} textoVacio="Sin entrenamientos en este período">
            <BarChart data={volumenData} margin={{ left: -20, right: 10, top: 5, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis dataKey="fecha" fontSize={11} stroke="#8babA6" />
              <YAxis fontSize={11} stroke="#8babA6" />
              <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12, border: 'none' }} />
              <Bar dataKey="volumen" fill="#f97316" radius={[6, 6, 0, 0]} />
            </BarChart>
          </GraficoCard>

          <GraficoCard titulo="Calorías y proteína diarias" vacio={caloriasProteinaData.length === 0} textoVacio="Sin comidas registradas en este período">
            <LineChart data={caloriasProteinaData} margin={{ left: -20, right: 10, top: 5, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis dataKey="fecha" fontSize={11} stroke="#8babA6" />
              <YAxis fontSize={11} stroke="#8babA6" />
              <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12, border: 'none' }} />
              <Line type="monotone" dataKey="calorias" name="Calorías" stroke="#f97316" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="proteinaG" name="Proteína (g)" stroke="#10b981" strokeWidth={2} dot={false} />
            </LineChart>
          </GraficoCard>

          <GraficoCard titulo={`Medidas — cintura (${unidadMedida(unidad)})`} vacio={pesosF.filter((p) => p.cintura != null).length < 2} textoVacio="Registra la cintura en al menos dos ocasiones">
            <LineChart data={pesosF.filter((p) => p.cintura != null)} margin={{ left: -20, right: 10, top: 5, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis dataKey="fecha" fontSize={11} stroke="#8babA6" />
              <YAxis fontSize={11} stroke="#8babA6" />
              <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12, border: 'none' }} />
              <Line type="monotone" dataKey="cintura" stroke="#38bdf8" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </GraficoCard>

          <Card>
            <p className="text-xs text-base-400 mb-2">Cumplimiento de hábitos</p>
            <div className="flex items-center gap-4">
              <div className="relative w-16 h-16 shrink-0">
                <svg viewBox="0 0 36 36" className="w-16 h-16 -rotate-90">
                  <circle cx="18" cy="18" r="16" fill="none" stroke="currentColor" strokeWidth="3" className="text-base-100 dark:text-base-700" />
                  <circle cx="18" cy="18" r="16" fill="none" stroke="#10b981" strokeWidth="3" strokeDasharray={`${pctCumplimiento} 100`} strokeLinecap="round" />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-xs font-bold">{pctCumplimiento}%</span>
              </div>
              <p className="text-sm text-base-500 dark:text-base-300">
                Registraste hábitos {cumplimientoHabitos} de {diasEnPeriodo} días en este período.
              </p>
            </div>
          </Card>

          <Card>
            <p className="text-xs text-base-400 mb-2">Récords personales</p>
            {records.length === 0 ? (
              <p className="text-sm text-base-400">Aún no hay récords registrados.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {records.slice(0, 8).map((r) => (
                  <div key={r.id} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1.5"><Trophy size={14} className="text-energy-500" /> {r.nombre}</span>
                    <span className="font-semibold text-right">{pesoDesdeKg(r.mejorPesoKg, unidad)} {unidadPeso(unidad)}<small className="block font-normal text-base-400">Vol. {volumenDesdeKg(r.mejorVolumenKg, unidad)} {unidadPeso(unidad)}</small></span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  )
}

function GraficoCard({
  titulo, vacio, textoVacio, children
}: { titulo: string; vacio: boolean; textoVacio: string; children: ReactElement }) {
  return (
    <Card>
      <p className="text-xs text-base-400 mb-2">{titulo}</p>
      {vacio ? (
        <p className="text-sm text-base-400 py-8 text-center">{textoVacio}</p>
      ) : (
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
        </div>
      )}
    </Card>
  )
}
