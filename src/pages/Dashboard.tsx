import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Utensils, Scale, Dumbbell, Droplets, StickyNote, Moon, Footprints, Plus, CalendarDays } from 'lucide-react'
import { db, nuevoId, ahoraISO, hoyISO } from '@/db/database'
import { useProfile } from '@/hooks/useProfile'
import { useToast } from '@/hooks/useToast'
import { Card } from '@/components/ui/Card'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { Modal } from '@/components/ui/Modal'
import { Input, Campo, TextArea } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { totalesComidasDelDia } from '@/utils/calc'
import { formatoLargo } from '@/utils/date'
import { pesoDesdeKg, unidadPeso } from '@/utils/units'
import type { HabitoDiario } from '@/types'

export default function Dashboard() {
  const { perfil } = useProfile()
  const { mostrar } = useToast()
  const hoy = hoyISO()
  const inicioSemana = lunesDeSemana(hoy)
  const inicioSemanaAnterior = sumarDiasLocal(inicioSemana, -7)
  const finSemanaAnterior = sumarDiasLocal(inicioSemana, -1)
  const inicioMes = hoy.slice(0, 8) + '01'

  const desdePeso = new Date(Date.now() - 31 * 86400000).toISOString().slice(0, 10)
  const pesos = useLiveQuery(() => db.pesoMedidas.where('fecha').aboveOrEqual(desdePeso).sortBy('fecha'), [desdePeso]) ?? []
  const comidasHoy = useLiveQuery(() => db.comidas.where('fecha').equals(hoy).toArray(), [hoy]) ?? []
  const habitoHoy = useLiveQuery(() => db.habitos.where('fecha').equals(hoy).first(), [hoy])
  const entrenamientoHoy = useLiveQuery(() => db.entrenamientos.where('fecha').equals(hoy).first(), [hoy])
  const entrenosRecientes = useLiveQuery(() => db.entrenamientos.where('fecha').aboveOrEqual(inicioSemanaAnterior).toArray(), [inicioSemanaAnterior]) ?? []
  const comidasRecientes = useLiveQuery(() => db.comidas.where('fecha').aboveOrEqual(inicioSemanaAnterior).toArray(), [inicioSemanaAnterior]) ?? []
  const pesosMes = useLiveQuery(() => db.pesoMedidas.where('fecha').aboveOrEqual(inicioMes).toArray(), [inicioMes]) ?? []
  const habitosMes = useLiveQuery(() => db.habitos.where('fecha').aboveOrEqual(inicioMes).toArray(), [inicioMes]) ?? []
  const comidasMes = useLiveQuery(() => db.comidas.where('fecha').aboveOrEqual(inicioMes).toArray(), [inicioMes]) ?? []
  const entrenosMes = useLiveQuery(() => db.entrenamientos.where('fecha').aboveOrEqual(inicioMes).toArray(), [inicioMes]) ?? []

  const [modalAgua, setModalAgua] = useState(false)
  const [modalNota, setModalNota] = useState(false)
  const [aguaExtra, setAguaExtra] = useState(250)
  const [nota, setNota] = useState('')

  const pesoActual = pesos.length > 0 ? pesos[pesos.length - 1].pesoKg : null
  const pesoHace7 = pesoEnOAntesDe(pesos, 7)
  const pesoHace30 = pesoEnOAntesDe(pesos, 30)
  const cambio7 = pesoActual != null && pesoHace7 != null ? Math.round((pesoActual - pesoHace7) * 10) / 10 : null
  const cambio30 = pesoActual != null && pesoHace30 != null ? Math.round((pesoActual - pesoHace30) * 10) / 10 : null

  const totales = totalesComidasDelDia(comidasHoy)
  const caloriasObjetivo = perfil?.caloriasObjetivo ?? 2000
  const proteinaObjetivo = perfil?.proteinaObjetivoG ?? 120
  const unidad = perfil?.unidad ?? 'metrico'
  const pesoVista = (kg: number) => pesoDesdeKg(kg, unidad)
  const entrenosEstaSemana = entrenosRecientes.filter((e) => e.fecha >= inicioSemana && e.finalizado).length
  const pesosEstaSemana = pesos.filter((p) => p.fecha >= inicioSemana).length
  const entrenosSemanaAnterior = entrenosRecientes.filter((e) => e.fecha >= inicioSemanaAnterior && e.fecha <= finSemanaAnterior && e.finalizado)
  const volumenSemanaAnterior = entrenosSemanaAnterior.reduce((n, e) => n + e.ejercicios.flatMap((ej) => ej.series).filter((s) => s.completada).reduce((x, s) => x + s.pesoKg * s.reps, 0), 0)
  const proteinaPorDia = comidasRecientes.filter((c) => c.fecha >= inicioSemanaAnterior && c.fecha <= finSemanaAnterior).reduce((mapa, c) => mapa.set(c.fecha, (mapa.get(c.fecha) ?? 0) + c.proteinaG), new Map<string, number>())
  const diasProteina = [...proteinaPorDia.values()].filter((v) => v >= proteinaObjetivo).length
  const pesosSemanaAnterior = pesos.filter((p) => p.fecha >= inicioSemanaAnterior && p.fecha <= finSemanaAnterior).map((p) => p.pesoKg)
  const inicioDosSemanas = sumarDiasLocal(inicioSemanaAnterior, -7)
  const finDosSemanas = sumarDiasLocal(inicioSemanaAnterior, -1)
  const pesosDosSemanas = pesos.filter((p) => p.fecha >= inicioDosSemanas && p.fecha <= finDosSemanas).map((p) => p.pesoKg)
  const promedioPeso = (valores: number[]) => valores.length ? valores.reduce((a, b) => a + b, 0) / valores.length : null
  const cambioPesoSemanal = promedioPeso(pesosSemanaAnterior) != null && promedioPeso(pesosDosSemanas) != null ? promedioPeso(pesosSemanaAnterior)! - promedioPeso(pesosDosSemanas)! : null

  async function upsertHabitoHoy(cambios: Partial<HabitoDiario>) {
    const existente = await db.habitos.where('fecha').equals(hoy).first()
    if (existente) {
      await db.habitos.update(existente.id, cambios)
    } else {
      await db.habitos.add({
        id: nuevoId(), fecha: hoy, aguaMl: 0, suenoHoras: 0, pasos: 0,
        ...cambios, creadoEn: ahoraISO()
      } as HabitoDiario)
    }
  }

  async function registrarAgua() {
    const actual = habitoHoy?.aguaMl ?? 0
    await upsertHabitoHoy({ aguaMl: actual + aguaExtra })
    mostrar(`Agua registrada: +${aguaExtra} ml`)
    setModalAgua(false)
  }

  async function guardarNota() {
    if (!nota.trim()) return
    const existente = habitoHoy?.notas ? `${habitoHoy.notas}\n${nota}` : nota
    await upsertHabitoHoy({ notas: existente })
    mostrar('Nota guardada')
    setNota('')
    setModalNota(false)
  }

  return (
    <div className="pb-4">
      <header className="mb-5">
        <p className="text-sm text-base-400 capitalize">{formatoLargo(hoy)}</p>
        <h1 className="font-display text-2xl font-bold">
          {perfil?.nombre ? `Hola, ${perfil.nombre.split(' ')[0]}` : 'Hola'}
        </h1>
      </header>

      <div className="grid grid-cols-2 gap-3 mb-3">
        <Card>
          <p className="text-xs text-base-400 mb-1">Peso actual</p>
          {pesoActual != null ? (
            <>
              <p className="font-display text-2xl font-bold">{pesoVista(pesoActual)} {unidadPeso(unidad)}</p>
              <p className="text-xs text-base-400 mt-1">
                {cambio7 != null ? `${cambio7 > 0 ? '+' : ''}${pesoVista(cambio7)} ${unidadPeso(unidad)} (7 días)` : 'Sin datos de 7 días'}
              </p>
              <p className="text-xs text-base-400">
                {cambio30 != null ? `${cambio30 > 0 ? '+' : ''}${pesoVista(cambio30)} ${unidadPeso(unidad)} (30 días)` : 'Sin datos de 30 días'}
              </p>
            </>
          ) : (
            <p className="text-sm text-base-400">Sin registros aún</p>
          )}
        </Card>

        <Card>
          <p className="text-xs text-base-400 mb-1">Entrenamiento de hoy</p>
          {entrenamientoHoy ? (
            <>
              <p className="font-display font-semibold">{entrenamientoHoy.nombreRutina}</p>
              <p className="text-xs text-base-400 mt-1">{entrenamientoHoy.finalizado ? 'Completado' : 'En curso'}</p>
              <Link to={`/entrenamientos/${entrenamientoHoy.id}`} className="text-xs font-medium text-accent-600 mt-1 inline-block">Ver →</Link>
            </>
          ) : (
            <>
              <p className="text-sm text-base-400 mb-2">Aún no registraste nada</p>
              <Link to="/entrenamientos" className="text-xs font-medium text-accent-600">Iniciar entrenamiento →</Link>
            </>
          )}
        </Card>
      </div>

      <Card className="mb-3">
        <p className="text-xs text-base-400 mb-2">Alimentación de hoy</p>
        <div className="flex flex-col gap-2.5">
          <ProgressBar valor={totales.calorias} objetivo={caloriasObjetivo} color="bg-energy-500" etiqueta="Calorías" />
          <ProgressBar valor={totales.proteinaG} objetivo={proteinaObjetivo} color="bg-accent-500" etiqueta="Proteína (g)" />
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 mb-5">
        <Card>
          <div className="flex items-center gap-2 text-base-400 mb-1">
            <Droplets size={16} />
            <p className="text-xs">Agua</p>
          </div>
          <p className="font-display font-semibold">{habitoHoy?.aguaMl ?? 0} ml</p>
        </Card>
        <Card>
          <div className="flex items-center gap-2 text-base-400 mb-1">
            <Moon size={16} />
            <p className="text-xs">Sueño / Pasos</p>
          </div>
          <p className="font-display font-semibold text-sm">{habitoHoy?.suenoHoras ?? 0} h · <Footprints size={14} className="inline" /> {habitoHoy?.pasos ?? 0}</p>
        </Card>
      </div>

      <Card className="mb-4">
        <p className="font-display font-semibold mb-3">Objetivos de esta semana</p>
        <MetaSemanal etiqueta="Entrenamientos" actual={entrenosEstaSemana} objetivo={perfil?.objetivoEntrenamientosSemana ?? 3} />
        <MetaSemanal etiqueta="Registros de peso" actual={pesosEstaSemana} objetivo={perfil?.objetivoPesosSemana ?? 2} />
      </Card>

      <Card className="mb-4">
        <p className="font-display font-semibold mb-2">Tu semana anterior</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center"><div><strong className="block text-lg">{entrenosSemanaAnterior.length}</strong><small className="text-base-400">entrenos</small></div><div><strong className="block text-lg">{Math.round(volumenSemanaAnterior)}</strong><small className="text-base-400">kg volumen</small></div><div><strong className="block text-lg">{diasProteina}/7</strong><small className="text-base-400">proteína</small></div><div><strong className="block text-lg">{cambioPesoSemanal == null ? '—' : `${cambioPesoSemanal > 0 ? '+' : ''}${pesoVista(cambioPesoSemanal)}`}</strong><small className="text-base-400">{unidadPeso(unidad)} promedio</small></div></div>
      </Card>

      <CalendarioActividad mesISO={inicioMes} entrenos={entrenosMes.map((x) => x.fecha)} comidas={comidasMes.map((x) => x.fecha)} habitos={habitosMes.map((x) => x.fecha)} pesos={pesosMes.map((x) => x.fecha)} />

      <p className="text-sm font-semibold text-base-500 dark:text-base-300 mb-2">Accesos rápidos</p>
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
        <AccesoRapido icono={Utensils} etiqueta="Comida" to="/comidas" />
        <AccesoRapido icono={Scale} etiqueta="Peso" to="/peso" />
        <AccesoRapido icono={Dumbbell} etiqueta="Entrenar" to="/entrenamientos" />
        <AccesoRapido icono={Droplets} etiqueta="Agua" onClick={() => setModalAgua(true)} />
        <AccesoRapido icono={StickyNote} etiqueta="Nota" onClick={() => setModalNota(true)} />
      </div>

      <Modal abierto={modalAgua} onCerrar={() => setModalAgua(false)} titulo="Registrar agua">
        <div className="flex flex-col gap-4">
          <Campo id="agua" etiqueta="Cantidad (ml)">
            <Input id="agua" type="number" inputMode="numeric" min={0} step={50} value={aguaExtra} onChange={(e) => setAguaExtra(Number(e.target.value))} />
          </Campo>
          <div className="flex gap-2">
            {[100, 250, 500].map((v) => (
              <button key={v} onClick={() => setAguaExtra(v)} className="flex-1 rounded-xl border border-base-200 dark:border-base-600 py-2 text-sm font-medium">{v} ml</button>
            ))}
          </div>
          <Button onClick={registrarAgua}><Plus size={16} /> Añadir</Button>
        </div>
      </Modal>

      <Modal abierto={modalNota} onCerrar={() => setModalNota(false)} titulo="Añadir nota">
        <div className="flex flex-col gap-4">
          <Campo id="nota" etiqueta="Nota del día">
            <TextArea id="nota" value={nota} onChange={(e) => setNota(e.target.value)} placeholder="¿Cómo te sentiste hoy?" />
          </Campo>
          <Button onClick={guardarNota}>Guardar nota</Button>
        </div>
      </Modal>
    </div>
  )
}

