import React from 'react'
import { LanguageContext } from '../context/LanguageContext'

export default class ErrorBoundary extends React.Component {
  static contextType = LanguageContext

  constructor(props) {
    super(props)
    this.state = { error: null, info: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Unhandled error caught by ErrorBoundary:', error, info)
    this.setState({ info })
  }

  render() {
    const { error, info } = this.state
    const { t } = this.context
    if (!error) return this.props.children
    return (
      <div className="crash-page">
        <div className="panel">
          <h2>{t('common.crashed')}</h2>
          <pre>{String(error)}</pre>
          {info && <details><pre>{String(info.componentStack)}</pre></details>}
          <button className="btn" onClick={() => window.location.reload()}>{t('common.reload')}</button>
        </div>
      </div>
    )
  }
}
