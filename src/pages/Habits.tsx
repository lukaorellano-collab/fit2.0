import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Droplets, Moon, Footprints, Smile, Zap, Pencil } from 'lucide-react'
import { db, nuevoId, ahoraISO, hoyISO } from '@/db/database'
import { useToast } from '@/hooks/useToast'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Campo, Input, Select, TextArea } from '@/components/ui/Input'
import { isoDeFecha, esHoy, formatoLargo } from '@/utils/date'
import type { EstadoAnimo, HabitoDiario } from '@/types'

const ANIMOS: { value: EstadoAnimo; label: string; emoji: string }[] = [
  { value: 'muy_mal', label: 'Muy mal', emoji: '😞' },
  { value: 'mal', label: 'Mal', emoji: '🙁' },
  { value: 'neutral', label: 'Neutral', emoji: '😐' },
  { value: 'bien', label: 'Bien', emoji: '🙂' },
  { value: 'muy_bien', label: 'Muy bien', emoji: '😄' }
]

export default function Habits() {
  const { mostrar } = useToast()
  const [mesRef, setMesRef] = useState(() => new Date())
  const [modalFecha, setModalFecha] = useState<string | null>(null)

  const habitos = useLiveQuery(() => db.habitos.toArray(), []) ?? []
  const mapaHabitos = useMemo(() => new Map(habitos.map((h) => [h.fecha, h])), [habitos])

  const diasDelMes = useMemo(() => {
    const anio = mesRef.getFullYear()
    const mes = mesRef.getMonth()
    const primerDia = new Date(anio, mes, 1)
    const ultimoDia = new Date(anio, mes + 1, 0)
    const inicioSemana = primerDia.getDay()
    const dias: (string | null)[] = Array(inicioSemana).fill(null)
    for (let d = 1; d <= ultimoDia.getDate(); d++) dias.push(isoDeFecha(new Date(anio, mes, d)))
    return dias
  }, [mesRef])

  const habitoHoy = mapaHabitos.get(hoyISO())

  return (
    <div className="pb-4">
      <header className="flex items-center justify-between mb-4">
        <h1 className="font-display text-2xl font-bold">Hábitos</h1>
        <Button onClick={() => setModalFecha(hoyISO())} tamano="sm"><Pencil size={16} /> Registrar hoy</Button>
      </header>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <Resumen icono={Droplets} etiqueta="Agua" valor={`${habitoHoy?.aguaMl ?? 0} ml`} />
        <Resumen icono={Moon} etiqueta="Sueño" valor={`${habitoHoy?.suenoHoras ?? 0} h`} />
        <Resumen icono={Footprints} etiqueta="Pasos" valor={`${habitoHoy?.pasos ?? 0}`} />
        <Resumen icono={Zap} etiqueta="Energía" valor={habitoHoy?.energia ? `${habitoHoy.energia} / 5` : '—'} />
      </div>

      <Card>
        <div className="flex items-center justify-between mb-3">
          <button aria-label="Mes anterior" onClick={() => setMesRef(new Date(mesRef.getFullYear(), mesRef.getMonth() - 1, 1))} className="w-11 h-11 rounded-lg hover:bg-base-100 dark:hover:bg-base-700 text-sm">‹</button>
          <p className="text-sm font-semibold capitalize">{mesRef.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}</p>
          <button aria-label="Mes siguiente" onClick={() => setMesRef(new Date(mesRef.getFullYear(), mesRef.getMonth() + 1, 1))} className="w-11 h-11 rounded-lg hover:bg-base-100 dark:hover:bg-base-700 text-sm">›</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-base-400 mb-1">
          {['D', 'L', 'M', 'M', 'J', 'V', 'S'].map((d, i) => <span key={i}>{d}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {diasDelMes.map((iso, i) => {
            if (!iso) return <div key={i} />
            const registrado = mapaHabitos.has(iso)
            return (
              <button
                key={iso}
                onClick={() => setModalFecha(iso)}
                className={`aspect-square rounded-lg flex flex-col items-center justify-center text-xs relative ${
                  esHoy(iso) ? 'ring-2 ring-accent-500' : ''
                } ${registrado ? 'bg-accent-100 dark:bg-accent-900/40 text-accent-700 dark:text-accent-300 font-semibold' : 'text-base-400 hover:bg-base-100 dark:hover:bg-base-700'}`}
              >
                {parseInt(iso.slice(8, 10), 10)}
              </button>
            )
          })}
        </div>
      </Card>

      <RegistroDiaModal fecha={modalFecha} habito={modalFecha ? mapaHabitos.get(modalFecha) : undefined} onCerrar={() => setModalFecha(null)} onGuardado={() => mostrar('Hábitos guardados')} />
    </div>
  )
}

function Resumen({ icono: Icono, etiqueta, valor }: { icono: any; etiqueta: string; valor: string }) {
  return (
    <Card className="!py-3">
      <div className="flex items-center gap-2 text-base-400 mb-1"><Icono size={16} /><span className="text-xs">{etiqueta}</span></div>
      <p className="font-display font-semibold">{valor}</p>
    </Card>
  )
}

function RegistroDiaModal({
  fecha, habito, onCerrar, onGuardado
}: { fecha: string | null; habito?: HabitoDiario; onCerrar: () => void; onGuardado: () => void }) {
  const [agua, setAgua] = useState(0)
  const [sueno, setSueno] = useState(0)
  const [pasos, setPasos] = useState(0)
  const [animo, setAnimo] = useState<EstadoAnimo>('neutral')
  const [energia, setEnergia] = useState(3)
  const [notas, setNotas] = useState('')

  useMemo(() => {
    if (fecha) {
      setAgua(habito?.aguaMl ?? 0)
      setSueno(habito?.suenoHoras ?? 0)
      setPasos(habito?.pasos ?? 0)
      setAnimo(habito?.estadoAnimo ?? 'neutral')
      setEnergia(habito?.energia ?? 3)
      setNotas(habito?.notas ?? '')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fecha, habito?.id])

  async function guardar() {
    if (!fecha) return
    const existente = await db.habitos.where('fecha').equals(fecha).first()
    const datos = { fecha, aguaMl: agua, suenoHoras: sueno, pasos, estadoAnimo: animo, energia, notas }
    if (existente) await db.habitos.update(existente.id, datos)
    else await db.habitos.add({ id: nuevoId(), ...datos, creadoEn: ahoraISO() })
    onGuardado()
    onCerrar()
  }

  return (
    <Modal abierto={!!fecha} onCerrar={onCerrar} titulo={fecha ? `Hábitos · ${formatoLargo(fecha)}` : 'Hábitos'}>
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Campo id="agua-h" etiqueta="Agua (ml)"><Input id="agua-h" type="number" inputMode="numeric" value={agua} onChange={(e) => setAgua(Number(e.target.value))} /></Campo>
          <Campo id="sueno-h" etiqueta="Sueño (horas)"><Input id="sueno-h" type="number" inputMode="decimal" value={sueno} onChange={(e) => setSueno(Number(e.target.value))} /></Campo>
          <Campo id="pasos-h" etiqueta="Pasos"><Input id="pasos-h" type="number" inputMode="numeric" value={pasos} onChange={(e) => setPasos(Number(e.target.value))} /></Campo>
          <Campo id="energia-h" etiqueta="Energía (1-5)">
            <Input id="energia-h" type="number" inputMode="numeric" min={1} max={5} value={energia} onChange={(e) => setEnergia(Number(e.target.value))} />
          </Campo>
        </div>
        <Campo id="animo-h" etiqueta="Estado de ánimo">
          <Select id="animo-h" value={animo} onChange={(e) => setAnimo(e.target.value as EstadoAnimo)}>
            {ANIMOS.map((a) => <option key={a.value} value={a.value}>{a.emoji} {a.label}</option>)}
          </Select>
        </Campo>
        <Campo id="notas-h" etiqueta="Notas del día">
          <TextArea id="notas-h" value={notas} onChange={(e) => setNotas(e.target.value)} />
        </Campo>
        <Button onClick={guardar}>Guardar</Button>
      </div>
    </Modal>
  )
}
