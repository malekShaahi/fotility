import { Component } from 'react'
import { TriangleAlert } from 'lucide-react'

/**
 * Global Error Boundary.
 *
 * Catches any unexpected render-time error anywhere in the tree and shows a
 * friendly error screen with a Retry button instead of a white screen.
 *
 * Usage:
 *   <ErrorBoundary>
 *     <App />
 *   </ErrorBoundary>
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.error('[ErrorBoundary]', error, info)
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null })
  }

  handleReload = () => {
    if (typeof window !== 'undefined') window.location.reload()
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100dvh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            background: 'var(--color-void, #06070A)',
            color: 'var(--color-white, #fff)',
            fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto',
          }}
        >
          <div
            style={{
              maxWidth: 420,
              width: '100%',
              textAlign: 'center',
              padding: 28,
              borderRadius: 24,
              background: 'color-mix(in srgb, var(--color-white) 4%, transparent)',
              border: '1px solid color-mix(in srgb, var(--color-white) 8%, transparent)',
              backdropFilter: 'blur(8px)',
            }}
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 18,
                margin: '0 auto 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background:
                  'linear-gradient(135deg, var(--color-primary-a18), rgba(255,77,77,0.18))',
                border: '1px solid color-mix(in srgb, var(--color-white) 8%, transparent)',
                fontSize: 26,
              }}
              aria-hidden
            >
              <TriangleAlert className="w-8 h-8" />
            </div>
            <h1
              style={{
                fontSize: 18,
                fontWeight: 700,
                margin: '0 0 6px',
                letterSpacing: '-0.01em',
              }}
            >
              Something went wrong
            </h1>
            <p
              style={{
                fontSize: 13,
                opacity: 0.7,
                margin: '0 0 20px',
                lineHeight: 1.5,
              }}
            >
              An unexpected error occurred while rendering this page. You can try
              again, or reload the app.
            </p>

            {this.state.error?.message && (
              <pre
                style={{
                  textAlign: 'left',
                  fontSize: 11,
                  margin: '0 0 16px',
                  padding: 10,
                  borderRadius: 10,
                  background: 'color-mix(in srgb, var(--color-white) 4%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--color-white) 6%, transparent)',
                  overflowX: 'auto',
                  color: 'color-mix(in srgb, var(--color-white) 65%, transparent)',
                  fontFamily:
                    'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
                }}
              >
                {String(this.state.error.message).slice(0, 240)}
              </pre>
            )}

            <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
              <button
                onClick={this.handleRetry}
                style={{
                  padding: '10px 18px',
                  borderRadius: 12,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: 'none',
                  color: '#06070A',
                  background:
                    'linear-gradient(90deg, var(--color-emerald, #12E29A), var(--color-cyan, #22D3EE))',
                }}
              >
                Retry
              </button>
              <button
                onClick={this.handleReload}
                style={{
                  padding: '10px 18px',
                  borderRadius: 12,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: 'color-mix(in srgb, var(--color-white) 6%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--color-white) 10%, transparent)',
                  color: 'var(--color-white, #fff)',
                }}
              >
                Reload app
              </button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