function MetaSemanal({ etiqueta, actual, objetivo }: { etiqueta: string; actual: number; objetivo: number }) {
  return <div className="mb-3 last:mb-0"><div className="flex justify-between text-sm mb-1"><span>{etiqueta}</span><strong>{Math.min(actual, objetivo)} de {objetivo}</strong></div><div className="flex gap-1">{Array.from({ length: objetivo }, (_, i) => <span key={i} className={`h-2 flex-1 rounded-full ${i < actual ? 'bg-accent-500' : 'bg-base-100 dark:bg-base-700'}`} />)}</div></div>
}

function CalendarioActividad({ mesISO, entrenos, comidas, habitos, pesos }: { mesISO: string; entrenos: string[]; comidas: string[]; habitos: string[]; pesos: string[] }) {
  const fecha = new Date(`${mesISO}T12:00:00`); const dias = new Date(fecha.getFullYear(), fecha.getMonth() + 1, 0).getDate(); const offset = (new Date(fecha.getFullYear(), fecha.getMonth(), 1).getDay() + 6) % 7
  const activos = new Set([...entrenos, ...comidas, ...habitos, ...pesos])
  return <Card className="mb-5"><p className="font-display font-semibold mb-3 flex items-center gap-2"><CalendarDays size={17} /> Actividad del mes</p><div className="grid grid-cols-7 gap-1 text-center text-[11px]">{['L','M','X','J','V','S','D'].map((d) => <span key={d} className="text-base-400">{d}</span>)}{Array.from({ length: offset }, (_, i) => <span key={`v${i}`} />)}{Array.from({ length: dias }, (_, i) => { const dia = i + 1; const iso = `${mesISO.slice(0, 8)}${String(dia).padStart(2, '0')}`; return <span key={dia} title={iso} className={`aspect-square rounded-lg flex items-center justify-center ${activos.has(iso) ? 'bg-accent-500 text-white font-semibold' : 'bg-base-50 dark:bg-base-800 text-base-400'}`}>{dia}</span> })}</div><p className="text-xs text-base-400 mt-2">Marcado cuando registraste entrenamiento, comida, hábito o peso.</p></Card>
}

