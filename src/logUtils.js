/**
 * Firebase /logs entry shape (current):
 * id, ownerName, plateNumber, status, timestamp (ms), vehicleType
 * Legacy: createdAt, entryDate, entryTime
 */

export function getLogTimeMs(log) {
  if (log == null) return 0
  if (typeof log.timestamp === 'number' && !Number.isNaN(log.timestamp)) {
    return log.timestamp
  }
  if (log.createdAt) {
    const t = new Date(log.createdAt).getTime()
    return Number.isNaN(t) ? 0 : t
  }
  if (log.entryDate) {
    const t = new Date(`${log.entryDate}T12:00:00`).getTime()
    return Number.isNaN(t) ? 0 : t
  }
  return 0
}

/** ISO-like string for date filtering */
export function getLogDateValueForFilter(log) {
  const ms = getLogTimeMs(log)
  if (ms > 0) return new Date(ms).toISOString()
  if (log.entryDate) return `${log.entryDate}T12:00:00`
  return ''
}

export function formatLogTableDate(log) {
  const ms = getLogTimeMs(log)
  if (ms <= 0) {
    return log.entryDate || '—'
  }
  return new Date(ms).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function formatLogTableTime(log) {
  const ms = getLogTimeMs(log)
  if (ms <= 0) {
    return log.entryTime || '—'
  }
  return new Date(ms).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  })
}

export function logDayKey(log) {
  const ms = getLogTimeMs(log)
  if (ms > 0) return new Date(ms).toISOString().slice(0, 10)
  if (log.entryDate) return log.entryDate
  if (log.createdAt) return new Date(log.createdAt).toISOString().slice(0, 10)
  return ''
}
