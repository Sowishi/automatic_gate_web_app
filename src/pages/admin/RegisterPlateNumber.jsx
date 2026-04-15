import { useEffect, useMemo, useState } from 'react'
import { onValue, push, ref, remove, update } from 'firebase/database'
import { database } from '../../../firebase'

const initialForm = {
  plateNumber: '',
  ownerName: '',
  vehicleType: 'Sedan',
}

export default function RegisterPlateNumber() {
  const [form, setForm] = useState(initialForm)
  const [records, setRecords] = useState([])
  const [editingId, setEditingId] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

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

        const mapped = Object.entries(data)
          .map(([id, value]) => ({
            id,
            ...value,
          }))
          .sort(
            (a, b) =>
              new Date(b.updatedAt || b.createdAt || 0).getTime() -
              new Date(a.updatedAt || a.createdAt || 0).getTime(),
          )

        setRecords(mapped)
        setLoading(false)
      },
      (dbError) => {
        setError(dbError.message || 'Failed to load plate numbers.')
        setLoading(false)
      },
    )

    return () => unsubscribe()
  }, [])

  const isEditing = useMemo(() => Boolean(editingId), [editingId])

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
      setError('Plate number and owner name are required.')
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
      } else {
        await push(ref(database, 'plateNumbers'), {
          plateNumber: form.plateNumber.trim().toUpperCase(),
          ownerName: form.ownerName.trim(),
          vehicleType: form.vehicleType,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })
      }

      setForm(initialForm)
      setEditingId('')
    } catch (dbError) {
      setError(dbError.message || 'Failed to save plate number.')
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
  }

  async function handleDelete(id) {
    try {
      await remove(ref(database, `plateNumbers/${id}`))

      if (editingId === id) {
        setEditingId('')
        setForm(initialForm)
      }
    } catch (dbError) {
      setError(dbError.message || 'Failed to delete plate number.')
    }
  }

  function handleCancelEdit() {
    setEditingId('')
    setForm(initialForm)
    setError('')
  }

  return (
    <section className="panel">
      <h2 className="panel-title">Register Plate Number</h2>
      <p className="panel-subtitle">
        Create, update, and delete registered vehicle plate numbers.
      </p>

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
            {submitting ? 'Saving...' : isEditing ? 'Update Plate Number' : 'Add Plate Number'}
          </button>
          {isEditing && (
            <button className="button-secondary" type="button" onClick={handleCancelEdit}>
              Cancel Edit
            </button>
          )}
        </div>
      </form>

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
            {!loading && records.length === 0 && (
              <tr>
                <td colSpan={5}>No plate numbers registered yet.</td>
              </tr>
            )}
            {records.map((record) => (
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
                    onClick={() => handleDelete(record.id)}
                  >
                    Delete
                  </button>
                </td>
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
