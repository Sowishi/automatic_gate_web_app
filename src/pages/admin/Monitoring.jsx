import { useEffect, useState } from 'react'
import { onValue, ref } from 'firebase/database'
import { database } from '../../../firebase'

/** RTDB path for the camera page URL (iframe `src`). */
const CAMERA_URL_PATH = 'ipAdd/url'

export default function Monitoring() {
  const [streamUrl, setStreamUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const urlRef = ref(database, CAMERA_URL_PATH)

    const unsubscribe = onValue(
      urlRef,
      (snapshot) => {
        const raw = snapshot.val()
        const next =
          typeof raw === 'string'
            ? raw.trim()
            : raw == null
              ? ''
              : String(raw).trim()
        setStreamUrl(next)
        setError('')
        setLoading(false)
      },
      (dbError) => {
        setError(dbError.message || 'Failed to load camera URL.')
        setLoading(false)
      },
    )

    return () => unsubscribe()
  }, [])

  const hasUrl = Boolean(streamUrl)


  console.log(streamUrl)

  return (
    <div className="dashboard">
      <div className="dashboard-bg" aria-hidden />

      <header className="dashboard-hero">
        <div className="dashboard-hero-main">
          <div className="dashboard-hero-top">
            <span className="dashboard-eyebrow">Live</span>
          </div>
          <h1 className="dashboard-title">Monitoring</h1>
          <p className="dashboard-lede">
            Live camera view. The stream URL is read from Realtime Database at
            {' '}
            <code className="monitoring-env-hint">{CAMERA_URL_PATH}</code>
            . Your network must be able to reach that address.
          </p>
        </div>
        <div className="dashboard-hero-aside">
          <span className="dashboard-live">
            <span className="dashboard-live-dot" aria-hidden />
            Camera feed
          </span>
        </div>
      </header>

      {error && <p className="status-error dashboard-error">{error}</p>}

      <section
        className="dashboard-chart-card monitoring-iframe-section"
        aria-label="Camera stream"
      >
        <div
          className={
            loading || !hasUrl
              ? 'monitoring-iframe-body monitoring-iframe-body--placeholder'
              : 'monitoring-iframe-body'
          }
        >
          {loading && (
            <p className="dashboard-chart-empty monitoring-iframe-empty">
              Loading camera URL…
            </p>
          )}
          {!loading && hasUrl && (
            <iframe
              title="Live camera"
              className="monitoring-iframe"
              src={streamUrl}
              allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
            />
          )}
          {!loading && !hasUrl && !error && (
            <p className="dashboard-chart-empty monitoring-iframe-empty">
              No stream URL set. In Firebase Realtime Database, set a string value at
              {' '}
              <code className="monitoring-env-hint">{CAMERA_URL_PATH}</code>
              {' '}
              (for example
              {' '}
              <code className="monitoring-env-hint">https://192.168.0.10/stream</code>
              ).
            </p>
          )}
        </div>
      </section>
    </div>
  )
}
