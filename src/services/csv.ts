import { descargarBlob } from './exportImport'

function celda(valor: unknown): string {
  const s = valor == null ? '' : String(valor)
  if (/[",\n;]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

export function exportarCSV<T extends Record<string, any>>(registros: T[], columnas: { clave: keyof T; titulo: string }[], nombreArchivo: string) {
  const encabezado = columnas.map((c) => celda(c.titulo)).join(',')
  const filas = registros.map((r) => columnas.map((c) => celda(r[c.clave])).join(','))
  const contenido = [encabezado, ...filas].join('\n')
  const blob = new Blob(['\uFEFF' + contenido], { type: 'text/csv;charset=utf-8' })
  descargarBlob(blob, nombreArchivo)
}
