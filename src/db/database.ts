import Dexie, { type Table } from 'dexie'
import type {
  Perfil, Ejercicio, Entrenamiento, Comida, AlimentoFrecuente,
  PesoMedida, HabitoDiario, FotoProgreso, Rutina
} from '@/types'

export class FitTrackDB extends Dexie {
  perfil!: Table<Perfil, number>
  ejercicios!: Table<Ejercicio, string>
  entrenamientos!: Table<Entrenamiento, string>
  comidas!: Table<Comida, string>
  alimentosFrecuentes!: Table<AlimentoFrecuente, string>
  pesoMedidas!: Table<PesoMedida, string>
  habitos!: Table<HabitoDiario, string>
  fotos!: Table<FotoProgreso, string>
  rutinas!: Table<Rutina, string>

  constructor() {
    super('fittrack-db')
    this.version(1).stores({
      perfil: 'id',
      ejercicios: 'id, nombre, grupoMuscular',
      entrenamientos: 'id, fecha, grupoMuscular',
      comidas: 'id, fecha, tipo',
      alimentosFrecuentes: 'id, nombre',
      pesoMedidas: 'id, fecha',
      habitos: 'id, &fecha',
      fotos: 'id, fecha, tipo'
    })
    this.version(2).stores({
      perfil: 'id', ejercicios: 'id, nombre, grupoMuscular', entrenamientos: 'id, fecha, grupoMuscular',
      comidas: 'id, fecha, tipo', alimentosFrecuentes: 'id, nombre', pesoMedidas: 'id, fecha',
      habitos: 'id, &fecha', fotos: 'id, fecha, tipo'
    }).upgrade(async (tx) => {
      await tx.table('fotos').toCollection().modify((foto) => {
        if (!foto.sizeBytes && foto.imagen instanceof Blob) foto.sizeBytes = foto.imagen.size
        if (!foto.mimeType && foto.imagen instanceof Blob) foto.mimeType = foto.imagen.type
      })
    })
    this.version(3).stores({
      perfil: 'id', ejercicios: 'id, nombre, grupoMuscular', entrenamientos: 'id, fecha, grupoMuscular',
      comidas: 'id, fecha, tipo', alimentosFrecuentes: 'id, nombre', pesoMedidas: 'id, fecha',
      habitos: 'id, &fecha', fotos: 'id, fecha, tipo', rutinas: 'id, nombre, grupoMuscular, actualizadoEn'
    }).upgrade(async () => {
      // La nueva tabla empieza vacía; las tablas existentes se preservan sin reescrituras.
    })
  }
}

export const db = new FitTrackDB()

export function nuevoId(): string {
  return (crypto as any).randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function hoyISO(): string {
  const d = new Date()
  const off = d.getTimezoneOffset()
  const local = new Date(d.getTime() - off * 60000)
  return local.toISOString().slice(0, 10)
}

export function ahoraISO(): string {
  return new Date().toISOString()
}

export async function borrarTodosLosDatos() {
  await db.transaction('rw', [db.perfil, db.ejercicios, db.entrenamientos, db.comidas, db.alimentosFrecuentes, db.pesoMedidas, db.habitos, db.fotos, db.rutinas], async () => {
    await Promise.all([
      db.perfil.clear(),
      db.ejercicios.clear(),
      db.entrenamientos.clear(),
      db.comidas.clear(),
      db.alimentosFrecuentes.clear(),
      db.pesoMedidas.clear(),
      db.habitos.clear(),
      db.fotos.clear(),
      db.rutinas.clear()
    ])
  })
}
