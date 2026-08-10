import { useEffect, useMemo, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, Plus, Check, Trash2, Trophy, History, Minus, MoreVertical } from 'lucide-react'
import { db, nuevoId } from '@/db/database'
import type { Entrenamiento } from '@/types'
import { useToast } from '@/hooks/useToast'
import { useConfirm } from '@/hooks/useConfirm'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Campo, Input, TextArea } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { volumenEntrenamiento } from '@/utils/calc'
import { formatoLargo, formatoCorto } from '@/utils/date'
import { useProfile } from '@/hooks/useProfile'
import { pesoAKg, pesoDesdeKg, unidadPeso, volumenDesdeKg } from '@/utils/units'

export default function WorkoutSession() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { mostrar } = useToast()
  const confirmar = useConfirm()
  const { perfil } = useProfile()
  const unidad = perfil?.unidad ?? 'metrico'
  const [historialEjercicio, setHistorialEjercicio] = useState<string | null>(null)
  const [menuSerie, setMenuSerie] = useState<string | null>(null)
  const [descanso, setDescanso] = useState<number | null>(null)

  const entrenamiento = useLiveQuery(
    () => (id ? db.entrenamientos.get(id).then((w) => w ?? null) : null),
    [id]
  )
  const anteriores = useLiveQuery(
    () => entrenamiento ? db.entrenamientos.where('fecha').below(entrenamiento.fecha).reverse().limit(100).toArray() : [],
    [entrenamiento?.id, entrenamiento?.fecha]
  ) ?? []
  const seriesAnteriores = useMemo(() => {
    const mapa = new Map<string, Entrenamiento['ejercicios'][number]>()
    anteriores.forEach((sesion) => sesion.ejercicios.forEach((ej) => { if (!mapa.has(ej.ejercicioId)) mapa.set(ej.ejercicioId, ej) }))
    return mapa
  }, [anteriores])

  useEffect(() => {
    if (descanso == null) return
    if (descanso <= 0) {
      if (perfil?.vibracionActiva !== false && navigator.vibrate) navigator.vibrate([80, 50, 80])
      const fin = window.setTimeout(() => setDescanso(null), 1000)
      return () => window.clearTimeout(fin)
    }
    const timer = window.setTimeout(() => setDescanso((v) => v == null ? null : v - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [descanso, perfil?.vibracionActiva])

  if (entrenamiento === undefined) return <p className="text-sm text-base-400 py-10 text-center">Cargando…</p>
  if (entrenamiento === null || !entrenamiento) {
    return (
      <EmptyState titulo="Entrenamiento no encontrado" accion={<Link to="/entrenamientos"><Button>Volver</Button></Link>} />
    )
  }

  async function actualizarSerie(ejId: string, serieId: string, cambios: Partial<{ reps: number; pesoKg: number; rir: number; completada: boolean }>) {
    if (!entrenamiento) return
    const ejercicios = entrenamiento.ejercicios.map((ej) =>
      ej.id !== ejId ? ej : {
        ...ej,
        series: ej.series.map((s) => (s.id === serieId ? { ...s, ...cambios } : s))
      }
    )
    await db.entrenamientos.update(entrenamiento.id, { ejercicios })
  }

  async function alternarSerie(ejId: string, serieId: string) {
    const ej = entrenamiento?.ejercicios.find((item) => item.id === ejId)
    const serie = ej?.series.find((item) => item.id === serieId)
    if (!ej || !serie) return
    const completar = !serie.completada
    await actualizarSerie(ejId, serieId, { completada: completar })
    if (completar) {
      if (perfil?.vibracionActiva !== false && navigator.vibrate) navigator.vibrate(20)
      setDescanso(ej.descansoSeg ?? 90)
    }
  }

  async function agregarSerie(ejId: string) {
    if (!entrenamiento) return
    const ejercicios = entrenamiento.ejercicios.map((ej) => {
      if (ej.id !== ejId) return ej
      const ultima = ej.series[ej.series.length - 1]
      return {
        ...ej,
        series: [...ej.series, { id: nuevoId(), reps: ultima?.reps ?? 10, pesoKg: ultima?.pesoKg ?? 0, completada: false }]
      }
    })
    await db.entrenamientos.update(entrenamiento.id, { ejercicios })
  }

  async function eliminarSerie(ejId: string, serieId: string) {
    if (!entrenamiento) return
    const ejercicios = entrenamiento.ejercicios.map((ej) =>
      ej.id !== ejId ? ej : { ...ej, series: ej.series.filter((s) => s.id !== serieId) }
    )
    await db.entrenamientos.update(entrenamiento.id, { ejercicios })
  }

  async function alternarEjercicioCompletado(ejId: string) {
    if (!entrenamiento) return
    const ejercicios = entrenamiento.ejercicios.map((ej) =>
      ej.id !== ejId ? ej : { ...ej, completado: !ej.completado }
    )
    await db.entrenamientos.update(entrenamiento.id, { ejercicios })
  }

  async function finalizarEntrenamiento() {
    if (!entrenamiento) return
    await db.entrenamientos.update(entrenamiento.id, { finalizado: true })
    mostrar('¡Entrenamiento finalizado!')
    navigate('/entrenamientos')
  }

  async function eliminarEntrenamiento() {
    if (!entrenamiento) return
    const ok = await confirmar({ titulo: 'Eliminar entrenamiento', mensaje: 'Se perderán todos los registros de esta sesión.', peligroso: true, textoConfirmar: 'Eliminar' })
    if (!ok) return
    await db.entrenamientos.delete(entrenamiento.id)
    navigate('/entrenamientos')
  }

  return (
    <div className="pb-6">
      <div className="flex items-center gap-2 mb-3">
        <button aria-label="Volver a entrenamientos" onClick={() => navigate('/entrenamientos')} className="w-11 h-11 -ml-2 flex items-center justify-center rounded-full hover:bg-base-100 dark:hover:bg-base-800">
          <ChevronLeft size={20} />
        </button>
        <div className="min-w-0">
          <h1 className="font-display text-xl font-bold truncate">{entrenamiento.nombreRutina}</h1>
          <p className="text-xs text-base-400 capitalize">{formatoLargo(entrenamiento.fecha)}</p>
        </div>
      </div>

      <div className="flex gap-2 mb-4">
        <Card className="flex-1 !py-2.5 text-center">
          <p className="text-xs text-base-400">Volumen</p>
          <p className="font-display font-bold">{volumenDesdeKg(volumenEntrenamiento(entrenamiento), unidad)} {unidadPeso(unidad)}</p>
        </Card>
        <Card className="flex-1 !py-2.5 text-center">
          <p className="text-xs text-base-400">Ejercicios</p>
          <p className="font-display font-bold">{entrenamiento.ejercicios.length}</p>
        </Card>
        <Card className="flex-1 !py-2.5 text-center">
          <p className="text-xs text-base-400">Estado</p>
          <p className="font-display font-bold text-sm">{entrenamiento.finalizado ? 'Completo' : 'En curso'}</p>
        </Card>
      </div>

      <div className="flex flex-col gap-4">
        {entrenamiento.ejercicios.map((ej) => (
          <Card key={ej.id} className="!p-3">
            <div className="flex items-center justify-between mb-2 px-1">
              <div className="min-w-0">
                <p className="font-display font-semibold truncate">{ej.nombreEjercicio}</p>
                <p className="text-xs text-base-400 capitalize">{ej.grupoMuscular.replace('_', ' ')}{ej.descansoSeg ? ` · descanso ${ej.descansoSeg}s` : ''}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => setHistorialEjercicio(ej.ejercicioId)} className="p-2 rounded-lg hover:bg-base-100 dark:hover:bg-base-700 text-base-400" aria-label="Ver historial">
                  <History size={16} />
                </button>
                <button
                  onClick={() => alternarEjercicioCompletado(ej.id)}
                  className={`p-2 rounded-lg ${ej.completado ? 'bg-accent-500 text-white' : 'bg-base-100 dark:bg-base-700 text-base-400'}`}
                  aria-label="Marcar ejercicio completado"
                >
                  <Check size={16} />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              {ej.series.map((s, i) => {
                const anterior = seriesAnteriores.get(ej.ejercicioId)?.series[i]
                const incremento = perfil?.incrementoPesoKg ?? 2.5
                return <div key={s.id} className="rounded-xl border border-base-100 dark:border-base-700 p-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 text-sm text-base-400 text-center shrink-0">{i + 1}</span>
                    <Stepper etiqueta={`Repeticiones serie ${i + 1}`} value={s.reps} step={1} onChange={(v) => actualizarSerie(ej.id, s.id, { reps: Math.max(0, Math.round(v)) })} />
                    <Stepper etiqueta={`Peso serie ${i + 1} en ${unidadPeso(unidad)}`} value={pesoDesdeKg(s.pesoKg, unidad)} step={unidad === 'imperial' ? pesoDesdeKg(incremento, unidad) : incremento} onChange={(v) => actualizarSerie(ej.id, s.id, { pesoKg: pesoAKg(Math.max(0, v), unidad) })} />
                    <button onClick={() => alternarSerie(ej.id, s.id)} className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${s.completada ? 'bg-accent-500 text-white' : 'bg-base-100 dark:bg-base-700 text-base-400'}`} aria-label={`Marcar serie ${i + 1} completada`}><Check size={22} /></button>
                    <button onClick={() => setMenuSerie(menuSerie === s.id ? null : s.id)} className="w-11 h-12 flex items-center justify-center text-base-400" aria-label={`Opciones de serie ${i + 1}`}><MoreVertical size={18} /></button>
                  </div>
                  <div className="pl-8 mt-1 flex items-center justify-between">
                    <span className="text-[11px] text-base-400">{anterior ? `Anterior: ${pesoDesdeKg(anterior.pesoKg, unidad)} ${unidadPeso(unidad)} × ${anterior.reps}` : 'Sin registro anterior'}</span>
                    {menuSerie === s.id && <button onClick={() => { void eliminarSerie(ej.id, s.id); setMenuSerie(null) }} className="text-xs text-red-600 px-3"><Trash2 size={14} className="inline mr-1" />Eliminar serie</button>}
                  </div>
                </div>
              })}
            </div>
            <button onClick={() => agregarSerie(ej.id)} className="w-full mt-2.5 py-2.5 rounded-xl border border-dashed border-base-200 dark:border-base-600 text-sm font-medium text-accent-600 flex items-center justify-center gap-1.5">
              <Plus size={16} /> Añadir serie
            </button>
          </Card>
        ))}
      </div>

      <Card className="mt-4">
        <Campo id="notas-entreno" etiqueta="Notas del entrenamiento">
          <TextArea
            id="notas-entreno" value={entrenamiento.notas ?? ''}
            onChange={(e) => db.entrenamientos.update(entrenamiento.id, { notas: e.target.value })}
            placeholder="¿Cómo te sentiste? ¿Algo a mejorar?"
          />
        </Campo>
        <div className="mt-3">
          <Campo id="duracion-entreno" etiqueta="Duración (minutos)">
            <Input
              id="duracion-entreno" type="number" inputMode="numeric" value={entrenamiento.duracionMin ?? ''}
              onChange={(e) => db.entrenamientos.update(entrenamiento.id, { duracionMin: Number(e.target.value) })}
            />
          </Campo>
        </div>
      </Card>

      <div className="flex gap-2 mt-4">
        <Button variante="peligro" onClick={eliminarEntrenamiento}><Trash2 size={16} /> Eliminar</Button>
        {!entrenamiento.finalizado && (
          <Button className="flex-1" onClick={finalizarEntrenamiento}><Check size={16} /> Finalizar entrenamiento</Button>
        )}
      </div>

      <HistorialEjercicioModal ejercicioId={historialEjercicio} unidad={unidad} onCerrar={() => setHistorialEjercicio(null)} />
      {descanso != null && <div className="fixed z-50 left-3 right-3 bottom-[76px] md:left-auto md:right-5 md:bottom-5 md:w-96 bg-base-900 text-white rounded-2xl shadow-xl p-3 flex items-center gap-3"><strong className="flex-1">Descanso {String(Math.floor(descanso / 60)).padStart(2, '0')}:{String(descanso % 60).padStart(2, '0')}</strong><button onClick={() => setDescanso((v) => (v ?? 0) + 30)} className="px-3 text-sm font-semibold">+30s</button><button onClick={() => setDescanso(null)} className="px-3 text-sm">Omitir</button></div>}
    </div>
  )
}

function Stepper({ etiqueta, value, step, onChange }: { etiqueta: string; value: number; step: number; onChange: (value: number) => void }) {
  return <div className="min-w-0 flex-1 grid grid-cols-[32px_1fr_32px] items-center rounded-xl border border-base-200 dark:border-base-600 overflow-hidden">
    <button aria-label={`Disminuir ${etiqueta}`} onClick={() => onChange(Math.round((value - step) * 100) / 100)} className="h-11 flex items-center justify-center bg-base-50 dark:bg-base-800"><Minus size={14} /></button>
    <input aria-label={etiqueta} type="number" inputMode="decimal" value={value} onChange={(e) => onChange(Number(e.target.value))} className="min-w-0 w-full h-11 text-center text-sm font-semibold bg-white dark:bg-base-900" />
    <button aria-label={`Aumentar ${etiqueta}`} onClick={() => onChange(Math.round((value + step) * 100) / 100)} className="h-11 flex items-center justify-center bg-base-50 dark:bg-base-800"><Plus size={14} /></button>
  </div>
}

function HistorialEjercicioModal({ ejercicioId, unidad, onCerrar }: { ejercicioId: string | null; unidad: 'metrico' | 'imperial'; onCerrar: () => void }) {
  const entrenamientos = useLiveQuery(
    () => (ejercicioId ? db.entrenamientos.orderBy('fecha').reverse().limit(100).toArray() : Promise.resolve<Entrenamiento[]>([])),
    [ejercicioId]
  ) ?? []
  const ejercicio = useLiveQuery(() => (ejercicioId ? db.ejercicios.get(ejercicioId) : undefined), [ejercicioId])

  const historial = ejercicioId
    ? entrenamientos
        .map((e) => ({ fecha: e.fecha, ej: e.ejercicios.find((ex) => ex.ejercicioId === ejercicioId) }))
        .filter((x) => x.ej && x.ej.series.some((s) => s.completada))
        .slice(0, 10)
    : []
  const seriesHistoricas = historial.flatMap(({ ej }) => ej!.series.filter((s) => s.completada))
  const mejorPeso = seriesHistoricas.length ? Math.max(...seriesHistoricas.map((s) => s.pesoKg)) : 0
  const mejorSerieVolumen = seriesHistoricas.length ? Math.max(...seriesHistoricas.map((s) => s.pesoKg * s.reps)) : 0
  const mejor1RM = seriesHistoricas.length ? Math.max(...seriesHistoricas.map((s) => s.pesoKg * (1 + s.reps / 30))) : 0
  const mejoresPorReps = [...seriesHistoricas.reduce((mapa, s) => {
    const actual = mapa.get(s.reps); if (!actual || s.pesoKg > actual) mapa.set(s.reps, s.pesoKg); return mapa
  }, new Map<number, number>()).entries()].sort(([a], [b]) => a - b).slice(0, 6)
  const volumenSesion = (item?: typeof historial[number]) => item?.ej?.series.filter((s) => s.completada).reduce((n, s) => n + s.pesoKg * s.reps, 0) ?? 0
  const volumenActual = volumenSesion(historial[0]); const volumenPrevio = volumenSesion(historial[1])
  const cambioVolumen = volumenPrevio > 0 ? Math.round(((volumenActual - volumenPrevio) / volumenPrevio) * 100) : null

  return (
    <Modal abierto={!!ejercicioId} onCerrar={onCerrar} titulo={ejercicio ? `Historial: ${ejercicio.nombre}` : 'Historial'}>
      {mejorPeso > 0 && (
        <div className="flex items-center gap-2 mb-4 px-3 py-2.5 rounded-xl bg-accent-50 dark:bg-accent-900/30 text-accent-700 dark:text-accent-300 text-sm font-medium">
          <Trophy size={16} /> Récord derivado: {pesoDesdeKg(mejorPeso, unidad)} {unidadPeso(unidad)}
        </div>
      )}
      {seriesHistoricas.length > 0 && <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="rounded-xl bg-base-50 dark:bg-base-800 p-2 text-center"><small className="block text-base-400">Mejor peso</small><strong className="text-sm">{pesoDesdeKg(mejorPeso, unidad)} {unidadPeso(unidad)}</strong></div>
        <div className="rounded-xl bg-base-50 dark:bg-base-800 p-2 text-center"><small className="block text-base-400">Serie volumen</small><strong className="text-sm">{Math.round(mejorSerieVolumen)}</strong></div>
        <div className="rounded-xl bg-base-50 dark:bg-base-800 p-2 text-center"><small className="block text-base-400">1RM estimado</small><strong className="text-sm">{pesoDesdeKg(mejor1RM, unidad)} {unidadPeso(unidad)}</strong></div>
      </div>}
      {cambioVolumen != null && <p className={`text-sm mb-3 ${cambioVolumen >= 0 ? 'text-accent-600' : 'text-energy-600'}`}>Volumen contra la sesión anterior: {cambioVolumen > 0 ? '+' : ''}{cambioVolumen}%</p>}
      {mejoresPorReps.length > 0 && <div className="mb-4"><p className="text-xs text-base-400 mb-1">Mejor peso por repeticiones</p><div className="flex flex-wrap gap-1.5">{mejoresPorReps.map(([reps, kg]) => <span key={reps} className="text-xs rounded-full bg-base-100 dark:bg-base-700 px-2.5 py-1">{reps} reps · {pesoDesdeKg(kg, unidad)} {unidadPeso(unidad)}</span>)}</div></div>}
      {ejercicio && <Campo id="nota-permanente-historial" etiqueta="Nota permanente"><TextArea id="nota-permanente-historial" defaultValue={ejercicio.notasPermanentes ?? ''} onBlur={(e) => db.ejercicios.update(ejercicio.id, { notasPermanentes: e.target.value })} placeholder="Configuración, agarre, técnica…" /></Campo>}
      {historial.length === 0 ? (
        <p className="text-sm text-base-400">Aún no hay sesiones registradas para este ejercicio.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {historial.map(({ fecha, ej }, i) => (
            <div key={i} className="flex items-center justify-between px-3 py-2.5 rounded-xl border border-base-100 dark:border-base-700 text-sm">
              <span className="text-base-400">{formatoCorto(fecha)}</span>
              <span className="font-medium">
                {ej!.series.filter((s) => s.completada).map((s) => `${s.reps}×${pesoDesdeKg(s.pesoKg, unidad)}${unidadPeso(unidad)}`).join('  ·  ')}
              </span>
            </div>
          ))}
        </div>
      )}
    </Modal>
  )
}
