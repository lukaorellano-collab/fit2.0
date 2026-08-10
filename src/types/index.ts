// Tipos compartidos de toda la aplicación.
// Todas las fechas se guardan como cadenas ISO 8601 (YYYY-MM-DD o completa).

export type Sexo = 'masculino' | 'femenino' | 'otro'
export type ObjetivoPrincipal = 'perder_grasa' | 'mantener' | 'ganar_masa'
export type UnidadSistema = 'metrico' | 'imperial'

export interface Perfil {
  id: number // siempre 1 (registro único)
  nombre: string
  edad?: number
  sexo?: Sexo
  alturaCm?: number
  pesoInicialKg?: number
  pesoObjetivoKg?: number
  objetivoPrincipal: ObjetivoPrincipal
  caloriasObjetivo: number
  proteinaObjetivoG: number
  carbohidratosObjetivoG: number
  grasaObjetivoG: number
  unidad: UnidadSistema
  modoOscuro: boolean
  incrementoPesoKg?: number
  vibracionActiva?: boolean
  objetivoEntrenamientosSemana?: number
  objetivoPesosSemana?: number
  creadoEn: string
}

export type GrupoMuscular =
  | 'pecho' | 'espalda' | 'piernas' | 'hombros' | 'biceps' | 'triceps'
  | 'abdomen' | 'gluteos' | 'cardio' | 'cuerpo_completo' | 'otro'

export interface Ejercicio {
  id: string
  nombre: string
  grupoMuscular: GrupoMuscular
  descripcion?: string
  equipamiento?: string
  recordPersonalKg?: number
  recordPersonalFecha?: string
  favorito?: boolean
  notasPermanentes?: string
  creadoEn: string
}

export interface SerieEjercicio {
  id: string
  reps: number
  pesoKg: number
  rir?: number // repeticiones en reserva (esfuerzo), opcional
  completada: boolean
}

export interface EjercicioEnEntrenamiento {
  id: string
  ejercicioId: string
  nombreEjercicio: string
  grupoMuscular: GrupoMuscular
  descansoSeg?: number
  series: SerieEjercicio[]
  completado: boolean
}

export interface Entrenamiento {
  id: string
  fecha: string // ISO date
  nombreRutina: string
  grupoMuscular: GrupoMuscular
  duracionMin?: number
  notas?: string
  ejercicios: EjercicioEnEntrenamiento[]
  finalizado: boolean
  creadoEn: string
}

export interface Rutina {
  id: string
  nombre: string
  grupoMuscular: GrupoMuscular
  ejercicios: Array<{
    id: string
    ejercicioId: string
    nombreEjercicio: string
    grupoMuscular: GrupoMuscular
    descansoSeg: number
    seriesObjetivo: Array<{ reps: number; pesoKg: number; rir?: number }>
  }>
  creadoEn: string
  actualizadoEn: string
}

export type TipoComida = 'desayuno' | 'almuerzo' | 'cena' | 'snack'

export interface Comida {
  id: string
  fecha: string
  tipo: TipoComida
  nombre: string
  cantidad?: string
  calorias: number
  proteinaG: number
  carbohidratosG: number
  grasaG: number
  notas?: string
  creadoEn: string
}

export interface AlimentoFrecuente {
  id: string
  nombre: string
  cantidad?: string
  calorias: number
  proteinaG: number
  carbohidratosG: number
  grasaG: number
}

export interface PesoMedida {
  id: string
  fecha: string
  pesoKg: number
  cinturaCm?: number
  pechoCm?: number
  brazoCm?: number
  piernaCm?: number
  grasaCorporalPct?: number
  notas?: string
  creadoEn: string
}

export type EstadoAnimo = 'muy_mal' | 'mal' | 'neutral' | 'bien' | 'muy_bien'

export interface HabitoDiario {
  id: string
  fecha: string // una entrada por día (clave)
  aguaMl: number
  suenoHoras: number
  pasos: number
  estadoAnimo?: EstadoAnimo
  energia?: number // 1-5
  notas?: string
  creadoEn: string
}

export type TipoFoto = 'frente' | 'perfil' | 'espalda'

export interface FotoProgreso {
  id: string
  fecha: string
  tipo: TipoFoto
  imagen: Blob
  thumbnail?: Blob
  width?: number
  height?: number
  sizeBytes?: number
  mimeType?: string
  notas?: string
  creadoEn: string
}

export interface DatosExportados {
  version: number
  exportadoEn: string
  perfil?: Perfil
  ejercicios: Ejercicio[]
  entrenamientos: Entrenamiento[]
  comidas: Comida[]
  alimentosFrecuentes: AlimentoFrecuente[]
  pesoMedidas: PesoMedida[]
  habitos: HabitoDiario[]
  fotos: Array<Omit<FotoProgreso, 'imagen' | 'thumbnail'> & { archivo: string; thumbnailArchivo?: string }>
  rutinas: Rutina[]
  // Las fotos no se incluyen en el JSON estándar (se exportan aparte por su tamaño)
}

export type ModoImportacion = 'reemplazar' | 'combinar'
