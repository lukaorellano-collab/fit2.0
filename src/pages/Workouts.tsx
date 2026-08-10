import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Dumbbell, Copy, Trash2, Pencil, Star, Save, Play, ChevronUp, ChevronDown } from 'lucide-react'
import { db, nuevoId, ahoraISO, hoyISO } from '@/db/database'
import { useToast } from '@/hooks/useToast'
import { useConfirm } from '@/hooks/useConfirm'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Campo, Input, Select, TextArea } from '@/components/ui/Input'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatoCorto, esHoy } from '@/utils/date'
import { volumenEntrenamiento } from '@/utils/calc'
import { useProfile } from '@/hooks/useProfile'
import { unidadPeso, volumenDesdeKg } from '@/utils/units'
import type { Entrenamiento, Ejercicio, GrupoMuscular, EjercicioEnEntrenamiento, Rutina } from '@/types'

const GRUPOS: { value: GrupoMuscular; label: string }[] = [
  { value: 'pecho', label: 'Pecho' }, { value: 'espalda', label: 'Espalda' },
  { value: 'piernas', label: 'Piernas' }, { value: 'hombros', label: 'Hombros' },
  { value: 'biceps', label: 'Bíceps' }, { value: 'triceps', label: 'Tríceps' },
  { value: 'abdomen', label: 'Abdomen' }, { value: 'gluteos', label: 'Glúteos' },
  { value: 'cardio', label: 'Cardio' }, { value: 'cuerpo_completo', label: 'Cuerpo completo' },
  { value: 'otro', label: 'Otro' }
]

