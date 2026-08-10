import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Camera, Upload, Trash2, ImageOff, Columns2 } from 'lucide-react'
import { db, nuevoId, ahoraISO, hoyISO } from '@/db/database'
import { useToast } from '@/hooks/useToast'
import { useConfirm } from '@/hooks/useConfirm'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Campo, Input, Select, TextArea } from '@/components/ui/Input'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatoLargo } from '@/utils/date'
import type { FotoProgreso, TipoFoto } from '@/types'
import { procesarFoto } from '@/services/imageProcessing'

const TIPOS: { value: TipoFoto; label: string }[] = [
  { value: 'frente', label: 'Frente' }, { value: 'perfil', label: 'Perfil' }, { value: 'espalda', label: 'Espalda' }
]

export default function Photos() {
  const { mostrar } = useToast()
  const confirmar = useConfirm()
  const fotos = useLiveQuery(() => db.fotos.orderBy('fecha').reverse().toArray(), []) ?? []
  const [filtro, setFiltro] = useState<TipoFoto | 'todas'>('todas')
  const [pendiente, setPendiente] = useState<{ archivo: File; url: string } | null>(null)
  const [tipo, setTipo] = useState<TipoFoto>('frente')
  const [fecha, setFecha] = useState(hoyISO())
  const [notas, setNotas] = useState('')
  const [seleccionComparar, setSeleccionComparar] = useState<string[]>([])
  const [comparando, setComparando] = useState(false)
  const inputArchivo = useRef<HTMLInputElement>(null)
  const inputCamara = useRef<HTMLInputElement>(null)

  const visibles = filtro === 'todas' ? fotos : fotos.filter((f) => f.tipo === filtro)

  function onArchivoSeleccionado(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0]
    if (!archivo) return
    setPendiente({ archivo, url: URL.createObjectURL(archivo) })
    setFecha(hoyISO())
    setNotas('')
    e.target.value = ''
  }

  async function guardarFoto() {
    if (!pendiente) return
    try {
      const procesada = await procesarFoto(pendiente.archivo)
      await db.fotos.add({ id: nuevoId(), fecha, tipo, ...procesada, notas, creadoEn: ahoraISO() })
    } catch {
      mostrar('No se pudo procesar la foto', 'error')
      return
    }
    mostrar('Foto guardada')
    URL.revokeObjectURL(pendiente.url)
    setPendiente(null)
  }

  async function eliminar(f: FotoProgreso) {
    const ok = await confirmar({ titulo: 'Eliminar foto', mensaje: 'Esta foto se eliminará de tu dispositivo permanentemente.', peligroso: true, textoConfirmar: 'Eliminar' })
    if (!ok) return
    await db.fotos.delete(f.id)
    mostrar('Foto eliminada')
  }

  function seleccionar(f: FotoProgreso) {
    setSeleccionComparar((actual) => {
      if (actual.includes(f.id)) return actual.filter((id) => id !== f.id)
      const primera = fotos.find((foto) => foto.id === actual[0])
      if (primera && primera.tipo !== f.tipo) { mostrar('Elegí dos fotos del mismo tipo', 'error'); return [f.id] }
      return [...actual, f.id].slice(-2)
    })
  }
  const fotosComparar = seleccionComparar.map((id) => fotos.find((f) => f.id === id)).filter(Boolean) as FotoProgreso[]

  return (
    <div className="pb-4">
      <header className="flex items-center justify-between mb-4">
        <h1 className="font-display text-2xl font-bold">Fotos de progreso</h1>
      </header>

      <div className="flex gap-2 mb-4">
        <input ref={inputArchivo} type="file" accept="image/*" className="hidden" onChange={onArchivoSeleccionado} />
        <input ref={inputCamara} type="file" accept="image/*" capture="user" className="hidden" onChange={onArchivoSeleccionado} />
        <Button variante="secundario" className="flex-1" onClick={() => inputArchivo.current?.click()}><Upload size={16} /> Subir foto</Button>
        <Button variante="secundario" className="flex-1" onClick={() => inputCamara.current?.click()}><Camera size={16} /> Tomar foto</Button>
      </div>

      <Button variante="secundario" className="w-full mb-4" disabled={seleccionComparar.length !== 2} onClick={() => setComparando(true)}><Columns2 size={16} /> Comparar seleccionadas ({seleccionComparar.length}/2)</Button>

      <div className="flex gap-1 mb-4 bg-base-100 dark:bg-base-800 rounded-xl p-1">
        {(['todas', ...TIPOS.map((t) => t.value)] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFiltro(f)}
            className={`flex-1 py-2 rounded-lg text-xs font-medium capitalize transition ${filtro === f ? 'bg-white dark:bg-base-700 shadow-sm' : 'text-base-500'}`}
          >
            {f === 'todas' ? 'Todas' : TIPOS.find((t) => t.value === f)?.label}
          </button>
        ))}
      </div>

      {visibles.length === 0 ? (
        <EmptyState icono={<ImageOff size={36} />} titulo="Sin fotos todavía" descripcion="Tus fotos se guardan solo en este dispositivo, nunca se suben a internet." />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {visibles.map((f) => <FotoTarjeta key={f.id} foto={f} seleccionado={seleccionComparar.includes(f.id)} onSeleccionar={() => seleccionar(f)} onEliminar={() => eliminar(f)} />)}
        </div>
      )}

      <Modal abierto={!!pendiente} onCerrar={() => { if (pendiente) URL.revokeObjectURL(pendiente.url); setPendiente(null) }} titulo="Guardar foto de progreso">
        {pendiente && (
          <div className="flex flex-col gap-4">
            <img src={pendiente.url} alt="Vista previa" className="w-full rounded-xl object-cover max-h-64" />
            <div className="grid grid-cols-2 gap-3">
              <Campo id="fecha-foto" etiqueta="Fecha">
                <Input id="fecha-foto" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} max={hoyISO()} />
              </Campo>
              <Campo id="tipo-foto" etiqueta="Tipo">
                <Select id="tipo-foto" value={tipo} onChange={(e) => setTipo(e.target.value as TipoFoto)}>
                  {TIPOS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </Select>
              </Campo>
            </div>
            <Campo id="notas-foto" etiqueta="Notas (opcional)">
              <TextArea id="notas-foto" value={notas} onChange={(e) => setNotas(e.target.value)} />
            </Campo>
            <Button onClick={guardarFoto}>Guardar foto</Button>
          </div>
        )}
      </Modal>
      <Modal abierto={comparando} onCerrar={() => setComparando(false)} titulo="Comparación de progreso">
        {fotosComparar.length === 2 && <ComparadorFotos fotos={fotosComparar} />}
      </Modal>
    </div>
  )
}

