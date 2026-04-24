import { useEffect, useState } from 'react'
import { onValue, push, ref } from 'firebase/database'
import { database } from '../../../firebase'
import {
  formatLogTableDate,
  formatLogTableTime,
  getLogTimeMs,
} from '../../logUtils'

const ROWS_PER_PAGE = 10
const DESKTOP_MEDIA = '(min-width: 1280px)'

const vehicleTypeColors = {
  Sedan: { bg: '#E6F1FB', text: '#0C447C', dot: '#378ADD' },
  SUV: { bg: '#E1F5EE', text: '#085041', dot: '#1D9E75' },
  Motorcycle: { bg: '#FAEEDA', text: '#633806', dot: '#BA7517' },
  Van: { bg: '#EEEDFE', text: '#3C3489', dot: '#7F77DD' },
  Truck: { bg: '#FAECE7', text: '#712B13', dot: '#D85A30' },
}

function StatusBadge({ status }) {
  const s = (status || '').toLowerCase()
  const authorized = s === 'authorized'
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        fontSize: 11,
        fontWeight: 600,
        padding: '3px 10px',
        borderRadius: 999,
        letterSpacing: '0.04em',
        textTransform: 'uppercase',
        background: authorized ? 'rgba(29, 158, 117, 0.15)' : 'rgba(120, 120, 120, 0.15)',
        color: authorized ? '#0d5c3d' : 'var(--color-text-secondary)',
        border: `0.5px solid ${authorized ? 'rgba(29, 158, 117, 0.35)' : 'var(--color-border-tertiary)'}`,
      }}
    >
      {status || '—'}
    </span>
  )
}

function VehicleBadge({ type }) {
  const colors = vehicleTypeColors[type] || { bg: '#F1EFE8', text: '#444441', dot: '#888780' }
  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 5,
      background: colors.bg,
      color: colors.text,
      fontSize: 12,
      fontWeight: 500,
      padding: '3px 9px',
      borderRadius: 20,
      letterSpacing: '0.02em',
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: colors.dot, flexShrink: 0 }} />
      {type}
    </span>
  )
}

function StatCard({ label, value, accent }) {
  return (
    <div style={{
      background: 'var(--color-background-secondary)',
      borderRadius: 'var(--border-radius-md)',
      padding: '14px 18px',
      display: 'flex',
      flexDirection: 'column',
      gap: 4,
      borderTop: `3px solid ${accent}`,
    }}>
      <span style={{ fontSize: 12, color: 'var(--color-text-secondary)', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 500 }}>
        {label}
      </span>
      <span style={{ fontSize: 24, fontWeight: 600, color: 'var(--color-text-primary)', letterSpacing: '-0.02em' }}>
        {value}
      </span>
    </div>
  )
}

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

