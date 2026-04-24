import { useEffect, useMemo, useState } from "react"
import { onValue, ref } from "firebase/database"
import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"
import { database } from "../../../firebase"
import {
  formatLogTableDate,
  formatLogTableTime,
  getLogDateValueForFilter,
} from "../../logUtils"

export default function GenerateReports() {
  const [logs, setLogs] = useState([])
  const [registeredPlates, setRegisteredPlates] = useState([])
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState("")

  const [filterMode, setFilterMode] = useState("date")
  const [selectedDate, setSelectedDate] = useState("")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")

  useEffect(() => {
    let logsLoaded = false
    let platesLoaded = false

    const logsRef = ref(database, "logs")
    const platesRef = ref(database, "plateNumbers")

    const unlistenLogs = onValue(logsRef, (snapshot) => {
      const data = snapshot.val()
      const mapped = data
        ? Object.entries(data).map(([firebaseId, value]) => ({ firebaseId, ...value }))
        : []
      setLogs(mapped)
      logsLoaded = true
      if (logsLoaded && platesLoaded) setLoading(false)
    })

    const unlistenPlates = onValue(platesRef, (snapshot) => {
      const data = snapshot.val()
      const mapped = data
        ? Object.entries(data).map(([firebaseId, value]) => ({ firebaseId, ...value }))
        : []
      setRegisteredPlates(mapped)
      platesLoaded = true
      if (logsLoaded && platesLoaded) setLoading(false)
    })

    return () => {
      unlistenLogs()
      unlistenPlates()
    }
  }, [])

  const filteredLogs = useMemo(
    () =>
      logs.filter((log) =>
        isWithinSelectedDateFilter({
          recordDate: getLogDateValueForFilter(log),
          filterMode,
          selectedDate,
          startDate,
          endDate,
        })
      ),
    [logs, filterMode, selectedDate, startDate, endDate]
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
        })
      ),
    [registeredPlates, filterMode, selectedDate, startDate, endDate]
  )

  const reportMeta = useMemo(() => {
    const now = new Date()
    return {
      generatedAt: now.toLocaleString(),
      totalLogs: filteredLogs.length,
      totalRegisteredPlates: filteredRegisteredPlates.length,
    }
  }, [filteredLogs, filteredRegisteredPlates])

  const activeFilterLabel = useMemo(() => {
    if (filterMode === "date") return selectedDate || "All dates"
    return `${startDate || "Any"} → ${endDate || "Any"}`
  }, [filterMode, selectedDate, startDate, endDate])

  function handleExportPDF() {
    setExporting(true)
    try {
      const doc = new jsPDF()

      doc.text("Gate System Report", 14, 16)
      doc.text(`Generated: ${reportMeta.generatedAt}`, 14, 24)

      autoTable(doc, {
        startY: 32,
        head: [["ID", "Plate", "Owner", "Type", "Status", "Date", "Time"]],
        body: filteredLogs.map((l) => [
          l.id || "—",
          l.plateNumber || "—",
          l.ownerName || "—",
          l.vehicleType || "—",
          l.status || "—",
          formatLogTableDate(l),
          formatLogTableTime(l),
        ]),
      })

      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 10,
        head: [["Plate", "Owner", "Type", "Updated"]],
        body: filteredRegisteredPlates.map((p) => [
          p.plateNumber,
          p.ownerName,
          p.vehicleType,
          formatDateTime(p.updatedAt || p.createdAt),
        ]),
      })

      doc.save("report.pdf")
    } catch (e) {
      setError("Failed to export PDF")
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold">Reports Dashboard</h1>
          <p className="text-slate-400 text-sm">Generate and export reports</p>
        </div>

        <button
          onClick={handleExportPDF}
          disabled={loading || exporting}
          className="bg-green-500 hover:bg-green-600 transition px-4 py-2 rounded-lg font-medium disabled:opacity-50"
        >
          {exporting ? "Exporting..." : "Export PDF"}
        </button>
      </div>

      {/* FILTER */}
      <div className="bg-white/5 backdrop-blur p-4 rounded-xl mb-6 flex flex-wrap gap-3 items-center">
        <select
          value={filterMode}
          onChange={(e) => setFilterMode(e.target.value)}
          className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm"
        >
          <option value="date">Single Date</option>
          <option value="range">Date Range</option>
        </select>

        {filterMode === "date" ? (
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm"
          />
        ) : (
          <>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            />
          </>
        )}
      </div>

      {/* STATS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Stat title="Logs" value={reportMeta.totalLogs} />
        <Stat title="Plates" value={reportMeta.totalRegisteredPlates} />
        <Stat title="Filter" value={activeFilterLabel} small />
        <Stat title="Generated" value={reportMeta.generatedAt} small />
      </div>

      {/* TABLES */}
      <div className="grid md:grid-cols-2 gap-6">
        <TableLogs data={filteredLogs} loading={loading} />
        <TablePlates data={filteredRegisteredPlates} loading={loading} />
      </div>

      {error && (
        <div className="mt-4 bg-red-500/20 text-red-400 p-3 rounded-lg text-sm">
          {error}
        </div>
      )}
    </div>
  )
}

