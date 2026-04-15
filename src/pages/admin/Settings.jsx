import { useState } from 'react'
import {
  ADMIN_EMAIL,
  getActiveAdminPassword,
  setAdminPasswordOverride,
} from '../../auth'

export default function Settings() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (currentPassword !== getActiveAdminPassword()) {
      setError('Current password is incorrect.')
      return
    }

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.')
      return
    }

    if (newPassword === currentPassword) {
      setError('New password must be different from the current password.')
      return
    }

    setAdminPasswordOverride(newPassword)
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setSuccess('Password updated successfully.')
  }

  return (
    <section className="panel">
      <h2 className="panel-title">Settings</h2>
      <p className="panel-subtitle">
        Change your admin sign-in password. Account email is
        {' '}
        <strong>{ADMIN_EMAIL}</strong>
        .
      </p>

      {error && <p className="status-error">{error}</p>}
      {success && (
        <p className="status-success" role="status">
          {success}
        </p>
      )}

      <form className="form-grid settings-form" onSubmit={handleSubmit}>
        <label className="form-label" htmlFor="currentPassword">
          Current password
          <input
            id="currentPassword"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            className="form-input"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
        </label>

        <label className="form-label" htmlFor="newPassword">
          New password
          <input
            id="newPassword"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            className="form-input"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={6}
          />
        </label>

        <label className="form-label" htmlFor="confirmPassword">
          Confirm new password
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            className="form-input"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={6}
          />
        </label>

        <div className="form-actions">
          <button className="button-primary" type="submit">
            Update password
          </button>
        </div>
      </form>
    </section>
  )
}