export default function Workouts() {
  const navigate = useNavigate()
  const { mostrar } = useToast()
  const confirmar = useConfirm()
  const { perfil } = useProfile()
  const unidad = perfil?.unidad ?? 'metrico'
  const [tab, setTab] = useState<'historial' | 'rutinas' | 'ejercicios'>('historial')
  const [modalNuevo, setModalNuevo] = useState(false)
  const [grupoRepetir, setGrupoRepetir] = useState<GrupoMuscular | ''>('')

  const entrenamientos = useLiveQuery(() => db.entrenamientos.orderBy('fecha').reverse().toArray(), []) ?? []
  const ejercicios = useLiveQuery(() => db.ejercicios.orderBy('nombre').toArray(), []) ?? []
  const rutinas = useLiveQuery(() => db.rutinas.orderBy('actualizadoEn').reverse().toArray(), []) ?? []

  async function eliminarEntrenamiento(e: Entrenamiento) {
    const ok = await confirmar({
      titulo: 'Eliminar entrenamiento',
      mensaje: `Se eliminará "${e.nombreRutina}" del ${formatoCorto(e.fecha)}. Esta acción no se puede deshacer.`,
      peligroso: true, textoConfirmar: 'Eliminar'
    })
    if (!ok) return
    await db.entrenamientos.delete(e.id)
    mostrar('Entrenamiento eliminado')
  }

  async function repetirEntrenamiento(origen?: Entrenamiento) {
    const previo = origen ?? entrenamientos.find((e) => !grupoRepetir || e.grupoMuscular === grupoRepetir)
    if (!previo) { mostrar('No hay un entrenamiento anterior para ese grupo', 'error'); return }
    const nuevo: Entrenamiento = {
      ...previo, id: nuevoId(), fecha: hoyISO(), creadoEn: ahoraISO(), finalizado: false, notas: '', duracionMin: undefined,
      ejercicios: previo.ejercicios.map((ej) => ({ ...ej, id: nuevoId(), completado: false, series: ej.series.map((s) => ({ ...s, id: nuevoId(), completada: false })) }))
    }
    await db.entrenamientos.add(nuevo)
    navigate(`/entrenamientos/${nuevo.id}`)
  }

  async function guardarComoRutina(origen: Entrenamiento) {
    const rutina: Rutina = {
      id: nuevoId(), nombre: origen.nombreRutina, grupoMuscular: origen.grupoMuscular, creadoEn: ahoraISO(), actualizadoEn: ahoraISO(),
      ejercicios: origen.ejercicios.map((ej) => ({ id: nuevoId(), ejercicioId: ej.ejercicioId, nombreEjercicio: ej.nombreEjercicio, grupoMuscular: ej.grupoMuscular, descansoSeg: ej.descansoSeg ?? 90, seriesObjetivo: ej.series.map((s) => ({ reps: s.reps, pesoKg: s.pesoKg, rir: s.rir })) }))
    }
    await db.rutinas.add(rutina); mostrar('Rutina guardada')
  }

  return (
    <div className="pb-4">
      <header className="flex items-center justify-between mb-4">
        <h1 className="font-display text-2xl font-bold">Entrenamientos</h1>
        <Button onClick={() => setModalNuevo(true)} tamano="sm"><Plus size={16} /> Nuevo</Button>
      </header>

      {entrenamientos.length > 0 && (
        <Card className="mb-4 !p-3">
          <p className="text-sm font-semibold mb-2">Repetir entrenamiento</p>
          <div className="flex gap-2">
            <Select aria-label="Grupo muscular a repetir" value={grupoRepetir} onChange={(e) => setGrupoRepetir(e.target.value as GrupoMuscular | '')}>
              <option value="">Último entrenamiento</option>
              {GRUPOS.map((g) => <option key={g.value} value={g.value}>Último de {g.label.toLowerCase()}</option>)}
            </Select>
            <Button onClick={() => repetirEntrenamiento()} className="shrink-0"><Copy size={16} /> Repetir</Button>
          </div>
        </Card>
      )}

      <div className="flex gap-1 mb-4 bg-base-100 dark:bg-base-800 rounded-xl p-1">
        {(['historial', 'rutinas', 'ejercicios'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${tab === t ? 'bg-white dark:bg-base-700 shadow-sm text-base-900 dark:text-base-50' : 'text-base-500'}`}
          >
            {t === 'historial' ? 'Historial' : t === 'rutinas' ? 'Rutinas' : 'Ejercicios'}
          </button>
        ))}
      </div>

      {tab === 'historial' ? (
        entrenamientos.length === 0 ? (
          <EmptyState
            icono={<Dumbbell size={36} />}
            titulo="Todavía no hay entrenamientos"
            descripcion="Crea tu primera rutina para empezar a registrar series, repeticiones y peso."
            accion={<Button onClick={() => setModalNuevo(true)}><Plus size={16} /> Nuevo entrenamiento</Button>}
          />
        ) : (
          <div className="flex flex-col gap-2.5">
            {entrenamientos.map((e) => (
              <Card key={e.id} className="!p-0 overflow-hidden">
                <button onClick={() => navigate(`/entrenamientos/${e.id}`)} className="w-full text-left p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display font-semibold truncate">{e.nombreRutina}</p>
                    <p className="text-xs text-base-400 mt-0.5">
                      {esHoy(e.fecha) ? 'Hoy' : formatoCorto(e.fecha)} · {e.ejercicios.length} ejercicio{e.ejercicios.length !== 1 ? 's' : ''} · {volumenDesdeKg(volumenEntrenamiento(e), unidad)} {unidadPeso(unidad)} volumen
                    </p>
                  </div>
                  <span className={`shrink-0 text-xs font-medium px-2.5 py-1 rounded-full ${e.finalizado ? 'bg-accent-100 text-accent-700 dark:bg-accent-900/40 dark:text-accent-300' : 'bg-energy-100 text-energy-600 dark:bg-energy-500/20'}`}>
                    {e.finalizado ? 'Completo' : 'En curso'}
                  </span>
                </button>
                <div className="flex border-t border-base-100 dark:border-base-700">
                  <button onClick={() => guardarComoRutina(e)} className="flex-1 flex items-center justify-center gap-1 py-2 text-xs text-base-500"><Save size={14} /> Rutina</button>
                  <button onClick={() => repetirEntrenamiento(e)} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-accent-600"><Copy size={14} /> Repetir</button>
                  <button onClick={() => eliminarEntrenamiento(e)} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-red-600">
                    <Trash2 size={14} /> Eliminar
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : tab === 'rutinas' ? (
        <RoutineCatalog rutinas={rutinas} onIniciar={(id) => navigate(`/entrenamientos/${id}`)} />
      ) : (
        <ExerciseCatalog ejercicios={ejercicios} />
      )}

      <NuevoEntrenamientoModal
        abierto={modalNuevo}
        onCerrar={() => setModalNuevo(false)}
        ejerciciosDisponibles={ejercicios}
        entrenamientosPrevios={entrenamientos}
        onCreado={(id) => { setModalNuevo(false); navigate(`/entrenamientos/${id}`) }}
      />
    </div>
  )
}

function RoutineCatalog({ rutinas, onIniciar }: { rutinas: Rutina[]; onIniciar: (id: string) => void }) {
  const { mostrar } = useToast()
  async function iniciar(rutina: Rutina) {
    const id = nuevoId()
    await db.entrenamientos.add({ id, fecha: hoyISO(), nombreRutina: rutina.nombre, grupoMuscular: rutina.grupoMuscular, notas: '', finalizado: false, creadoEn: ahoraISO(), ejercicios: rutina.ejercicios.map((ej) => ({ id: nuevoId(), ejercicioId: ej.ejercicioId, nombreEjercicio: ej.nombreEjercicio, grupoMuscular: ej.grupoMuscular, descansoSeg: ej.descansoSeg, completado: false, series: ej.seriesObjetivo.map((s) => ({ id: nuevoId(), reps: s.reps, pesoKg: s.pesoKg, rir: s.rir, completada: false })) })) })
    onIniciar(id)
  }
  async function mover(rutina: Rutina, index: number, delta: number) {
    const destino = index + delta; if (destino < 0 || destino >= rutina.ejercicios.length) return
    const ejercicios = [...rutina.ejercicios]; [ejercicios[index], ejercicios[destino]] = [ejercicios[destino], ejercicios[index]]
    await db.rutinas.update(rutina.id, { ejercicios, actualizadoEn: ahoraISO() })
  }
  async function objetivos(rutina: Rutina, index: number, campo: 'descanso' | 'series' | 'reps', valor: number) {
    const ejercicios = rutina.ejercicios.map((ej, i) => {
      if (i !== index) return ej
      if (campo === 'descanso') return { ...ej, descansoSeg: Math.max(0, valor) }
      if (campo === 'reps') return { ...ej, seriesObjetivo: ej.seriesObjetivo.map((s) => ({ ...s, reps: Math.max(1, valor) })) }
      const cantidad = Math.max(1, valor); const base = ej.seriesObjetivo[ej.seriesObjetivo.length - 1] ?? { reps: 10, pesoKg: 0 }
      return { ...ej, seriesObjetivo: Array.from({ length: cantidad }, (_, n) => ej.seriesObjetivo[n] ?? { ...base }) }
    })
    await db.rutinas.update(rutina.id, { ejercicios, actualizadoEn: ahoraISO() })
  }
  if (!rutinas.length) return <EmptyState titulo="Sin rutinas guardadas" descripcion="Guardá una sesión del historial para reutilizarla como plantilla." />
  return <div className="flex flex-col gap-3">{rutinas.map((r) => <Card key={r.id}>
    <div className="flex items-center justify-between gap-2 mb-3"><div><p className="font-semibold">{r.nombre}</p><p className="text-xs text-base-400">{r.ejercicios.length} ejercicios</p></div><div className="flex gap-1"><Button tamano="sm" onClick={() => iniciar(r)}><Play size={15} /> Iniciar</Button><button aria-label={`Eliminar rutina ${r.nombre}`} onClick={async () => { await db.rutinas.delete(r.id); mostrar('Rutina eliminada') }} className="w-11 h-11 text-red-500"><Trash2 size={16} /></button></div></div>
    <div className="flex flex-col gap-2">{r.ejercicios.map((ej, i) => <div key={ej.id} className="rounded-xl bg-base-50 dark:bg-base-800 p-2.5">
      <div className="flex items-center gap-1 mb-2"><span className="flex-1 text-sm font-medium truncate">{ej.nombreEjercicio}</span><button aria-label="Mover arriba" onClick={() => mover(r, i, -1)} className="w-11 h-11"><ChevronUp size={16} /></button><button aria-label="Mover abajo" onClick={() => mover(r, i, 1)} className="w-11 h-11"><ChevronDown size={16} /></button></div>
      <div className="grid grid-cols-3 gap-2 text-xs"><label>Series<Input type="number" min={1} value={ej.seriesObjetivo.length} onChange={(e) => objetivos(r, i, 'series', Number(e.target.value))} /></label><label>Reps<Input type="number" min={1} value={ej.seriesObjetivo[0]?.reps ?? 10} onChange={(e) => objetivos(r, i, 'reps', Number(e.target.value))} /></label><label>Descanso<Input type="number" min={0} value={ej.descansoSeg} onChange={(e) => objetivos(r, i, 'descanso', Number(e.target.value))} /></label></div>
    </div>)}</div>
  </Card>)}</div>
}

function ExerciseCatalog({ ejercicios }: { ejercicios: Ejercicio[] }) {
  const { mostrar } = useToast()
  const confirmar = useConfirm()
  const { perfil } = useProfile()
  const unidad = perfil?.unidad ?? 'metrico'
  const [modal, setModal] = useState<{ abierto: boolean; editar?: Ejercicio }>({ abierto: false })
  const [nombre, setNombre] = useState('')
  const [grupo, setGrupo] = useState<GrupoMuscular>('pecho')
  const [equipamiento, setEquipamiento] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [notasPermanentes, setNotasPermanentes] = useState('')

  function abrirNuevo() {
    setNombre(''); setGrupo('pecho'); setEquipamiento(''); setDescripcion(''); setNotasPermanentes('')
    setModal({ abierto: true })
  }
  function abrirEditar(ej: Ejercicio) {
    setNombre(ej.nombre); setGrupo(ej.grupoMuscular); setEquipamiento(ej.equipamiento ?? ''); setDescripcion(ej.descripcion ?? ''); setNotasPermanentes(ej.notasPermanentes ?? '')
    setModal({ abierto: true, editar: ej })
  }

  async function guardar() {
    if (!nombre.trim()) { mostrar('Ponle un nombre al ejercicio', 'error'); return }
    if (modal.editar) {
      await db.ejercicios.update(modal.editar.id, { nombre: nombre.trim(), grupoMuscular: grupo, equipamiento, descripcion, notasPermanentes })
      mostrar('Ejercicio actualizado')
    } else {
      await db.ejercicios.add({ id: nuevoId(), nombre: nombre.trim(), grupoMuscular: grupo, equipamiento, descripcion, notasPermanentes, creadoEn: ahoraISO() })
      mostrar('Ejercicio creado')
    }
    setModal({ abierto: false })
  }

  async function eliminar(ej: Ejercicio) {
    const ok = await confirmar({ titulo: 'Eliminar ejercicio', mensaje: `Se eliminará "${ej.nombre}" del catálogo.`, peligroso: true, textoConfirmar: 'Eliminar' })
    if (!ok) return
    await db.ejercicios.delete(ej.id)
    mostrar('Ejercicio eliminado')
  }

  return (
    <div>
      <Button variante="secundario" tamano="sm" onClick={abrirNuevo} className="mb-3"><Plus size={16} /> Nuevo ejercicio</Button>
      {ejercicios.length === 0 ? (
        <EmptyState titulo="Sin ejercicios todavía" descripcion="Añade ejercicios a tu catálogo para usarlos en tus rutinas." />
      ) : (
        <div className="flex flex-col gap-2">
          {ejercicios.map((ej) => (
            <Card key={ej.id} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium truncate">{ej.nombre}</p>
                <p className="text-xs text-base-400 capitalize">{ej.grupoMuscular.replace('_', ' ')}{ej.equipamiento ? ` · ${ej.equipamiento}` : ''}</p>
              </div>
              <div className="flex gap-1 shrink-0">
                <button aria-label={ej.favorito ? 'Quitar de favoritos' : 'Añadir a favoritos'} onClick={() => db.ejercicios.update(ej.id, { favorito: !ej.favorito })} className={`w-11 h-11 rounded-lg flex items-center justify-center ${ej.favorito ? 'text-energy-500' : 'text-base-400'}`}><Star size={17} fill={ej.favorito ? 'currentColor' : 'none'} /></button>
                <button aria-label={`Editar ${ej.nombre}`} onClick={() => abrirEditar(ej)} className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-base-100 dark:hover:bg-base-700 text-base-400"><Pencil size={16} /></button>
                <button aria-label={`Eliminar ${ej.nombre}`} onClick={() => eliminar(ej)} className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-base-100 dark:hover:bg-base-700 text-red-500"><Trash2 size={16} /></button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal abierto={modal.abierto} onCerrar={() => setModal({ abierto: false })} titulo={modal.editar ? 'Editar ejercicio' : 'Nuevo ejercicio'}>
        <div className="flex flex-col gap-4">
          <Campo id="nombre-ej" etiqueta="Nombre">
            <Input id="nombre-ej" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Curl de bíceps" />
          </Campo>
          <Campo id="grupo-ej" etiqueta="Grupo muscular">
            <Select id="grupo-ej" value={grupo} onChange={(e) => setGrupo(e.target.value as GrupoMuscular)}>
              {GRUPOS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
            </Select>
          </Campo>
          <Campo id="equipo-ej" etiqueta="Equipamiento (opcional)">
            <Input id="equipo-ej" value={equipamiento} onChange={(e) => setEquipamiento(e.target.value)} placeholder="Ej: Mancuernas" />
          </Campo>
          <Campo id="desc-ej" etiqueta="Descripción (opcional)">
            <TextArea id="desc-ej" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
          </Campo>
          <Campo id="notas-permanentes-ej" etiqueta="Notas permanentes del ejercicio">
            <TextArea id="notas-permanentes-ej" value={notasPermanentes} onChange={(e) => setNotasPermanentes(e.target.value)} placeholder="Ej: Banco posición 3, agarre en segundo anillo" />
          </Campo>
          <Button onClick={guardar}>Guardar</Button>
        </div>
      </Modal>
    </div>
  )
}

function NuevoEntrenamientoModal({
  abierto, onCerrar, ejerciciosDisponibles, entrenamientosPrevios, onCreado
}: {
  abierto: boolean
  onCerrar: () => void
  ejerciciosDisponibles: Ejercicio[]
  entrenamientosPrevios: Entrenamiento[]
  onCreado: (id: string) => void
}) {
  const { mostrar } = useToast()
  const [nombreRutina, setNombreRutina] = useState('')
  const [grupo, setGrupo] = useState<GrupoMuscular>('cuerpo_completo')
  const [fecha, setFecha] = useState(hoyISO())
  const [seleccionados, setSeleccionados] = useState<string[]>([])
  const [filtroEjercicios, setFiltroEjercicios] = useState<'recientes' | 'favoritos' | 'todos'>('recientes')
  const [busqueda, setBusqueda] = useState('')

  const idsRecientes = new Set(entrenamientosPrevios.slice(0, 8).flatMap((e) => e.ejercicios.map((ej) => ej.ejercicioId)))
  const ejerciciosFiltrados = ejerciciosDisponibles.filter((ej) => {
    if (busqueda && !ej.nombre.toLocaleLowerCase().includes(busqueda.toLocaleLowerCase())) return false
    if (filtroEjercicios === 'favoritos') return ej.favorito
    if (filtroEjercicios === 'recientes') return idsRecientes.has(ej.id)
    return true
  })

  function alternar(id: string) {
    setSeleccionados((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  async function copiarAnterior(previo: Entrenamiento) {
    const ejercicios: EjercicioEnEntrenamiento[] = previo.ejercicios.map((ej) => ({
      id: nuevoId(),
      ejercicioId: ej.ejercicioId,
      nombreEjercicio: ej.nombreEjercicio,
      grupoMuscular: ej.grupoMuscular,
      descansoSeg: ej.descansoSeg,
      completado: false,
      series: ej.series.map((s) => ({ id: nuevoId(), reps: s.reps, pesoKg: s.pesoKg, rir: s.rir, completada: false }))
    }))
    const id = nuevoId()
    await db.entrenamientos.add({
      id, fecha: hoyISO(), nombreRutina: previo.nombreRutina, grupoMuscular: previo.grupoMuscular,
      notas: '', ejercicios, finalizado: false, creadoEn: ahoraISO()
    })
    mostrar('Entrenamiento copiado')
    onCreado(id)
  }

  async function crear() {
    if (!nombreRutina.trim()) { mostrar('Ponle un nombre a la rutina', 'error'); return }
    const ejercicios: EjercicioEnEntrenamiento[] = seleccionados.map((exId) => {
      const ej = ejerciciosDisponibles.find((e) => e.id === exId)!
      return {
        id: nuevoId(), ejercicioId: ej.id, nombreEjercicio: ej.nombre, grupoMuscular: ej.grupoMuscular,
        descansoSeg: 90, completado: false,
        series: [
          { id: nuevoId(), reps: 10, pesoKg: 0, completada: false },
          { id: nuevoId(), reps: 10, pesoKg: 0, completada: false },
          { id: nuevoId(), reps: 10, pesoKg: 0, completada: false }
        ]
      }
    })
    const id = nuevoId()
    await db.entrenamientos.add({
      id, fecha, nombreRutina: nombreRutina.trim(), grupoMuscular: grupo, notas: '',
      ejercicios, finalizado: false, creadoEn: ahoraISO()
    })
    setNombreRutina(''); setSeleccionados([])
    onCreado(id)
  }

  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo="Nuevo entrenamiento">
      <div className="flex flex-col gap-4">
        <Campo id="nombre-rutina" etiqueta="Nombre de la rutina">
          <Input id="nombre-rutina" value={nombreRutina} onChange={(e) => setNombreRutina(e.target.value)} placeholder="Ej: Día de pierna" />
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo id="fecha-rutina" etiqueta="Fecha">
            <Input id="fecha-rutina" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </Campo>
          <Campo id="grupo-rutina" etiqueta="Grupo muscular">
            <Select id="grupo-rutina" value={grupo} onChange={(e) => setGrupo(e.target.value as GrupoMuscular)}>
              {GRUPOS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
            </Select>
          </Campo>
        </div>

        <div>
          <p className="text-sm font-medium text-base-700 dark:text-base-200 mb-2">Ejercicios</p>
          <Input aria-label="Buscar ejercicios" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar ejercicio…" />
          <div className="grid grid-cols-3 gap-1 my-2 bg-base-100 dark:bg-base-800 p-1 rounded-xl">
            {(['recientes', 'favoritos', 'todos'] as const).map((f) => <button key={f} onClick={() => setFiltroEjercicios(f)} className={`rounded-lg text-xs capitalize ${filtroEjercicios === f ? 'bg-white dark:bg-base-700 shadow' : 'text-base-400'}`}>{f}</button>)}
          </div>
          {ejerciciosDisponibles.length === 0 ? (
            <p className="text-sm text-base-400">Crea ejercicios en la pestaña "Ejercicios" primero.</p>
          ) : (
            <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto pr-1">
              {ejerciciosFiltrados.map((ej) => (
                <label key={ej.id} className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-base-100 dark:border-base-700 text-sm">
                  <input type="checkbox" checked={seleccionados.includes(ej.id)} onChange={() => alternar(ej.id)} className="w-4 h-4 accent-accent-600" />
                  {ej.nombre}
                </label>
              ))}
              {ejerciciosFiltrados.length === 0 && <p className="text-sm text-base-400 text-center py-3">No hay ejercicios en este filtro.</p>}
            </div>
          )}
        </div>

        <Button onClick={crear}>Crear e iniciar entrenamiento</Button>

        {entrenamientosPrevios.length > 0 && (
          <div>
            <p className="text-xs font-medium text-base-400 mb-1.5 mt-1">O copia un entrenamiento anterior</p>
            <div className="flex flex-col gap-1.5 max-h-32 overflow-y-auto">
              {entrenamientosPrevios.slice(0, 5).map((p) => (
                <button key={p.id} onClick={() => copiarAnterior(p)} className="flex items-center justify-between text-left px-3 py-2 rounded-xl border border-base-100 dark:border-base-700 text-sm hover:border-accent-300">
                  <span>{p.nombreRutina} · {formatoCorto(p.fecha)}</span>
                  <Copy size={14} className="text-base-400" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
