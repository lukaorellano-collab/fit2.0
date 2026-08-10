import { useLiveQuery } from 'dexie-react-hooks'
import { db, ahoraISO } from '@/db/database'
import type { Perfil } from '@/types'

const PERFIL_POR_DEFECTO: Perfil = {
  id: 1,
  nombre: '',
  objetivoPrincipal: 'mantener',
  caloriasObjetivo: 2000,
  proteinaObjetivoG: 120,
  carbohidratosObjetivoG: 200,
  grasaObjetivoG: 60,
  unidad: 'metrico',
  modoOscuro: false,
  incrementoPesoKg: 2.5,
  vibracionActiva: true,
  objetivoEntrenamientosSemana: 3,
  objetivoPesosSemana: 2,
  creadoEn: ahoraISO()
}

export function useProfile() {
  const perfil = useLiveQuery(() => db.perfil.get(1), [])
  return { perfil: perfil ?? undefined, perfilCargado: perfil !== undefined, PERFIL_POR_DEFECTO }
}

export async function guardarPerfil(datos: Partial<Perfil>) {
  const actual = await db.perfil.get(1)
  const nuevo: Perfil = { ...(actual ?? PERFIL_POR_DEFECTO), ...datos, id: 1 }
  await db.perfil.put(nuevo)
  return nuevo
}
