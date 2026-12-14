import React from 'react'

export default class ErrorBoundary extends React.Component {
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
    if (!error) return this.props.children
    return (
      <div className="crash-page">
        <div className="panel">
          <h2>Algo deu errado</h2>
          <pre>{String(error)}</pre>
          {info && <details><pre>{String(info.componentStack)}</pre></details>}
          <button className="btn" onClick={() => window.location.reload()}>Recarregar</button>
        </div>
      </div>
    )
  }
}
