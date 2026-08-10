const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

export function formatoLargo(iso: string): string {
  const d = parseISODate(iso)
  return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`
}

export function formatoCorto(iso: string): string {
  const d = parseISODate(iso)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function sumarDias(iso: string, dias: number): string {
  const d = parseISODate(iso)
  d.setDate(d.getDate() + dias)
  return isoDeFecha(d)
}

export function isoDeFecha(d: Date): string {
  const off = d.getTimezoneOffset()
  const local = new Date(d.getTime() - off * 60000)
  return local.toISOString().slice(0, 10)
}

export function diasDesde(iso: string): number {
  const d = parseISODate(iso)
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)
  d.setHours(0, 0, 0, 0)
  return Math.round((hoy.getTime() - d.getTime()) / 86400000)
}

export function ultimosNDias(n: number): string[] {
  const out: string[] = []
  for (let i = n - 1; i >= 0; i--) out.push(sumarDias(isoDeFecha(new Date()), -i))
  return out
}

export function esHoy(iso: string): boolean {
  return iso === isoDeFecha(new Date())
}
