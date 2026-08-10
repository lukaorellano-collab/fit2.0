import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Pencil, Trash2, Scale } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { db, nuevoId, ahoraISO, hoyISO } from '@/db/database'
import { useToast } from '@/hooks/useToast'
import { useConfirm } from '@/hooks/useConfirm'
import { useProfile } from '@/hooks/useProfile'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Campo, Input, TextArea } from '@/components/ui/Input'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatoCorto } from '@/utils/date'
import { promedioSemanalPeso } from '@/utils/calc'
import { medidaACm, medidaDesdeCm, pesoAKg, pesoDesdeKg, unidadMedida, unidadPeso } from '@/utils/units'
import type { PesoMedida } from '@/types'

const vacio = { fecha: hoyISO(), pesoKg: '', cinturaCm: '', pechoCm: '', brazoCm: '', piernaCm: '', grasaCorporalPct: '', notas: '' }

export default function WeightMeasures() {
  const { mostrar } = useToast()
  const confirmar = useConfirm()
  const { perfil } = useProfile()
  const unidad = perfil?.unidad ?? 'metrico'
  const pesoVista = (kg: number) => pesoDesdeKg(kg, unidad)
  const medidaVista = (cm: number) => medidaDesdeCm(cm, unidad)
  const [modal, setModal] = useState<{ abierto: boolean; editar?: PesoMedida }>({ abierto: false })
  const [form, setForm] = useState(vacio)

  const registros = useLiveQuery(() => db.pesoMedidas.orderBy('fecha').toArray(), []) ?? []
  const registrosDesc = [...registros].reverse()
  const actual = registros.length > 0 ? registros[registros.length - 1] : null
  const promedioSemanal = promedioSemanalPeso(registros)

  const datosGrafico = registros.map((r) => ({ fecha: formatoCorto(r.fecha), peso: pesoVista(r.pesoKg) }))

  function abrirNuevo() {
    setForm({ ...vacio, fecha: hoyISO() })
    setModal({ abierto: true })
  }
  function abrirEditar(r: PesoMedida) {
    setForm({
      fecha: r.fecha, pesoKg: String(pesoVista(r.pesoKg)), cinturaCm: r.cinturaCm != null ? String(medidaVista(r.cinturaCm)) : '',
      pechoCm: r.pechoCm != null ? String(medidaVista(r.pechoCm)) : '', brazoCm: r.brazoCm != null ? String(medidaVista(r.brazoCm)) : '',
      piernaCm: r.piernaCm != null ? String(medidaVista(r.piernaCm)) : '', grasaCorporalPct: r.grasaCorporalPct != null ? String(r.grasaCorporalPct) : '',
      notas: r.notas ?? ''
    })
    setModal({ abierto: true, editar: r })
  }

  async function guardar() {
    if (!form.pesoKg || Number(form.pesoKg) <= 0) { mostrar('Ingresa un peso válido', 'error'); return }
    const datos = {
      fecha: form.fecha,
      pesoKg: pesoAKg(Number(form.pesoKg), unidad),
      cinturaCm: form.cinturaCm ? medidaACm(Number(form.cinturaCm), unidad) : undefined,
      pechoCm: form.pechoCm ? medidaACm(Number(form.pechoCm), unidad) : undefined,
      brazoCm: form.brazoCm ? medidaACm(Number(form.brazoCm), unidad) : undefined,
      piernaCm: form.piernaCm ? medidaACm(Number(form.piernaCm), unidad) : undefined,
      grasaCorporalPct: form.grasaCorporalPct ? Number(form.grasaCorporalPct) : undefined,
      notas: form.notas
    }
    if (modal.editar) {
      await db.pesoMedidas.update(modal.editar.id, datos)
      mostrar('Registro actualizado')
    } else {
      await db.pesoMedidas.add({ id: nuevoId(), ...datos, creadoEn: ahoraISO() })
      mostrar('Peso registrado')
    }
    setModal({ abierto: false })
  }

  async function eliminar(r: PesoMedida) {
    const ok = await confirmar({ titulo: 'Eliminar registro', mensaje: `Se eliminará el registro del ${formatoCorto(r.fecha)}.`, peligroso: true, textoConfirmar: 'Eliminar' })
    if (!ok) return
    await db.pesoMedidas.delete(r.id)
    mostrar('Registro eliminado')
  }

  return (
    <div className="pb-4">
      <header className="flex items-center justify-between mb-4">
        <h1 className="font-display text-2xl font-bold">Peso y medidas</h1>
        <Button onClick={abrirNuevo} tamano="sm"><Plus size={16} /> Registrar</Button>
      </header>

      <div className="grid grid-cols-3 gap-2.5 mb-4">
        <Card className="!py-3 text-center">
          <p className="text-xs text-base-400">Actual</p>
          <p className="font-display font-bold">{actual ? `${pesoVista(actual.pesoKg)} ${unidadPeso(unidad)}` : '—'}</p>
        </Card>
        <Card className="!py-3 text-center">
          <p className="text-xs text-base-400">Inicial</p>
          <p className="font-display font-bold">{perfil?.pesoInicialKg ? `${pesoVista(perfil.pesoInicialKg)} ${unidadPeso(unidad)}` : '—'}</p>
        </Card>
        <Card className="!py-3 text-center">
          <p className="text-xs text-base-400">Objetivo</p>
          <p className="font-display font-bold">{perfil?.pesoObjetivoKg ? `${pesoVista(perfil.pesoObjetivoKg)} ${unidadPeso(unidad)}` : '—'}</p>
        </Card>
      </div>

      {promedioSemanal != null && (
        <p className="text-sm text-base-500 dark:text-base-300 mb-4">Promedio semanal: <span className="font-semibold text-base-800 dark:text-base-100">{pesoVista(promedioSemanal)} {unidadPeso(unidad)}</span></p>
      )}

      {datosGrafico.length >= 2 && (
        <Card className="mb-4">
          <p className="text-xs text-base-400 mb-2">Evolución del peso</p>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={datosGrafico} margin={{ left: -20, right: 10, top: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="fecha" fontSize={11} stroke="#8babA6" />
                <YAxis fontSize={11} stroke="#8babA6" domain={['dataMin - 2', 'dataMax + 2']} />
                <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12, border: 'none' }} />
                <Line type="monotone" dataKey="peso" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {registros.length === 0 ? (
        <EmptyState icono={<Scale size={36} />} titulo="Sin registros de peso" descripcion="Registra tu peso regularmente para ver tu evolución." accion={<Button onClick={abrirNuevo}><Plus size={16} /> Registrar peso</Button>} />
      ) : (
        <div className="flex flex-col gap-2">
          {registrosDesc.map((r) => (
            <Card key={r.id} className="flex items-center justify-between gap-3 !py-3">
              <div className="min-w-0">
                <p className="font-medium text-sm">{pesoVista(r.pesoKg)} {unidadPeso(unidad)} <span className="text-base-400 font-normal">· {formatoCorto(r.fecha)}</span></p>
                {(r.cinturaCm || r.pechoCm || r.brazoCm || r.piernaCm) && (
                  <p className="text-xs text-base-400">
                    {[r.cinturaCm && `Cintura ${medidaVista(r.cinturaCm)}${unidadMedida(unidad)}`, r.pechoCm && `Pecho ${medidaVista(r.pechoCm)}${unidadMedida(unidad)}`, r.brazoCm && `Brazo ${medidaVista(r.brazoCm)}${unidadMedida(unidad)}`, r.piernaCm && `Pierna ${medidaVista(r.piernaCm)}${unidadMedida(unidad)}`].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
              <div className="flex gap-1 shrink-0">
                <button aria-label="Editar registro" onClick={() => abrirEditar(r)} className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-base-100 dark:hover:bg-base-700 text-base-400"><Pencil size={15} /></button>
                <button aria-label="Eliminar registro" onClick={() => eliminar(r)} className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-base-100 dark:hover:bg-base-700 text-red-500"><Trash2 size={15} /></button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal abierto={modal.abierto} onCerrar={() => setModal({ abierto: false })} titulo={modal.editar ? 'Editar registro' : 'Registrar peso y medidas'}>
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Campo id="fecha-peso" etiqueta="Fecha">
              <Input id="fecha-peso" type="date" value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} max={hoyISO()} />
            </Campo>
            <Campo id="peso-kg" etiqueta={`Peso (${unidadPeso(unidad)})`}>
              <Input id="peso-kg" type="number" inputMode="decimal" value={form.pesoKg} onChange={(e) => setForm({ ...form, pesoKg: e.target.value })} />
            </Campo>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Campo id="cintura" etiqueta={`Cintura (${unidadMedida(unidad)})`}><Input id="cintura" type="number" inputMode="decimal" value={form.cinturaCm} onChange={(e) => setForm({ ...form, cinturaCm: e.target.value })} /></Campo>
            <Campo id="pecho" etiqueta={`Pecho (${unidadMedida(unidad)})`}><Input id="pecho" type="number" inputMode="decimal" value={form.pechoCm} onChange={(e) => setForm({ ...form, pechoCm: e.target.value })} /></Campo>
            <Campo id="brazo" etiqueta={`Brazo (${unidadMedida(unidad)})`}><Input id="brazo" type="number" inputMode="decimal" value={form.brazoCm} onChange={(e) => setForm({ ...form, brazoCm: e.target.value })} /></Campo>
            <Campo id="pierna" etiqueta={`Pierna (${unidadMedida(unidad)})`}><Input id="pierna" type="number" inputMode="decimal" value={form.piernaCm} onChange={(e) => setForm({ ...form, piernaCm: e.target.value })} /></Campo>
          </div>
          <Campo id="grasa-pct" etiqueta="% grasa corporal (opcional)">
            <Input id="grasa-pct" type="number" inputMode="decimal" value={form.grasaCorporalPct} onChange={(e) => setForm({ ...form, grasaCorporalPct: e.target.value })} />
          </Campo>
          <Campo id="notas-peso" etiqueta="Notas (opcional)">
            <TextArea id="notas-peso" value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })} />
          </Campo>
          <Button onClick={guardar}>Guardar</Button>
        </div>
      </Modal>
    </div>
  )
}