/* COMPONENTS */

function Stat({ title, value, small }) {
  return (
    <div className="bg-white/5 backdrop-blur p-4 rounded-xl border border-white/5">
      <p className="text-slate-400 text-xs">{title}</p>
      <p className={`${small ? "text-sm" : "text-xl"} font-semibold`}>
        {value}
      </p>
    </div>
  )
}

function TableLogs({ data, loading }) {
  return (
    <div className="bg-white/5 backdrop-blur rounded-xl p-4 border border-white/5">
      <h3 className="font-semibold mb-3">Logs</h3>
      <div className="overflow-auto">
        <table className="w-full text-sm">
          <thead className="text-slate-400">
            <tr>
              <th className="text-left py-2">ID</th>
              <th>Plate</th>
              <th>Owner</th>
              <th>Type</th>
              <th>Status</th>
              <th>Date</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="7">Loading...</td></tr>
            ) : (
              data.slice(0, 10).map((l) => (
                <tr key={l.firebaseId || l.id} className="border-t border-slate-800 hover:bg-white/5">
                  <td className="py-2">{l.id || "—"}</td>
                  <td>{l.plateNumber || "—"}</td>
                  <td>{l.ownerName || "—"}</td>
                  <td>{l.vehicleType || "—"}</td>
                  <td>{l.status || "—"}</td>
                  <td>{formatLogTableDate(l)}</td>
                  <td>{formatLogTableTime(l)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function TablePlates({ data, loading }) {
  return (
    <div className="bg-white/5 backdrop-blur rounded-xl p-4 border border-white/5">
      <h3 className="font-semibold mb-3">Registered Plates</h3>
      <div className="overflow-auto">
        <table className="w-full text-sm">
          <thead className="text-slate-400">
            <tr>
              <th>Plate</th>
              <th>Owner</th>
              <th>Type</th>
              <th>Updated</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="4">Loading...</td></tr>
            ) : (
              data.slice(0, 10).map((p) => (
                <tr key={p.firebaseId || p.id} className="border-t border-slate-800 hover:bg-white/5">
                  <td className="py-2">{p.plateNumber}</td>
                  <td>{p.ownerName}</td>
                  <td>{p.vehicleType}</td>
                  <td>{formatDateTime(p.updatedAt || p.createdAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* HELPERS */

function formatDateTime(val) {
  if (!val) return "-"
  return new Date(val).toLocaleString()
}

function isWithinSelectedDateFilter({ recordDate, filterMode, selectedDate, startDate, endDate }) {
  if (!recordDate) {
    if (filterMode === "date") return !selectedDate
    return !startDate && !endDate
  }
  const d = new Date(recordDate)
  if (isNaN(d)) return false

  const date = d.toISOString().slice(0, 10)

  if (filterMode === "date") return !selectedDate || date === selectedDate
  if (startDate && date < startDate) return false
  if (endDate && date > endDate) return false

  return true
}