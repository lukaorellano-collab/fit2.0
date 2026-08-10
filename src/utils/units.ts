import type { UnidadSistema } from '@/types'

const KG_TO_LB = 2.2046226218
const round1 = (n: number) => Math.round(n * 10) / 10

export const pesoDesdeKg = (kg: number, unidad: UnidadSistema) => round1(unidad === 'imperial' ? kg * KG_TO_LB : kg)
export const pesoAKg = (valor: number, unidad: UnidadSistema) => round1(unidad === 'imperial' ? valor / KG_TO_LB : valor)
export const medidaDesdeCm = (cm: number, unidad: UnidadSistema) => round1(unidad === 'imperial' ? cm / 2.54 : cm)
export const medidaACm = (valor: number, unidad: UnidadSistema) => round1(unidad === 'imperial' ? valor * 2.54 : valor)
export const unidadPeso = (unidad: UnidadSistema) => unidad === 'imperial' ? 'lb' : 'kg'
export const unidadMedida = (unidad: UnidadSistema) => unidad === 'imperial' ? 'in' : 'cm'
export const volumenDesdeKg = (kg: number, unidad: UnidadSistema) => Math.round(unidad === 'imperial' ? kg * KG_TO_LB : kg)
