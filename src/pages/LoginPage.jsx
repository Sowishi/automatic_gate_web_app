import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  isAdminAuthenticated,
  saveAdminSession,
  validateAdminCredentials,
} from '../auth'

const PROJECT_DESCRIPTION = `Our project is an Automated Gate System powered by a Raspberry Pi and an ANPR (Automatic Number Plate Recognition) camera. The system automatically detects and reads the license plate of incoming vehicles. If the plate number is registered in the database, the gate will automatically open without the need for manual intervention. This enhances security, efficiency, and convenience in controlling vehicle access.`

export default function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (isAdminAuthenticated()) {
      navigate('/admin/overview', { replace: true })
    }
  }, [navigate])

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    if (!validateAdminCredentials(email, password)) {
      setError('Invalid email or password.')
      return
    }

    saveAdminSession()
    navigate('/admin/overview', { replace: true })
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col lg:flex-row">
      <section className="relative flex flex-1 flex-col justify-center px-8 py-14 lg:px-14 xl:px-20 lg:max-w-xl xl:max-w-2xl border-b border-white/5 lg:border-b-0 lg:border-r">
        <div
          className="pointer-events-none absolute inset-0 opacity-40 lg:opacity-100"
          aria-hidden
        >
          <div className="absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-emerald-500/25 blur-[100px]" />
          <div className="absolute right-0 bottom-0 h-96 w-96 rounded-full bg-cyan-500/15 blur-[120px]" />
        </div>

        <div className="relative z-10 space-y-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-medium tracking-wide text-emerald-300">
              ANPR
            </span>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium tracking-wide text-slate-300">
              Raspberry Pi
            </span>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium tracking-wide text-slate-300">
              Vehicle access
            </span>
          </div>

          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl xl:text-[2.25rem] leading-tight">
              Automated Gate System
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-400 sm:text-lg">
              {PROJECT_DESCRIPTION}
            </p>
          </div>

          <p className="text-sm text-slate-500">
            Sign in to manage registrations, view access logs, and configure
            your gate.
          </p>
        </div>
      </section>

      <section className="flex flex-1 items-center justify-center px-6 py-12 sm:px-10">
        <div className="relative w-full max-w-md">
          <div
            className="absolute -inset-1 rounded-2xl bg-gradient-to-br from-emerald-500/20 via-transparent to-cyan-500/15 blur-xl"
            aria-hidden
          />
          <div className="relative rounded-2xl border border-white/10 bg-slate-900/80 p-8 shadow-2xl shadow-black/50 backdrop-blur-md sm:p-10">
            <div className="mb-8">
              <h2 className="text-xl font-semibold text-white">Sign in</h2>
              <p className="mt-1 text-sm text-slate-400">
                Use your operator credentials to continue.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                  {error}
                </p>
              )}
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-sm font-medium text-slate-300"
                >
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full rounded-lg border border-white/10 bg-slate-950/60 px-4 py-2.5 text-slate-100 outline-none ring-emerald-500/0 transition placeholder:text-slate-600 focus:border-emerald-500/40 focus:ring-2 focus:ring-emerald-500/30"
                  placeholder="you@organization.com"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="password"
                    className="text-sm font-medium text-slate-300"
                  >
                    Password
                  </label>
                 
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full rounded-lg border border-white/10 bg-slate-950/60 px-4 py-2.5 text-slate-100 outline-none ring-emerald-500/0 transition placeholder:text-slate-600 focus:border-emerald-500/40 focus:ring-2 focus:ring-emerald-500/30"
                  placeholder="••••••••"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-900/30 transition hover:bg-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
              >
                Sign in
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  )
}