function FotoTarjeta({ foto, seleccionado, onSeleccionar, onEliminar }: { foto: FotoProgreso; seleccionado: boolean; onSeleccionar: () => void; onEliminar: () => void }) {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    const objUrl = URL.createObjectURL(foto.thumbnail ?? foto.imagen)
    setUrl(objUrl)
    return () => URL.revokeObjectURL(objUrl)
  }, [foto.imagen, foto.thumbnail])

  return (
    <Card className={`!p-0 overflow-hidden ${seleccionado ? 'ring-2 ring-accent-500' : ''}`}>
      <button onClick={onSeleccionar} className="w-full aspect-square bg-base-100 dark:bg-base-700 relative" aria-label={`${seleccionado ? 'Quitar' : 'Seleccionar'} foto para comparar`}>
        {url && <img src={url} alt={`Foto de progreso — ${foto.tipo}`} loading="lazy" decoding="async" className="w-full h-full object-cover" />}
        {seleccionado && <span className="absolute top-2 right-2 w-7 h-7 rounded-full bg-accent-500 text-white flex items-center justify-center text-xs font-bold">✓</span>}
      </button>
      <div className="p-2.5 flex items-center justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium capitalize truncate">{foto.tipo}</p>
          <p className="text-[11px] text-base-400">{formatoLargo(foto.fecha)}</p>
        </div>
        <button aria-label="Eliminar foto" onClick={onEliminar} className="w-11 h-11 rounded-lg flex items-center justify-center hover:bg-base-100 dark:hover:bg-base-700 text-red-500 shrink-0"><Trash2 size={14} /></button>
      </div>
    </Card>
  )
}

function ComparadorFotos({ fotos }: { fotos: FotoProgreso[] }) {
  const [urls, setUrls] = useState<string[]>([])
  const ordenadas = [...fotos].sort((a, b) => a.fecha.localeCompare(b.fecha))
  useEffect(() => { const nuevas = ordenadas.map((f) => URL.createObjectURL(f.imagen)); setUrls(nuevas); return () => nuevas.forEach(URL.revokeObjectURL) }, [fotos[0].id, fotos[1].id])
  const dias = Math.round((new Date(ordenadas[1].fecha).getTime() - new Date(ordenadas[0].fecha).getTime()) / 86400000)
  return <div><p className="text-center text-sm text-base-500 mb-3">{formatoLargo(ordenadas[0].fecha)} ↔ {formatoLargo(ordenadas[1].fecha)} · {dias} días</p><div className="grid grid-cols-2 gap-2">{ordenadas.map((f, i) => <div key={f.id}><div className="aspect-[3/4] rounded-xl overflow-hidden bg-base-100">{urls[i] && <img src={urls[i]} alt={`${f.tipo} ${f.fecha}`} className="w-full h-full object-cover" />}</div><p className="text-xs text-center mt-1 capitalize">{f.tipo}</p></div>)}</div></div>
}
