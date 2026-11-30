import { createContext, useContext, useState, type ReactNode } from 'react'

const KEY = 'jobradar.demo'

const read = () => {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

const DemoContext = createContext<{ demo: boolean; setDemo: (v: boolean) => void } | null>(null)

export function DemoProvider({ children }: { children: ReactNode }) {
  const [demo, setState] = useState(read)
  const setDemo = (v: boolean) => {
    setState(v)
    try {
      localStorage.setItem(KEY, v ? '1' : '0')
    } catch {
      // localStorage niedostępny: tryb demo działa tylko w tej sesji
    }
  }
  return <DemoContext value={{ demo, setDemo }}>{children}</DemoContext>
}

export function useDemo() {
  const ctx = useContext(DemoContext)
  if (!ctx) throw new Error('useDemo poza DemoProvider')
  return ctx
}
