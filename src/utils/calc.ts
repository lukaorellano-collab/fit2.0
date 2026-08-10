import type { Entrenamiento, Comida, PesoMedida } from '@/types'

export function volumenEntrenamiento(e: Entrenamiento): number {
  let total = 0
  for (const ej of e.ejercicios) {
    for (const s of ej.series) {
      if (s.completada) total += s.reps * s.pesoKg
    }
  }
  return Math.round(total)
}

export function totalesComidasDelDia(comidas: Comida[]) {
  return comidas.reduce(
    (acc, c) => {
      acc.calorias += c.calorias
      acc.proteinaG += c.proteinaG
      acc.carbohidratosG += c.carbohidratosG
      acc.grasaG += c.grasaG
      return acc
    },
    { calorias: 0, proteinaG: 0, carbohidratosG: 0, grasaG: 0 }
  )
}

export function promedio(nums: number[]): number {
  if (nums.length === 0) return 0
  return nums.reduce((a, b) => a + b, 0) / nums.length
}

export function promedioSemanalPeso(registros: PesoMedida[]): number | null {
  if (registros.length === 0) return null
  const ordenados = [...registros].sort((a, b) => (a.fecha < b.fecha ? 1 : -1)).slice(0, 7)
  return Math.round(promedio(ordenados.map((r) => r.pesoKg)) * 10) / 10
}

export function cambioPeso(registros: PesoMedida[], dias: number): number | null {
  if (registros.length < 2) return null
  const ordenados = [...registros].sort((a, b) => (a.fecha < b.fecha ? -1 : 1))
  const actual = ordenados[ordenados.length - 1]
  const limite = new Date()
  limite.setDate(limite.getDate() - dias)
  const anteriores = ordenados.filter((r) => new Date(r.fecha) <= limite)
  const referencia = anteriores.length > 0 ? anteriores[anteriores.length - 1] : ordenados[0]
  if (referencia.id === actual.id) return null
  return Math.round((actual.pesoKg - referencia.pesoKg) * 10) / 10
}

export function kgALb(kg: number): number {
  return Math.round(kg * 2.20462 * 10) / 10
}

export function lbAKg(lb: number): number {
  return Math.round((lb / 2.20462) * 10) / 10
}

export function cmAIn(cm: number): number {
  return Math.round((cm / 2.54) * 10) / 10
}
