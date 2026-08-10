import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'

interface CampoProps {
  etiqueta: string
  error?: string
  ayuda?: string
  children: ReactNode
  id: string
}

export function Campo({ etiqueta, error, ayuda, children, id }: CampoProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-base-700 dark:text-base-200">{etiqueta}</label>
      {children}
      {ayuda && !error && <span className="text-xs text-base-400">{ayuda}</span>}
      {error && <span className="text-xs text-red-600" role="alert">{error}</span>}
    </div>
  )
}

const estiloBase =
  'w-full rounded-xl border border-base-200 dark:border-base-600 bg-white dark:bg-base-900 px-3.5 py-2.5 text-base-900 dark:text-base-50 text-sm placeholder:text-base-400 focus:outline-none focus:ring-2 focus:ring-accent-500 focus:border-transparent'

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={estiloBase} {...props} />
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${estiloBase} min-h-[80px] resize-y`} {...props} />
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={estiloBase} {...props} />
}
