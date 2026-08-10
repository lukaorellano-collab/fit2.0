import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Download, Upload, Trash2, Moon, Sun, Database, ShieldCheck, Sparkles, CalendarPlus } from 'lucide-react'
import { db } from '@/db/database'
import { borrarTodosLosDatos } from '@/db/database'
import { cargarDatosDeEjemplo } from '@/db/seed'
import { useProfile, guardarPerfil } from '@/hooks/useProfile'
import { useDarkMode } from '@/hooks/useDarkMode'
import { useToast } from '@/hooks/useToast'
import { useConfirm } from '@/hooks/useConfirm'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Campo, Input, Select } from '@/components/ui/Input'
import { exportarBackupCompleto, importarBackup } from '@/services/exportImport'
import { exportarCSV } from '@/services/csv'
import { medidaACm, medidaDesdeCm, pesoAKg, pesoDesdeKg, unidadMedida, unidadPeso } from '@/utils/units'
import type { ModoImportacion, ObjetivoPrincipal, Sexo, UnidadSistema } from '@/types'
import { descargarRecordatorioEntrenamiento } from '@/services/calendar'

export default function Settings() {
  const { perfil, perfilCargado } = useProfile()
  const { modoOscuro, alternar } = useDarkMode()
  const { mostrar } = useToast()
  const confirmar = useConfirm()
  const inputImportar = useRef<HTMLInputElement>(null)
  const [modoImportacion, setModoImportacion] = useState<ModoImportacion>('combinar')
  const [almacenamiento, setAlmacenamiento] = useState<{ uso?: number; cuota?: number; persistente?: boolean }>({})
  const [ultimoBackup, setUltimoBackup] = useState(localStorage.getItem('fittrack-last-backup'))
  const [recordatorio, setRecordatorio] = useState({ nombre: 'Entrenamiento', dia: String(new Date().getDay()), hora: '19:00' })

  const [form, setForm] = useState({
    nombre: '', edad: '', sexo: '' as Sexo | '', alturaCm: '', pesoInicialKg: '', pesoObjetivoKg: '',
    objetivoPrincipal: 'mantener' as ObjetivoPrincipal, caloriasObjetivo: '', proteinaObjetivoG: '',
    carbohidratosObjetivoG: '', grasaObjetivoG: '', unidad: 'metrico' as UnidadSistema,
    incrementoPesoKg: '2.5', vibracionActiva: true, objetivoEntrenamientosSemana: '3', objetivoPesosSemana: '2'
  })

  useEffect(() => {
    if (perfil) {
      setForm({
        nombre: perfil.nombre ?? '', edad: perfil.edad != null ? String(perfil.edad) : '',
        sexo: perfil.sexo ?? '', alturaCm: perfil.alturaCm != null ? String(medidaDesdeCm(perfil.alturaCm, perfil.unidad)) : '',
        pesoInicialKg: perfil.pesoInicialKg != null ? String(pesoDesdeKg(perfil.pesoInicialKg, perfil.unidad)) : '',
        pesoObjetivoKg: perfil.pesoObjetivoKg != null ? String(pesoDesdeKg(perfil.pesoObjetivoKg, perfil.unidad)) : '',
        objetivoPrincipal: perfil.objetivoPrincipal, caloriasObjetivo: String(perfil.caloriasObjetivo),
        proteinaObjetivoG: String(perfil.proteinaObjetivoG), carbohidratosObjetivoG: String(perfil.carbohidratosObjetivoG),
        grasaObjetivoG: String(perfil.grasaObjetivoG), unidad: perfil.unidad,
        incrementoPesoKg: String(perfil.incrementoPesoKg ?? 2.5), vibracionActiva: perfil.vibracionActiva ?? true,
        objetivoEntrenamientosSemana: String(perfil.objetivoEntrenamientosSemana ?? 3), objetivoPesosSemana: String(perfil.objetivoPesosSemana ?? 2)
      })
    }
  }, [perfil])

  useEffect(() => { void actualizarAlmacenamiento() }, [])

  async function actualizarAlmacenamiento() {
    if (!navigator.storage) return
    const [estimado, persistente] = await Promise.all([navigator.storage.estimate(), navigator.storage.persisted?.()])
    setAlmacenamiento({ uso: estimado.usage, cuota: estimado.quota, persistente })
  }

  async function guardar() {
    if (!form.nombre.trim()) { mostrar('Ingresa tu nombre', 'error'); return }
    await guardarPerfil({
      nombre: form.nombre.trim(),
      edad: form.edad ? Number(form.edad) : undefined,
      sexo: form.sexo || undefined,
      alturaCm: form.alturaCm ? medidaACm(Number(form.alturaCm), form.unidad) : undefined,
      pesoInicialKg: form.pesoInicialKg ? pesoAKg(Number(form.pesoInicialKg), form.unidad) : undefined,
      pesoObjetivoKg: form.pesoObjetivoKg ? pesoAKg(Number(form.pesoObjetivoKg), form.unidad) : undefined,
      objetivoPrincipal: form.objetivoPrincipal,
      caloriasObjetivo: Number(form.caloriasObjetivo) || 2000,
      proteinaObjetivoG: Number(form.proteinaObjetivoG) || 120,
      carbohidratosObjetivoG: Number(form.carbohidratosObjetivoG) || 200,
      grasaObjetivoG: Number(form.grasaObjetivoG) || 60,
      unidad: form.unidad
      , incrementoPesoKg: Number(form.incrementoPesoKg) || 2.5, vibracionActiva: form.vibracionActiva,
      objetivoEntrenamientosSemana: Number(form.objetivoEntrenamientosSemana) || 3,
      objetivoPesosSemana: Number(form.objetivoPesosSemana) || 2
    })
    mostrar('Perfil guardado')
  }

  function cambiarUnidad(nueva: UnidadSistema) {
    if (nueva === form.unidad) return
    const peso = (valor: string) => valor ? String(pesoDesdeKg(pesoAKg(Number(valor), form.unidad), nueva)) : ''
    const medida = (valor: string) => valor ? String(medidaDesdeCm(medidaACm(Number(valor), form.unidad), nueva)) : ''
    setForm({ ...form, unidad: nueva, alturaCm: medida(form.alturaCm), pesoInicialKg: peso(form.pesoInicialKg), pesoObjetivoKg: peso(form.pesoObjetivoKg) })
  }

  async function onExportarJSON() {
    await exportarBackupCompleto()
    setUltimoBackup(localStorage.getItem('fittrack-last-backup'))
    mostrar('Copia de seguridad descargada')
  }

  async function onImportarJSON(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0]
    e.target.value = ''
    if (!archivo) return
    const ok = await confirmar({
      titulo: 'Importar datos',
      mensaje: modoImportacion === 'reemplazar' ? 'Se borrarán los datos actuales y se restaurará la copia. ¿Deseas continuar?' : 'Los registros se combinarán por ID con los actuales. ¿Deseas continuar?',
      textoConfirmar: 'Importar'
    })
    if (!ok) return
    const res = await importarBackup(archivo, modoImportacion)
    mostrar(res.mensaje, res.ok ? 'exito' : 'error')
  }

  async function onExportarCSV(tipo: 'entrenamientos' | 'comidas' | 'peso' | 'habitos') {
    if (tipo === 'entrenamientos') {
      const filas = await db.entrenamientos.toArray()
      const aplanado = filas.flatMap((e) =>
        e.ejercicios.flatMap((ej) => ej.series.map((s, i) => ({
          fecha: e.fecha, rutina: e.nombreRutina, ejercicio: ej.nombreEjercicio, serie: i + 1,
          reps: s.reps, pesoKg: s.pesoKg, completada: s.completada ? 'sí' : 'no'
        })))
      )
      exportarCSV(aplanado, [
        { clave: 'fecha', titulo: 'Fecha' }, { clave: 'rutina', titulo: 'Rutina' }, { clave: 'ejercicio', titulo: 'Ejercicio' },
        { clave: 'serie', titulo: 'Serie' }, { clave: 'reps', titulo: 'Repeticiones' }, { clave: 'pesoKg', titulo: 'Peso (kg)' }, { clave: 'completada', titulo: 'Completada' }
      ], 'entrenamientos.csv')
    } else if (tipo === 'comidas') {
      const filas = await db.comidas.toArray()
      exportarCSV(filas, [
        { clave: 'fecha', titulo: 'Fecha' }, { clave: 'tipo', titulo: 'Tipo' }, { clave: 'nombre', titulo: 'Alimento' },
        { clave: 'cantidad', titulo: 'Cantidad' }, { clave: 'calorias', titulo: 'Calorías' }, { clave: 'proteinaG', titulo: 'Proteína (g)' },
        { clave: 'carbohidratosG', titulo: 'Carbohidratos (g)' }, { clave: 'grasaG', titulo: 'Grasas (g)' }
      ], 'comidas.csv')
    } else if (tipo === 'peso') {
      const filas = await db.pesoMedidas.toArray()
      exportarCSV(filas, [
        { clave: 'fecha', titulo: 'Fecha' }, { clave: 'pesoKg', titulo: 'Peso (kg)' }, { clave: 'cinturaCm', titulo: 'Cintura (cm)' },
        { clave: 'pechoCm', titulo: 'Pecho (cm)' }, { clave: 'brazoCm', titulo: 'Brazo (cm)' }, { clave: 'piernaCm', titulo: 'Pierna (cm)' },
        { clave: 'grasaCorporalPct', titulo: '% Grasa corporal' }
      ], 'peso-y-medidas.csv')
    } else {
      const filas = await db.habitos.toArray()
      exportarCSV(filas, [
        { clave: 'fecha', titulo: 'Fecha' }, { clave: 'aguaMl', titulo: 'Agua (ml)' }, { clave: 'suenoHoras', titulo: 'Sueño (h)' },
        { clave: 'pasos', titulo: 'Pasos' }, { clave: 'estadoAnimo', titulo: 'Estado de ánimo' }, { clave: 'energia', titulo: 'Energía' }
      ], 'habitos.csv')
    }
    mostrar('Archivo CSV descargado')
  }

  async function onCargarEjemplo() {
    const ok = await confirmar({ titulo: 'Cargar datos de ejemplo', mensaje: 'Se añadirán registros de ejemplo a tu app para que puedas explorarla. Puedes borrarlos luego desde aquí.', textoConfirmar: 'Cargar' })
    if (!ok) return
    await cargarDatosDeEjemplo()
    mostrar('Datos de ejemplo cargados')
  }

  async function onBorrarTodo() {
    const ok = await confirmar({
      titulo: 'Borrar todos los datos',
      mensaje: 'Se eliminarán permanentemente todos tus entrenamientos, comidas, pesos, hábitos, fotos y tu perfil de este dispositivo. Esta acción no se puede deshacer.',
      peligroso: true, textoConfirmar: 'Borrar todo'
    })
    if (!ok) return
    await borrarTodosLosDatos()
    mostrar('Todos los datos fueron borrados')
  }

  if (!perfilCargado) return <p className="text-sm text-base-400 py-10 text-center">Cargando…</p>

  return (
    <div className="pb-4">
      <h1 className="font-display text-2xl font-bold mb-4">Configuración</h1>

      <Card className="mb-4 flex items-center gap-3 text-sm text-base-600 dark:text-base-300">
        <ShieldCheck size={20} className="text-accent-600 shrink-0" />
        Todos tus datos se guardan únicamente en este dispositivo (IndexedDB). No se envían a ningún servidor.
      </Card>

      <Card className="mb-4">
        <p className="font-display font-semibold mb-3">Perfil y objetivos</p>
        <div className="flex flex-col gap-3">
          <Campo id="nombre-perfil" etiqueta="Nombre">
            <Input id="nombre-perfil" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
          </Campo>
          <div className="grid grid-cols-2 gap-3">
            <Campo id="edad-perfil" etiqueta="Edad"><Input id="edad-perfil" type="number" inputMode="numeric" value={form.edad} onChange={(e) => setForm({ ...form, edad: e.target.value })} /></Campo>
            <Campo id="sexo-perfil" etiqueta="Sexo (opcional)">
              <Select id="sexo-perfil" value={form.sexo} onChange={(e) => setForm({ ...form, sexo: e.target.value as Sexo })}>
                <option value="">Prefiero no decir</option>
                <option value="masculino">Masculino</option>
                <option value="femenino">Femenino</option>
                <option value="otro">Otro</option>
              </Select>
            </Campo>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Campo id="altura-perfil" etiqueta={`Altura (${unidadMedida(form.unidad)})`}><Input id="altura-perfil" type="number" inputMode="decimal" value={form.alturaCm} onChange={(e) => setForm({ ...form, alturaCm: e.target.value })} /></Campo>
            <Campo id="peso-inicial" etiqueta={`Peso inicial (${unidadPeso(form.unidad)})`}><Input id="peso-inicial" type="number" inputMode="decimal" value={form.pesoInicialKg} onChange={(e) => setForm({ ...form, pesoInicialKg: e.target.value })} /></Campo>
            <Campo id="peso-objetivo" etiqueta={`Peso objetivo (${unidadPeso(form.unidad)})`}><Input id="peso-objetivo" type="number" inputMode="decimal" value={form.pesoObjetivoKg} onChange={(e) => setForm({ ...form, pesoObjetivoKg: e.target.value })} /></Campo>
          </div>
          <Campo id="objetivo-principal" etiqueta="Objetivo principal">
            <Select id="objetivo-principal" value={form.objetivoPrincipal} onChange={(e) => setForm({ ...form, objetivoPrincipal: e.target.value as ObjetivoPrincipal })}>
              <option value="perder_grasa">Perder grasa</option>
              <option value="mantener">Mantener peso</option>
              <option value="ganar_masa">Ganar masa muscular</option>
            </Select>
          </Campo>
          <div className="grid grid-cols-2 gap-3">
            <Campo id="calorias-obj" etiqueta="Calorías objetivo"><Input id="calorias-obj" type="number" inputMode="numeric" value={form.caloriasObjetivo} onChange={(e) => setForm({ ...form, caloriasObjetivo: e.target.value })} /></Campo>
            <Campo id="proteina-obj" etiqueta="Proteína objetivo (g)"><Input id="proteina-obj" type="number" inputMode="numeric" value={form.proteinaObjetivoG} onChange={(e) => setForm({ ...form, proteinaObjetivoG: e.target.value })} /></Campo>
            <Campo id="carbos-obj" etiqueta="Carbohidratos objetivo (g)"><Input id="carbos-obj" type="number" inputMode="numeric" value={form.carbohidratosObjetivoG} onChange={(e) => setForm({ ...form, carbohidratosObjetivoG: e.target.value })} /></Campo>
            <Campo id="grasa-obj" etiqueta="Grasas objetivo (g)"><Input id="grasa-obj" type="number" inputMode="numeric" value={form.grasaObjetivoG} onChange={(e) => setForm({ ...form, grasaObjetivoG: e.target.value })} /></Campo>
          </div>
          <Campo id="unidad-perfil" etiqueta="Unidades">
            <Select id="unidad-perfil" value={form.unidad} onChange={(e) => cambiarUnidad(e.target.value as UnidadSistema)}>
              <option value="metrico">Métrico (kg, cm)</option>
              <option value="imperial">Imperial (lb, in)</option>
            </Select>
          </Campo>
          <Button onClick={guardar}>Guardar perfil</Button>
        </div>
      </Card>

      <Card className="mb-4">
        <button onClick={alternar} className="w-full flex items-center justify-between">
          <span className="flex items-center gap-2 font-medium text-sm">
            {modoOscuro ? <Moon size={18} /> : <Sun size={18} />} Modo oscuro
          </span>
          <span className={`w-11 h-6 rounded-full flex items-center px-0.5 transition ${modoOscuro ? 'bg-accent-600 justify-end' : 'bg-base-200 dark:bg-base-600 justify-start'}`}>
            <span className="w-5 h-5 rounded-full bg-white shadow" />
          </span>
        </button>
      </Card>

      <Card className="mb-4">
        <p className="font-display font-semibold mb-3">Experiencia en el gimnasio</p>
        <div className="flex flex-col gap-4">
          <Campo id="incremento-peso" etiqueta="Incremento del stepper de peso">
            <Select id="incremento-peso" value={form.incrementoPesoKg} onChange={(e) => setForm({ ...form, incrementoPesoKg: e.target.value })}>
              {[1, 1.25, 2, 2.5, 5].map((v) => <option key={v} value={v}>{v} kg</option>)}
            </Select>
          </Campo>
          <button onClick={() => setForm({ ...form, vibracionActiva: !form.vibracionActiva })} className="w-full flex items-center justify-between">
            <span className="text-sm font-medium">Vibración al completar y terminar descanso</span>
            <span className={`w-11 h-6 rounded-full flex items-center px-0.5 ${form.vibracionActiva ? 'bg-accent-600 justify-end' : 'bg-base-200 dark:bg-base-600 justify-start'}`}><span className="w-5 h-5 rounded-full bg-white shadow" /></span>
          </button>
          <div className="grid grid-cols-2 gap-3">
            <Campo id="objetivo-entrenos" etiqueta="Entrenos por semana"><Input id="objetivo-entrenos" type="number" min={1} max={14} value={form.objetivoEntrenamientosSemana} onChange={(e) => setForm({ ...form, objetivoEntrenamientosSemana: e.target.value })} /></Campo>
            <Campo id="objetivo-pesos" etiqueta="Registros de peso"><Input id="objetivo-pesos" type="number" min={1} max={7} value={form.objetivoPesosSemana} onChange={(e) => setForm({ ...form, objetivoPesosSemana: e.target.value })} /></Campo>
          </div>
          <Button onClick={guardar}>Guardar preferencias</Button>
        </div>
      </Card>

      <Card className="mb-4">
        <p className="font-display font-semibold mb-3 flex items-center gap-2"><Database size={18} /> Copia de seguridad</p>
        <div className="flex flex-col gap-2">
          <Button variante="secundario" onClick={onExportarJSON}><Download size={16} /> Crear backup completo (ZIP)</Button>
          <p className="text-xs text-base-400">Último backup: {ultimoBackup ? new Date(ultimoBackup).toLocaleString('es') : 'nunca'}</p>
          <Campo id="modo-importacion" etiqueta="Al importar">
            <Select id="modo-importacion" value={modoImportacion} onChange={(e) => setModoImportacion(e.target.value as ModoImportacion)}>
              <option value="combinar">Combinar con mis datos</option><option value="reemplazar">Reemplazar todo</option>
            </Select>
          </Campo>
          <input ref={inputImportar} type="file" accept=".zip,.json,application/zip,application/json" className="hidden" onChange={onImportarJSON} />
          <Button variante="secundario" onClick={() => inputImportar.current?.click()}><Upload size={16} /> Importar backup</Button>
        </div>
        <p className="font-display font-semibold mt-4 mb-2 text-sm">Exportar a CSV</p>
        <div className="grid grid-cols-2 gap-2">
          <Button variante="secundario" tamano="sm" onClick={() => onExportarCSV('entrenamientos')}>Entrenamientos</Button>
          <Button variante="secundario" tamano="sm" onClick={() => onExportarCSV('comidas')}>Comidas</Button>
          <Button variante="secundario" tamano="sm" onClick={() => onExportarCSV('peso')}>Peso y medidas</Button>
          <Button variante="secundario" tamano="sm" onClick={() => onExportarCSV('habitos')}>Hábitos</Button>
        </div>
      </Card>

      <Card className="mb-4">
        <p className="font-display font-semibold mb-2">Almacenamiento</p>
        <p className="text-sm text-base-500">Uso: {formatBytes(almacenamiento.uso)} de {formatBytes(almacenamiento.cuota)}</p>
        <p className="text-xs text-base-400 mb-3">Protección persistente: {almacenamiento.persistente ? 'activada' : 'no activada'}</p>
        {!almacenamiento.persistente && navigator.storage?.persist && <Button variante="secundario" onClick={async () => { await navigator.storage.persist(); await actualizarAlmacenamiento() }}>Proteger datos en este dispositivo</Button>}
      </Card>

      <Card className="mb-4">
        <p className="font-display font-semibold mb-3 flex items-center gap-2"><CalendarPlus size={18} /> Recordatorio de entrenamiento</p>
        <p className="text-xs text-base-400 mb-3">Genera un evento semanal para tu calendario, sin servidor ni cuenta.</p>
        <div className="grid grid-cols-2 gap-3 mb-3"><Campo id="recordatorio-dia" etiqueta="Día"><Select id="recordatorio-dia" value={recordatorio.dia} onChange={(e) => setRecordatorio({ ...recordatorio, dia: e.target.value })}>{['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'].map((d, i) => <option key={d} value={i}>{d}</option>)}</Select></Campo><Campo id="recordatorio-hora" etiqueta="Hora"><Input id="recordatorio-hora" type="time" value={recordatorio.hora} onChange={(e) => setRecordatorio({ ...recordatorio, hora: e.target.value })} /></Campo></div>
        <Campo id="recordatorio-nombre" etiqueta="Nombre"><Input id="recordatorio-nombre" value={recordatorio.nombre} onChange={(e) => setRecordatorio({ ...recordatorio, nombre: e.target.value })} /></Campo>
        <Button variante="secundario" className="w-full mt-3" onClick={() => descargarRecordatorioEntrenamiento(recordatorio.nombre || 'Entrenamiento', Number(recordatorio.dia), recordatorio.hora)}><Download size={16} /> Descargar .ics</Button>
      </Card>

      <Card className="mb-4">
        <p className="font-display font-semibold mb-2 flex items-center gap-2"><Sparkles size={18} /> Modo demo</p>
        <p className="text-sm text-base-500 dark:text-base-300 mb-3">Carga datos de ejemplo para explorar la app sin usar tus datos reales.</p>
        <Button variante="secundario" onClick={onCargarEjemplo}>Cargar datos de ejemplo</Button>
      </Card>

      <Card className="border-red-200 dark:border-red-900/50">
        <p className="font-display font-semibold mb-2 text-red-600">Zona de peligro</p>
        <p className="text-sm text-base-500 dark:text-base-300 mb-3">Borra permanentemente todos los datos guardados en este dispositivo.</p>
        <Button variante="peligro" onClick={onBorrarTodo}><Trash2 size={16} /> Borrar todos los datos</Button>
      </Card>
    </div>
  )
}

function formatBytes(value?: number) {
  if (value == null) return 'no disponible'
  if (value < 1024 ** 2) return `${Math.round(value / 1024)} KB`
  return `${(value / 1024 ** 2).toFixed(1)} MB`
}
