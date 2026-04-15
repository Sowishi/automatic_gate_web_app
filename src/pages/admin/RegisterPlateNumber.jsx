import { useEffect, useState } from 'react'
import { onValue, push, ref, remove, update } from 'firebase/database'
import { database } from '../../../firebase'

const initialForm = {
  plateNumber: '',
  ownerName: '',
  vehicleType: 'Sedan',
}
const ROWS_PER_PAGE = 10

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
    <section className="panel">
      <h2 className="panel-title">Register Plate Number</h2>
      <p className="panel-subtitle">
      This is the verified and registered plate number authorized for gate entry.      </p>

      <div className="toolbar">
        <button className="button-primary" type="button" onClick={handleAddNew}>
          Add Plate Number
        </button>
      </div>

      <div className="sort-toolbar mt-5">
        <input
          type="search"
          className="form-input search-input "
          placeholder="Search plate, owner, or type..."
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
              <th>Plate Number</th>
              <th>Owner Name</th>
              <th>Vehicle Type</th>
              <th>Updated At</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={5}>Loading plate numbers...</td>
              </tr>
            )}
            {!loading && sortedRecords.length === 0 && (
              <tr>
                <td colSpan={5}>
                  {searchTerm ? 'No matching plate numbers found.' : 'No plate numbers registered yet.'}
                </td>
              </tr>
            )}
            {paginatedRecords.map((record) => (
              <tr key={record.id}>
                <td>{record.plateNumber}</td>
                <td>{record.ownerName}</td>
                <td>{record.vehicleType}</td>
                <td>{formatDateTime(record.updatedAt || record.createdAt)}</td>
                <td className="action-cell">
                  <button
                    type="button"
                    className="button-secondary"
                    onClick={() => handleEdit(record)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="button-danger"
                    onClick={() => openDeleteModal(record)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!loading && sortedRecords.length > 0 && (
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

      {isFormModalOpen && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal-card">
            <h3 className="panel-title">{isEditing ? 'Update Plate Number' : 'Add Plate Number'}</h3>
            <form className="form-grid" onSubmit={handleSubmit}>
              <label className="form-label" htmlFor="plateNumber">
                Plate Number
                <input
                  id="plateNumber"
                  name="plateNumber"
                  className="form-input"
                  value={form.plateNumber}
                  onChange={handleChange}
                  placeholder="ABC-1234"
                />
              </label>

              <label className="form-label" htmlFor="ownerName">
                Owner Name
                <input
                  id="ownerName"
                  name="ownerName"
                  className="form-input"
                  value={form.ownerName}
                  onChange={handleChange}
                  placeholder="Owner full name"
                />
              </label>

              <label className="form-label" htmlFor="vehicleType">
                Vehicle Type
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
                  {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Record'}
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
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal-card">
            <h3 className="panel-title">Delete Plate Number</h3>
            <p className="panel-subtitle">
              Are you sure you want to delete
              {' '}
              <strong>{deleteTarget?.plateNumber}</strong>
              ?
            </p>
            <div className="form-actions">
              <button
                className="button-danger"
                type="button"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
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
    </section>
  )
}

function formatDateTime(value) {
  if (!value) return '-'

  return new Date(value).toLocaleString()
}
