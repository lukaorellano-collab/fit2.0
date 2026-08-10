import type { ReactNode } from 'react'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl bg-white dark:bg-base-800 border border-base-100 dark:border-base-700 shadow-sm p-4 ${className}`}>
      {children}
    </div>
  )
}