export default function DataLogs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [sortOrder, setSortOrder] = useState('latest')
  const [searchTerm, setSearchTerm] = useState('')
  const isDesktop = useDesktopLayout()

  useEffect(() => {
    const logsRef = ref(database, 'logs')
    const unsubscribe = onValue(
      logsRef,
      (snapshot) => {
        const data = snapshot.val()
        if (!data) { setLogs([]); setLoading(false); return }
        const mapped = Object.entries(data).map(([firebaseId, value]) => ({ firebaseId, ...value }))
        setLogs(mapped)
        setLoading(false)
      },
      (dbError) => { setError(dbError.message || 'Failed to fetch logs.'); setLoading(false) }
    )
    return () => unsubscribe()
  }, [])

  useEffect(() => { setCurrentPage(1) }, [sortOrder, searchTerm])

  async function handleGenerateSampleData() {
    setGenerating(true)
    setError('')
    const base = Date.now()
    const sampleLogs = [
      {
        id: 'LOG-001',
        ownerName: 'Kurt Lawrence',
        plateNumber: 'GAQ9876',
        status: 'authorized',
        vehicleType: 'Van',
        timestamp: base - 3 * 60 * 60 * 1000,
      },
      {
        id: 'LOG-002',
        ownerName: 'Alex Rivera',
        plateNumber: 'ABC-1234',
        status: 'authorized',
        vehicleType: 'Sedan',
        timestamp: base - 26 * 60 * 60 * 1000,
      },
      {
        id: 'LOG-003',
        ownerName: '—',
        plateNumber: 'JLM-9021',
        status: 'unauthorized',
        vehicleType: 'Motorcycle',
        timestamp: base - 50 * 60 * 60 * 1000,
      },
      {
        id: 'LOG-004',
        ownerName: 'Morgan Lee',
        plateNumber: 'QWE-7410',
        status: 'authorized',
        vehicleType: 'SUV',
        timestamp: base - 74 * 60 * 60 * 1000,
      },
    ]
    try {
      await Promise.all(
        sampleLogs.map((log) => push(ref(database, 'logs'), { ...log })),
      )
    } catch (dbError) {
      setError(dbError.message || 'Failed to generate sample logs.')
    } finally {
      setGenerating(false)
    }
  }

  const filteredLogs = logs.filter((log) => {
    const keyword = searchTerm.trim().toLowerCase()
    if (!keyword) return true
    const dateStr = formatLogTableDate(log)
    const timeStr = formatLogTableTime(log)
    return (
      (log.id || '').toLowerCase().includes(keyword) ||
      (log.plateNumber || '').toLowerCase().includes(keyword) ||
      (log.vehicleType || '').toLowerCase().includes(keyword) ||
      (log.ownerName || '').toLowerCase().includes(keyword) ||
      (log.status || '').toLowerCase().includes(keyword) ||
      (log.entryDate || '').toLowerCase().includes(keyword) ||
      (log.entryTime || '').toLowerCase().includes(keyword) ||
      String(log.timestamp || '').includes(keyword) ||
      dateStr.toLowerCase().includes(keyword) ||
      timeStr.toLowerCase().includes(keyword)
    )
  })

  const sortedLogs = [...filteredLogs].sort((a, b) => {
    const aTime = getLogTimeMs(a)
    const bTime = getLogTimeMs(b)
    return sortOrder === 'latest' ? bTime - aTime : aTime - bTime
  })

  const totalPages = Math.max(1, Math.ceil(sortedLogs.length / ROWS_PER_PAGE))
  const pageStart = (currentPage - 1) * ROWS_PER_PAGE
  const paginatedLogs = sortedLogs.slice(pageStart, pageStart + ROWS_PER_PAGE)

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages)
  }, [currentPage, totalPages])

  const vehicleCounts = logs.reduce((acc, log) => {
    acc[log.vehicleType] = (acc[log.vehicleType] || 0) + 1
    return acc
  }, {})
  const mostCommon = Object.entries(vehicleCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—'

  const styles = {
    container: {
      fontFamily: 'var(--font-sans)',
      padding: isDesktop ? '2.25rem 2.5rem' : '1.1rem',
      maxWidth: isDesktop ? '100%' : 960,
      margin: '0 auto',
    },
    header: {
      marginBottom: isDesktop ? '2rem' : '1.25rem',
    },
    eyebrow: {
      fontSize: 11,
      fontWeight: 600,
      letterSpacing: '0.12em',
      textTransform: 'uppercase',
      color: '#378ADD',
      marginBottom: 6,
    },
    title: {
      fontSize: isDesktop ? 32 : 26,
      fontWeight: 700,
      letterSpacing: '-0.02em',
      color: 'var(--color-text-primary)',
      margin: 0,
      lineHeight: 1.2,
    },
    subtitle: {
      fontSize: isDesktop ? 15 : 14,
      color: 'var(--color-text-secondary)',
      marginTop: 6,
    },
    statsRow: {
      display: 'grid',
      gridTemplateColumns: isDesktop ? 'repeat(3, minmax(0, 1fr))' : '1fr',
      gap: isDesktop ? 14 : 10,
      marginBottom: '1.5rem',
    },
    toolbar: {
      display: 'flex',
      alignItems: 'center',
      gap: isDesktop ? 12 : 10,
      marginBottom: '1.25rem',
      flexWrap: 'wrap',
    },
    searchInput: {
      flex: 1,
      minWidth: isDesktop ? 320 : 200,
      height: isDesktop ? 40 : 38,
      padding: '0 14px 0 36px',
      borderRadius: 'var(--border-radius-md)',
      border: '0.5px solid var(--color-border-secondary)',
      background: 'var(--color-background-primary)',
      fontSize: isDesktop ? 14 : 13,
      color: 'var(--color-text-primary)',
      outline: 'none',
    },
    searchWrap: {
      position: 'relative',
      flex: 1,
      minWidth: isDesktop ? 320 : 200,
    },
    searchIcon: {
      position: 'absolute',
      left: 12,
      top: '50%',
      transform: 'translateY(-50%)',
      color: 'var(--color-text-tertiary)',
      pointerEvents: 'none',
      fontSize: 14,
    },
    sortBtn: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      height: isDesktop ? 40 : 38,
      padding: '0 14px',
      border: '0.5px solid var(--color-border-secondary)',
      borderRadius: 'var(--border-radius-md)',
      background: 'var(--color-background-primary)',
      color: 'var(--color-text-secondary)',
      fontSize: isDesktop ? 13 : 12,
      fontWeight: 500,
      cursor: 'pointer',
      whiteSpace: 'nowrap',
    },
    generateBtn: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      height: isDesktop ? 40 : 38,
      padding: isDesktop ? '0 18px' : '0 16px',
      borderRadius: 'var(--border-radius-md)',
      border: 'none',
      background: '#185FA5',
      color: '#fff',
      fontSize: isDesktop ? 13 : 12,
      fontWeight: 600,
      cursor: 'pointer',
      whiteSpace: 'nowrap',
      letterSpacing: '0.01em',
    },
    tableCard: {
      background: 'var(--color-background-primary)',
      border: '0.5px solid var(--color-border-tertiary)',
      borderRadius: 'var(--border-radius-lg)',
      overflow: 'hidden',
      boxShadow: isDesktop ? '0 18px 38px rgba(15, 23, 42, 0.08)' : 'none',
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse',
      minWidth: isDesktop ? 1120 : 800,
      fontSize: isDesktop ? 14 : 13,
    },
    th: {
      padding: isDesktop ? '12px 18px' : '11px 16px',
      textAlign: 'left',
      fontSize: isDesktop ? 11 : 10,
      fontWeight: 600,
      letterSpacing: '0.08em',
      textTransform: 'uppercase',
      color: 'var(--color-text-secondary)',
      background: 'var(--color-background-secondary)',
      borderBottom: '0.5px solid var(--color-border-tertiary)',
      whiteSpace: 'nowrap',
    },
    td: {
      padding: isDesktop ? '14px 18px' : '13px 16px',
      borderBottom: '0.5px solid var(--color-border-tertiary)',
      color: 'var(--color-text-primary)',
      verticalAlign: 'middle',
    },
    tdMuted: {
      padding: isDesktop ? '14px 18px' : '13px 16px',
      borderBottom: '0.5px solid var(--color-border-tertiary)',
      color: 'var(--color-text-secondary)',
      verticalAlign: 'middle',
      fontVariantNumeric: 'tabular-nums',
    },
    emptyRow: {
      textAlign: 'center',
      padding: '3rem 1rem',
      color: 'var(--color-text-tertiary)',
      fontSize: 14,
    },
    logIdPill: {
      fontFamily: 'var(--font-mono)',
      fontSize: 11,
      fontWeight: 600,
      color: '#185FA5',
      background: '#E6F1FB',
      padding: '3px 8px',
      borderRadius: 6,
      letterSpacing: '0.04em',
    },
    platePill: {
      fontFamily: 'var(--font-mono)',
      fontSize: 12,
      fontWeight: 600,
      color: 'var(--color-text-primary)',
      letterSpacing: '0.08em',
    },
    pagination: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: isDesktop ? '14px 18px' : '12px 16px',
      borderTop: '0.5px solid var(--color-border-tertiary)',
    },
    pageInfo: {
      fontSize: 13,
      color: 'var(--color-text-secondary)',
    },
    pageActions: {
      display: 'flex',
      gap: 6,
    },
    pageBtn: {
      height: 32,
      padding: '0 14px',
      border: '0.5px solid var(--color-border-secondary)',
      borderRadius: 'var(--border-radius-md)',
      background: 'var(--color-background-primary)',
      color: 'var(--color-text-primary)',
      fontSize: 13,
      fontWeight: 500,
      cursor: 'pointer',
    },
    errorMsg: {
      marginBottom: 12,
      padding: '10px 14px',
      background: '#FCEBEB',
      color: '#791F1F',
      borderRadius: 'var(--border-radius-md)',
      fontSize: 13,
      border: '0.5px solid #F09595',
    },
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <p style={styles.eyebrow}>Live Monitoring</p>
        <h1 style={styles.title}>Vehicle Entry Logs</h1>
        <p style={styles.subtitle}>Real-time record of all vehicle entries and access events</p>
      </div>

      <div style={styles.statsRow}>
        <StatCard label="Total Entries" value={logs.length} accent="#378ADD" />
        <StatCard label="Filtered Results" value={filteredLogs.length} accent="#1D9E75" />
        <StatCard label="Top Vehicle" value={mostCommon} accent="#7F77DD" />
      </div>

      <div style={styles.toolbar}>
        <div style={styles.searchWrap}>
          <span style={styles.searchIcon}>⌕</span>
          <input
            type="search"
            style={styles.searchInput}
            placeholder="Search ID, plate, owner, status, time..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button
          style={styles.sortBtn}
          type="button"
          onClick={() => setSortOrder((prev) => (prev === 'latest' ? 'oldest' : 'latest'))}
        >
          {sortOrder === 'latest' ? '↓ Latest first' : '↑ Oldest first'}
        </button>
 
      </div>

      {error && <div style={styles.errorMsg}>⚠ {error}</div>}

      <div style={styles.tableCard}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Log ID</th>
              <th style={styles.th}>Plate</th>
              <th style={styles.th}>Owner</th>
              <th style={styles.th}>Vehicle Type</th>
              <th style={styles.th}>Status</th>
              <th style={styles.th}>Date</th>
              <th style={styles.th}>Time</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={7} style={styles.emptyRow}>
                  Loading entries…
                </td>
              </tr>
            )}
            {!loading && sortedLogs.length === 0 && (
              <tr>
                <td colSpan={7} style={styles.emptyRow}>
                  {searchTerm ? 'No logs match your search.' : 'No entries yet — add sample data to try the table.'}
                </td>
              </tr>
            )}
            {paginatedLogs.map((log, i) => (
              <tr
                key={log.firebaseId}
                style={{ background: i % 2 === 0 ? 'transparent' : 'var(--color-background-secondary)' }}
              >
                <td style={styles.td}>
                  <span style={styles.logIdPill}>{log.id || '—'}</span>
                </td>
                <td style={styles.td}>
                  <span style={styles.platePill}>{log.plateNumber || '—'}</span>
                </td>
                <td style={styles.td}>{log.ownerName || '—'}</td>
                <td style={styles.td}>
                  {log.vehicleType ? <VehicleBadge type={log.vehicleType} /> : '—'}
                </td>
                <td style={styles.td}>
                  <StatusBadge status={log.status} />
                </td>
                <td style={styles.tdMuted}>{formatLogTableDate(log)}</td>
                <td style={styles.tdMuted}>{formatLogTableTime(log)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && sortedLogs.length > 0 && (
          <div style={styles.pagination}>
            <span style={styles.pageInfo}>
              Showing {pageStart + 1}–{Math.min(pageStart + ROWS_PER_PAGE, sortedLogs.length)} of {sortedLogs.length}
            </span>
            <div style={styles.pageActions}>
              <button
                type="button"
                style={{ ...styles.pageBtn, opacity: currentPage === 1 ? 0.4 : 1, cursor: currentPage === 1 ? 'default' : 'pointer' }}
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((prev) => prev - 1)}
              >
                ← Prev
              </button>
              <button
                type="button"
                style={{ ...styles.pageBtn, opacity: currentPage === totalPages ? 0.4 : 1, cursor: currentPage === totalPages ? 'default' : 'pointer' }}
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((prev) => prev + 1)}
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}