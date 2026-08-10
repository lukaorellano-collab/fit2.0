import JSZip from 'jszip'
import { z } from 'zod'
import { borrarTodosLosDatos, db } from '@/db/database'
import type { DatosExportados, FotoProgreso, ModoImportacion } from '@/types'

const VERSION_ACTUAL = 3
const iso = z.string().min(10)
const id = z.string().min(1)
const serie = z.object({ id, reps: z.number().nonnegative(), pesoKg: z.number().nonnegative(), rir: z.number().optional(), completada: z.boolean() })
const ejercicioSesion = z.object({ id, ejercicioId: id, nombreEjercicio: z.string(), grupoMuscular: z.string(), descansoSeg: z.number().optional(), series: z.array(serie), completado: z.boolean() })
const perfil = z.object({ id: z.number(), nombre: z.string(), edad: z.number().optional(), sexo: z.string().optional(), alturaCm: z.number().optional(), pesoInicialKg: z.number().optional(), pesoObjetivoKg: z.number().optional(), objetivoPrincipal: z.string(), caloriasObjetivo: z.number(), proteinaObjetivoG: z.number(), carbohidratosObjetivoG: z.number(), grasaObjetivoG: z.number(), unidad: z.enum(['metrico', 'imperial']), modoOscuro: z.boolean(), incrementoPesoKg: z.number().positive().optional(), vibracionActiva: z.boolean().optional(), objetivoEntrenamientosSemana: z.number().int().positive().optional(), objetivoPesosSemana: z.number().int().positive().optional(), creadoEn: iso })
const ejercicio = z.object({ id, nombre: z.string(), grupoMuscular: z.string(), descripcion: z.string().optional(), equipamiento: z.string().optional(), recordPersonalKg: z.number().optional(), recordPersonalFecha: z.string().optional(), favorito: z.boolean().optional(), notasPermanentes: z.string().optional(), creadoEn: iso })
const entrenamiento = z.object({ id, fecha: iso, nombreRutina: z.string(), grupoMuscular: z.string(), duracionMin: z.number().optional(), notas: z.string().optional(), ejercicios: z.array(ejercicioSesion), finalizado: z.boolean(), creadoEn: iso })
const comida = z.object({ id, fecha: iso, tipo: z.string(), nombre: z.string(), cantidad: z.string().optional(), calorias: z.number().nonnegative(), proteinaG: z.number().nonnegative(), carbohidratosG: z.number().nonnegative(), grasaG: z.number().nonnegative(), notas: z.string().optional(), creadoEn: iso })
const alimento = comida.omit({ fecha: true, tipo: true, notas: true, creadoEn: true })
const peso = z.object({ id, fecha: iso, pesoKg: z.number().positive(), cinturaCm: z.number().optional(), pechoCm: z.number().optional(), brazoCm: z.number().optional(), piernaCm: z.number().optional(), grasaCorporalPct: z.number().optional(), notas: z.string().optional(), creadoEn: iso })
const habito = z.object({ id, fecha: iso, aguaMl: z.number().nonnegative(), suenoHoras: z.number().nonnegative(), pasos: z.number().nonnegative(), estadoAnimo: z.string().optional(), energia: z.number().optional(), notas: z.string().optional(), creadoEn: iso })
const fotoMeta = z.object({ id, fecha: iso, tipo: z.enum(['frente', 'perfil', 'espalda']), notas: z.string().optional(), creadoEn: iso, width: z.number().optional(), height: z.number().optional(), sizeBytes: z.number().optional(), mimeType: z.string().optional(), archivo: z.string().min(1), thumbnailArchivo: z.string().optional() })
const rutina = z.object({ id, nombre: z.string(), grupoMuscular: z.string(), ejercicios: z.array(z.object({ id, ejercicioId: id, nombreEjercicio: z.string(), grupoMuscular: z.string(), descansoSeg: z.number(), seriesObjetivo: z.array(z.object({ reps: z.number(), pesoKg: z.number(), rir: z.number().optional() })) })), creadoEn: iso, actualizadoEn: iso })
const datosSchema = z.object({ version: z.number().int().min(1).max(VERSION_ACTUAL), exportadoEn: iso, perfil: perfil.optional(), ejercicios: z.array(ejercicio), entrenamientos: z.array(entrenamiento), comidas: z.array(comida), alimentosFrecuentes: z.array(alimento), pesoMedidas: z.array(peso), habitos: z.array(habito), fotos: z.array(fotoMeta).default([]), rutinas: z.array(rutina).default([]) })
const manifestSchema = z.object({ app: z.literal('FitTrack'), backupVersion: z.number().int().min(2).max(VERSION_ACTUAL), createdAt: iso, dataFile: z.literal('data.json'), photoCount: z.number().int().nonnegative() })

