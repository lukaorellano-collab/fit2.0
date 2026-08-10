import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center text-center gap-3 py-20">
      <h1 className="font-display text-2xl font-bold">Página no encontrada</h1>
      <p className="text-base-500">La sección que buscas no existe.</p>
      <Link to="/"><Button>Volver al inicio</Button></Link>
    </div>
  )
}
