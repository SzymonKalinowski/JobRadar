import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

type Kind = 'ok' | 'error'
interface ToastItem {
  id: number
  text: string
  kind: Kind
}

const ToastContext = createContext<((text: string, kind?: Kind) => void) | null>(null)

let nextId = 0

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])

  const push = useCallback((text: string, kind: Kind = 'ok') => {
    const id = nextId++
    setItems((prev) => [...prev, { id, text, kind }])
    setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 5000)
  }, [])

  return (
    <ToastContext value={push}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex flex-col items-center gap-2 md:bottom-6"
      >
        {items.map((t) => (
          <p
            key={t.id}
            className={`pointer-events-auto max-w-md rounded-lg border px-4 py-3 text-sm shadow-lg ${
              t.kind === 'error'
                ? 'border-red-800 bg-red-950 text-red-100'
                : 'border-zinc-700 bg-zinc-900 text-zinc-100'
            }`}
          >
            {t.text}
          </p>
        ))}
      </div>
    </ToastContext>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast poza ToastProvider')
  return ctx
}