async function obtenerDatos(): Promise<{ datos: DatosExportados; fotos: FotoProgreso[] }> {
  const [p, ejercicios, entrenamientos, comidas, alimentosFrecuentes, pesoMedidas, habitos, fotos, rutinas] = await Promise.all([
    db.perfil.get(1), db.ejercicios.toArray(), db.entrenamientos.toArray(), db.comidas.toArray(),
    db.alimentosFrecuentes.toArray(), db.pesoMedidas.toArray(), db.habitos.toArray(), db.fotos.toArray(), db.rutinas.toArray()
  ])
  return { datos: { version: VERSION_ACTUAL, exportadoEn: new Date().toISOString(), perfil: p, ejercicios, entrenamientos, comidas, alimentosFrecuentes, pesoMedidas, habitos, fotos: [], rutinas }, fotos }
}

export async function exportarBackupCompleto(): Promise<void> {
  const { datos, fotos } = await obtenerDatos()
  const zip = new JSZip()
  for (const foto of fotos) {
    const ext = foto.imagen.type === 'image/webp' ? 'webp' : 'jpg'
    const archivo = `photos/${foto.id}.${ext}`
    const thumbnailArchivo = foto.thumbnail ? `photos/${foto.id}-thumb.webp` : undefined
    zip.file(archivo, foto.imagen)
    if (foto.thumbnail && thumbnailArchivo) zip.file(thumbnailArchivo, foto.thumbnail)
    const { imagen: _imagen, thumbnail: _thumbnail, ...meta } = foto
    datos.fotos.push({ ...meta, archivo, thumbnailArchivo })
  }
  zip.file('data.json', JSON.stringify(datos, null, 2))
  zip.file('manifest.json', JSON.stringify({ app: 'FitTrack', backupVersion: VERSION_ACTUAL, createdAt: datos.exportadoEn, dataFile: 'data.json', photoCount: fotos.length }, null, 2))
  descargarBlob(await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } }), `fittrack-backup-${datos.exportadoEn.slice(0, 10)}.zip`)
  localStorage.setItem('fittrack-last-backup', datos.exportadoEn)
}

async function leerBackup(archivo: File) {
  if (archivo.name.toLowerCase().endsWith('.json')) {
    const raw = JSON.parse(await archivo.text())
    return { datos: datosSchema.parse({ ...raw, fotos: raw.fotos ?? [] }), zip: null as JSZip | null }
  }
  const zip = await JSZip.loadAsync(archivo)
  const manifestFile = zip.file('manifest.json'); const dataFile = zip.file('data.json')
  if (!manifestFile || !dataFile) throw new Error('Faltan manifest.json o data.json.')
  manifestSchema.parse(JSON.parse(await manifestFile.async('text')))
  return { datos: datosSchema.parse(JSON.parse(await dataFile.async('text'))), zip }
}

export async function importarBackup(archivo: File, modo: ModoImportacion): Promise<{ ok: boolean; mensaje: string }> {
  try {
    const { datos, zip } = await leerBackup(archivo)
    const fotos: FotoProgreso[] = []
    for (const meta of datos.fotos) {
      const imagenFile = zip?.file(meta.archivo)
      if (!imagenFile) throw new Error(`Falta la foto ${meta.archivo}.`)
      const imagen = await imagenFile.async('blob')
      const thumbnail = meta.thumbnailArchivo ? await zip?.file(meta.thumbnailArchivo)?.async('blob') : undefined
      const { archivo: _a, thumbnailArchivo: _t, ...resto } = meta
      fotos.push({ ...resto, imagen, thumbnail })
    }
    await db.transaction('rw', db.tables, async () => {
      if (modo === 'reemplazar') await borrarTodosLosDatos()
      if (datos.perfil) await db.perfil.put(datos.perfil as any)
      await db.ejercicios.bulkPut(datos.ejercicios as any)
      await db.entrenamientos.bulkPut(datos.entrenamientos as any)
      await db.comidas.bulkPut(datos.comidas as any)
      await db.alimentosFrecuentes.bulkPut(datos.alimentosFrecuentes as any)
      await db.pesoMedidas.bulkPut(datos.pesoMedidas as any)
      await db.habitos.bulkPut(datos.habitos as any)
      await db.fotos.bulkPut(fotos)
      await db.rutinas.bulkPut(datos.rutinas as any)
    })
    return { ok: true, mensaje: modo === 'reemplazar' ? 'Copia restaurada correctamente.' : 'Datos combinados correctamente.' }
  } catch (error) {
    const detalle = error instanceof z.ZodError ? 'El contenido no supera la validación de seguridad.' : error instanceof Error ? error.message : 'Formato desconocido.'
    return { ok: false, mensaje: `No se pudo importar. ${detalle}` }
  }
}

export function descargarBlob(blob: Blob, nombreArchivo: string) {
  const url = URL.createObjectURL(blob); const a = document.createElement('a')
  a.href = url; a.download = nombreArchivo; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url)
}
