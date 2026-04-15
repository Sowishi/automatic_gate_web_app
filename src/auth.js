export const ADMIN_EMAIL = 'admin@admin.com'
export const ADMIN_PASSWORD = 'admin123'

const STORAGE_KEY = 'gate-admin-session'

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
    password === ADMIN_PASSWORD
  )
}
