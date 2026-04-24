import { useEffect, useMemo, useState } from 'react'
import { onValue, ref, set } from 'firebase/database'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { database } from '../../../firebase'
import { logDayKey } from '../../logUtils'

const PIE_COLORS = ['#34d399', '#22d3ee', '#a78bfa', '#fbbf24', '#fb7185', '#4ade80']

const CHART_GRID = { stroke: 'rgba(148, 163, 184, 0.15)' }

const DESKTOP_MEDIA = '(min-width: 1280px)'

function useDesktopLayout() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(DESKTOP_MEDIA).matches : false,
  )

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_MEDIA)
    const onChange = () => setIsDesktop(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return isDesktop
}

export default function DashboardOverview() {
  const [logs, setLogs] = useState([])
  const [registeredPlates, setRegisteredPlates] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isAuthorize, setIsAuthorize] = useState(false)
  const [gateSyncLoading, setGateSyncLoading] = useState(true)
  const [gateToggling, setGateToggling] = useState(false)
  const isDesktop = useDesktopLayout()

  useEffect(() => {
    const gateRef = ref(database, 'gate/is_authorize')
    const unsubscribe = onValue(
      gateRef,
      (snapshot) => {
        const v = snapshot.val()
        setIsAuthorize(v === true || v === 'true' || v === 1)
        setGateSyncLoading(false)
      },
      (dbError) => {
        setError((prev) => prev || dbError.message || 'Failed to load gate state.')
        setGateSyncLoading(false)
      },
    )
    return () => unsubscribe()
  }, [])

  async function handleToggleGate() {
    setGateToggling(true)
    setError('')
    const next = !isAuthorize
    try {
      await set(ref(database, 'gate/is_authorize'), next)
    } catch (dbError) {
      setError(dbError.message || 'Failed to update gate state.')
    } finally {
      setGateToggling(false)
    }
  }

  useEffect(() => {
    let logsLoaded = false
    let platesLoaded = false

    const logsRef = ref(database, 'logs')
    const platesRef = ref(database, 'plateNumbers')

    const unlistenLogs = onValue(
      logsRef,
      (snapshot) => {
        const data = snapshot.val()
        const mapped = data
          ? Object.entries(data).map(([firebaseId, value]) => ({ firebaseId, ...value }))
          : []
        setLogs(mapped)
        logsLoaded = true
        if (logsLoaded && platesLoaded) setLoading(false)
      },
      (dbError) => {
        setError(dbError.message || 'Failed to load logs.')
        setLoading(false)
      },
    )

    const unlistenPlates = onValue(
      platesRef,
      (snapshot) => {
        const data = snapshot.val()
        const mapped = data
          ? Object.entries(data).map(([firebaseId, value]) => ({ firebaseId, ...value }))
          : []
        setRegisteredPlates(mapped)
        platesLoaded = true
        if (logsLoaded && platesLoaded) setLoading(false)
      },
      (dbError) => {
        setError(dbError.message || 'Failed to load registered plate numbers.')
        setLoading(false)
      },
    )

    return () => {
      unlistenLogs()
      unlistenPlates()
    }
  }, [])

  const dashboardData = useMemo(() => {
    const registeredSet = new Set(
      registeredPlates
        .map((plate) => normalizePlateNumber(plate.plateNumber))
        .filter(Boolean),
    )

    const totalLogs = logs.length
    const totalRegistered = registeredPlates.length

    let matchedEntries = 0
    for (const log of logs) {
      if (registeredSet.has(normalizePlateNumber(log.plateNumber))) {
        matchedEntries += 1
      }
    }
    const unregisteredEntries = totalLogs - matchedEntries

    const entriesByDayMap = {}
    for (const log of logs) {
      const day = logDayKey(log)
      if (!day) continue
      entriesByDayMap[day] = (entriesByDayMap[day] || 0) + 1
    }
    const entriesByDay = Object.entries(entriesByDayMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7)
      .map(([date, count]) => ({
        date: date.slice(5),
        count,
      }))

    const vehicleTypeMap = {}
    for (const log of logs) {
      const type = log.vehicleType || 'Unknown'
      vehicleTypeMap[type] = (vehicleTypeMap[type] || 0) + 1
    }
    const vehicleTypeData = Object.entries(vehicleTypeMap).map(([name, value]) => ({
      name,
      value,
    }))

    return {
      totalLogs,
      totalRegistered,
      matchedEntries,
      unregisteredEntries,
      entriesByDay,
      vehicleTypeData,
    }
  }, [logs, registeredPlates])

  const chartAxis = { stroke: '#64748b', fontSize: isDesktop ? 12 : 11 }
  const chartHeight = isDesktop ? 380 : 300
  const barMaxSize = isDesktop ? 56 : 48
  const yAxisWidth = isDesktop ? 44 : 36
  const pieInner = isDesktop ? 72 : 58
  const pieOuter = isDesktop ? 108 : 88

  const tooltipStyle = {
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    border: '1px solid rgba(148, 163, 184, 0.2)',
    borderRadius: '10px',
    color: '#f1f5f9',
    fontSize: isDesktop ? '13px' : '12px',
  }

  return (
    <div className="dashboard">
      <div className="dashboard-bg" aria-hidden />

      <header className="dashboard-hero">
        <div className="dashboard-hero-main">
          <div className="dashboard-hero-top">
            <span className="dashboard-eyebrow">Operations</span>
          </div>
          <h1 className="dashboard-title">Dashboard</h1>
          <p className="dashboard-lede">
            Real-time gate activity, registered fleet, and access insights—pulled from your logs and
            plate registry.
          </p>
        </div>
        <div className="dashboard-hero-aside">
       
          <button
            type="button"
            className={
              isAuthorize
                ? 'dashboard-gate-btn dashboard-gate-btn--open'
                : 'dashboard-gate-btn dashboard-gate-btn--closed'
            }
            onClick={handleToggleGate}
            disabled={gateSyncLoading || gateToggling}
            aria-pressed={isAuthorize}
            aria-label={
              gateSyncLoading
                ? 'Loading gate state'
                : isAuthorize
                  ? 'Gate is open. Click to close.'
                  : 'Gate is closed. Click to open.'
            }
          >
            <span className="dashboard-gate-btn-indicator" aria-hidden />
            <span className="dashboard-gate-btn-text">
              <span className="dashboard-gate-btn-label">Gate</span>
              <span className="dashboard-gate-btn-state">
                {gateSyncLoading ? '…' : isAuthorize ? 'Open' : 'Closed'}
              </span>
            </span>
          </button>
        </div>
      </header>

      {error && <p className="status-error dashboard-error">{error}</p>}

      <div className="dashboard-kpi-grid">
        <StatCard
          accent="emerald"
          label="Total log entries"
          hint="All vehicle events"
          value={dashboardData.totalLogs}
          loading={loading}
          icon={<IconClipboard />}
        />
        <StatCard
          accent="cyan"
          label="Registered plates"
          hint="Authorized fleet"
          value={dashboardData.totalRegistered}
          loading={loading}
          icon={<IconShield />}
        />
        <StatCard
          accent="violet"
          label="Authorized entries"
          hint="Matched to registry"
          value={dashboardData.matchedEntries}
          loading={loading}
          icon={<IconCheck />}
        />
        <StatCard
          accent="amber"
          label="Unregistered entries"
          hint="Needs review"
          value={dashboardData.unregisteredEntries}
          loading={loading}
          icon={<IconAlert />}
        />
      </div>

      <div className="dashboard-charts">
        <section className="dashboard-chart-card">
          <div className="dashboard-chart-head">
            <div>
              <h2 className="dashboard-chart-title">Entry volume</h2>
              <p className="dashboard-chart-desc">Last 7 days of gate activity</p>
            </div>
          </div>
          <div className="dashboard-chart-body">
            {loading ? (
              <p className="dashboard-chart-empty">Loading chart…</p>
            ) : dashboardData.entriesByDay.length === 0 ? (
              <p className="dashboard-chart-empty">No daily data yet. Logs will appear here.</p>
            ) : (
              <ResponsiveContainer width="100%" height={chartHeight}>
                <BarChart
                  data={dashboardData.entriesByDay}
                  margin={
                    isDesktop
                      ? { top: 16, right: 20, left: 4, bottom: 8 }
                      : { top: 8, right: 8, left: -8, bottom: 0 }
                  }
                >
                  <defs>
                    <linearGradient id="barFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#34d399" stopOpacity={1} />
                      <stop offset="100%" stopColor="#059669" stopOpacity={0.85} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID.stroke} vertical={false} />
                  <XAxis dataKey="date" tick={chartAxis} axisLine={{ stroke: chartAxis.stroke }} tickLine={false} />
                  <YAxis
                    allowDecimals={false}
                    tick={chartAxis}
                    axisLine={false}
                    tickLine={false}
                    width={yAxisWidth}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: isDesktop ? '13px' : '12px', color: '#94a3b8' }} />
                  <Bar
                    dataKey="count"
                    name="Entries"
                    fill="url(#barFill)"
                    radius={[8, 8, 4, 4]}
                    maxBarSize={barMaxSize}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="dashboard-chart-card">
          <div className="dashboard-chart-head">
            <div>
              <h2 className="dashboard-chart-title">Vehicle mix</h2>
              <p className="dashboard-chart-desc">Distribution by type from logs</p>
            </div>
          </div>
          <div className="dashboard-chart-body dashboard-chart-body--pie">
            {loading ? (
              <p className="dashboard-chart-empty">Loading chart…</p>
            ) : dashboardData.vehicleTypeData.length === 0 ? (
              <p className="dashboard-chart-empty">No vehicle types yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height={chartHeight}>
                <PieChart>
                  <Pie
                    data={dashboardData.vehicleTypeData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={pieInner}
                    outerRadius={pieOuter}
                    paddingAngle={2}
                    stroke="rgba(15, 23, 42, 0.6)"
                    strokeWidth={2}
                  >
                    {dashboardData.vehicleTypeData.map((item, index) => (
                      <Cell key={item.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend
                    layout="horizontal"
                    verticalAlign="bottom"
                    wrapperStyle={{
                      fontSize: isDesktop ? '13px' : '12px',
                      color: '#94a3b8',
                      paddingTop: '8px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

function StatCard({ accent, label, hint, value, loading, icon }) {
  return (
    <article className={`dashboard-kpi dashboard-kpi--${accent}`}>
      <div className="dashboard-kpi-inner">
        <div className="dashboard-kpi-icon" aria-hidden>
          {icon}
        </div>
        <div className="dashboard-kpi-copy">
          <p className="dashboard-kpi-label">{label}</p>
          <p className="dashboard-kpi-hint">{hint}</p>
        </div>
        <p className="dashboard-kpi-value">{loading ? '—' : value}</p>
      </div>
    </article>
  )
}

function IconClipboard() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
      <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
    </svg>
  )
}

function IconShield() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  )
}

function IconCheck() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
      <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconAlert() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
      <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      <path d="M12 9v4M12 17h.01" />
    </svg>
  )
}

function normalizePlateNumber(value) {
  return (value || '').trim().toUpperCase()
}

