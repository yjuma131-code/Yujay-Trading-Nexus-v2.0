import { Component } from 'react'
import * as Sentry from '@sentry/react'

export default class ErrorBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error) { Sentry.captureException(error) }
  render() {
    if (!this.state.failed) return this.props.children
    return <main className="nx-crash" role="alert">
      <h1>Something went wrong</h1>
      <p>Your saved data is safe. Reload the page to carry on.</p>
      <button type="button" onClick={() => window.location.reload()}>Reload</button>
    </main>
  }
}
