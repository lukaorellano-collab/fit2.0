import { db, nuevoId, ahoraISO } from './database'
import type { Ejercicio, Entrenamiento, Comida, PesoMedida, HabitoDiario } from '@/types'

function fechaHaceNDias(n: number): string {
  const d = new Date()
  d.setDate(d.getDate() - n)
  const off = d.getTimezoneOffset()
  const local = new Date(d.getTime() - off * 60000)
  return local.toISOString().slice(0, 10)
}

// Carga datos de ejemplo para que la persona pueda explorar la app.
// Solo se ejecuta cuando el usuario lo pide explícitamente desde Configuración.
export async function cargarDatosDeEjemplo() {
  const ahora = ahoraISO()

  const ejercicios: Ejercicio[] = [
    { id: nuevoId(), nombre: 'Press de banca', grupoMuscular: 'pecho', equipamiento: 'Barra', recordPersonalKg: 80, creadoEn: ahora },
    { id: nuevoId(), nombre: 'Sentadilla', grupoMuscular: 'piernas', equipamiento: 'Barra', recordPersonalKg: 100, creadoEn: ahora },
    { id: nuevoId(), nombre: 'Peso muerto', grupoMuscular: 'espalda', equipamiento: 'Barra', recordPersonalKg: 120, creadoEn: ahora },
    { id: nuevoId(), nombre: 'Press militar', grupoMuscular: 'hombros', equipamiento: 'Barra', recordPersonalKg: 50, creadoEn: ahora },
    { id: nuevoId(), nombre: 'Dominadas', grupoMuscular: 'espalda', equipamiento: 'Peso corporal', creadoEn: ahora }
  ]
  await db.ejercicios.bulkAdd(ejercicios)

  const entrenamientos: Entrenamiento[] = [3, 6, 9].map((diasAtras, i) => ({
    id: nuevoId(),
    fecha: fechaHaceNDias(diasAtras),
    nombreRutina: i === 0 ? 'Empuje' : i === 1 ? 'Pierna' : 'Tirón',
    grupoMuscular: i === 0 ? 'pecho' : i === 1 ? 'piernas' : 'espalda',
    duracionMin: 55,
    notas: 'Sesión de ejemplo',
    finalizado: true,
    creadoEn: ahora,
    ejercicios: [
      {
        id: nuevoId(),
        ejercicioId: ejercicios[i % ejercicios.length].id,
        nombreEjercicio: ejercicios[i % ejercicios.length].nombre,
        grupoMuscular: ejercicios[i % ejercicios.length].grupoMuscular,
        descansoSeg: 90,
        completado: true,
        series: [
          { id: nuevoId(), reps: 10, pesoKg: 40 + i * 5, rir: 2, completada: true },
          { id: nuevoId(), reps: 8, pesoKg: 45 + i * 5, rir: 1, completada: true },
          { id: nuevoId(), reps: 6, pesoKg: 50 + i * 5, rir: 1, completada: true }
        ]
      }
    ]
  }))
  await db.entrenamientos.bulkAdd(entrenamientos)

  const comidas: Comida[] = []
  for (let d = 0; d < 5; d++) {
    const fecha = fechaHaceNDias(d)
    comidas.push(
      { id: nuevoId(), fecha, tipo: 'desayuno', nombre: 'Avena con fruta', calorias: 420, proteinaG: 18, carbohidratosG: 60, grasaG: 10, creadoEn: ahora },
      { id: nuevoId(), fecha, tipo: 'almuerzo', nombre: 'Pollo con arroz y verduras', calorias: 650, proteinaG: 45, carbohidratosG: 70, grasaG: 15, creadoEn: ahora },
      { id: nuevoId(), fecha, tipo: 'cena', nombre: 'Salmón con ensalada', calorias: 520, proteinaG: 38, carbohidratosG: 20, grasaG: 28, creadoEn: ahora }
    )
  }
  await db.comidas.bulkAdd(comidas)

  const pesos: PesoMedida[] = []
  for (let d = 29; d >= 0; d -= 3) {
    pesos.push({
      id: nuevoId(),
      fecha: fechaHaceNDias(d),
      pesoKg: Math.round((78 - (29 - d) * 0.05) * 10) / 10,
      cinturaCm: 86,
      creadoEn: ahora
    })
  }
  await db.pesoMedidas.bulkAdd(pesos)

  const habitos: HabitoDiario[] = []
  for (let d = 0; d < 10; d++) {
    habitos.push({
      id: nuevoId(),
      fecha: fechaHaceNDias(d),
      aguaMl: 1800 + (d % 3) * 200,
      suenoHoras: 7 + (d % 2),
      pasos: 6000 + d * 300,
      estadoAnimo: 'bien',
      energia: 4,
      creadoEn: ahora
    })
  }
  await db.habitos.bulkAdd(habitos)

  const perfilExistente = await db.perfil.get(1)
  if (!perfilExistente) {
    await db.perfil.put({
      id: 1,
      nombre: 'Usuario de ejemplo',
      edad: 30,
      sexo: 'otro',
      alturaCm: 175,
      pesoInicialKg: 80,
      pesoObjetivoKg: 75,
      objetivoPrincipal: 'perder_grasa',
      caloriasObjetivo: 2200,
      proteinaObjetivoG: 150,
      carbohidratosObjetivoG: 220,
      grasaObjetivoG: 70,
      unidad: 'metrico',
      modoOscuro: false,
      creadoEn: ahora
    })
  }
}
