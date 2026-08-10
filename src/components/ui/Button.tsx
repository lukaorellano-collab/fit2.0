import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variante = 'primario' | 'secundario' | 'peligro' | 'fantasma'
type Tamano = 'md' | 'lg' | 'sm'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  variante?: Variante
  tamano?: Tamano
}

const variantes: Record<Variante, string> = {
  primario: 'bg-accent-600 hover:bg-accent-700 text-white',
  secundario: 'bg-base-100 hover:bg-base-200 dark:bg-base-700 dark:hover:bg-base-600 text-base-800 dark:text-base-100',
  peligro: 'bg-red-600 hover:bg-red-700 text-white',
  fantasma: 'bg-transparent hover:bg-base-100 dark:hover:bg-base-800 text-base-700 dark:text-base-200'
}

const tamanos: Record<Tamano, string> = {
  sm: 'px-3 py-2 text-sm',
  md: 'px-4 py-3 text-sm',
  lg: 'px-5 py-4 text-base'
}

export function Button({ children, variante = 'primario', tamano = 'md', className = '', ...rest }: Props) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-500 focus-visible:outline-offset-2 ${variantes[variante]} ${tamanos[tamano]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}
