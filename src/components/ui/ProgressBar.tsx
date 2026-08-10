export function ProgressBar({
  valor,
  objetivo,
  color = 'bg-accent-500',
  etiqueta
}: {
  valor: number
  objetivo: number
  color?: string
  etiqueta?: string
}) {
  const pct = objetivo > 0 ? Math.min(100, Math.round((valor / objetivo) * 100)) : 0
  return (
    <div>
      {etiqueta && (
        <div className="flex justify-between text-xs text-base-500 dark:text-base-300 mb-1">
          <span>{etiqueta}</span>
          <span>{Math.round(valor)} / {Math.round(objetivo)}</span>
        </div>
      )}
      <div className="h-2.5 rounded-full bg-base-100 dark:bg-base-700 overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