function lunesDeSemana(iso: string) { const d = new Date(`${iso}T12:00:00`); const delta = (d.getDay() + 6) % 7; d.setDate(d.getDate() - delta); return d.toISOString().slice(0, 10) }
function sumarDiasLocal(iso: string, dias: number) { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + dias); return d.toISOString().slice(0, 10) }

function pesoEnOAntesDe(pesos: { fecha: string; pesoKg: number }[], dias: number): number | null {
  if (pesos.length === 0) return null
  const limite = new Date()
  limite.setDate(limite.getDate() - dias)
  const limiteISO = limite.toISOString().slice(0, 10)
  const candidatos = pesos.filter((p) => p.fecha <= limiteISO)
  if (candidatos.length === 0) return pesos[0].pesoKg
  return candidatos[candidatos.length - 1].pesoKg
}

function AccesoRapido({
  icono: Icono, etiqueta, to, onClick
}: { icono: any; etiqueta: string; to?: string; onClick?: () => void }) {
  const contenido = (
    <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-base-100 dark:border-base-700 bg-white dark:bg-base-800 py-3.5 hover:border-accent-300 dark:hover:border-accent-600 transition">
      <Icono size={20} className="text-accent-600" />
      <span className="text-xs font-medium text-base-600 dark:text-base-300">{etiqueta}</span>
    </div>
  )
  if (to) return <Link to={to}>{contenido}</Link>
  return <button onClick={onClick} className="w-full">{contenido}</button>
}
