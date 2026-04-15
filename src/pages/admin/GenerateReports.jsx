import { useEffect, useMemo, useState } from 'react'
import { onValue, ref } from 'firebase/database'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { database } from '../../../firebase'

export default function GenerateReports() {
  const [logs, setLogs] = useState([])
  const [registeredPlates, setRegisteredPlates] = useState([])
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')
  const [filterMode, setFilterMode] = useState('date')
  const [selectedDate, setSelectedDate] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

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
          ? Object.entries(data).map(([id, value]) => ({ id, ...value }))
          : []
        setLogs(mapped)
        logsLoaded = true
        if (logsLoaded && platesLoaded) setLoading(false)
      },
      (dbError) => {
        setError(dbError.message || 'Failed to load report data from logs.')
        setLoading(false)
      },
    )

    const unlistenPlates = onValue(
      platesRef,
      (snapshot) => {
        const data = snapshot.val()
        const mapped = data
          ? Object.entries(data).map(([id, value]) => ({ id, ...value }))
          : []
        setRegisteredPlates(mapped)
        platesLoaded = true
        if (logsLoaded && platesLoaded) setLoading(false)
      },
      (dbError) => {
        setError(dbError.message || 'Failed to load report data from registered plates.')
        setLoading(false)
      },
    )

    return () => {
      unlistenLogs()
      unlistenPlates()
    }
  }, [])

  const filteredLogs = useMemo(
    () =>
      logs.filter((log) =>
        isWithinSelectedDateFilter({
          recordDate: getLogsDateValue(log),
          filterMode,
          selectedDate,
          startDate,
          endDate,
        }),
      ),
    [logs, filterMode, selectedDate, startDate, endDate],
  )

  const filteredRegisteredPlates = useMemo(
    () =>
      registeredPlates.filter((plate) =>
        isWithinSelectedDateFilter({
          recordDate: plate.updatedAt || plate.createdAt,
          filterMode,
          selectedDate,
          startDate,
          endDate,
        }),
      ),
    [registeredPlates, filterMode, selectedDate, startDate, endDate],
  )

  const reportMeta = useMemo(() => {
    const now = new Date()
    return {
      generatedAt: now.toLocaleString(),
      totalLogs: filteredLogs.length,
      totalRegisteredPlates: filteredRegisteredPlates.length,
    }
  }, [filteredLogs.length, filteredRegisteredPlates.length])

  const activeFilterLabel = useMemo(() => {
    if (filterMode === 'date') {
      return selectedDate ? `Date: ${selectedDate}` : 'Date: All'
    }

    const rangeStart = startDate || 'Any'
    const rangeEnd = endDate || 'Any'
    return `Date range: ${rangeStart} to ${rangeEnd}`
  }, [filterMode, selectedDate, startDate, endDate])

  function handleExportPDF() {
    setExporting(true)
    setError('')

    try {
      const doc = new jsPDF()

      doc.setFontSize(16)
      doc.text('Gate System Report', 14, 16)
      doc.setFontSize(11)
      doc.text(`Generated at: ${reportMeta.generatedAt}`, 14, 24)
      doc.text(`Total data logs: ${reportMeta.totalLogs}`, 14, 31)
      doc.text(`Total registered plates: ${reportMeta.totalRegisteredPlates}`, 14, 38)
      doc.text(`Filter: ${activeFilterLabel}`, 14, 45)

      autoTable(doc, {
        startY: 53,
        head: [['Data Logs ID', 'Plate Number', 'Vehicle Type', 'Date', 'Time']],
        body: filteredLogs.map((log) => [
          log.id || '-',
          log.plateNumber || '-',
          log.vehicleType || '-',
          log.entryDate || '-',
          log.entryTime || '-',
        ]),
        styles: { fontSize: 9 },
        headStyles: { fillColor: [22, 163, 74] },
      })

      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 10,
        head: [['Plate Number', 'Owner Name', 'Vehicle Type', 'Updated At']],
        body: filteredRegisteredPlates.map((plate) => [
          plate.plateNumber || '-',
          plate.ownerName || '-',
          plate.vehicleType || '-',
          formatDateTime(plate.updatedAt || plate.createdAt),
        ]),
        styles: { fontSize: 9 },
        headStyles: { fillColor: [22, 163, 74] },
      })

      doc.save(`gate-system-report-${new Date().toISOString().slice(0, 10)}.pdf`)
    } catch (pdfError) {
      setError(pdfError.message || 'Failed to export PDF report.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <section className="panel">
      <h2 className="panel-title">Generate Reports</h2>
      <p className="panel-subtitle">
        Create a combined report from Data Logs and Registered Plate Numbers, then export it as PDF.
      </p>

      <div className="sort-toolbar">
        <select
          className="form-input"
          value={filterMode}
          onChange={(event) => setFilterMode(event.target.value)}
        >
          <option value="date">Filter by Date</option>
          <option value="range">Filter by Date Range</option>
        </select>

        {filterMode === 'date' ? (
          <input
            type="date"
            className="form-input"
            value={selectedDate}
            onChange={(event) => setSelectedDate(event.target.value)}
          />
        ) : (
          <div className="pagination-actions">
            <input
              type="date"
              className="form-input"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
            <input
              type="date"
              className="form-input"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </div>
        )}
      </div>

      <div className="toolbar">
        <button
          type="button"
          className="button-primary"
          disabled={loading || exporting}
          onClick={handleExportPDF}
        >
          {exporting ? 'Exporting PDF...' : 'Export Report as PDF'}
        </button>
      </div>

      {error && <p className="status-error">{error}</p>}

      <div className="form-grid">
        <div className="panel">
          <h3 className="panel-title">Report Summary</h3>
          <p className="panel-subtitle">Generated at: {reportMeta.generatedAt}</p>
          <p>Applied Filter: {activeFilterLabel}</p>
          <p>Total Data Logs: {reportMeta.totalLogs}</p>
          <p>Total Registered Plates: {reportMeta.totalRegisteredPlates}</p>
        </div>
      </div>

      <div className="table-wrap">
        <h3 className="panel-title">Data Logs Preview</h3>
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
                <td colSpan={5}>Loading report data...</td>
              </tr>
            )}
            {!loading && filteredLogs.length === 0 && (
              <tr>
                <td colSpan={5}>No data logs found.</td>
              </tr>
            )}
            {!loading &&
              filteredLogs.slice(0, 10).map((log) => (
                <tr key={log.id}>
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

      <div className="table-wrap report-table-gap">
        <h3 className="panel-title">Registered Plate Numbers Preview</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>Plate Number</th>
              <th>Owner Name</th>
              <th>Vehicle Type</th>
              <th>Updated At</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={4}>Loading report data...</td>
              </tr>
            )}
            {!loading && filteredRegisteredPlates.length === 0 && (
              <tr>
                <td colSpan={4}>No registered plate numbers found.</td>
              </tr>
            )}
            {!loading &&
              filteredRegisteredPlates.slice(0, 10).map((plate) => (
                <tr key={plate.id}>
                  <td>{plate.plateNumber || '-'}</td>
                  <td>{plate.ownerName || '-'}</td>
                  <td>{plate.vehicleType || '-'}</td>
                  <td>{formatDateTime(plate.updatedAt || plate.createdAt)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function formatDateTime(value) {
  if (!value) return '-'
  return new Date(value).toLocaleString()
}

function getLogsDateValue(log) {
  if (log.createdAt) return log.createdAt
  if (log.entryDate) return `${log.entryDate}T00:00:00`
  return ''
}

function isWithinSelectedDateFilter({
  recordDate,
  filterMode,
  selectedDate,
  startDate,
  endDate,
}) {
  if (!recordDate) return false

  const parsed = new Date(recordDate)
  if (Number.isNaN(parsed.getTime())) return false
  const recordDateOnly = parsed.toISOString().slice(0, 10)

  if (filterMode === 'date') {
    if (!selectedDate) return true
    return recordDateOnly === selectedDate
  }

  if (startDate && recordDateOnly < startDate) return false
  if (endDate && recordDateOnly > endDate) return false
  return true
}
