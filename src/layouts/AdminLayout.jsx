import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { clearAdminSession } from '../auth'

const navLinkClass = ({ isActive }) =>
  [
    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition',
    isActive
      ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
      : 'text-slate-400 hover:bg-white/5 hover:text-slate-200',
  ].join(' ')

const navItems = [
  { to: '/admin/overview', label: 'Dashboard Overview' },
  { to: '/admin/monitoring', label: 'Monitoring' },
  { to: '/admin/logs', label: 'Data Logs' },
  { to: '/admin/reports', label: 'Generate Reports' },
  { to: '/admin/register', label: 'Register Plate Number' },
  { to: '/admin/settings', label: 'Settings' },
]

export default function AdminLayout() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      <aside className="flex w-64 shrink-0 flex-col border-r border-white/10 bg-slate-900/40">
        <div className="border-b border-white/10 px-4 py-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Admin
          </p>
          <p className="mt-0.5 text-sm font-semibold text-white">
            Gate System
          </p>
        </div>
        <nav className="flex flex-1 flex-col gap-0.5 p-3" aria-label="Admin">
          {navItems.map(({ to, label }) => (
            <NavLink key={to} to={to} className={navLinkClass}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={() => {
              clearAdminSession()
              navigate('/', { replace: true })
            }}
            className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-slate-200"
          >
            Sign out
          </button>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <main className="flex flex-1 flex-col p-6 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
