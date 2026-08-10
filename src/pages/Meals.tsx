import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, ChevronLeft, ChevronRight, Pencil, Trash2, Star, Utensils, Copy, ChevronDown } from 'lucide-react'
import { db, nuevoId, ahoraISO, hoyISO } from '@/db/database'
import { useToast } from '@/hooks/useToast'
import { useConfirm } from '@/hooks/useConfirm'
import { useProfile } from '@/hooks/useProfile'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Campo, Input, Select, TextArea } from '@/components/ui/Input'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatoLargo, esHoy, sumarDias } from '@/utils/date'
import { totalesComidasDelDia } from '@/utils/calc'
import type { Comida, TipoComida, AlimentoFrecuente } from '@/types'

const TIPOS: { value: TipoComida; label: string }[] = [
  { value: 'desayuno', label: 'Desayuno' }, { value: 'almuerzo', label: 'Almuerzo' },
  { value: 'cena', label: 'Cena' }, { value: 'snack', label: 'Snack' }
]

const vacio = { nombre: '', cantidad: '', calorias: '', proteinaG: '', carbohidratosG: '', grasaG: '', notas: '' }

export default function Meals() {
  const { mostrar } = useToast()
  const confirmar = useConfirm()
  const { perfil } = useProfile()
  const [fecha, setFecha] = useState(hoyISO())
  const [modal, setModal] = useState<{ abierto: boolean; tipo: TipoComida; editar?: Comida }>({ abierto: false, tipo: 'desayuno' })
  const [form, setForm] = useState(vacio)
  const [guardarFrecuente, setGuardarFrecuente] = useState(false)
  const [mostrarFrecuentes, setMostrarFrecuentes] = useState(false)
  const [mostrarDetalles, setMostrarDetalles] = useState(false)

  const comidas = useLiveQuery(() => db.comidas.where('fecha').equals(fecha).toArray(), [fecha]) ?? []
  const frecuentes = useLiveQuery(() => db.alimentosFrecuentes.orderBy('nombre').toArray(), []) ?? []
  const totales = totalesComidasDelDia(comidas)

  function abrirNueva(tipo: TipoComida) {
    setForm(vacio); setGuardarFrecuente(false)
    setMostrarDetalles(false)
    setModal({ abierto: true, tipo })
  }
  function abrirEditar(c: Comida) {
    setForm({ nombre: c.nombre, cantidad: c.cantidad ?? '', calorias: String(c.calorias), proteinaG: String(c.proteinaG), carbohidratosG: String(c.carbohidratosG), grasaG: String(c.grasaG), notas: c.notas ?? '' })
    setGuardarFrecuente(false)
    setMostrarDetalles(true)
    setModal({ abierto: true, tipo: c.tipo, editar: c })
  }

  function usarFrecuente(af: AlimentoFrecuente) {
    setForm({ nombre: af.nombre, cantidad: af.cantidad ?? '', calorias: String(af.calorias), proteinaG: String(af.proteinaG), carbohidratosG: String(af.carbohidratosG), grasaG: String(af.grasaG), notas: '' })
    setMostrarFrecuentes(false)
  }

  async function guardar() {
    if (!form.nombre.trim()) { mostrar('Ponle un nombre al alimento', 'error'); return }
    const calorias = Number(form.calorias) || 0
    const proteinaG = Number(form.proteinaG) || 0
    const carbohidratosG = Number(form.carbohidratosG) || 0
    const grasaG = Number(form.grasaG) || 0

    if (modal.editar) {
      await db.comidas.update(modal.editar.id, { nombre: form.nombre.trim(), cantidad: form.cantidad, calorias, proteinaG, carbohidratosG, grasaG, notas: form.notas })
      mostrar('Comida actualizada')
    } else {
      await db.comidas.add({
        id: nuevoId(), fecha, tipo: modal.tipo, nombre: form.nombre.trim(), cantidad: form.cantidad,
        calorias, proteinaG, carbohidratosG, grasaG, notas: form.notas, creadoEn: ahoraISO()
      })
      mostrar('Comida registrada')
    }
    if (guardarFrecuente) {
      await db.alimentosFrecuentes.add({ id: nuevoId(), nombre: form.nombre.trim(), cantidad: form.cantidad, calorias, proteinaG, carbohidratosG, grasaG })
    }
    setModal({ abierto: false, tipo: modal.tipo })
  }

  async function eliminar(c: Comida) {
    const ok = await confirmar({ titulo: 'Eliminar comida', mensaje: `Se eliminará "${c.nombre}".`, peligroso: true, textoConfirmar: 'Eliminar' })
    if (!ok) return
    await db.comidas.delete(c.id)
    mostrar('Comida eliminada')
  }

  async function copiarDeAyer(soloDesayuno = false) {
    const ayer = sumarDias(fecha, -1)
    const origen = await db.comidas.where('fecha').equals(ayer).toArray()
    const seleccion = soloDesayuno ? origen.filter((c) => c.tipo === 'desayuno') : origen
    if (!seleccion.length) { mostrar(soloDesayuno ? 'Ayer no registraste desayuno' : 'Ayer no registraste comidas', 'error'); return }
    await db.comidas.bulkAdd(seleccion.map((c) => ({ ...c, id: nuevoId(), fecha, creadoEn: ahoraISO() })))
    mostrar(soloDesayuno ? 'Desayuno copiado' : 'Comidas de ayer copiadas')
  }

  return (
    <div className="pb-4">
      <header className="mb-4">
        <h1 className="font-display text-2xl font-bold mb-3">Comidas</h1>
        <div className="flex items-center justify-between">
          <button onClick={() => setFecha(sumarDias(fecha, -1))} className="p-2 rounded-full hover:bg-base-100 dark:hover:bg-base-800" aria-label="Día anterior">
            <ChevronLeft size={20} />
          </button>
          <span className="text-sm font-medium capitalize">{esHoy(fecha) ? 'Hoy' : formatoLargo(fecha)}</span>
          <button
            onClick={() => setFecha(sumarDias(fecha, 1))}
            disabled={fecha >= hoyISO()}
            className="p-2 rounded-full hover:bg-base-100 dark:hover:bg-base-800 disabled:opacity-30"
            aria-label="Día siguiente"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-2 mb-4">
        <Button variante="secundario" tamano="sm" onClick={() => copiarDeAyer(false)}><Copy size={15} /> Duplicar ayer</Button>
        <Button variante="secundario" tamano="sm" onClick={() => copiarDeAyer(true)}><Copy size={15} /> Copiar desayuno</Button>
      </div>

      <Card className="mb-4">
        <div className="flex flex-col gap-2.5">
          <ProgressBar valor={totales.calorias} objetivo={perfil?.caloriasObjetivo ?? 2000} color="bg-energy-500" etiqueta="Calorías" />
          <ProgressBar valor={totales.proteinaG} objetivo={perfil?.proteinaObjetivoG ?? 120} color="bg-accent-500" etiqueta="Proteína (g)" />
          <ProgressBar valor={totales.carbohidratosG} objetivo={perfil?.carbohidratosObjetivoG ?? 200} color="bg-amber-400" etiqueta="Carbohidratos (g)" />
          <ProgressBar valor={totales.grasaG} objetivo={perfil?.grasaObjetivoG ?? 60} color="bg-sky-400" etiqueta="Grasas (g)" />
        </div>
      </Card>

      {TIPOS.map((t) => {
        const items = comidas.filter((c) => c.tipo === t.value)
        return (
          <div key={t.value} className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-semibold text-base-600 dark:text-base-300">{t.label}</p>
              <button onClick={() => abrirNueva(t.value)} className="text-xs font-medium text-accent-600 flex items-center gap-1">
                <Plus size={14} /> Añadir
              </button>
            </div>
            {items.length === 0 ? (
              <p className="text-xs text-base-400 px-1">Sin registros</p>
            ) : (
              <div className="flex flex-col gap-2">
                {items.map((c) => (
                  <Card key={c.id} className="flex items-center justify-between gap-3 !py-3">
                    <div className="min-w-0">
                      <p className="font-medium truncate text-sm">{c.nombre}{c.cantidad ? ` · ${c.cantidad}` : ''}</p>
                      <p className="text-xs text-base-400">{c.calorias} kcal · P {c.proteinaG}g · C {c.carbohidratosG}g · G {c.grasaG}g</p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button aria-label={`Editar ${c.nombre}`} onClick={() => abrirEditar(c)} className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-base-100 dark:hover:bg-base-700 text-base-400"><Pencil size={15} /></button>
                      <button aria-label={`Eliminar ${c.nombre}`} onClick={() => eliminar(c)} className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-base-100 dark:hover:bg-base-700 text-red-500"><Trash2 size={15} /></button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )
      })}

      {comidas.length === 0 && (
        <EmptyState icono={<Utensils size={36} />} titulo="Sin comidas este día" descripcion="Usa los botones “Añadir” de cada categoría para registrar lo que comiste." />
      )}

      <Modal abierto={modal.abierto} onCerrar={() => setModal({ ...modal, abierto: false })} titulo={modal.editar ? 'Editar comida' : `Añadir a ${TIPOS.find((t) => t.value === modal.tipo)?.label.toLowerCase()}`}>
        <div className="flex flex-col gap-4">
          {frecuentes.length > 0 && !modal.editar && (
            <div>
              <button onClick={() => setMostrarFrecuentes((v) => !v)} className="text-xs font-medium text-accent-600 flex items-center gap-1">
                <Star size={14} /> {mostrarFrecuentes ? 'Ocultar' : 'Usar'} alimento frecuente
              </button>
              {mostrarFrecuentes && (
                <div className="flex flex-col gap-1.5 mt-2 max-h-36 overflow-y-auto">
                  {frecuentes.map((af) => (
                    <button key={af.id} onClick={() => usarFrecuente(af)} className="text-left px-3 py-2 rounded-xl border border-base-100 dark:border-base-700 text-sm">
                      {af.nombre} <span className="text-base-400">· {af.calorias} kcal</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <Campo id="nombre-comida" etiqueta="Alimento o comida">
            <Input id="nombre-comida" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej: Pechuga de pollo" />
          </Campo>
          <div className="grid grid-cols-2 gap-3">
            <Campo id="calorias-comida" etiqueta="Calorías">
              <Input id="calorias-comida" type="number" inputMode="numeric" value={form.calorias} onChange={(e) => setForm({ ...form, calorias: e.target.value })} />
            </Campo>
            <Campo id="proteina-comida" etiqueta="Proteína (g)">
              <Input id="proteina-comida" type="number" inputMode="numeric" value={form.proteinaG} onChange={(e) => setForm({ ...form, proteinaG: e.target.value })} />
            </Campo>
          </div>
          <button onClick={() => setMostrarDetalles((v) => !v)} className="flex items-center justify-between text-sm font-medium text-accent-600">Añadir detalles <ChevronDown size={16} className={mostrarDetalles ? 'rotate-180' : ''} /></button>
          {mostrarDetalles && <div className="flex flex-col gap-3 rounded-xl bg-base-50 dark:bg-base-800 p-3">
            <Campo id="cantidad-comida" etiqueta="Cantidad (opcional)"><Input id="cantidad-comida" value={form.cantidad} onChange={(e) => setForm({ ...form, cantidad: e.target.value })} placeholder="Ej: 200 g" /></Campo>
            <div className="grid grid-cols-2 gap-3">
              <Campo id="carbos-comida" etiqueta="Carbohidratos (g)"><Input id="carbos-comida" type="number" inputMode="numeric" value={form.carbohidratosG} onChange={(e) => setForm({ ...form, carbohidratosG: e.target.value })} /></Campo>
              <Campo id="grasa-comida" etiqueta="Grasas (g)"><Input id="grasa-comida" type="number" inputMode="numeric" value={form.grasaG} onChange={(e) => setForm({ ...form, grasaG: e.target.value })} /></Campo>
            </div>
            <Campo id="notas-comida" etiqueta="Notas (opcional)"><TextArea id="notas-comida" value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })} /></Campo>
          </div>}
          {!modal.editar && (
            <label className="flex items-center gap-2 text-sm text-base-600 dark:text-base-300">
              <input type="checkbox" checked={guardarFrecuente} onChange={(e) => setGuardarFrecuente(e.target.checked)} className="w-4 h-4 accent-accent-600" />
              Guardar como alimento frecuente
            </label>
          )}
          <Button onClick={guardar}>Guardar</Button>
        </div>
      </Modal>
    </div>
  )
}
