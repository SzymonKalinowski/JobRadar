import { BarChart3, Inbox, Radio, type LucideIcon } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { useHealth } from '../api/hooks'
import { useDemo } from '../demo/DemoContext'

const links: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'Inbox', icon: Inbox },
  { to: '/sources', label: 'Źródła', icon: Radio },
  { to: '/stats', label: 'Statystyki', icon: BarChart3 },
]

function ApiStatus() {
  const { data, isError, isPending } = useHealth()
  const [text, dot] = isPending
    ? ['Sprawdzanie API', 'bg-zinc-500']
    : isError
      ? ['API offline', 'bg-red-500']
      : data.status === 'ok' && data.db
        ? ['API online', 'bg-emerald-500']
        : ['Baza niedostępna', 'bg-amber-500']
  return (
    <span className="flex items-center gap-2 text-xs text-zinc-300" role="status">
      <span className={`size-2.5 rounded-full ${dot}`} aria-hidden="true" />
      {text}
    </span>
  )
}

function DemoToggle() {
  const { demo, setDemo } = useDemo()
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-xs text-zinc-300">
      <input
        type="checkbox"
        className="size-4 accent-sky-500"
        checked={demo}
        onChange={(e) => setDemo(e.target.checked)}
      />
      Dane demo
    </label>
  )
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2 rounded-lg px-3 text-sm font-medium ${
    isActive ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
  }`

export default function Layout() {
  return (
    <div className="min-h-dvh pb-20 md:pb-0">
      <header className="border-b border-zinc-800 bg-zinc-950">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-6">
            <span className="py-3 font-semibold tracking-tight">Job Radar</span>
            <nav aria-label="Główna" className="hidden gap-1 md:flex">
              {links.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  className={(s) => `${linkClass(s)} min-h-11`}
                >
                  <Icon size={16} aria-hidden="true" />
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <DemoToggle />
            <ApiStatus />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-5">
        <Outlet />
      </main>
      <nav
        aria-label="Główna"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-zinc-800 bg-zinc-950 md:hidden"
      >
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex min-h-16 flex-col items-center justify-center gap-1 text-xs ${
                isActive ? 'text-sky-400' : 'text-zinc-400'
              }`
            }
          >
            <Icon size={20} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
