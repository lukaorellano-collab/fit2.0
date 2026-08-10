import { descargarBlob } from '@/services/exportImport'

const diasICS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
const pad = (n: number) => String(n).padStart(2, '0')
const localICS = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`

export function descargarRecordatorioEntrenamiento(nombre: string, diaSemana: number, hora: string) {
  const [horas, minutos] = hora.split(':').map(Number)
  const inicio = new Date(); const diferencia = (diaSemana - inicio.getDay() + 7) % 7
  inicio.setDate(inicio.getDate() + diferencia); inicio.setHours(horas, minutos, 0, 0)
  if (inicio.getTime() < Date.now()) inicio.setDate(inicio.getDate() + 7)
  const fin = new Date(inicio.getTime() + 60 * 60 * 1000)
  const uid = `${Date.now()}-${Math.random().toString(36).slice(2)}@fittrack.local`
  const contenido = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//FitTrack//ES','CALSCALE:GREGORIAN','BEGIN:VEVENT',`UID:${uid}`,`DTSTAMP:${localICS(new Date())}`,`DTSTART:${localICS(inicio)}`,`DTEND:${localICS(fin)}`,`RRULE:FREQ=WEEKLY;BYDAY=${diasICS[diaSemana]}`,`SUMMARY:${nombre.replace(/[\n,;]/g, ' ')}`,'DESCRIPTION:Recordatorio creado localmente desde FitTrack','END:VEVENT','END:VCALENDAR'].join('\r\n')
  descargarBlob(new Blob([contenido], { type: 'text/calendar;charset=utf-8' }), 'fittrack-entrenamiento.ics')
}
