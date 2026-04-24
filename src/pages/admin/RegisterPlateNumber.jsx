import { useEffect, useState } from 'react'
import { onValue, push, ref, remove, update } from 'firebase/database'
import { database } from '../../../firebase'

const initialForm = {
  plateNumber: '',
  ownerName: '',
  vehicleType: 'Sedan',
}
const ROWS_PER_PAGE = 10

const vehicleTypeColors = {
  Sedan: { bg: '#E6F1FB', text: '#0C447C', dot: '#378ADD' },
  SUV: { bg: '#E1F5EE', text: '#085041', dot: '#1D9E75' },
  Motorcycle: { bg: '#FAEEDA', text: '#633806', dot: '#BA7517' },
  Van: { bg: '#EEEDFE', text: '#3C3489', dot: '#7F77DD' },
  Truck: { bg: '#FAECE7', text: '#712B13', dot: '#D85A30' },
}

function VehicleBadge({ type }) {
  const colors = vehicleTypeColors[type] || { bg: '#F1EFE8', text: '#444441', dot: '#888780' }
  return (
    <span
      style={{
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
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: colors.dot,
          flexShrink: 0,
        }}
      />
      {type}
    </span>
  )
}

export default function RegisterPlateNumber() {
  const [form, setForm] = useState(initialForm)
  const [records, setRecords] = useState([])
  const [editingId, setEditingId] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [isFormModalOpen, setIsFormModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const [toasts, setToasts] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const [sortOrder, setSortOrder] = useState('latest')
  const [searchTerm, setSearchTerm] = useState('')

  function showToast(message, type = 'success') {
    const id = crypto.randomUUID()
    setToasts((prev) => [...prev, { id, message, type }])

    window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id))
    }, 3000)
  }

  useEffect(() => {
    const plateNumbersRef = ref(database, 'plateNumbers')

    const unsubscribe = onValue(
      plateNumbersRef,
      (snapshot) => {
        const data = snapshot.val()

        if (!data) {
          setRecords([])
          setLoading(false)
          return
        }

        const mapped = Object.entries(data).map(([id, value]) => ({
          id,
          ...value,
        }))

        setRecords(mapped)
        setLoading(false)
      },
      (dbError) => {
        const message = dbError.message || 'Failed to load plate numbers.'
        setError(message)
        showToast(message, 'error')
        setLoading(false)
      },
    )

    return () => unsubscribe()
  }, [])

  useEffect(() => {
    setCurrentPage(1)
  }, [sortOrder, searchTerm])

  const isEditing = Boolean(editingId)

  function handleChange(event) {
    const { name, value } = event.target
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!form.plateNumber.trim() || !form.ownerName.trim()) {
      const message = 'Plate number and owner name are required.'
      setError(message)
      showToast(message, 'error')
      return
    }

    setSubmitting(true)

    try {
      if (isEditing) {
        await update(ref(database, `plateNumbers/${editingId}`), {
          plateNumber: form.plateNumber.trim().toUpperCase(),
          ownerName: form.ownerName.trim(),
          vehicleType: form.vehicleType,
          updatedAt: new Date().toISOString(),
        })
        showToast('Plate number updated successfully.')
      } else {
        await push(ref(database, 'plateNumbers'), {
          plateNumber: form.plateNumber.trim().toUpperCase(),
          ownerName: form.ownerName.trim(),
          vehicleType: form.vehicleType,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })
        showToast('Plate number added successfully.')
      }

      setForm(initialForm)
      setEditingId('')
      setIsFormModalOpen(false)
    } catch (dbError) {
      const message = dbError.message || 'Failed to save plate number.'
      setError(message)
      showToast(message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  function handleEdit(record) {
    setForm({
      plateNumber: record.plateNumber ?? '',
      ownerName: record.ownerName ?? '',
      vehicleType: record.vehicleType ?? 'Sedan',
    })
    setEditingId(record.id)
    setError('')
    setIsFormModalOpen(true)
  }

  function handleAddNew() {
    setForm(initialForm)
    setEditingId('')
    setError('')
    setIsFormModalOpen(true)
  }

  function openDeleteModal(record) {
    setDeleteTarget(record)
    setError('')
    setIsDeleteModalOpen(true)
  }

  async function handleDelete() {
    if (!deleteTarget) return

    setDeleting(true)

    try {
      await remove(ref(database, `plateNumbers/${deleteTarget.id}`))

      if (editingId === deleteTarget.id) {
        setEditingId('')
        setForm(initialForm)
      }

      setDeleteTarget(null)
      setIsDeleteModalOpen(false)
      showToast('Plate number deleted successfully.')
    } catch (dbError) {
      const message = dbError.message || 'Failed to delete plate number.'
      setError(message)
      showToast(message, 'error')
    } finally {
      setDeleting(false)
    }
  }

  function closeFormModal() {
    setEditingId('')
    setForm(initialForm)
    setError('')
    setIsFormModalOpen(false)
  }

  function closeDeleteModal() {
    setDeleteTarget(null)
    setError('')
    setIsDeleteModalOpen(false)
  }

  const filteredRecords = records.filter((record) => {
    const keyword = searchTerm.trim().toLowerCase()
    if (!keyword) return true

    return (
      (record.plateNumber || '').toLowerCase().includes(keyword) ||
      (record.ownerName || '').toLowerCase().includes(keyword) ||
      (record.vehicleType || '').toLowerCase().includes(keyword)
    )
  })

  const sortedRecords = [...filteredRecords].sort((a, b) => {
    const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime()
    const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime()
    return sortOrder === 'latest' ? bTime - aTime : aTime - bTime
  })
  const totalPages = Math.max(1, Math.ceil(sortedRecords.length / ROWS_PER_PAGE))
  const pageStart = (currentPage - 1) * ROWS_PER_PAGE
  const paginatedRecords = sortedRecords.slice(pageStart, pageStart + ROWS_PER_PAGE)

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, totalPages])

  return (
    <div className="register-page">
      <div className="register-bg" aria-hidden />
      <header className="register-hero">
        <div>
          <div className="register-eyebrow">Registry</div>
          <h1 className="register-title">Register plate number</h1>
          <p className="register-lede">
            Manage authorized plates for gate entry. Only vehicles on this list are treated as
            registered when matching logs to your fleet.
          </p>
          <div className="register-meta">
            <span className="register-pill">
              <strong>{records.length}</strong>
              {' '}
              {records.length === 1 ? 'plate' : 'plates'}
              {searchTerm.trim() && sortedRecords.length !== records.length && (
                <>
                  {' '}
                  ·
                  {' '}
                  <strong>{sortedRecords.length}</strong>
                  {' '}
                  matching
                </>
              )}
            </span>
          </div>
        </div>
        <div className="register-hero-actions">
          <button className="button-primary" type="button" onClick={handleAddNew}>
            Add plate number
          </button>
        </div>
      </header>

      {error && <p className="status-error" style={{ marginBottom: 12 }}>{error}</p>}

      <div className="register-toolbar">
        <input
          type="search"
          className="register-search"
          placeholder="Search plate, owner, or type…"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          aria-label="Search plate numbers"
        />
        <button
          className="button-secondary"
          type="button"
          onClick={() => setSortOrder((prev) => (prev === 'latest' ? 'oldest' : 'latest'))}
        >
          Sort:
          {' '}
          {sortOrder === 'latest' ? 'Latest first' : 'Oldest first'}
        </button>
      </div>

      <div className="register-table-shell">
        <div className="register-table-inner">
          <table className="register-table">
            <thead>
              <tr>
                <th>Plate number</th>
                <th>Owner</th>
                <th>Vehicle type</th>
                <th>Last updated</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={5}>
                    <div className="register-empty">Loading plate numbers…</div>
                  </td>
                </tr>
              )}
              {!loading && sortedRecords.length === 0 && (
                <tr>
                  <td colSpan={5}>
                    <div className="register-empty">
                      {searchTerm
                        ? 'No matching plate numbers. Try a different search.'
                        : 'No plate numbers yet. Add your first vehicle to the registry.'}
                    </div>
                  </td>
                </tr>
              )}
              {!loading &&
                paginatedRecords.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <span className="register-plate">{record.plateNumber}</span>
                    </td>
                    <td>
                      <span className="register-owner">{record.ownerName}</span>
                    </td>
                    <td>
                      {record.vehicleType
                        ? <VehicleBadge type={record.vehicleType} />
                        : '—'}
                    </td>
                    <td>
                      <span className="register-updated">
                        {formatRegisterUpdated(record.updatedAt || record.createdAt)}
                      </span>
                    </td>
                    <td>
                      <div className="register-actions">
                        <button
                          type="button"
                          className="register-btn-edit"
                          onClick={() => handleEdit(record)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="register-btn-del"
                          onClick={() => openDeleteModal(record)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {!loading && sortedRecords.length > 0 && (
        <div className="register-pagination">
          <span className="pagination-info">
            Page
            {' '}
            {currentPage}
            {' '}
            of
            {' '}
            {totalPages}
            {' '}
            (
            {sortedRecords.length}
            {' '}
            {sortedRecords.length === 1 ? 'row' : 'rows'}
            )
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

      {isFormModalOpen && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="register-form-title">
          <div className="modal-card modal-card--register">
            <h2 id="register-form-title" className="panel-title">
              {isEditing ? 'Update plate number' : 'Add plate number'}
            </h2>
            <p className="panel-subtitle" style={{ marginTop: 4 }}>
              Plate and owner are required. Vehicle type helps group logs and reports.
            </p>
            <form className="form-grid" onSubmit={handleSubmit}>
              <label className="form-label" htmlFor="plateNumber">
                Plate number
                <input
                  id="plateNumber"
                  name="plateNumber"
                  className="form-input"
                  value={form.plateNumber}
                  onChange={handleChange}
                  placeholder="ABC-1234"
                  autoComplete="off"
                />
              </label>

              <label className="form-label" htmlFor="ownerName">
                Owner name
                <input
                  id="ownerName"
                  name="ownerName"
                  className="form-input"
                  value={form.ownerName}
                  onChange={handleChange}
                  placeholder="Full name"
                  autoComplete="name"
                />
              </label>

              <label className="form-label" htmlFor="vehicleType">
                Vehicle type
                <select
                  id="vehicleType"
                  name="vehicleType"
                  className="form-input"
                  value={form.vehicleType}
                  onChange={handleChange}
                >
                  <option value="Sedan">Sedan</option>
                  <option value="SUV">SUV</option>
                  <option value="Van">Van</option>
                  <option value="Motorcycle">Motorcycle</option>
                  <option value="Truck">Truck</option>
                </select>
              </label>

              <div className="form-actions">
                <button className="button-primary" type="submit" disabled={submitting}>
                  {submitting ? 'Saving…' : isEditing ? 'Save changes' : 'Create record'}
                </button>
                <button className="button-secondary" type="button" onClick={closeFormModal}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isDeleteModalOpen && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="register-delete-title">
          <div className="modal-card modal-card--register">
            <h2 id="register-delete-title" className="panel-title">Delete plate number</h2>
            <p className="panel-subtitle">
              This removes the plate from the registry. Log history is unchanged. Remove
              {' '}
              <strong className="register-plate" style={{ letterSpacing: '0.05em' }}>
                {deleteTarget?.plateNumber}
              </strong>
              ?
            </p>
            <div className="form-actions">
              <button
                className="button-danger"
                type="button"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
              <button className="button-secondary" type="button" onClick={closeDeleteModal}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast-${toast.type}`}>
            {toast.message}
          </div>
        ))}
      </div>
    </div>
  )
}

function formatRegisterUpdated(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}
