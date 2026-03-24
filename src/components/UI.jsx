export function Spinner({ className = '' }) {
  return (
    <div className={`animate-spin rounded-full border-2 border-slate-200 border-t-blue-600 w-6 h-6 ${className}`} />
  )
}

export function PageLoader() {
  return (
    <div className="flex items-center justify-center h-48">
      <Spinner className="w-8 h-8" />
    </div>
  )
}

export function ErrorMsg({ message }) {
  return (
    <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">
      ⚠ {message}
    </div>
  )
}

export function EmptyState({ message = 'No data found.' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-slate-400">
      <span className="text-4xl mb-3">📭</span>
      <p className="text-sm">{message}</p>
    </div>
  )
}
