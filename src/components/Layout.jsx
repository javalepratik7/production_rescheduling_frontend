import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, FolderKanban, Cpu, Settings2,
  CalendarDays, AlertTriangle, FlaskConical, Factory,
} from 'lucide-react'

const nav = [
  { to: '/',            icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/projects',    icon: FolderKanban,    label: 'Projects' },
  { to: '/machines',    icon: Cpu,             label: 'Machines' },
  { to: '/operations',  icon: Settings2,       label: 'Operations' },
  { to: '/schedule',    icon: CalendarDays,    label: 'Schedule' },
  { to: '/disruptions', icon: AlertTriangle,   label: 'Disruptions' },
  { to: '/simulate',    icon: FlaskConical,    label: 'Simulate' },
]

export default function Layout({ children }) {
  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      {/* Sidebar */}
      <aside className="w-60 flex-shrink-0 bg-slate-900 flex flex-col">
        {/* Logo */}
        <div className="px-5 py-5 border-b border-slate-700/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center">
              <Factory className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-white font-bold text-sm leading-tight">Production</p>
              <p className="text-blue-400 text-xs">Rescheduling ERP</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {nav.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                }`
              }
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="px-4 py-4 border-t border-slate-700/60">
          <p className="text-xs text-slate-500">Backend: localhost:3000</p>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        <div className="p-6 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  )
}
