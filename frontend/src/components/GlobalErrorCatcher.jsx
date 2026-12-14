import React, { useEffect, useState } from 'react'

export default function GlobalErrorCatcher() {
  const [error, setError] = useState(null)
  const [promiseError, setPromiseError] = useState(null)

  useEffect(() => {
    const onError = (event) => {
      try {
        const err = event && event.error ? event.error : null
        const message = event && event.message ? event.message : (err && err.message) || String(event)
        const stack = err && err.stack ? err.stack : ''
        console.error('Global caught error', event)
        // defer setState to avoid updating other components during render
        setTimeout(() => setError({ message: message?.toString?.() || String(message), stack }), 0)
      } catch (e) {
        // swallow
        console.error('Error in global onError handler', e)
      }
      // don't prevent browser default handling
      return false
    }

    const onRejection = (ev) => {
      try {
        const reason = ev && ev.reason ? ev.reason : ev
        const message = reason && reason.message ? reason.message : String(reason)
        const stack = reason && reason.stack ? reason.stack : ''
        console.error('Global unhandledrejection', reason)
        setTimeout(() => setPromiseError({ message: message?.toString?.() || String(message), stack }), 0)
      } catch (e) {
        console.error('Error in global onRejection handler', e)
      }
    }

    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onRejection)

    return () => {
      window.removeEventListener('error', onError)
      window.removeEventListener('unhandledrejection', onRejection)
    }
  }, [])

  if (!error && !promiseError) return null

  const e = error || promiseError

  return (
    <div className="crash-page">
      <div className="panel">
        <h2>Algo deu errado</h2>
        <pre>{e.message}</pre>
        {e.stack && <details><pre>{e.stack}</pre></details>}
        <div className="record-actions">
          <button className="btn" onClick={() => window.location.reload()}>Recarregar</button>
          <button className="btn" onClick={() => { setError(null); setPromiseError(null) }}>Continuar</button>
        </div>
      </div>
    </div>
  )
}
