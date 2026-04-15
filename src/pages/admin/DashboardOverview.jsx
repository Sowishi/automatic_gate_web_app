import { useEffect, useMemo, useState } from 'react'
import { onValue, ref } from 'firebase/database'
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

const PIE_COLORS = ['#16a34a', '#22c55e', '#15803d', '#4ade80', '#86efac']

export default function DashboardOverview() {
  const [logs, setLogs] = useState([])
  const [registeredPlates, setRegisteredPlates] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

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
      const day = extractDateFromLog(log)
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

  return (
    <section className="panel">
      <h2 className="panel-title">Dashboard Overview</h2>
      <p className="panel-subtitle">
        Real-time summary from Data Logs, Registered Plates, and report-ready metrics.
      </p>

      {error && <p className="status-error">{error}</p>}

      <div className="overview-stats-grid">
        <article className="overview-stat-card">
          <p className="overview-stat-label">Total Log Entries</p>
          <p className="overview-stat-value">{loading ? '-' : dashboardData.totalLogs}</p>
        </article>
        <article className="overview-stat-card">
          <p className="overview-stat-label">Registered Plates</p>
          <p className="overview-stat-value">{loading ? '-' : dashboardData.totalRegistered}</p>
        </article>
        <article className="overview-stat-card">
          <p className="overview-stat-label">Authorized Entries</p>
          <p className="overview-stat-value">{loading ? '-' : dashboardData.matchedEntries}</p>
        </article>
        <article className="overview-stat-card">
          <p className="overview-stat-label">Unregistered Entries</p>
          <p className="overview-stat-value">{loading ? '-' : dashboardData.unregisteredEntries}</p>
        </article>
      </div>

      <div className="overview-charts-grid">
        <div className="panel">
          <h3 className="panel-title">Entries (Last 7 Days)</h3>
          <div className="chart-wrap">
            {loading ? (
              <p className="panel-subtitle">Loading chart data...</p>
            ) : dashboardData.entriesByDay.length === 0 ? (
              <p className="panel-subtitle">No daily entry data yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={dashboardData.entriesByDay}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="count" name="Entries" fill="#16a34a" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="panel">
          <h3 className="panel-title">Vehicle Type Distribution</h3>
          <div className="chart-wrap">
            {loading ? (
              <p className="panel-subtitle">Loading chart data...</p>
            ) : dashboardData.vehicleTypeData.length === 0 ? (
              <p className="panel-subtitle">No vehicle type data yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={dashboardData.vehicleTypeData}
                    dataKey="value"
                    nameKey="name"
                    outerRadius={100}
                    label
                  >
                    {dashboardData.vehicleTypeData.map((item, index) => (
                      <Cell key={item.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function normalizePlateNumber(value) {
  return (value || '').trim().toUpperCase()
}

function extractDateFromLog(log) {
  if (log.entryDate) return log.entryDate
  if (log.createdAt) return new Date(log.createdAt).toISOString().slice(0, 10)
  return ''
}
