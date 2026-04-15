export const ADMIN_EMAIL = 'admin@admin.com'
export const ADMIN_PASSWORD = 'admin123'

const STORAGE_KEY = 'gate-admin-session'
const PASSWORD_STORAGE_KEY = 'gate-admin-password'

export function getActiveAdminPassword() {
  const stored = localStorage.getItem(PASSWORD_STORAGE_KEY)
  if (stored != null && stored !== '') return stored
  return ADMIN_PASSWORD
}

export function setAdminPasswordOverride(newPassword) {
  localStorage.setItem(PASSWORD_STORAGE_KEY, newPassword)
}

export function saveAdminSession() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      email: ADMIN_EMAIL,
      loggedInAt: new Date().toISOString(),
    }),
  )
}

export function clearAdminSession() {
  localStorage.removeItem(STORAGE_KEY)
}

export function isAdminAuthenticated() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return false
    const data = JSON.parse(raw)
    return data?.email === ADMIN_EMAIL
  } catch {
    return false
  }
}

export function validateAdminCredentials(email, password) {
  return (
    email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
    password === getActiveAdminPassword()
  )
}
