import { useEffect, useState } from 'react'
import { onValue, push, ref } from 'firebase/database'
import { database } from '../../../firebase'

const ROWS_PER_PAGE = 10

export default function DataLogs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [sortOrder, setSortOrder] = useState('latest')
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    const logsRef = ref(database, 'logs')

    const unsubscribe = onValue(
      logsRef,
      (snapshot) => {
        const data = snapshot.val()

        if (!data) {
          setLogs([])
          setLoading(false)
          return
        }

        const mapped = Object.entries(data).map(([firebaseId, value]) => ({
          firebaseId,
          ...value,
        }))

        setLogs(mapped)
        setLoading(false)
      },
      (dbError) => {
        setError(dbError.message || 'Failed to fetch logs from database.')
        setLoading(false)
      },
    )

    return () => unsubscribe()
  }, [])

  useEffect(() => {
    setCurrentPage(1)
  }, [sortOrder, searchTerm])

  async function handleGenerateSampleData() {
    setGenerating(true)
    setError('')

    const sampleLogs = [
      { id: 'LOG-001', plateNumber: 'ABC-1234', vehicleType: 'Sedan', entryDate: '2026-04-15', entryTime: '07:42 AM' },
      { id: 'LOG-002', plateNumber: 'XYZ-5678', vehicleType: 'SUV', entryDate: '2026-04-15', entryTime: '08:05 AM' },
      { id: 'LOG-003', plateNumber: 'JLM-9021', vehicleType: 'Motorcycle', entryDate: '2026-04-15', entryTime: '08:26 AM' },
      { id: 'LOG-004', plateNumber: 'QWE-7410', vehicleType: 'Van', entryDate: '2026-04-15', entryTime: '09:14 AM' },
    ]

    try {
      await Promise.all(
        sampleLogs.map((log) =>
          push(ref(database, 'logs'), {
            ...log,
            createdAt: new Date().toISOString(),
          }),
        ),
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

    return (
      (log.id || '').toLowerCase().includes(keyword) ||
      (log.plateNumber || '').toLowerCase().includes(keyword) ||
      (log.vehicleType || '').toLowerCase().includes(keyword) ||
      (log.entryDate || '').toLowerCase().includes(keyword) ||
      (log.entryTime || '').toLowerCase().includes(keyword)
    )
  })

  const sortedLogs = [...filteredLogs].sort((a, b) => {
    const aTime = new Date(a.createdAt || 0).getTime()
    const bTime = new Date(b.createdAt || 0).getTime()
    return sortOrder === 'latest' ? bTime - aTime : aTime - bTime
  })
  const totalPages = Math.max(1, Math.ceil(sortedLogs.length / ROWS_PER_PAGE))
  const pageStart = (currentPage - 1) * ROWS_PER_PAGE
  const paginatedLogs = sortedLogs.slice(pageStart, pageStart + ROWS_PER_PAGE)

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, totalPages])

  return (
    <section className="panel">
      <h2 className="panel-title">Vehicle Entry Data Logs</h2>
      <p className="panel-subtitle">
        Fetching data directly from
        {' '}
        <code>/logs</code>
        {' '}
        in Firebase Realtime Database.
      </p>

      <div className="toolbar">
        <button className="button-primary" type="button" onClick={handleGenerateSampleData} disabled={generating}>
          {generating ? 'Generating...' : 'Generate Sample Data'}
        </button>
      </div>

      <div className="sort-toolbar mt-5">
        <input
          type="search"
          className="form-input search-input"
          placeholder="Search log, plate, type, date, time..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />
        <button
          className="button-secondary"
          type="button"
          onClick={() => setSortOrder((prev) => (prev === 'latest' ? 'oldest' : 'latest'))}
        >
          Sort:
          {' '}
          {sortOrder === 'latest' ? 'Latest' : 'Oldest'}
        </button>
      </div>

      {error && <p className="status-error">{error}</p>}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Log ID</th>
              <th>Plate Number</th>
              <th>Vehicle Type</th>
              <th>Date</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={5}>Loading logs from database...</td>
              </tr>
            )}
            {!loading && sortedLogs.length === 0 && (
              <tr>
                <td colSpan={5}>
                  {searchTerm ? 'No matching logs found.' : 'No logs yet. Click "Generate Sample Data".'}
                </td>
              </tr>
            )}
            {paginatedLogs.map((log) => (
              <tr key={log.firebaseId}>
                <td>{log.id || '-'}</td>
                <td>{log.plateNumber || '-'}</td>
                <td>{log.vehicleType || '-'}</td>
                <td>{log.entryDate || '-'}</td>
                <td>{log.entryTime || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!loading && sortedLogs.length > 0 && (
        <div className="pagination">
          <span className="pagination-info">
            Page
            {' '}
            {currentPage}
            {' '}
            of
            {' '}
            {totalPages}
          </span>
          <div className="pagination-actions">
            <button
              type="button"
              className="button-secondary"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((prev) => prev - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              className="button-secondary"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((prev) => prev + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

